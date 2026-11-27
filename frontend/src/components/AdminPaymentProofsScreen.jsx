import React, { useState, useEffect, useCallback } from 'react';
import {
  CreditCard,
  Search,
  Filter,
  RefreshCw,
  Clock,
  Calendar,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Eye,
  FileText,
  User,
  Mail,
  Phone,
  GraduationCap,
  X,
  IndianRupee,
  ShieldCheck
} from 'lucide-react';
import axios from 'axios';
import PortalHeader from './PortalHeader';
import AccountSidebar from './AccountSidebar';
import { API_BASE, API_ADMIN } from '../config/api';

export default function AdminPaymentProofsScreen({ profile, onNavigate, onLogout }) {
  const [data, setData] = useState({
    totalUploads: 0,
    pendingCount: 0,
    verifiedCount: 0,
    candidatesCount: 0,
    candidateGroups: []
  });
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [expandedCandidates, setExpandedCandidates] = useState({});
  const [reviewModalProof, setReviewModalProof] = useState(null);
  const [reviewStatus, setReviewStatus] = useState('VERIFIED');
  const [reviewRemark, setReviewRemark] = useState('');
  const [syncUserPayment, setSyncUserPayment] = useState(true);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [actionFeedback, setActionFeedback] = useState(null);
  const [lightboxProof, setLightboxProof] = useState(null);

  const fetchAdminProofs = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter && statusFilter !== 'ALL') {
        params.set('status', statusFilter);
      }
      if (searchTerm.trim()) {
        params.set('search', searchTerm.trim());
      }

      const res = await axios.get(`${API_BASE}/admin/payment-proofs?${params.toString()}`);
      if (res.data?.success) {
        setData(res.data);

        // Auto-expand all candidates who have uploads
        const initialExpanded = {};
        (res.data.candidateGroups || []).forEach((c) => {
          initialExpanded[c.email] = true;
        });
        setExpandedCandidates((prev) => ({ ...initialExpanded, ...prev }));
      }
    } catch (err) {
      console.error('Failed loading admin payment proofs:', err);
      setActionFeedback({
        type: 'error',
        message: 'Failed to load candidate payment proofs from server.'
      });
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, [statusFilter, searchTerm]);

  useEffect(() => {
    fetchAdminProofs(true);
  }, [fetchAdminProofs]);

  const toggleCandidate = (email) => {
    setExpandedCandidates((prev) => ({
      ...prev,
      [email]: !prev[email]
    }));
  };

  const handleOpenReviewModal = (proof, defaultStatus) => {
    setReviewModalProof(proof);
    setReviewStatus(defaultStatus);
    setReviewRemark(proof.adminRemark || '');
    setSyncUserPayment(defaultStatus === 'VERIFIED');
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewModalProof) return;

    setSubmittingReview(true);
    setActionFeedback(null);

    try {
      const payload = {
        status: reviewStatus,
        adminRemark: reviewRemark.trim() || null,
        reviewerEmail: profile?.email || 'Admin',
        syncCandidatePayment: syncUserPayment
      };

      const res = await axios.patch(
        `${API_BASE}/admin/payment-proofs/${reviewModalProof.id}/review`,
        payload
      );

      if (res.data?.success) {
        setActionFeedback({
          type: 'success',
          message: `Payment proof for ${reviewModalProof.candidateName || reviewModalProof.candidateEmail} marked as ${reviewStatus}!`
        });
        setReviewModalProof(null);
        await fetchAdminProofs(false);
      } else {
        throw new Error(res.data?.message || 'Review failed');
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to submit review.';
      setActionFeedback({ type: 'error', message: msg });
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="portal-screen-container">
      <PortalHeader
        profile={profile}
        activeScreen="admin-payments"
        onNavigate={onNavigate}
        onLogout={onLogout}
      />

      <div className="portal-main-body">
        <AccountSidebar
          activeTab="admin-payments"
          onNavigate={onNavigate}
          isAdmin={true}
        />

        <main className="portal-content-area">
          <div className="portal-title-block">
            <h1 className="portal-screen-title">Candidate Payment Proofs</h1>
            <div className="portal-title-underline" />
          </div>

          <p className="sw-page-lead" style={{ marginBottom: '1.25rem' }}>
            Review candidate payment screenshots grouped by candidate. When a candidate uploads multiple screenshots across different dates, all receipts are unified under their profile.
          </p>

          {actionFeedback && (
            <div className={`sw-feedback-banner ${actionFeedback.type === 'error' ? 'is-error' : 'is-success'}`} role="alert">
              {actionFeedback.type === 'error' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
              <span>{actionFeedback.message}</span>
            </div>
          )}

          {/* Metric Stats Cards */}
          <div className="admin-proof-metrics-grid">
            <div className="admin-proof-stat-card">
              <span className="stat-card-label">Total Candidates</span>
              <strong className="stat-card-value">{data.candidatesCount}</strong>
              <span className="stat-card-hint">With uploaded receipts</span>
            </div>

            <div className="admin-proof-stat-card">
              <span className="stat-card-label">Total Screenshots</span>
              <strong className="stat-card-value">{data.totalUploads}</strong>
              <span className="stat-card-hint">Uploaded across all dates</span>
            </div>

            <div className="admin-proof-stat-card is-pending">
              <span className="stat-card-label">Pending Verification</span>
              <strong className="stat-card-value">{data.pendingCount}</strong>
              <span className="stat-card-hint">Require admin action</span>
            </div>

            <div className="admin-proof-stat-card is-verified">
              <span className="stat-card-label">Verified Payments</span>
              <strong className="stat-card-value">{data.verifiedCount}</strong>
              <span className="stat-card-hint">Approved fee receipts</span>
            </div>
          </div>

          {/* Search & Filter Controls */}
          <div className="admin-proof-controls-card glossy-card">
            <div className="admin-proof-tabs">
              {[
                { id: 'ALL', label: 'All Uploads', count: data.totalUploads },
                { id: 'PENDING', label: 'Pending Review', count: data.pendingCount },
                { id: 'VERIFIED', label: 'Verified', count: data.verifiedCount }
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  className={`admin-filter-pill ${statusFilter === tab.id ? 'is-active' : ''}`}
                  onClick={() => setStatusFilter(tab.id)}
                >
                  <span>{tab.label}</span>
                  <span className="pill-badge">{tab.count}</span>
                </button>
              ))}
            </div>

            <div className="admin-proof-search-wrap">
              <Search size={16} className="search-icon" />
              <input
                type="text"
                placeholder="Search candidate name, email, phone, or UTR..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="admin-search-input"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="search-clear-btn"
                  title="Clear search"
                >
                  <X size={14} />
                </button>
              )}
              <button
                type="button"
                onClick={() => fetchAdminProofs(true)}
                className="btn-refresh-icon"
                title="Refresh list"
              >
                <RefreshCw size={15} className={loading ? 'sw-spin' : ''} />
              </button>
            </div>
          </div>

          {/* Grouped Candidate List */}
          {loading ? (
            <div className="sw-loading-state">
              <RefreshCw size={26} className="sw-spin" />
              <span>Loading candidate payment records...</span>
            </div>
          ) : data.candidateGroups.length === 0 ? (
            <div className="account-details-card glossy-card sw-empty-card">
              <CreditCard size={44} className="empty-card-icon" />
              <h3>No payment screenshots found</h3>
              <p>
                {searchTerm || statusFilter !== 'ALL'
                  ? 'No records match your filter criteria. Try clearing the search or switching filters.'
                  : 'No candidate has uploaded a payment screenshot yet.'}
              </p>
            </div>
          ) : (
            <div className="admin-candidate-groups-list">
              {data.candidateGroups.map((group) => {
                const isExpanded = expandedCandidates[group.email] !== false;

                return (
                  <div key={group.email} className="candidate-proof-group-card">
                    {/* Candidate Group Header */}
                    <div
                      className="candidate-group-header"
                      onClick={() => toggleCandidate(group.email)}
                    >
                      <div className="candidate-group-info">
                        <div className="candidate-avatar-badge">
                          {(group.name || group.email).charAt(0).toUpperCase()}
                        </div>

                        <div>
                          <div className="candidate-name-row">
                            <strong className="candidate-group-name">{group.name || 'Unnamed Candidate'}</strong>
                            <span className="proof-count-badge">
                              {group.totalUploads} {group.totalUploads === 1 ? 'Upload' : 'Uploads'}
                            </span>
                            {group.hasPending ? (
                              <span className="proof-status-badge is-amber">
                                <Clock size={12} /> {group.pendingCount} Pending Review
                              </span>
                            ) : (
                              <span className="proof-status-badge is-green">
                                <CheckCircle2 size={12} /> All Verified
                              </span>
                            )}
                          </div>

                          <div className="candidate-meta-row">
                            <span className="candidate-meta-item">
                              <Mail size={12} /> {group.email}
                            </span>
                            {group.phone && (
                              <span className="candidate-meta-item">
                                <Phone size={12} /> {group.phone}
                              </span>
                            )}
                            {group.courseType && (
                              <span className="candidate-meta-item">
                                <GraduationCap size={12} /> {group.courseType}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="candidate-expand-action">
                        <span className="expand-text">
                          {isExpanded ? 'Hide Receipts' : `View ${group.totalUploads} Receipts`}
                        </span>
                        {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                      </div>
                    </div>

                    {/* Expandable Body: Unified Gallery of All Uploads */}
                    {isExpanded && (
                      <div className="candidate-group-body">
                        <div className="proof-items-grid">
                          {group.proofs.map((proof, idx) => {
                            const isImg = proof.mimeType?.startsWith('image/');
                            const fileUrl = `${API_BASE}/payments/proofs/file/${proof.id}`;

                            return (
                              <div key={proof.id} className="proof-receipt-card">
                                <div className="proof-receipt-top">
                                  <span className="proof-seq-badge">Receipt #{group.proofs.length - idx}</span>
                                  {proof.status === 'VERIFIED' && (
                                    <span className="proof-badge is-verified">
                                      <CheckCircle2 size={12} /> Verified
                                    </span>
                                  )}
                                  {proof.status === 'PENDING' && (
                                    <span className="proof-badge is-pending">
                                      <Clock size={12} /> Pending Review
                                    </span>
                                  )}
                                  {proof.status === 'REJECTED' && (
                                    <span className="proof-badge is-rejected">
                                      <AlertCircle size={12} /> Rejected
                                    </span>
                                  )}
                                </div>

                                {/* Thumbnail Container */}
                                <div className="proof-card-preview-wrap">
                                  {isImg ? (
                                    <div
                                      className="proof-card-img-box"
                                      onClick={() => setLightboxProof(proof)}
                                      title="Click to zoom in modal"
                                    >
                                      <img src={fileUrl} alt={proof.originalName} className="proof-card-img" />
                                      <div className="proof-hover-zoom">
                                        <Eye size={16} /> Zoom
                                      </div>
                                    </div>
                                  ) : (
                                    <a
                                      href={fileUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="proof-card-pdf-box"
                                    >
                                      <FileText size={38} className="proof-pdf-icon" />
                                      <span>PDF Document</span>
                                    </a>
                                  )}
                                </div>

                                {/* Receipt Details */}
                                <div className="proof-card-details">
                                  <div className="proof-detail-row">
                                    <span className="detail-label">
                                      <Calendar size={12} /> Paid Date/Time:
                                    </span>
                                    <strong className="detail-value">
                                      {new Date(proof.paymentDate).toLocaleDateString()} {new Date(proof.paymentDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </strong>
                                  </div>

                                  <div className="proof-detail-row">
                                    <span className="detail-label">
                                      <Clock size={12} /> Server Uploaded:
                                    </span>
                                    <span className="detail-value">
                                      {new Date(proof.createdAt).toLocaleDateString()} {new Date(proof.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                  </div>

                                  <div className="proof-detail-row">
                                    <span className="detail-label">Amount:</span>
                                    <strong className="detail-value text-green">
                                      {proof.amount ? `₹${proof.amount.toLocaleString('en-IN')}` : 'Not specified'}
                                    </strong>
                                  </div>

                                  {proof.transactionRef && (
                                    <div className="proof-detail-row">
                                      <span className="detail-label">UTR/Ref:</span>
                                      <span className="detail-value font-mono">{proof.transactionRef}</span>
                                    </div>
                                  )}

                                  {proof.note && (
                                    <div className="proof-card-note">
                                      <span className="note-title">Candidate Note:</span>
                                      <p>{proof.note}</p>
                                    </div>
                                  )}

                                  {proof.adminRemark && (
                                    <div className="proof-card-remark">
                                      <span className="remark-title">Admin Remark:</span>
                                      <p>“{proof.adminRemark}”</p>
                                    </div>
                                  )}
                                </div>

                                {/* Review Action Buttons */}
                                <div className="proof-card-actions">
                                  <a
                                    href={fileUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="proof-action-btn btn-view"
                                    title="Open raw file in new tab"
                                  >
                                    <ExternalLink size={13} />
                                  </a>

                                  <button
                                    type="button"
                                    className="proof-action-btn btn-verify"
                                    onClick={() => handleOpenReviewModal(proof, 'VERIFIED')}
                                  >
                                    <CheckCircle2 size={13} /> Verify
                                  </button>

                                  <button
                                    type="button"
                                    className="proof-action-btn btn-reject"
                                    onClick={() => handleOpenReviewModal(proof, 'REJECTED')}
                                  >
                                    <X size={13} /> Reject
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </main>
      </div>

      {/* Review Modal */}
      {reviewModalProof && (
        <div className="proof-lightbox-modal" onClick={() => setReviewModalProof(null)}>
          <div className="proof-review-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="proof-lightbox-header">
              <strong style={{ fontSize: '1.1rem' }}>
                Review Payment Proof — {reviewModalProof.candidateName || reviewModalProof.candidateEmail}
              </strong>
              <button
                type="button"
                onClick={() => setReviewModalProof(null)}
                className="proof-lightbox-close"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleReviewSubmit} style={{ padding: '1.25rem' }}>
              <div style={{ marginBottom: '1rem' }}>
                <label className="proof-form-label" style={{ marginBottom: '0.4rem' }}>
                  Verification Decision:
                </label>
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setReviewStatus('VERIFIED');
                      setSyncUserPayment(true);
                    }}
                    className={`proof-decision-btn ${reviewStatus === 'VERIFIED' ? 'is-verified-active' : ''}`}
                  >
                    <CheckCircle2 size={16} /> Mark as Verified
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setReviewStatus('REJECTED');
                      setSyncUserPayment(false);
                    }}
                    className={`proof-decision-btn ${reviewStatus === 'REJECTED' ? 'is-rejected-active' : ''}`}
                  >
                    <AlertCircle size={16} /> Reject Screenshot
                  </button>
                </div>
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label className="proof-form-label" style={{ marginBottom: '0.4rem' }}>
                  Admin Remark / Note to Candidate:
                </label>
                <textarea
                  rows={3}
                  placeholder="e.g. Verified with bank statement credit of ₹5,000 on 27 Nov"
                  value={reviewRemark}
                  onChange={(e) => setReviewRemark(e.target.value)}
                  className="proof-form-input"
                  style={{ width: '100%', resize: 'vertical' }}
                />
              </div>

              {reviewStatus === 'VERIFIED' && (
                <div className="proof-checkbox-wrap">
                  <input
                    type="checkbox"
                    id="sync-payment-chk"
                    checked={syncUserPayment}
                    onChange={(e) => setSyncUserPayment(e.target.checked)}
                  />
                  <label htmlFor="sync-payment-chk">
                    <strong>Sync Student Portal Account:</strong> Mark student's Payment as Verified and record {reviewModalProof.amount ? `₹${reviewModalProof.amount}` : 'paid fee'} in their profile.
                  </label>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.25rem' }}>
                <button
                  type="button"
                  onClick={() => setReviewModalProof(null)}
                  className="btn-edit-profile"
                  style={{ background: '#f3f4f6', color: '#374151', border: '1px solid #d1d5db' }}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submittingReview}
                  className="btn-edit-profile"
                  style={{ background: reviewStatus === 'VERIFIED' ? '#1b3a2b' : '#b91c1c' }}
                >
                  {submittingReview ? (
                    <>
                      <RefreshCw size={14} className="sw-spin" /> Submitting...
                    </>
                  ) : (
                    `Save as ${reviewStatus}`
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Fullscreen Lightbox Modal */}
      {lightboxProof && (
        <div className="proof-lightbox-modal" onClick={() => setLightboxProof(null)}>
          <div className="proof-lightbox-content" onClick={(e) => e.stopPropagation()}>
            <div className="proof-lightbox-header">
              <div className="proof-lightbox-meta">
                <strong>{lightboxProof.candidateName || lightboxProof.candidateEmail} — {lightboxProof.originalName}</strong>
                <span>
                  Paid: {new Date(lightboxProof.paymentDate).toLocaleString()} • Uploaded: {new Date(lightboxProof.createdAt).toLocaleString()}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <a
                  href={`${API_BASE}/payments/proofs/file/${lightboxProof.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-edit-profile"
                  style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                >
                  <ExternalLink size={13} /> Open Original
                </a>
                <button
                  type="button"
                  onClick={() => setLightboxProof(null)}
                  className="proof-lightbox-close"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="proof-lightbox-body">
              <img
                src={`${API_BASE}/payments/proofs/file/${lightboxProof.id}`}
                alt={lightboxProof.originalName}
                className="proof-lightbox-image"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
