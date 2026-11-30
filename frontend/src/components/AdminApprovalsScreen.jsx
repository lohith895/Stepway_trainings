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
  FileCheck2,
  CreditCard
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
  const [batchTypeFilter, setBatchTypeFilter] = useState('ALL'); // 'ALL' | 'Online' | 'Offline'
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
    if (batchTypeFilter !== 'ALL' && (item.batchType || 'Online').toLowerCase() !== batchTypeFilter.toLowerCase()) {
      return false;
    }

    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      (item.name || '').toLowerCase().includes(q) ||
      (item.email || '').toLowerCase().includes(q) ||
      (item.phone || '').toLowerCase().includes(q) ||
      (item.trainingId || '').toLowerCase().includes(q) ||
      (item.applicationNumber || '').toLowerCase().includes(q)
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
      parentName: item.parentName || '',
      parentPhone: item.parentPhone || '',
      dob: item.dob || '',
      nationality: item.nationality || 'Indian',
      qualification: item.qualification || '',
      gender: item.gender || 'Male',
      aadhaarNo: item.aadhaarNo || '',
      maritalStatus: item.maritalStatus || 'Single',
      timeSlot: item.timeSlot || '',
      formNo: item.formNo || 'STEP-2.0',
      registrationDate: item.registrationDate || '',
      studentSignature: item.studentSignature || '',
      termsAccepted: Boolean(item.termsAccepted),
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
      setModalError('Payment must be verified before turning Portal Access ON.');
      return;
    }

    setSavingModal(true);
    try {
      const res = await axios.put(`${API_ADMIN}/candidates/${encodeURIComponent(editForm.id)}`, {
        name: editForm.name.trim(),
        email: editForm.email.trim(),
        phone: editForm.phone.trim(),
        parentName: editForm.parentName?.trim() || '',
        parentPhone: editForm.parentPhone?.trim() || '',
        dob: editForm.dob?.trim() || '',
        nationality: editForm.nationality?.trim() || 'Indian',
        qualification: editForm.qualification?.trim() || '',
        gender: editForm.gender || 'Male',
        aadhaarNo: editForm.aadhaarNo?.trim() || '',
        maritalStatus: editForm.maritalStatus || 'Single',
        timeSlot: editForm.timeSlot || '',
        formNo: editForm.formNo || 'STEP-2.0',
        registrationDate: editForm.registrationDate || '',
        studentSignature: editForm.studentSignature?.trim() || '',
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
              <span style={{ width: '1px', height: '22px', background: '#e2e8f0', margin: '0 4px' }} />
              <button
                type="button"
                className={`filter-pill-btn ${batchTypeFilter === 'ALL' ? 'active' : ''}`}
                onClick={() => setBatchTypeFilter('ALL')}
              >
                All Batches
              </button>
              <button
                type="button"
                className={`filter-pill-btn ${batchTypeFilter === 'Online' ? 'active' : ''}`}
                onClick={() => setBatchTypeFilter('Online')}
              >
                Online
              </button>
              <button
                type="button"
                className={`filter-pill-btn ${batchTypeFilter === 'Offline' ? 'active' : ''}`}
                onClick={() => setBatchTypeFilter('Offline')}
              >
                Offline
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
                        {item.applicationNumber && (
                          <span className="student-training-id" style={{ background: '#ecfdf5', color: '#065f46', borderColor: '#a7f3d0' }}>
                            App: {item.applicationNumber}
                          </span>
                        )}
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

                    <div className="approval-meta-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))' }}>
                      <div className="meta-item">
                        <FileCheck2 size={15} style={{ color: 'var(--green, #7A9A1E)' }} />
                        <span className="meta-val font-bold">Form: {item.formNo || 'STEP-2.0'}</span>
                        {item.registrationDate && <span style={{ fontSize: '0.8rem', color: '#64748b' }}>({item.registrationDate})</span>}
                      </div>
                      <div className="meta-item">
                        <Mail size={15} />
                        <span className="meta-val">{item.email}</span>
                      </div>
                      <div className="meta-item">
                        <Phone size={15} />
                        <span className="meta-val">{item.phone || 'N/A'}</span>
                      </div>
                      {item.parentName && (
                        <div className="meta-item">
                          <UserX size={15} />
                          <span className="meta-val">Parent: {item.parentName} {item.parentPhone ? `(${item.parentPhone})` : ''}</span>
                        </div>
                      )}
                      {(item.dob || item.gender || item.aadhaarNo) && (
                        <div className="meta-item">
                          <CreditCard size={15} />
                          <span className="meta-val">
                            {[item.gender, item.dob, item.aadhaarNo ? `Aadhaar: ${item.aadhaarNo}` : ''].filter(Boolean).join(' • ')}
                          </span>
                        </div>
                      )}
                      {(item.qualification || item.timeSlot) && (
                        <div className="meta-item">
                          <Clock size={15} />
                          <span className="meta-val">
                            {[item.qualification, item.timeSlot].filter(Boolean).join(' • ')}
                          </span>
                        </div>
                      )}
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
                          Course Type: {item.courseType || 'Not Assigned (Select below)'} • Batch: {item.batchType || 'Online'}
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

                        <label className="payment-checkbox-label" title="Verifying payment allows the student to login to their account">
                          <input
                            type="checkbox"
                            className="payment-checkbox-input"
                            checked={Boolean(draft.paymentVerified)}
                            disabled={isBusy}
                            onChange={(e) =>
                              updateDraft(item.email, { paymentVerified: e.target.checked })
                            }
                          />
                          <span style={{ fontWeight: 600 }}>Payment Verified</span>
                          {Boolean(draft.paymentVerified) && (
                            <span style={{ fontSize: '0.72rem', background: '#dcfce7', color: '#15803d', padding: '1px 6px', borderRadius: '4px', fontWeight: 700 }}>
                              Login Allowed
                            </span>
                          )}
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
                            <span>Save Payment</span>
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
                            disabled={isBusy || !Boolean(draft.paymentVerified)}
                            onClick={() => handleToggleAccess(item)}
                            className={`access-toggle-switch ${isAccessOn ? 'switch-on' : 'switch-off'}`}
                            title={!Boolean(draft.paymentVerified) ? 'Verify payment first to enable portal access' : isAccessOn ? 'Turn Portal Access OFF' : 'Turn Portal Access ON'}
                            style={{
                              opacity: !Boolean(draft.paymentVerified) ? 0.45 : 1,
                              cursor: !Boolean(draft.paymentVerified) ? 'not-allowed' : 'pointer'
                            }}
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
              {/* Admission Form Header Meta */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '0.75rem',
                padding: '0.75rem 1rem',
                background: 'rgba(122, 154, 30, 0.08)',
                border: '1px solid rgba(122, 154, 30, 0.25)',
                borderRadius: '8px',
                marginBottom: '1.25rem'
              }}>
                <div>
                  <span style={{ fontSize: '0.75rem', color: '#64748b', display: 'block', fontWeight: 600 }}>FORM NUMBER</span>
                  <input
                    type="text"
                    value={editForm.formNo || 'STEP-2.0'}
                    onChange={(e) => setEditForm({ ...editForm, formNo: e.target.value })}
                    style={{ fontWeight: 700, color: 'var(--green, #7A9A1E)', background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '4px', padding: '2px 8px', fontSize: '0.85rem' }}
                  />
                </div>
                <div>
                  <span style={{ fontSize: '0.75rem', color: '#64748b', display: 'block', fontWeight: 600 }}>DATE OF REGISTRATION</span>
                  <input
                    type="text"
                    value={editForm.registrationDate || ''}
                    onChange={(e) => setEditForm({ ...editForm, registrationDate: e.target.value })}
                    placeholder="DD/MM/YYYY"
                    style={{ fontWeight: 600, color: '#0f172a', background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '4px', padding: '2px 8px', fontSize: '0.85rem' }}
                  />
                </div>
                <div>
                  <span style={{ fontSize: '0.75rem', color: '#64748b', display: 'block', fontWeight: 600 }}>TRAINING ID</span>
                  <input
                    type="text"
                    value={editForm.trainingId}
                    onChange={(e) => setEditForm({ ...editForm, trainingId: e.target.value })}
                    style={{ fontWeight: 600, color: '#0f172a', background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '4px', padding: '2px 8px', fontSize: '0.85rem' }}
                  />
                </div>
                <div>
                  <span style={{ fontSize: '0.75rem', color: '#64748b', display: 'block', fontWeight: 600 }}>REGISTERED TIMESTAMP</span>
                  <span style={{ fontSize: '0.85rem', color: '#334155', fontWeight: 600 }}>
                    {editForm.createdAt ? new Date(editForm.createdAt).toLocaleString() : 'N/A'}
                  </span>
                </div>
              </div>

              {/* SECTION: PERSONAL INFORMATION */}
              <div style={{ marginBottom: '1.25rem' }}>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.04em', borderBottom: '1.5px solid #e2e8f0', paddingBottom: '4px', marginBottom: '0.75rem' }}>
                  Personal Information
                </h4>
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
                    <label>Date of Birth</label>
                    <input
                      type="text"
                      value={editForm.dob || ''}
                      placeholder="YYYY-MM-DD or DD/MM/YYYY"
                      onChange={(e) => setEditForm({ ...editForm, dob: e.target.value })}
                    />
                  </div>

                  <div className="admin-field-item">
                    <label>Gender</label>
                    <select
                      value={editForm.gender || 'Male'}
                      onChange={(e) => setEditForm({ ...editForm, gender: e.target.value })}
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                    </select>
                  </div>

                  <div className="admin-field-item">
                    <label>Nationality</label>
                    <input
                      type="text"
                      value={editForm.nationality || 'Indian'}
                      onChange={(e) => setEditForm({ ...editForm, nationality: e.target.value })}
                    />
                  </div>

                  <div className="admin-field-item">
                    <label>Adhaar No</label>
                    <input
                      type="text"
                      value={editForm.aadhaarNo || ''}
                      maxLength={12}
                      placeholder="12 digit Aadhaar"
                      onChange={(e) => setEditForm({ ...editForm, aadhaarNo: e.target.value })}
                    />
                  </div>

                  <div className="admin-field-item">
                    <label>Marital Status</label>
                    <select
                      value={editForm.maritalStatus || 'Single'}
                      onChange={(e) => setEditForm({ ...editForm, maritalStatus: e.target.value })}
                    >
                      <option value="Single">Single</option>
                      <option value="Married">Married</option>
                    </select>
                  </div>

                  <div className="admin-field-item">
                    <label>Qualification</label>
                    <input
                      type="text"
                      value={editForm.qualification || ''}
                      placeholder="e.g. B.Com, M.Com, MBA"
                      onChange={(e) => setEditForm({ ...editForm, qualification: e.target.value })}
                    />
                  </div>

                  <div className="admin-field-item">
                    <label>Time Slot</label>
                    <input
                      type="text"
                      value={editForm.timeSlot || ''}
                      placeholder="e.g. 09:00 AM – 10:00 AM"
                      onChange={(e) => setEditForm({ ...editForm, timeSlot: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              {/* SECTION: CONTACT & PARENT DETAILS */}
              <div style={{ marginBottom: '1.25rem' }}>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.04em', borderBottom: '1.5px solid #e2e8f0', paddingBottom: '4px', marginBottom: '0.75rem' }}>
                  Contact & Parent Information
                </h4>
                <div className="admin-detail-grid">
                  <div className="admin-field-item">
                    <label>Student Mobile Number *</label>
                    <input
                      type="text"
                      required
                      value={editForm.phone}
                      onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                    />
                  </div>

                  <div className="admin-field-item">
                    <label>Student Email Address *</label>
                    <input
                      type="email"
                      required
                      value={editForm.email}
                      onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                    />
                  </div>

                  <div className="admin-field-item">
                    <label>Parent Name</label>
                    <input
                      type="text"
                      value={editForm.parentName || ''}
                      onChange={(e) => setEditForm({ ...editForm, parentName: e.target.value })}
                    />
                  </div>

                  <div className="admin-field-item">
                    <label>Parent Mobile Number</label>
                    <input
                      type="text"
                      value={editForm.parentPhone || ''}
                      onChange={(e) => setEditForm({ ...editForm, parentPhone: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              {/* SECTION: RESIDENTIAL ADDRESS */}
              <div style={{ marginBottom: '1.25rem' }}>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.04em', borderBottom: '1.5px solid #e2e8f0', paddingBottom: '4px', marginBottom: '0.75rem' }}>
                  Address
                </h4>
                <div className="admin-detail-grid">
                  <div className="admin-field-item admin-field-full">
                    <label>Present Address</label>
                    <input
                      type="text"
                      value={editForm.address}
                      onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                    />
                  </div>

                  <div className="admin-field-item">
                    <label>City / District</label>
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
                    <label>Postal Pin Code</label>
                    <input
                      type="text"
                      value={editForm.pincode}
                      onChange={(e) => setEditForm({ ...editForm, pincode: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              {/* SECTION: COURSE ASSIGNMENT & SYSTEM */}
              <div style={{ marginBottom: '1.25rem' }}>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.04em', borderBottom: '1.5px solid #e2e8f0', paddingBottom: '4px', marginBottom: '0.75rem' }}>
                  Course Assignment & IP Security
                </h4>
                <div className="admin-detail-grid">
                  <div className="admin-field-item">
                    <label>Type of Course Required *</label>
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

                  <div className="admin-field-item">
                    <label>Course Name</label>
                    <input
                      type="text"
                      value={editForm.course}
                      onChange={(e) => setEditForm({ ...editForm, course: e.target.value })}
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
                    <label>Authorized IP Address</label>
                    <input
                      type="text"
                      className="mono-font"
                      value={editForm.ipAddress}
                      onChange={(e) => setEditForm({ ...editForm, ipAddress: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              {/* SECTION: STUDENT SIGNATURE & DECLARATION */}
              <div style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '1rem',
                padding: '0.85rem 1rem',
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                marginBottom: '1.25rem'
              }}>
                <div>
                  <span style={{ fontSize: '0.75rem', color: '#64748b', display: 'block', fontWeight: 600 }}>STUDENT DIGITAL SIGNATURE</span>
                  <span style={{
                    fontFamily: '"Caveat", "Brush Script MT", cursive, sans-serif',
                    fontSize: '1.25rem',
                    fontWeight: 700,
                    color: '#0f172a'
                  }}>
                    {editForm.studentSignature || editForm.name || 'N/A'}
                  </span>
                </div>
                <div>
                  <span style={{ fontSize: '0.75rem', color: '#64748b', display: 'block', fontWeight: 600 }}>TERMS & CONDITIONS</span>
                  <span style={{
                    fontSize: '0.85rem',
                    fontWeight: 700,
                    color: editForm.termsAccepted ? '#15803d' : '#b45309',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}>
                    {editForm.termsAccepted ? '✓ Declared & Accepted' : 'Pending'}
                  </span>
                </div>
              </div>

              {/* TWO ADMIN CONTROLS: 1. Payment Verification (enables login) | 2. Portal Access (enables simulation portals) */}
              <div className="candidate-control-panel" style={{ marginTop: '0.5rem', marginBottom: '1.25rem' }}>
                {/* Control 1: Payment Verification */}
                <div className="payment-verify-group">
                  <label className="payment-checkbox-label" title="Ticking Payment Verified allows the student to log in to their account">
                    <input
                      type="checkbox"
                      className="payment-checkbox-input"
                      checked={Boolean(editForm.paymentVerified)}
                      onChange={(e) => {
                        const verified = e.target.checked;
                        setEditForm({
                          ...editForm,
                          paymentVerified: verified,
                          portalAccessEnabled: verified ? editForm.portalAccessEnabled : false
                        });
                      }}
                    />
                    <span style={{ fontWeight: 600 }}>Payment Verified</span>
                    {Boolean(editForm.paymentVerified) && (
                      <span style={{ fontSize: '0.72rem', background: '#dcfce7', color: '#15803d', padding: '1px 6px', borderRadius: '4px', fontWeight: 700 }}>
                        Login Allowed
                      </span>
                    )}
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
                      placeholder="Amount paid"
                    />
                  </div>
                </div>

                {/* Control 2: Portal Access (Disabled until Payment Verified) */}
                <div className="portal-switch-box">
                  <span className="switch-caption">Portal Access</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={editForm.portalAccessEnabled}
                    disabled={!Boolean(editForm.paymentVerified)}
                    onClick={() => {
                      if (!editForm.paymentVerified) return;
                      setEditForm({ ...editForm, portalAccessEnabled: !editForm.portalAccessEnabled });
                    }}
                    className={`access-toggle-switch ${editForm.portalAccessEnabled ? 'switch-on' : 'switch-off'}`}
                    style={{
                      opacity: !Boolean(editForm.paymentVerified) ? 0.45 : 1,
                      cursor: !Boolean(editForm.paymentVerified) ? 'not-allowed' : 'pointer'
                    }}
                    title={!Boolean(editForm.paymentVerified) ? 'Verify payment first to enable portal access' : editForm.portalAccessEnabled ? 'Turn Portal Access OFF' : 'Turn Portal Access ON'}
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
