import React, { useState, useEffect, useCallback } from 'react';
import {
  UserX,
  Clock,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Mail,
  Phone,
  MapPin,
  Globe,
  GraduationCap,
  IndianRupee,
  Save,
  Search,
  ShieldCheck,
  ShieldOff,
  Edit3,
  Send,
  Trash2,
  X,
  FileCheck2
} from 'lucide-react';
import axios from 'axios';
import PortalHeader from './PortalHeader';
import AccountSidebar from './AccountSidebar';
import { API_ADMIN } from '../config/api';

export default function AdminApprovalsScreen({ profile, onNavigate, onLogout }) {
  const [candidates, setCandidates] = useState([]);
  const [counts, setCounts] = useState({ total: 0, pending: 0, accessOn: 0, accessOff: 0 });
  const [drafts, setDrafts] = useState({});
  const [cardWarnings, setCardWarnings] = useState({});
  const [filterTab, setFilterTab] = useState('ALL'); // 'ALL' | 'PENDING' | 'ON' | 'OFF'
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionFeedback, setActionFeedback] = useState(null);
  const [processingEmail, setProcessingEmail] = useState(null);
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [editForm, setEditForm] = useState(null);
  const [modalError, setModalError] = useState('');
  const [savingModal, setSavingModal] = useState(false);

  // Admin Mail Setup state
  const [mailStatus, setMailStatus] = useState(null);
  const [showMailSetup, setShowMailSetup] = useState(false);
  const [mailForm, setMailForm] = useState({
    host: 'smtp.gmail.com',
    port: '587',
    username: '',
    password: '',
    fromName: 'Stepway Trainings'
  });
  const [savingMail, setSavingMail] = useState(false);
  const [testingMail, setTestingMail] = useState(false);
  const [testMailTo, setTestMailTo] = useState('');

  const syncCandidateResponse = useCallback((data) => {
    const list = Array.isArray(data?.candidates) ? data.candidates : [];
    setCandidates(list);
    setCounts({
      total: data?.totalCount ?? list.length,
      pending: data?.pendingCount ?? 0,
      accessOn: data?.accessOnCount ?? 0,
      accessOff: data?.accessOffCount ?? 0
    });

    const initialDrafts = {};
    list.forEach((c) => {
      initialDrafts[c.email] = {
        paymentVerified: Boolean(c.paymentVerified),
        amountPaid: c.amountPaid !== undefined && c.amountPaid !== null ? String(c.amountPaid) : '0',
        courseType: c.courseType || ''
      };
    });
    setDrafts(initialDrafts);
  }, []);

  const fetchCandidates = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    try {
      const res = await axios.get(`${API_ADMIN}/candidates`);
      syncCandidateResponse(res.data);
    } catch (err) {
      console.error('Failed to load candidates from MongoDB:', err);
      setActionFeedback({
        type: 'error',
        message: 'Failed to load candidates from MongoDB. Ensure backend is running.'
      });
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, [syncCandidateResponse]);

  const fetchMailStatus = useCallback(async () => {
    try {
      const res = await axios.get(`${API_ADMIN}/mail-status`);
      const st = res.data;
      setMailStatus(st);
      setMailForm((prev) => ({
        ...prev,
        host: st.host || 'smtp.gmail.com',
        port: String(st.port || 587),
        username: st.username || '',
        fromName: (st.fromName || 'Stepway Trainings').replace(/^"|"$/g, '')
      }));
      if (st.username) {
        setTestMailTo((prev) => prev || st.username);
      }
      if (!st.configured) {
        setShowMailSetup(true);
      }
    } catch (err) {
      console.error('Failed to load mail status:', err);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchMailStatus();
    axios.get(`${API_ADMIN}/candidates`)
      .then((res) => {
        if (active) syncCandidateResponse(res.data);
      })
      .catch((err) => {
        console.error('Failed to load candidates from MongoDB:', err);
        if (active) {
          setActionFeedback({
            type: 'error',
            message: 'Failed to load candidates from MongoDB. Ensure backend is running.'
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [syncCandidateResponse]);

  const updateDraft = (email, patch) => {
    setDrafts((prev) => ({
      ...prev,
      [email]: {
        ...(prev[email] || { paymentVerified: false, amountPaid: '0' }),
        ...patch
      }
    }));
    if (cardWarnings[email]) {
      setCardWarnings((prev) => {
        const next = { ...prev };
        delete next[email];
        return next;
      });
    }
  };

  const handleSavePayment = async (email) => {
    const draft = drafts[email] || { paymentVerified: false, amountPaid: '0', courseType: '' };
    const parsedAmount = Number(draft.amountPaid);

    if (Number.isNaN(parsedAmount) || parsedAmount < 0) {
      setCardWarnings((prev) => ({ ...prev, [email]: 'Enter a valid non-negative amount.' }));
      return;
    }

    setProcessingEmail(email);
    setActionFeedback(null);
    try {
      const res = await axios.post(`${API_ADMIN}/update-payment`, {
        email,
        paymentVerified: Boolean(draft.paymentVerified),
        amountPaid: parsedAmount,
        courseType: draft.courseType || ''
      });
      setActionFeedback({ type: 'success', message: res.data.message });
      await fetchCandidates(false);
    } catch (err) {
      console.error('Payment update failed:', err);
      const serverMsg = err.response?.data?.message;
      setCardWarnings((prev) => ({
        ...prev,
        [email]: serverMsg || 'Failed to update payment in database.'
      }));
    } finally {
      setProcessingEmail(null);
    }
  };

  const handleToggleAccess = async (candidate) => {
    const email = candidate.email;
    const draft = drafts[email] || {
      paymentVerified: Boolean(candidate.paymentVerified),
      amountPaid: String(candidate.amountPaid ?? 0),
      courseType: candidate.courseType || ''
    };
    const nextEnabled = !candidate.portalAccessEnabled;
    const parsedAmount = Number(draft.amountPaid);

    if (nextEnabled) {
      if (!draft.courseType) {
        setCardWarnings((prev) => ({
          ...prev,
          [email]: 'Please select Type of Course Required before turning Portal Access ON.'
        }));
        return;
      }

      if (Number.isNaN(parsedAmount) || parsedAmount < 0) {
        setCardWarnings((prev) => ({ ...prev, [email]: 'Enter a valid non-negative amount.' }));
        return;
      }

      if (!draft.paymentVerified) {
        setCardWarnings((prev) => ({
          ...prev,
          [email]: 'Please tick the Payment Verified checkbox and enter the paid amount before turning Portal Access ON.'
        }));
        return;
      }
    }

    setProcessingEmail(email);
    setActionFeedback(null);
    try {
      const payload = nextEnabled
        ? {
            email,
            enabled: true,
            paymentVerified: Boolean(draft.paymentVerified),
            amountPaid: parsedAmount,
            courseType: draft.courseType
          }
        : {
            email,
            enabled: false
          };
      const res = await axios.post(`${API_ADMIN}/toggle-access`, payload);
      setActionFeedback({
        type: res.data.emailSent === false ? 'warning' : 'success',
        message: res.data.message
      });
      await fetchCandidates(false);
    } catch (err) {
      console.error('Access toggle failed:', err);
      const serverMsg = err.response?.data?.message;
      setCardWarnings((prev) => ({
        ...prev,
        [email]: serverMsg || 'Failed to update portal access switch.'
      }));
    } finally {
      setProcessingEmail(null);
    }
  };

  const handleResendAcceptanceEmail = async (email) => {
    setProcessingEmail(email);
    setActionFeedback(null);
    try {
      const res = await axios.post(`${API_ADMIN}/resend-approval-email`, { email });
      setActionFeedback({
        type: res.data.emailSent ? 'success' : 'warning',
        message: res.data.message
      });
    } catch (err) {
      console.error('Resend acceptance email failed:', err);
      const serverMsg = err.response?.data?.message;
      setActionFeedback({
        type: 'error',
        message: serverMsg || `Failed to resend acceptance email to ${email}.`
      });
    } finally {
      setProcessingEmail(null);
    }
  };

  const handleSaveMailSettings = async (e) => {
    e.preventDefault();
    setSavingMail(true);
    setActionFeedback(null);
    try {
      const res = await axios.post(`${API_ADMIN}/mail-settings`, {
        host: mailForm.host.trim() || 'smtp.gmail.com',
        port: Number(mailForm.port) || 587,
        username: mailForm.username.trim(),
        password: mailForm.password,
        from: mailForm.username.trim(),
        fromName: mailForm.fromName.trim() || 'Stepway Trainings'
      });
      if (res.data?.mailStatus) {
        setMailStatus(res.data.mailStatus);
      } else {
        await fetchMailStatus();
      }
      setMailForm((prev) => ({ ...prev, password: '' }));
      setActionFeedback({
        type: 'success',
        message: res.data?.message || 'SMTP mail settings saved to MongoDB.'
      });
    } catch (err) {
      setActionFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to save SMTP mail settings.'
      });
    } finally {
      setSavingMail(false);
    }
  };

  const handleSendTestMail = async (e) => {
    e.preventDefault();
    setTestingMail(true);
    setActionFeedback(null);
    try {
      const res = await axios.post(`${API_ADMIN}/test-mail`, {
        to: testMailTo.trim() || mailForm.username.trim()
      });
      setActionFeedback({
        type: res.data?.success ? 'success' : 'warning',
        message: res.data?.message || 'Test email request completed.'
      });
    } catch (err) {
      setActionFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to send test email.'
      });
    } finally {
      setTestingMail(false);
    }
  };

  const handleReject = async (email) => {
    if (!window.confirm(`Reject registration and keep portal access OFF for ${email}?`)) return;
    setProcessingEmail(email);
    setActionFeedback(null);
    try {
      const res = await axios.post(`${API_ADMIN}/reject-registration`, { email });
      setActionFeedback({
        type: 'info',
        message: res.data.message || `Rejected registration for ${email}.`
      });
      await fetchCandidates(false);
    } catch (err) {
      console.error('Reject failed:', err);
      setActionFeedback({
        type: 'error',
        message: 'Failed to reject registration.'
      });
    } finally {
      setProcessingEmail(null);
    }
  };

  const handleDeleteCandidate = async (candidate) => {
    const candidateName = candidate?.name || 'this candidate';
    const email = candidate?.email;
    const identifier = candidate?.id || email;
    if (!identifier) return;

    if (!window.confirm(`Are you sure you want to permanently delete ${candidateName} (${email})? This action cannot be undone.`)) {
      return;
    }

    setProcessingEmail(email);
    setActionFeedback(null);
    try {
      const res = await axios.delete(`${API_ADMIN}/candidates/${encodeURIComponent(identifier)}`);
      setActionFeedback({
        type: 'success',
        message: res.data?.message || `Candidate ${candidateName} was permanently deleted.`
      });
      if (selectedCandidate && (selectedCandidate.id === identifier || selectedCandidate.email === email)) {
        closeCandidateDetails();
      }
      await fetchCandidates(false);
    } catch (err) {
      console.error('Delete candidate failed:', err);
      const serverMsg = err.response?.data?.message;
      setActionFeedback({
        type: 'error',
        message: serverMsg || `Failed to delete candidate ${candidateName}.`
      });
    } finally {
      setProcessingEmail(null);
    }
  };

  const filteredCandidates = candidates.filter((item) => {
    if (filterTab === 'PENDING' && item.status !== 'PENDING_APPROVAL') return false;
    if (filterTab === 'ON' && !item.portalAccessEnabled) return false;
    if (filterTab === 'OFF' && item.portalAccessEnabled) return false;

    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      (item.name || '').toLowerCase().includes(q) ||
      (item.email || '').toLowerCase().includes(q) ||
      (item.phone || '').toLowerCase().includes(q) ||
      (item.trainingId || '').toLowerCase().includes(q)
    );
  });

  const openCandidateDetails = (item) => {
    const draft = drafts[item.email] || {};
    setSelectedCandidate(item);
    setModalError('');
    setEditForm({
      id: item.id,
      name: item.name || '',
      email: item.email || '',
      phone: item.phone || '',
      address: item.address || '',
      city: item.city || '',
      state: item.state || '',
      pincode: item.pincode || '',
      ipAddress: item.ipAddress || '',
      trainingId: item.trainingId || '',
      course: item.course || 'Professional Accountant Training Course',
      courseType: draft.courseType !== undefined ? draft.courseType : (item.courseType || ''),
      batch: item.batch || '2026',
      paymentVerified: draft.paymentVerified !== undefined ? Boolean(draft.paymentVerified) : Boolean(item.paymentVerified),
      amountPaid: draft.amountPaid !== undefined ? String(draft.amountPaid) : String(item.amountPaid ?? 0),
      portalAccessEnabled: Boolean(item.portalAccessEnabled),
      status: item.status || 'PENDING_APPROVAL',
      createdAt: item.createdAt || null,
      updatedAt: item.updatedAt || null
    });
  };

  const closeCandidateDetails = () => {
    if (savingModal) return;
    setSelectedCandidate(null);
    setEditForm(null);
    setModalError('');
  };

  const handleSaveCandidateModal = async (e) => {
    e.preventDefault();
    if (!editForm || !editForm.id) return;
    setModalError('');

    if (!editForm.name.trim() || !editForm.email.trim()) {
      setModalError('Full Name and Email address are required.');
      return;
    }

    const parsedAmount = Number(editForm.amountPaid);
    if (Number.isNaN(parsedAmount) || parsedAmount < 0) {
      setModalError('Enter a valid non-negative Amount Paid.');
      return;
    }

    if (editForm.portalAccessEnabled && !editForm.courseType) {
      setModalError('Please select Type of Course Required before turning Portal Access ON.');
      return;
    }

    if (editForm.portalAccessEnabled && !editForm.paymentVerified) {
      setModalError('Please check Payment Verified before turning Portal Access ON.');
      return;
    }

    setSavingModal(true);
    try {
      const res = await axios.put(`${API_ADMIN}/candidates/${encodeURIComponent(editForm.id)}`, {
        name: editForm.name.trim(),
        email: editForm.email.trim(),
        phone: editForm.phone.trim(),
        address: editForm.address.trim(),
        city: editForm.city.trim(),
        state: editForm.state.trim(),
        pincode: editForm.pincode.trim(),
        ipAddress: editForm.ipAddress.trim(),
        trainingId: editForm.trainingId.trim(),
        course: editForm.course.trim(),
        courseType: editForm.courseType,
        batch: editForm.batch.trim(),
        paymentVerified: Boolean(editForm.paymentVerified),
        amountPaid: parsedAmount,
        portalAccessEnabled: Boolean(editForm.portalAccessEnabled)
      });

      setActionFeedback({
        type: res.data.emailSent === false ? 'warning' : 'success',
        message: res.data.message || `Updated details for ${editForm.name}.`
      });
      await fetchCandidates(false);
      setSelectedCandidate(null);
      setEditForm(null);
    } catch (err) {
      console.error('Failed to update candidate details:', err);
      const serverMsg = err.response?.data?.message;
      setModalError(serverMsg || 'Failed to save student details.');
    } finally {
      setSavingModal(false);
    }
  };

  const renderStatusBadge = (item) => {
    if (item.portalAccessEnabled) {
      return (
        <span className="badge-access-on">
          <ShieldCheck size={13} /> Portal Access ON
        </span>
      );
    }
    if (item.status === 'PENDING_APPROVAL') {
      return (
        <span className="badge-review-pill">
          <Clock size={13} /> Pending Review
        </span>
      );
    }
    if (item.status === 'REJECTED') {
      return (
        <span className="badge-access-off">
          <ShieldOff size={13} /> Rejected
        </span>
      );
    }
    return (
      <span className="badge-access-off">
        <ShieldOff size={13} /> Access OFF
      </span>
    );
  };

  return (
    <div className="portal-screen-container">
      <PortalHeader
        profile={profile}
        onNavigate={onNavigate}
        onLogout={onLogout}
      />

      <div className="portal-main-body">
        <AccountSidebar activeTab="approvals" onNavigate={onNavigate} isAdmin={true} />

        <main className="portal-content-area">
          <div className="vfy-top-header">
            <div className="portal-title-block">
              <h1 className="portal-screen-title">Candidate Approvals & Portal Access</h1>
              <div className="portal-title-underline" />
              <p className="welcome-tagline">
                Review registered candidates from the database, verify and update fee amount paid, and switch portal access ON or OFF.
              </p>
            </div>
            <div className="vfy-header-actions">
              <button
                type="button"
                className="btn-action-approve"
                onClick={() => onNavigate('verifications')}
              >
                <FileCheck2 size={16} /> GST Application Verifications
              </button>
            </div>
          </div>

          {actionFeedback && (
            <div className={`portal-alert alert-${actionFeedback.type} mb-4`}>
              {actionFeedback.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
              <span>{actionFeedback.message}</span>
            </div>
          )}

          {/* Admin Mail Setup & SMTP Status Bar */}
          {mailStatus && (
            <div className={`mail-status-bar ${mailStatus.configured ? 'mail-ready' : 'mail-missing'}`}>
              <div className="mail-status-summary">
                <div className="mail-status-title-row">
                  {mailStatus.configured ? <CheckCircle2 size={17} /> : <AlertCircle size={17} />}
                  <span>
                    {mailStatus.configured
                      ? `SMTP Mail Ready (${mailStatus.username} via ${mailStatus.source})`
                      : 'SMTP Mail Not Configured — Enter Gmail & App Password below to enable acceptance & reset emails.'}
                  </span>
                </div>
                <div className="mail-status-actions">
                  <button
                    type="button"
                    className="btn-mail-inline"
                    onClick={() => setShowMailSetup((prev) => !prev)}
                  >
                    <Mail size={14} />
                    <span>{showMailSetup ? 'Hide Setup' : 'Setup & Test'}</span>
                  </button>
                </div>
              </div>

              {showMailSetup && (
                <div className="mail-setup-details">
                  <ol className="mail-setup-steps">
                    <li>Turn on 2-Step Verification on your sender Google account and create a 16-character <strong>App Password</strong>.</li>
                    <li>Save your Gmail &amp; App Password below (stored in MongoDB, no server restart required), then click <strong>Send Test Email</strong>.</li>
                  </ol>

                  <form onSubmit={handleSaveMailSettings} className="mail-config-grid">
                    <input
                      type="text"
                      placeholder="SMTP Host (smtp.gmail.com)"
                      value={mailForm.host}
                      onChange={(e) => setMailForm({ ...mailForm, host: e.target.value })}
                      className="mail-test-input mail-host-input"
                    />
                    <input
                      type="number"
                      placeholder="Port"
                      value={mailForm.port}
                      onChange={(e) => setMailForm({ ...mailForm, port: e.target.value })}
                      className="mail-test-input mail-port-input"
                    />
                    <input
                      type="email"
                      required
                      placeholder="Sender Gmail (e.g. stepwaytrainings@gmail.com)"
                      value={mailForm.username}
                      onChange={(e) => setMailForm({ ...mailForm, username: e.target.value })}
                      className="mail-test-input"
                    />
                    <input
                      type="password"
                      placeholder={mailStatus.configured ? 'New 16-char App Password (optional)' : '16-char Gmail App Password *'}
                      required={!mailStatus.configured}
                      value={mailForm.password}
                      onChange={(e) => setMailForm({ ...mailForm, password: e.target.value })}
                      className="mail-test-input"
                      autoComplete="new-password"
                    />
                    <button type="submit" className="btn-save-mail-cfg" disabled={savingMail}>
                      <Save size={14} />
                      <span>{savingMail ? 'Saving...' : 'Save Mail Settings'}</span>
                    </button>
                  </form>

                  <form onSubmit={handleSendTestMail} className="mail-test-form">
                    <input
                      type="email"
                      placeholder="Test recipient email"
                      value={testMailTo}
                      onChange={(e) => setTestMailTo(e.target.value)}
                      className="mail-test-input"
                    />
                    <button type="submit" className="btn-send-test-mail" disabled={testingMail}>
                      <Send size={14} />
                      <span>{testingMail ? 'Sending...' : 'Send Test Email'}</span>
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}

          {/* Filter Tabs + Search + Refresh */}
          <div className="admin-controls-bar">
            <div className="admin-filter-tabs">
              <button
                type="button"
                className={`filter-pill-btn ${filterTab === 'ALL' ? 'active' : ''}`}
                onClick={() => setFilterTab('ALL')}
              >
                All ({counts.total})
              </button>
              <button
                type="button"
                className={`filter-pill-btn ${filterTab === 'PENDING' ? 'active' : ''}`}
                onClick={() => setFilterTab('PENDING')}
              >
                Pending ({counts.pending})
              </button>
              <button
                type="button"
                className={`filter-pill-btn ${filterTab === 'ON' ? 'active' : ''}`}
                onClick={() => setFilterTab('ON')}
              >
                Access ON ({counts.accessOn})
              </button>
              <button
                type="button"
                className={`filter-pill-btn ${filterTab === 'OFF' ? 'active' : ''}`}
                onClick={() => setFilterTab('OFF')}
              >
                Access OFF ({counts.accessOff})
              </button>
            </div>

            <div className="admin-search-actions">
              <div className="admin-search-wrap">
                <Search size={15} className="admin-search-icon" />
                <input
                  type="text"
                  placeholder="Search name, email, ID..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="admin-search-input"
                />
              </div>

              <button
                type="button"
                className="btn-refresh-approvals"
                onClick={() => fetchCandidates(true)}
                disabled={loading}
              >
                <RefreshCw size={16} className={loading ? 'spin-icon' : ''} />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          {loading ? (
            <div className="portals-loading">
              <RefreshCw size={24} className="spin-icon" />
              <span>Fetching candidates from MongoDB...</span>
            </div>
          ) : filteredCandidates.length === 0 ? (
            <div className="empty-approvals-card glossy-card">
              <div className="glossy-sheen-overlay" />
              <CheckCircle2 size={48} className="empty-check-icon" />
              <h3>No matching candidates</h3>
              <p>Try switching filter tabs or clearing your search query.</p>
            </div>
          ) : (
            <div className="approvals-cards-grid">
              {filteredCandidates.map((item) => {
                const draft = drafts[item.email] || {
                  paymentVerified: Boolean(item.paymentVerified),
                  amountPaid: String(item.amountPaid ?? 0)
                };
                const isBusy = processingEmail === item.email;
                const isAccessOn = Boolean(item.portalAccessEnabled);

                return (
                  <div key={item.id || item.email} className="approval-student-card glossy-card">
                    <div className="glossy-sheen-overlay" />

                    <div className="approval-card-header">
                      <div className="approval-avatar">
                        {item.name ? item.name.substring(0, 2).toUpperCase() : 'ST'}
                      </div>
                      <div className="approval-header-info">
                        <button
                          type="button"
                          className="student-name-btn"
                          onClick={() => openCandidateDetails(item)}
                          title="Click to view & edit complete student details"
                        >
                          <span>{item.name}</span>
                          <Edit3 size={14} className="student-name-edit-icon" />
                        </button>
                        <span className="student-training-id">{item.trainingId || 'ST-PENDING'}</span>
                      </div>
                      <div className="approval-card-actions-top" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {renderStatusBadge(item)}
                        <button
                          type="button"
                          className="btn-delete-candidate-icon"
                          onClick={() => handleDeleteCandidate(item)}
                          disabled={isBusy}
                          title={`Permanently delete candidate ${item.name}`}
                          style={{
                            background: 'rgba(239, 68, 68, 0.08)',
                            border: '1px solid rgba(239, 68, 68, 0.25)',
                            color: '#dc2626',
                            borderRadius: '8px',
                            padding: '6px 8px',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            transition: 'all 0.15s ease'
                          }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>

                    <div className="approval-meta-grid">
                      <div className="meta-item">
                        <Mail size={15} />
                        <span className="meta-val">{item.email}</span>
                      </div>
                      <div className="meta-item">
                        <Phone size={15} />
                        <span className="meta-val">{item.phone || 'N/A'}</span>
                      </div>
                      <div className="meta-item">
                        <MapPin size={15} />
                        <span className="meta-val">
                          {[item.address, item.city, item.state].filter(Boolean).join(', ')}
                          {item.pincode ? ` - ${item.pincode}` : ''}
                        </span>
                      </div>
                      <div className="meta-item">
                        <GraduationCap size={15} style={{ color: 'var(--green, #7A9A1E)' }} />
                        <span className="meta-val font-bold" style={{ color: 'var(--green, #7A9A1E)' }}>
                          Course Type: {item.courseType || 'Not Assigned (Select below)'}
                        </span>
                      </div>
                      <div className="meta-item">
                        <Globe size={15} />
                        <span className="meta-val mono-font">Authorized IP: {item.ipAddress || 'N/A'}</span>
                      </div>
                    </div>

                    {/* Payment Checker Box, Course Type Assignment & Portal Access ON/OFF Switch */}
                    <div className="candidate-control-panel">
                      <div className="payment-verify-group">
                        <select
                          value={draft.courseType || ''}
                          disabled={isBusy}
                          onChange={(e) =>
                            updateDraft(item.email, { courseType: e.target.value })
                          }
                          className="mail-test-input"
                          style={{ minWidth: '185px', height: '36px' }}
                          aria-label={`Type of course required for ${item.name}`}
                        >
                          <option value="">Select Course Type...</option>
                          <option value="All three courses">All three courses</option>
                          <option value="GST">GST</option>
                          <option value="Income Tax">Income Tax</option>
                          <option value="E-way bill">E-way bill</option>
                        </select>

                        <label className="payment-checkbox-label">
                          <input
                            type="checkbox"
                            className="payment-checkbox-input"
                            checked={Boolean(draft.paymentVerified)}
                            disabled={isBusy}
                            onChange={(e) =>
                              updateDraft(item.email, { paymentVerified: e.target.checked })
                            }
                          />
                          <span>Payment Verified</span>
                        </label>

                        <div className="amount-input-group">
                          <span className="amount-prefix">
                            <IndianRupee size={14} />
                          </span>
                          <input
                            type="number"
                            min="0"
                            step="1"
                            placeholder="Amount paid"
                            value={draft.amountPaid}
                            disabled={isBusy}
                            onChange={(e) =>
                              updateDraft(item.email, { amountPaid: e.target.value })
                            }
                            className="amount-number-input"
                            aria-label={`Amount paid by ${item.name}`}
                          />
                          <button
                            type="button"
                            className="btn-save-payment"
                            onClick={() => handleSavePayment(item.email)}
                            disabled={isBusy}
                          >
                            <Save size={14} />
                            <span>Save</span>
                          </button>
                        </div>
                      </div>

                      <div className="access-switch-group">
                        {isAccessOn && (
                          <button
                            type="button"
                            className="btn-resend-mail"
                            onClick={() => handleResendAcceptanceEmail(item.email)}
                            disabled={isBusy}
                            title={`Resend acceptance email to ${item.email}`}
                          >
                            <Send size={14} />
                            <span>Resend Mail</span>
                          </button>
                        )}

                        {item.status === 'PENDING_APPROVAL' && (
                          <button
                            type="button"
                            className="btn-action-reject"
                            onClick={() => handleReject(item.email)}
                            disabled={isBusy}
                          >
                            <UserX size={15} />
                            <span>Reject</span>
                          </button>
                        )}

                        <div className="portal-switch-box">
                          <span className="switch-caption">Portal Access</span>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={isAccessOn}
                            disabled={isBusy}
                            onClick={() => handleToggleAccess(item)}
                            className={`access-toggle-switch ${isAccessOn ? 'switch-on' : 'switch-off'}`}
                            title={isAccessOn ? 'Turn Portal Access OFF' : 'Turn Portal Access ON'}
                          >
                            <span className="switch-knob" />
                            <span className="switch-state-text">
                              {isBusy ? '...' : isAccessOn ? 'ON' : 'OFF'}
                            </span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {cardWarnings[item.email] && (
                      <div className="card-inline-warning">
                        <AlertCircle size={15} />
                        <span>{cardWarnings[item.email]}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </main>
      </div>

      {/* Complete Student Details & Edit Modal */}
      {selectedCandidate && editForm && (
        <div className="admin-detail-backdrop" onClick={closeCandidateDetails}>
          <div className="admin-detail-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-detail-header">
              <div className="admin-detail-identity">
                <div className="approval-avatar">
                  {editForm.name ? editForm.name.substring(0, 2).toUpperCase() : 'ST'}
                </div>
                <div>
                  <h2 className="admin-detail-title">{editForm.name || 'Student Details'}</h2>
                  <div className="admin-detail-subrow">
                    <span className="student-training-id">{editForm.trainingId || 'ST-PENDING'}</span>
                    {renderStatusBadge({
                      ...selectedCandidate,
                      portalAccessEnabled: editForm.portalAccessEnabled,
                      status: editForm.portalAccessEnabled ? 'APPROVED' : editForm.status
                    })}
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="dialog-close-btn"
                onClick={closeCandidateDetails}
                aria-label="Close student details"
              >
                <X size={18} />
              </button>
            </div>

            {modalError && (
              <div className="card-inline-warning" style={{ marginBottom: '1rem' }}>
                <AlertCircle size={16} />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={handleSaveCandidateModal} className="admin-detail-form">
              <div className="admin-detail-grid">
                <div className="admin-field-item">
                  <label>Full Name *</label>
                  <input
                    type="text"
                    required
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  />
                </div>

                <div className="admin-field-item">
                  <label>Email Address *</label>
                  <input
                    type="email"
                    required
                    value={editForm.email}
                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  />
                </div>

                <div className="admin-field-item">
                  <label>Phone Number</label>
                  <input
                    type="text"
                    value={editForm.phone}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  />
                </div>

                <div className="admin-field-item">
                  <label>Authorized IP Address</label>
                  <input
                    type="text"
                    className="mono-font"
                    value={editForm.ipAddress}
                    onChange={(e) => setEditForm({ ...editForm, ipAddress: e.target.value })}
                  />
                </div>

                <div className="admin-field-item">
                  <label>Training ID</label>
                  <input
                    type="text"
                    value={editForm.trainingId}
                    onChange={(e) => setEditForm({ ...editForm, trainingId: e.target.value })}
                  />
                </div>

                <div className="admin-field-item">
                  <label>Batch</label>
                  <input
                    type="text"
                    value={editForm.batch}
                    onChange={(e) => setEditForm({ ...editForm, batch: e.target.value })}
                  />
                </div>

                <div className="admin-field-item">
                  <label>Course Name</label>
                  <input
                    type="text"
                    value={editForm.course}
                    onChange={(e) => setEditForm({ ...editForm, course: e.target.value })}
                  />
                </div>

                <div className="admin-field-item">
                  <label>Type of Course Required</label>
                  <select
                    value={editForm.courseType}
                    onChange={(e) => setEditForm({ ...editForm, courseType: e.target.value })}
                  >
                    <option value="">-- Select Type of Course Required --</option>
                    <option value="All three courses">All three courses</option>
                    <option value="GST">GST</option>
                    <option value="Income Tax">Income Tax</option>
                    <option value="E-way bill">E-way bill</option>
                  </select>
                </div>

                <div className="admin-field-item admin-field-full">
                  <label>Address</label>
                  <input
                    type="text"
                    value={editForm.address}
                    onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                  />
                </div>

                <div className="admin-field-item">
                  <label>City</label>
                  <input
                    type="text"
                    value={editForm.city}
                    onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
                  />
                </div>

                <div className="admin-field-item">
                  <label>State</label>
                  <input
                    type="text"
                    value={editForm.state}
                    onChange={(e) => setEditForm({ ...editForm, state: e.target.value })}
                  />
                </div>

                <div className="admin-field-item">
                  <label>Pincode</label>
                  <input
                    type="text"
                    value={editForm.pincode}
                    onChange={(e) => setEditForm({ ...editForm, pincode: e.target.value })}
                  />
                </div>

                <div className="admin-field-item">
                  <label>Registered On</label>
                  <input
                    type="text"
                    disabled
                    value={editForm.createdAt ? new Date(editForm.createdAt).toLocaleString() : 'N/A'}
                  />
                </div>
              </div>

              <div className="candidate-control-panel" style={{ marginTop: '1rem' }}>
                <div className="payment-verify-group">
                  <label className="payment-checkbox-label">
                    <input
                      type="checkbox"
                      className="payment-checkbox-input"
                      checked={Boolean(editForm.paymentVerified)}
                      onChange={(e) => setEditForm({ ...editForm, paymentVerified: e.target.checked })}
                    />
                    <span>Payment Verified</span>
                  </label>

                  <div className="amount-input-group">
                    <span className="amount-prefix">
                      <IndianRupee size={14} />
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={editForm.amountPaid}
                      onChange={(e) => setEditForm({ ...editForm, amountPaid: e.target.value })}
                      className="amount-number-input"
                    />
                  </div>
                </div>

                <div className="portal-switch-box">
                  <span className="switch-caption">Portal Access</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={editForm.portalAccessEnabled}
                    onClick={() =>
                      setEditForm({ ...editForm, portalAccessEnabled: !editForm.portalAccessEnabled })
                    }
                    className={`access-toggle-switch ${editForm.portalAccessEnabled ? 'switch-on' : 'switch-off'}`}
                  >
                    <span className="switch-knob" />
                    <span className="switch-state-text">
                      {editForm.portalAccessEnabled ? 'ON' : 'OFF'}
                    </span>
                  </button>
                </div>
              </div>

              <div className="admin-detail-actions" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={() => handleDeleteCandidate(selectedCandidate)}
                  disabled={savingModal || processingEmail === selectedCandidate?.email}
                  style={{
                    background: 'rgba(239, 68, 68, 0.1)',
                    border: '1px solid #ef4444',
                    color: '#dc2626',
                    borderRadius: '8px',
                    padding: '8px 14px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <Trash2 size={16} />
                  <span>Delete Candidate</span>
                </button>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    type="button"
                    className="btn-dialog-secondary"
                    onClick={closeCandidateDetails}
                    disabled={savingModal}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-action-approve"
                    disabled={savingModal}
                  >
                    <Save size={16} />
                    <span>{savingModal ? 'Saving...' : 'Save Student Details'}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
