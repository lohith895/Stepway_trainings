import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import {
  FileCheck2,
  Sparkles,
  Clock,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Search,
  ChevronDown,
  ExternalLink,
  Play,
  FastForward,
  RotateCcw,
  FileText,
  X,
  User,
  ArrowLeftRight
} from 'lucide-react';
import PortalHeader from './PortalHeader';
import AccountSidebar from './AccountSidebar';
import { API_ADMIN } from '../config/api';

const TOTAL_TIMER_SECONDS = 900; // 15 minutes

const STATUS_BADGE_MAP = {
  PENDING_REVIEW: { className: 'vfy-badge pending', label: 'Pending Review' },
  IN_AUTOMATION: { className: 'vfy-badge automation', label: 'In Automation' },
  RESUBMISSION_REQUESTED: { className: 'vfy-badge mismatch', label: 'Resubmission Requested' },
  RESUBMITTED: { className: 'vfy-badge resubmitted', label: 'Resubmission Received' },
  APPROVED: { className: 'vfy-badge approved', label: 'Approved' }
};

const DISCREPANCY_OPTIONS = [
  { id: 'FULL_NAME', label: 'Full Legal Name' },
  { id: 'DATE_OF_BIRTH', label: 'Date of Birth' },
  { id: 'DOCUMENT_NUMBER', label: 'Document Number' },
  { id: 'DOCUMENT_QUALITY', label: 'Document Illegible' }
];

const formatDateTime = (value, fallback = '06 Nov 2026, 10:42 AM') => {
  if (!value) return fallback;
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return fallback;
  return dt.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const formatTimer = (totalSeconds) => {
  const safe = Math.max(0, Number(totalSeconds) || 0);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

export default function AdminVerificationsScreen({ profile, onNavigate, onLogout }) {
  const [applications, setApplications] = useState([]);
  const [selectedAppId, setSelectedAppId] = useState(null);
  const [application, setApplication] = useState(null);
  const [activeTab, setActiveTab] = useState('manual'); // 'manual' | 'auto'
  const [filterStatus, setFilterStatus] = useState('ALL'); // 'ALL' | 'NEEDS_ACTION' | 'IN_AUTOMATION' | 'RESUBMISSION_REQUESTED' | 'APPROVED'
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // Modals & action menu
  const [showResubmitModal, setShowResubmitModal] = useState(false);
  const [showDocPreviewModal, setShowDocPreviewModal] = useState(false);
  const [showMoreActions, setShowMoreActions] = useState(false);
  const [resubmitFields, setResubmitFields] = useState(['FULL_NAME']);
  const [resubmitNotes, setResubmitNotes] = useState(
    'Discrepancy detected between entered legal details and submitted document. Please upload a clear and matching government-issued ID.'
  );

  // 15-Minute countdown state
  const [autoTimerSeconds, setAutoTimerSeconds] = useState(TOTAL_TIMER_SECONDS);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const timerRef = useRef(null);
  const moreMenuRef = useRef(null);
  const selectedAppIdRef = useRef(null);

  useEffect(() => {
    selectedAppIdRef.current = selectedAppId;
  }, [selectedAppId]);

  const initTimerFromApp = useCallback((app) => {
    if (!app) return;
    if (app.automationStatus === 'RUNNING' && app.automationStartedAt) {
      const started = new Date(app.automationStartedAt).getTime();
      const elapsed = Math.floor((Date.now() - started) / 1000);
      const remaining = Math.max(0, TOTAL_TIMER_SECONDS - elapsed);
      setAutoTimerSeconds(remaining);
      setIsTimerRunning(remaining > 0);
    } else if (app.automationStatus === 'READY_TO_RUN') {
      setAutoTimerSeconds(TOTAL_TIMER_SECONDS);
      setIsTimerRunning(false);
    } else {
      setAutoTimerSeconds(0);
      setIsTimerRunning(false);
    }
  }, []);

  const selectApp = useCallback((app) => {
    if (!app) return;
    setApplication(app);
    setSelectedAppId(app.applicationId);
    selectedAppIdRef.current = app.applicationId;
    initTimerFromApp(app);
  }, [initTimerFromApp]);

  const loadApplications = useCallback(async (preferredId = null, showSpinner = true) => {
    if (showSpinner) setLoading(true);
    try {
      const res = await axios.get(`${API_ADMIN}/applications`);
      const apps = Array.isArray(res.data) ? res.data : [];
      setApplications(apps);

      if (apps.length === 0) {
        setApplication(null);
        return;
      }

      const currentTarget = preferredId || selectedAppIdRef.current;
      const matched = currentTarget
        ? apps.find((a) => a.applicationId === currentTarget || a.id === currentTarget)
        : apps[0];

      const nextApp = matched || apps[0];
      selectApp(nextApp);
    } catch (err) {
      console.error('Failed to load verification applications:', err);
      if (showSpinner) {
        setFeedback({
          type: 'error',
          message: 'Unable to load GST verification applications. Verify backend is running.'
        });
      }
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, [selectApp]);

  // Initial load + background polling so registrations from localhost:5173 reflect automatically
  useEffect(() => {
    let active = true;
    axios.get(`${API_ADMIN}/applications`)
      .then((res) => {
        if (!active) return;
        const apps = Array.isArray(res.data) ? res.data : [];
        setApplications(apps);
        if (apps.length > 0) {
          const matched = selectedAppIdRef.current
            ? apps.find((a) => a.applicationId === selectedAppIdRef.current || a.id === selectedAppIdRef.current)
            : apps[0];
          selectApp(matched || apps[0]);
        }
      })
      .catch((err) => {
        console.error('Failed to load verification applications:', err);
        if (active) {
          setFeedback({
            type: 'error',
            message: 'Unable to load GST verification applications. Verify backend is running.'
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const intervalId = setInterval(() => {
      loadApplications(null, false);
    }, 8000);

    const handleFocus = () => loadApplications(null, false);
    window.addEventListener('focus', handleFocus);

    return () => {
      active = false;
      clearInterval(intervalId);
      window.removeEventListener('focus', handleFocus);
    };
  }, [loadApplications, selectApp]);

  // Close More Actions dropdown when clicking outside
  useEffect(() => {
    if (!showMoreActions) return;
    const handleOutside = (e) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target)) {
        setShowMoreActions(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [showMoreActions]);

  const handleManualSync = async () => {
    setSyncing(true);
    setFeedback(null);
    try {
      const res = await axios.post(`${API_ADMIN}/applications/sync`);
      const imported = res.data?.importedCount ?? 0;
      const apps = Array.isArray(res.data?.applications) ? res.data.applications : [];
      setApplications(apps);
      if (apps.length > 0) {
        const matched = apps.find((a) => a.applicationId === selectedAppIdRef.current);
        selectApp(matched || apps[0]);
      }
      setFeedback({
        type: 'success',
        message: imported > 0
          ? `Synced ${imported} new GST Portal registration(s) into Verification Queue.`
          : 'Verification Queue is up to date with GST Demo Portal (localhost:5173).'
      });
    } catch (err) {
      console.error('Sync failed:', err);
      await loadApplications(null, false);
    } finally {
      setSyncing(false);
    }
  };

  const handleStartAutomation = useCallback(async (fastForward = false) => {
    if (!application) return;
    setActionLoading(true);
    setFeedback(null);
    try {
      const res = await axios.post(
        `${API_ADMIN}/applications/${encodeURIComponent(application.applicationId)}/automation/start`,
        { fastForward }
      );
      const updated = res.data;
      selectApp(updated);
      if (fastForward) {
        setIsTimerRunning(false);
        setAutoTimerSeconds(0);
        setFeedback({
          type: updated.hasMismatch ? 'warning' : 'success',
          message: updated.hasMismatch
            ? `Automated check detected discrepancies for ${updated.applicationId}. Resubmission requested.`
            : `Automated check passed 100% for ${updated.applicationId}. Application approved.`
        });
      } else {
        setAutoTimerSeconds(TOTAL_TIMER_SECONDS);
        setIsTimerRunning(true);
        setFeedback({
          type: 'info',
          message: `15-minute automated verification started for ${updated.applicationId}.`
        });
      }
      loadApplications(updated.applicationId, false);
    } catch (err) {
      console.error('Failed to start automated verification:', err);
      setFeedback({
        type: 'error',
        message: err.response?.data?.error || 'Failed to start automated verification.'
      });
    } finally {
      setActionLoading(false);
    }
  }, [application, loadApplications, selectApp]);

  // Live 15-minute countdown tick -> triggers immediate evaluation when zero reached
  useEffect(() => {
    if (isTimerRunning && autoTimerSeconds > 0) {
      timerRef.current = setInterval(() => {
        setAutoTimerSeconds((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            setIsTimerRunning(false);
            handleStartAutomation(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isTimerRunning, autoTimerSeconds, handleStartAutomation]);

  const handleApprove = async () => {
    if (!application) return;
    setActionLoading(true);
    setFeedback(null);
    try {
      const res = await axios.post(
        `${API_ADMIN}/applications/${encodeURIComponent(application.applicationId)}/approve`,
        {
          remarks: 'Identity document and entered details verified. Approved by officer.',
          officerName: profile?.name || 'A. Lohith'
        }
      );
      const updated = res.data;
      selectApp(updated);
      setIsTimerRunning(false);
      setFeedback({
        type: 'success',
        message: `Application ${updated.applicationId} approved.`
      });
      loadApplications(updated.applicationId, false);
    } catch (err) {
      console.error('Failed to approve application:', err);
      setFeedback({
        type: 'error',
        message: err.response?.data?.error || 'Failed to approve application.'
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleSendResubmission = async () => {
    if (!application) return;
    setActionLoading(true);
    setFeedback(null);
    try {
      const res = await axios.post(
        `${API_ADMIN}/applications/${encodeURIComponent(application.applicationId)}/resubmission`,
        {
          mismatchFields: resubmitFields,
          instructions: resubmitNotes,
          officerName: profile?.name || 'A. Lohith'
        }
      );
      const updated = res.data;
      selectApp(updated);
      setShowResubmitModal(false);
      setIsTimerRunning(false);
      setFeedback({
        type: 'warning',
        message: `Resubmission requested for ${updated.applicationId}.`
      });
      loadApplications(updated.applicationId, false);
    } catch (err) {
      console.error('Failed to send resubmission request:', err);
      setFeedback({
        type: 'error',
        message: err.response?.data?.error || 'Failed to send resubmission notice.'
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleSimulateApplicantResubmit = async () => {
    if (!application) return;
    setActionLoading(true);
    setFeedback(null);
    try {
      const safeName = (application.applicantName || 'applicant').toLowerCase().replace(/\s+/g, '_');
      const res = await axios.post(
        `${API_ADMIN}/applications/${encodeURIComponent(application.applicationId)}/applicant-resubmit`,
        {
          applicantName: application.extractedName || application.applicantName,
          dob: application.extractedDob || application.dob,
          documentNumber: application.extractedDocNumber || application.documentNumber,
          documentFileName: `${safeName}_verified_id.pdf`,
          autoStartVerification: true
        }
      );
      const updated = res.data;
      selectApp(updated);
      setAutoTimerSeconds(TOTAL_TIMER_SECONDS);
      setIsTimerRunning(true);
      setFeedback({
        type: 'info',
        message: `Simulated applicant resubmission for ${updated.applicationId}. Re-verification timer started.`
      });
      loadApplications(updated.applicationId, false);
    } catch (err) {
      console.error('Failed to simulate applicant resubmission:', err);
      setFeedback({
        type: 'error',
        message: err.response?.data?.error || 'Failed to simulate resubmission.'
      });
    } finally {
      setActionLoading(false);
    }
  };

  const renderStatusBadge = (status) => {
    const info = STATUS_BADGE_MAP[status] || { className: 'vfy-badge pending', label: status || 'Pending' };
    return <span className={info.className}>{info.label}</span>;
  };

  const queueCount = applications.filter(
    (a) =>
      a.status === 'PENDING_REVIEW' ||
      a.status === 'RESUBMISSION_REQUESTED' ||
      a.status === 'IN_AUTOMATION' ||
      a.status === 'RESUBMITTED'
  ).length;

  const filteredApplications = applications.filter((item) => {
    if (
      filterStatus === 'NEEDS_ACTION' &&
      item.status !== 'PENDING_REVIEW' &&
      item.status !== 'RESUBMISSION_REQUESTED' &&
      item.status !== 'RESUBMITTED'
    ) {
      return false;
    }
    if (filterStatus === 'IN_AUTOMATION' && item.status !== 'IN_AUTOMATION') return false;
    if (filterStatus === 'RESUBMISSION_REQUESTED' && item.status !== 'RESUBMISSION_REQUESTED') return false;
    if (filterStatus === 'APPROVED' && item.status !== 'APPROVED') return false;

    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      (item.applicantName || '').toLowerCase().includes(q) ||
      (item.applicationId || '').toLowerCase().includes(q) ||
      (item.email || '').toLowerCase().includes(q) ||
      (item.panNumber || '').toLowerCase().includes(q) ||
      (item.businessName || '').toLowerCase().includes(q) ||
      (item.course || '').toLowerCase().includes(q)
    );
  });

  const timerProgressPercent = Math.round(((TOTAL_TIMER_SECONDS - autoTimerSeconds) / TOTAL_TIMER_SECONDS) * 100);
  const docLastFour = application?.extractedDocNumber
    ? application.extractedDocNumber.slice(-4)
    : (application?.documentNumber || '4821').slice(-4);

  return (
    <div className="portal-screen-container">
      <PortalHeader profile={profile} onNavigate={onNavigate} onLogout={onLogout} />

      <div className="portal-main-body">
        <AccountSidebar activeTab="verifications" onNavigate={onNavigate} isAdmin={true} />

        <main className="portal-content-area">
          <div className="vfy-top-header">
            <div className="portal-title-block">
              <h1 className="portal-screen-title">Application Verifications</h1>
              <div className="portal-title-underline" />
              <p className="welcome-tagline">
                GST Demo Portal (`localhost:5173`) registrations sync automatically into this verification queue for manual or 15-minute automated review.
              </p>
            </div>

            <div className="vfy-header-actions">
              <button
                type="button"
                className="btn-refresh-approvals"
                onClick={() => onNavigate('approvals')}
              >
                <ArrowLeftRight size={15} /> Candidate Approvals
              </button>
              <button
                type="button"
                className="btn-refresh-approvals"
                onClick={handleManualSync}
                disabled={syncing}
              >
                <RefreshCw size={15} className={syncing ? 'spin-icon' : ''} />
                {syncing ? 'Syncing...' : 'Sync GST Portal'}
              </button>
              <span className="pending-counter-badge">
                Queue: {queueCount} Active
              </span>
            </div>
          </div>

          {feedback && (
            <div className={`portal-alert alert-${feedback.type === 'warning' ? 'info' : feedback.type} mb-4`}>
              {feedback.type === 'success' ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}
              <span>{feedback.message}</span>
            </div>
          )}

          {/* Filter pills & search bar */}
          <div className="admin-controls-bar">
            <div className="admin-filter-tabs">
              {[
                { id: 'ALL', label: `All (${applications.length})` },
                { id: 'NEEDS_ACTION', label: `Needs Action (${applications.filter((a) => a.status === 'PENDING_REVIEW' || a.status === 'RESUBMISSION_REQUESTED' || a.status === 'RESUBMITTED').length})` },
                { id: 'IN_AUTOMATION', label: `In Automation (${applications.filter((a) => a.status === 'IN_AUTOMATION').length})` },
                { id: 'APPROVED', label: `Approved (${applications.filter((a) => a.status === 'APPROVED').length})` }
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  className={`filter-pill-btn ${filterStatus === tab.id ? 'active' : ''}`}
                  onClick={() => setFilterStatus(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="admin-search-actions">
              <div className="admin-search-wrap">
                <Search size={15} className="admin-search-icon" />
                <input
                  type="text"
                  className="admin-search-input"
                  placeholder="Search name, ID, PAN, email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
          </div>

          {loading ? (
            <div className="empty-approvals-card glossy-card">
              <RefreshCw size={30} className="spin-icon" style={{ color: 'var(--stepway-green-accent)' }} />
              <h3>Loading verification queue...</h3>
              <p>Connecting to MongoDB and syncing GST Demo Portal registrations.</p>
            </div>
          ) : applications.length === 0 ? (
            <div className="empty-approvals-card glossy-card">
              <FileCheck2 size={40} className="empty-check-icon" />
              <h3>No verification applications yet</h3>
              <p>New registrations submitted from localhost:5173 will appear here automatically.</p>
            </div>
          ) : (
            <div className="vfy-workspace-grid">
              {/* LEFT PANEL: Queue List */}
              <aside className="vfy-queue-card glossy-card">
                <div className="vfy-queue-header">
                  <div>
                    <h3>Verification Queue</h3>
                    <span>{filteredApplications.length} application(s)</span>
                  </div>
                  <span className="vfy-live-dot" title="Auto-sync active every 8 seconds">
                    <span className="status-dot-pulse" /> Live
                  </span>
                </div>

                <div className="vfy-queue-list">
                  {filteredApplications.length === 0 ? (
                    <div className="vfy-queue-empty">No applications match your filter.</div>
                  ) : (
                    filteredApplications.map((item) => {
                      const isSelected = application?.applicationId === item.applicationId;
                      return (
                        <button
                          key={item.id || item.applicationId}
                          type="button"
                          className={`vfy-queue-item ${isSelected ? 'selected' : ''}`}
                          onClick={() => selectApp(item)}
                        >
                          <div className="vfy-queue-avatar">{item.applicantInitials || 'AP'}</div>
                          <div className="vfy-queue-meta">
                            <div className="vfy-queue-name-row">
                              <span className="vfy-queue-name">{item.applicantName || 'Applicant'}</span>
                              {item.hasMismatch && <span className="vfy-dot-mismatch" title="Mismatch Flagged" />}
                              {item.status === 'APPROVED' && <span className="vfy-dot-approved" title="Approved" />}
                              {item.status === 'IN_AUTOMATION' && <span className="vfy-dot-auto" title="Automation Running" />}
                            </div>
                            <div className="vfy-queue-sub">
                              <span>{item.applicationId}</span>
                              {item.panNumber ? <span>• {item.panNumber}</span> : null}
                            </div>
                            <div className="vfy-queue-course">{item.course || item.businessName || 'GST Registration'}</div>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </aside>

              {/* RIGHT PANEL: Active Case Workspace */}
              {application && (
                <section className="vfy-detail-column">
                  {/* Applicant Summary Banner */}
                  <div className="vfy-summary-card glossy-card">
                    <div className="vfy-summary-left">
                      <div className="approval-avatar">{application.applicantInitials || 'RK'}</div>
                      <div>
                        <div className="vfy-summary-title-row">
                          <h2 className="student-name">{application.applicantName || 'Applicant'}</h2>
                          <span className="vfy-submission-tag">
                            {application.resubmissionCount > 0 ? 'RESUBMITTED' : 'NEW SUBMISSION'}
                          </span>
                        </div>
                        <p className="vfy-summary-sub">
                          Submitted {formatDateTime(application.submissionDate)}
                          {application.state ? ` • ${application.district ? `${application.district}, ` : ''}${application.state}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="vfy-summary-right">
                      <div className="vfy-contact-line">
                        <span>{application.email || '—'}</span>
                        <span>•</span>
                        <span>{application.phone || '—'}</span>
                      </div>
                      <div className="vfy-pills-row">
                        <span className="vfy-id-pill">{application.applicationId}</span>
                        {renderStatusBadge(application.status)}
                      </div>
                    </div>
                  </div>

                  {/* Mode Tabs & Automation Badge */}
                  <div className="vfy-tabs-bar">
                    <div className="vfy-tabs-left">
                      <button
                        type="button"
                        className={`vfy-tab-btn ${activeTab === 'manual' ? 'active' : ''}`}
                        onClick={() => setActiveTab('manual')}
                      >
                        <FileText size={15} />
                        <span>Manual review</span>
                      </button>
                      <button
                        type="button"
                        className={`vfy-tab-btn ${activeTab === 'auto' ? 'active' : ''}`}
                        onClick={() => setActiveTab('auto')}
                      >
                        <Sparkles size={15} />
                        <span>Automatic verification</span>
                        {isTimerRunning && (
                          <span className="vfy-inline-timer">{formatTimer(autoTimerSeconds)}</span>
                        )}
                      </button>
                    </div>

                    <div className="vfy-tab-status">
                      {application.automationStatus === 'RUNNING' || isTimerRunning ? (
                        <span className="vfy-auto-pill running">
                          <Clock size={13} /> Running ({formatTimer(autoTimerSeconds)})
                        </span>
                      ) : application.automationStatus === 'PASSED' ? (
                        <span className="vfy-auto-pill passed">
                          <CheckCircle2 size={13} /> Match Verified
                        </span>
                      ) : application.automationStatus === 'MISMATCH_DETECTED' || application.hasMismatch ? (
                        <span className="vfy-auto-pill mismatch">
                          <AlertTriangle size={13} /> Discrepancy Detected
                        </span>
                      ) : (
                        <span className="vfy-auto-pill ready">Ready to Run</span>
                      )}
                    </div>
                  </div>

                  {/* TAB 1: Manual Review */}
                  {activeTab === 'manual' && (
                    <div className="vfy-manual-grid">
                      {/* Left: Entered details */}
                      <div className="vfy-panel-card glossy-card">
                        <div className="vfy-panel-header">
                          <h3>Entered details</h3>
                          <p>Compare these fields with the submitted document.</p>
                        </div>

                        <div className="vfy-fields-list">
                          <div className="vfy-field-row">
                            <span className="vfy-field-label">Full Name</span>
                            <div className="vfy-field-val-wrap">
                              <span className="vfy-field-val">{application.applicantName || '—'}</span>
                              {application.mismatchFields?.includes('FULL_NAME') && (
                                <span className="vfy-mismatch-tag">Mismatch Flagged</span>
                              )}
                            </div>
                          </div>

                          <div className="vfy-field-row">
                            <span className="vfy-field-label">Date of Birth</span>
                            <div className="vfy-field-val-wrap">
                              <span className="vfy-field-val">{application.dob || '—'}</span>
                              {application.mismatchFields?.includes('DATE_OF_BIRTH') && (
                                <span className="vfy-mismatch-tag">Mismatch Flagged</span>
                              )}
                            </div>
                          </div>

                          <div className="vfy-field-row">
                            <span className="vfy-field-label">Email Address</span>
                            <span className="vfy-field-val">{application.email || '—'}</span>
                          </div>

                          <div className="vfy-field-row">
                            <span className="vfy-field-label">Phone Number</span>
                            <span className="vfy-field-val">{application.phone || '—'}</span>
                          </div>

                          <div className="vfy-field-row">
                            <span className="vfy-field-label">Course / Business</span>
                            <span className="vfy-field-val">
                              {application.course || application.businessName || '—'}
                            </span>
                          </div>

                          {application.panNumber && (
                            <div className="vfy-field-row">
                              <span className="vfy-field-label">PAN Number</span>
                              <span className="vfy-field-val mono">{application.panNumber}</span>
                            </div>
                          )}

                          <div className="vfy-field-row">
                            <span className="vfy-field-label">Document Type</span>
                            <span className="vfy-field-val">{application.documentType || 'Government ID proof'}</span>
                          </div>

                          <div className="vfy-field-row">
                            <span className="vfy-field-label">Document Number</span>
                            <div className="vfy-field-val-wrap">
                              <span className="vfy-field-val mono">{application.documentNumber || '—'}</span>
                              {application.mismatchFields?.includes('DOCUMENT_NUMBER') && (
                                <span className="vfy-mismatch-tag">Mismatch Flagged</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Right: Submitted document + review actions */}
                      <div className="vfy-panel-card glossy-card vfy-doc-panel">
                        <div>
                          <div className="vfy-doc-header">
                            <div>
                              <h3>Submitted document</h3>
                              <p className="vfy-doc-filename">{application.documentFileName || 'identity_document.pdf'}</p>
                            </div>
                            <span className="vfy-pages-badge">PDF • {application.documentPages || 2} Pages</span>
                          </div>

                          <div className="vfy-doc-canvas">
                            <div className="vfy-doc-sheet">
                              <div className="vfy-doc-brand">STEPWAY TRAININGS</div>
                              <h4>Identity Document</h4>
                              <div className="vfy-doc-photo">
                                <User size={28} />
                              </div>
                              <div className="vfy-doc-sheet-fields">
                                <span className="sheet-label">Name</span>
                                <strong>{application.extractedName || application.applicantName || '—'}</strong>

                                <span className="sheet-label">Date of birth</span>
                                <strong>{application.extractedDob || application.dob || '—'}</strong>

                                <span className="sheet-label">
                                  Document ending in <strong>{docLastFour}</strong>
                                </span>
                              </div>
                            </div>

                            <button
                              type="button"
                              className="vfy-open-doc-link"
                              onClick={() => setShowDocPreviewModal(true)}
                            >
                              Open full document <ExternalLink size={13} />
                            </button>
                          </div>
                        </div>

                        <div className="vfy-decision-footer">
                          <p className="vfy-decision-prompt">Does the document match the entered details?</p>
                          <div className="vfy-decision-buttons">
                            <button
                              type="button"
                              className="btn-action-reject"
                              onClick={() => setShowResubmitModal(true)}
                              disabled={actionLoading}
                            >
                              Request changes
                            </button>

                            <button
                              type="button"
                              className="btn-action-approve"
                              onClick={handleApprove}
                              disabled={actionLoading}
                            >
                              Approve application
                            </button>

                            <div className="vfy-more-wrap" ref={moreMenuRef}>
                              <button
                                type="button"
                                className="btn-refresh-approvals"
                                onClick={() => setShowMoreActions((prev) => !prev)}
                                disabled={actionLoading}
                              >
                                More <ChevronDown size={14} />
                              </button>

                              {showMoreActions && (
                                <div className="vfy-more-menu glossy-card">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setShowMoreActions(false);
                                      handleStartAutomation(false);
                                    }}
                                  >
                                    <Play size={14} /> Start 15-min Automation
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setShowMoreActions(false);
                                      handleStartAutomation(true);
                                    }}
                                  >
                                    <FastForward size={14} /> Fast-Forward 15m (Instant)
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setShowMoreActions(false);
                                      handleSimulateApplicantResubmit();
                                    }}
                                  >
                                    <RotateCcw size={14} /> Simulate Applicant Resubmission
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 2: 15-Minute Automatic Verification */}
                  {activeTab === 'auto' && (
                    <div className="vfy-panel-card glossy-card vfy-auto-card">
                      <div className="vfy-auto-header">
                        <div>
                          <div className="vfy-auto-title-row">
                            <Clock size={20} style={{ color: 'var(--stepway-green-accent)' }} />
                            <h3>15-Minute Automated Verification Engine</h3>
                          </div>
                          <p>
                            Compares applicant Full Name, Date of Birth, and the last 4 characters of Document Number against extracted document values.
                          </p>
                        </div>

                        <div className="vfy-timer-box">
                          <div className="vfy-timer-readout">
                            <span className="vfy-timer-caption">Cycle Remaining</span>
                            <span className="vfy-timer-digits">{formatTimer(autoTimerSeconds)}</span>
                          </div>
                          <div className="vfy-timer-pct">{timerProgressPercent}%</div>
                        </div>
                      </div>

                      <div className="vfy-auto-controls">
                        <button
                          type="button"
                          className="btn-action-approve"
                          onClick={() => handleStartAutomation(false)}
                          disabled={actionLoading}
                        >
                          <Play size={15} />
                          {isTimerRunning ? 'Restart 15-Min Timer' : 'Start 15-Minute Verification'}
                        </button>

                        <button
                          type="button"
                          className="vfy-btn-fastforward"
                          onClick={() => handleStartAutomation(true)}
                          disabled={actionLoading}
                        >
                          <FastForward size={15} />
                          Fast-Forward 15m (Instant Result)
                        </button>

                        <button
                          type="button"
                          className="btn-refresh-approvals"
                          onClick={handleSimulateApplicantResubmit}
                          disabled={actionLoading}
                        >
                          <RotateCcw size={15} />
                          Simulate Applicant Resubmission
                        </button>
                      </div>

                      {application.hasMismatch && (
                        <div className="vfy-mismatch-banner">
                          <AlertTriangle size={20} />
                          <div>
                            <strong>Automatic Verification Discrepancy: Resubmission Required</strong>
                            <p>
                              Detected mismatch in{' '}
                              <strong>{application.mismatchFields?.join(', ') || 'Submitted Document'}</strong>.
                            </p>
                            {application.resubmissionInstructions && (
                              <p className="vfy-mismatch-quote">
                                Instructions: "{application.resubmissionInstructions}"
                              </p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Audit Activity Trail */}
                  <div className="vfy-panel-card glossy-card">
                    <div className="vfy-activity-header">
                      <h3>Verification activity</h3>
                      <span>All changes and decisions are recorded in MongoDB.</span>
                    </div>

                    <div className="vfy-activity-list">
                      {application.activityLogs && application.activityLogs.length > 0 ? (
                        application.activityLogs.map((logItem, idx) => (
                          <div key={logItem.id || idx} className="vfy-activity-item">
                            <span
                              className={`vfy-log-dot ${(logItem.type || 'info').toLowerCase()}`}
                            />
                            <div className="vfy-log-body">
                              <div className="vfy-log-top">
                                <strong>{logItem.action}</strong>
                                <span>{formatDateTime(logItem.timestamp)}</span>
                              </div>
                              <p>{logItem.details}</p>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="vfy-activity-item">
                          <span className="vfy-log-dot info" />
                          <div className="vfy-log-body">
                            <div className="vfy-log-top">
                              <strong>Application submitted by {application.applicantName || 'Applicant'}</strong>
                              <span>{formatDateTime(application.submissionDate)}</span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </section>
              )}
            </div>
          )}
        </main>
      </div>

      {/* MODAL: Request Changes / Resubmission */}
      {showResubmitModal && application && (
        <div className="admin-detail-backdrop" onClick={() => !actionLoading && setShowResubmitModal(false)}>
          <div className="admin-detail-modal vfy-modal-narrow" onClick={(e) => e.stopPropagation()}>
            <div className="admin-detail-header">
              <div>
                <h2 className="admin-detail-title">Request Changes / Resubmission</h2>
                <p className="welcome-tagline" style={{ marginBottom: 0 }}>
                  Case {application.applicationId} • {application.applicantName}
                </p>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setShowResubmitModal(false)}
                disabled={actionLoading}
              >
                <X size={20} />
              </button>
            </div>

            <div className="vfy-modal-body">
              <p className="vfy-modal-help">
                Select discrepancy fields. The applicant will be prompted to upload matching documents.
              </p>

              <div className="vfy-checkbox-group">
                <label className="vfy-checkbox-title">Discrepancy fields:</label>
                <div className="vfy-checkbox-grid">
                  {DISCREPANCY_OPTIONS.map((opt) => (
                    <label key={opt.id} className="vfy-checkbox-item">
                      <input
                        type="checkbox"
                        checked={resubmitFields.includes(opt.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setResubmitFields([...resubmitFields, opt.id]);
                          } else {
                            setResubmitFields(resubmitFields.filter((f) => f !== opt.id));
                          }
                        }}
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="admin-field-item admin-field-full">
                <label htmlFor="resubmit-instructions">Instructions to Applicant:</label>
                <textarea
                  id="resubmit-instructions"
                  rows={3}
                  className="vfy-textarea"
                  value={resubmitNotes}
                  onChange={(e) => setResubmitNotes(e.target.value)}
                />
              </div>
            </div>

            <div className="admin-detail-actions">
              <button
                type="button"
                className="btn-modal-cancel"
                onClick={() => setShowResubmitModal(false)}
                disabled={actionLoading}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-action-reject"
                onClick={handleSendResubmission}
                disabled={actionLoading}
              >
                {actionLoading ? 'Sending...' : 'Send Resubmission Notice'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Full Document Preview */}
      {showDocPreviewModal && application && (
        <div className="admin-detail-backdrop" onClick={() => setShowDocPreviewModal(false)}>
          <div className="admin-detail-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-detail-header">
              <div>
                <h2 className="admin-detail-title">
                  {application.documentFileName || 'Identity Document Preview'}
                </h2>
                <p className="welcome-tagline" style={{ marginBottom: 0 }}>
                  {application.documentType || 'Government ID proof'} • {application.documentPages || 2} Pages
                </p>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setShowDocPreviewModal(false)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="vfy-full-doc-preview">
              <div className="vfy-doc-brand">STEPWAY TRAININGS • OFFICIAL DOCUMENT ARCHIVE</div>
              <h3>VERIFIED IDENTITY RECORD</h3>
              <div className="vfy-doc-photo large">
                <User size={34} />
              </div>

              <div className="vfy-doc-meta-grid">
                <div>
                  <span className="sheet-label">LEGAL NAME</span>
                  <strong>{application.extractedName || application.applicantName || '—'}</strong>
                </div>
                <div>
                  <span className="sheet-label">DATE OF BIRTH</span>
                  <strong>{application.extractedDob || application.dob || '—'}</strong>
                </div>
                <div>
                  <span className="sheet-label">DOCUMENT ID</span>
                  <strong className="mono">
                    {application.extractedDocNumber || application.documentNumber || '—'}
                  </strong>
                </div>
                <div>
                  <span className="sheet-label">ARCHIVE STATUS</span>
                  <strong style={{ color: 'var(--stepway-btn-start)' }}>STORED IN REPOSITORY</strong>
                </div>
              </div>
            </div>

            <div className="admin-detail-actions">
              <button
                type="button"
                className="btn-modal-cancel"
                onClick={() => setShowDocPreviewModal(false)}
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
