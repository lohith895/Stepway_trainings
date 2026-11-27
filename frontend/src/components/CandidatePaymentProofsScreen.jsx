import React, { useState, useEffect, useCallback } from 'react';
import {
  UploadCloud,
  Clock,
  Calendar,
  CheckCircle2,
  AlertCircle,
  FileText,
  ExternalLink,
  RefreshCw,
  Eye,
  X,
  CreditCard
} from 'lucide-react';
import axios from 'axios';
import PortalHeader from './PortalHeader';
import AccountSidebar from './AccountSidebar';
import { API_BASE } from '../config/api';

export default function CandidatePaymentProofsScreen({ profile, onNavigate, onLogout }) {
  const [proofs, setProofs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [paymentDate, setPaymentDate] = useState(() => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
  });
  const [amount, setAmount] = useState('');
  const [transactionRef, setTransactionRef] = useState('');
  const [note, setNote] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [lightboxProof, setLightboxProof] = useState(null);

  const candidateEmail = profile?.email || '';

  const fetchProofs = useCallback(async (showSpinner = false) => {
    if (!candidateEmail) return;
    if (showSpinner) setLoading(true);
    try {
      const res = await axios.get(`${API_BASE}/payments/proofs/my?email=${encodeURIComponent(candidateEmail)}`);
      if (res.data?.success) {
        setProofs(res.data.proofs || []);
      }
    } catch (err) {
      console.error('Failed loading payment proofs:', err);
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, [candidateEmail]);

  useEffect(() => {
    fetchProofs(true);
  }, [fetchProofs]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      setSelectedFile(null);
      setFilePreview(null);
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setFeedback({ type: 'error', message: 'File exceeds 5MB limit. Please upload a smaller file.' });
      return;
    }

    setSelectedFile(file);
    setFeedback(null);

    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => setFilePreview(reader.result);
      reader.readAsDataURL(file);
    } else {
      setFilePreview(null);
    }
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setFeedback({ type: 'error', message: 'Please select a payment screenshot or receipt file.' });
      return;
    }
    if (!paymentDate) {
      setFeedback({ type: 'error', message: 'Please select the date and time when you made the payment.' });
      return;
    }
    if (!candidateEmail) {
      setFeedback({ type: 'error', message: 'Candidate session email is missing. Please re-login.' });
      return;
    }

    setUploading(true);
    setFeedback(null);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('paymentDate', paymentDate);
      formData.append('email', candidateEmail);
      if (amount) formData.append('amount', amount);
      if (transactionRef.trim()) formData.append('transactionRef', transactionRef.trim());
      if (note.trim()) formData.append('note', note.trim());

      const res = await axios.post(`${API_BASE}/payments/proofs`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (res.data?.success) {
        setFeedback({
          type: 'success',
          message: 'Payment screenshot uploaded successfully! You can upload multiple times whenever you make installments.'
        });
        setSelectedFile(null);
        setFilePreview(null);
        setAmount('');
        setTransactionRef('');
        setNote('');
        await fetchProofs(false);
      } else {
        throw new Error(res.data?.message || 'Upload failed');
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to upload screenshot. Please try again.';
      setFeedback({ type: 'error', message: msg });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="portal-screen-container">
      <PortalHeader
        profile={profile}
        activeScreen="payments"
        onNavigate={onNavigate}
        onLogout={onLogout}
      />

      <div className="portal-main-body">
        <AccountSidebar
          activeTab="payments"
          onNavigate={onNavigate}
          isAdmin={profile?.role === 'ADMIN'}
        />

        <main className="portal-content-area">
          <div className="portal-title-block">
            <h1 className="portal-screen-title">Payment Screenshot &amp; Fee Receipts</h1>
            <div className="portal-title-underline" />
          </div>

          <p className="sw-page-lead" style={{ marginBottom: '1.25rem' }}>
            Upload your payment confirmation or bank transfer receipt. Multiple uploads are supported anytime you pay an installment.
          </p>

          {/* Info Banner */}
          <div className="payment-proof-info-banner">
            <CreditCard size={20} className="info-banner-icon" />
            <div className="info-banner-text">
              <strong>Multi-Upload Supported:</strong> If you pay fees in installments or multiple transfers, you can upload screenshots anytime. Each upload accurately records the <strong>date &amp; time you paid</strong>, and the system records the <strong>server upload timestamp</strong>.
            </div>
          </div>

          {feedback && (
            <div className={`sw-feedback-banner ${feedback.type === 'error' ? 'is-error' : 'is-success'}`} role="alert">
              {feedback.type === 'error' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
              <span>{feedback.message}</span>
            </div>
          )}

          {/* Upload Form Card */}
          <div className="account-details-card glossy-card" style={{ marginBottom: '2rem' }}>
            <div className="glossy-sheen-overlay" />
            <h2 className="welcome-greeting" style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>
              Upload New Payment Screenshot
            </h2>

            <form onSubmit={handleUploadSubmit} className="proof-upload-form">
              <div className="proof-form-grid">
                {/* Payment Date & Time */}
                <div className="proof-form-group">
                  <label className="proof-form-label">
                    <Calendar size={14} /> Date &amp; Time Payment Made *
                  </label>
                  <input
                    type="datetime-local"
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    required
                    className="proof-form-input"
                  />
                  <span className="proof-form-hint">Enter the exact date and time shown on your payment receipt</span>
                </div>

                {/* Amount Paid */}
                <div className="proof-form-group">
                  <label className="proof-form-label">Amount Paid (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="e.g. 5000"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="proof-form-input"
                  />
                  <span className="proof-form-hint">Optional: Enter the fee installment amount</span>
                </div>

                {/* Transaction Ref / UTR */}
                <div className="proof-form-group">
                  <label className="proof-form-label">Transaction / UTR Reference ID</label>
                  <input
                    type="text"
                    maxLength={100}
                    placeholder="e.g. UTR123456789012"
                    value={transactionRef}
                    onChange={(e) => setTransactionRef(e.target.value)}
                    className="proof-form-input font-mono"
                  />
                  <span className="proof-form-hint">UPI reference, UTR, or bank transaction reference</span>
                </div>

                {/* Candidate Note */}
                <div className="proof-form-group">
                  <label className="proof-form-label">Remarks / Note (Optional)</label>
                  <input
                    type="text"
                    maxLength={500}
                    placeholder="e.g. 1st installment for GST + Tally course"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="proof-form-input"
                  />
                  <span className="proof-form-hint">Any note for the administration team</span>
                </div>
              </div>

              {/* File Dropzone */}
              <div className="proof-file-dropzone">
                <input
                  type="file"
                  id="proof-file-input"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={handleFileChange}
                  className="proof-file-hidden"
                />
                <label htmlFor="proof-file-input" className="proof-file-label">
                  {selectedFile ? (
                    <div className="proof-file-selected-view">
                      {filePreview ? (
                        <img src={filePreview} alt="Preview" className="proof-thumbnail-preview" />
                      ) : (
                        <FileText size={42} className="proof-pdf-icon" />
                      )}
                      <div>
                        <strong className="proof-selected-name">{selectedFile.name}</strong>
                        <div className="proof-selected-size">
                          {(selectedFile.size / 1024).toFixed(1)} KB • Click to change file
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="proof-dropzone-prompt">
                      <UploadCloud size={40} className="proof-cloud-icon" />
                      <strong>Click to browse or drop your payment screenshot here</strong>
                      <span>Supports JPEG, PNG, WEBP, or PDF (Max 5 MB)</span>
                    </div>
                  )}
                </label>
              </div>

              <div style={{ marginTop: '1.25rem', display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="submit"
                  disabled={uploading || !selectedFile}
                  className="btn-edit-profile"
                  style={{ padding: '0.65rem 1.5rem', opacity: uploading || !selectedFile ? 0.6 : 1 }}
                >
                  {uploading ? (
                    <>
                      <RefreshCw size={15} className="sw-spin" /> Uploading Screenshot...
                    </>
                  ) : (
                    <>
                      <UploadCloud size={16} /> Submit Payment Screenshot
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Uploaded History Section */}
          <div className="portal-title-block" style={{ marginTop: '2.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h2 className="portal-screen-title" style={{ fontSize: '1.35rem' }}>
                Uploaded Receipts History ({proofs.length})
              </h2>
              <button
                type="button"
                onClick={() => fetchProofs(true)}
                className="btn-link-action"
                style={{ fontSize: '0.85rem' }}
                title="Refresh receipts list"
              >
                <RefreshCw size={14} className={loading ? 'sw-spin' : ''} /> Refresh
              </button>
            </div>
            <div className="portal-title-underline" />
          </div>

          {loading ? (
            <div className="sw-loading-state">
              <RefreshCw size={24} className="sw-spin" />
              <span>Loading payment history...</span>
            </div>
          ) : proofs.length === 0 ? (
            <div className="account-details-card glossy-card sw-empty-card">
              <UploadCloud size={44} className="empty-card-icon" />
              <h3>No payment screenshots uploaded yet</h3>
              <p>When you transfer course fees, take a screenshot of your payment confirmation and upload it using the form above.</p>
            </div>
          ) : (
            <div className="proof-history-table-wrap">
              <table className="proof-history-table">
                <thead>
                  <tr>
                    <th>Receipt File</th>
                    <th>Payment Date &amp; Time (Entered)</th>
                    <th>Upload Timestamp (Server)</th>
                    <th>Amount &amp; UTR</th>
                    <th>Verification Status</th>
                    <th>Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {proofs.map((proof) => {
                    const isImg = proof.mimeType?.startsWith('image/');
                    const fileUrl = `${API_BASE}/payments/proofs/file/${proof.id}`;

                    return (
                      <tr key={proof.id}>
                        <td>
                          <div className="proof-file-cell">
                            {isImg ? (
                              <button
                                type="button"
                                className="proof-thumb-btn"
                                onClick={() => setLightboxProof(proof)}
                                title="Click to view full screenshot"
                              >
                                <img src={fileUrl} alt={proof.originalName} className="proof-table-thumb" />
                                <span className="proof-thumb-overlay"><Eye size={12} /></span>
                              </button>
                            ) : (
                              <a
                                href={fileUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="proof-pdf-btn"
                                title="Open PDF receipt"
                              >
                                <FileText size={20} />
                              </a>
                            )}
                            <div>
                              <a
                                href={fileUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="proof-filename-link"
                              >
                                {proof.originalName}
                                <ExternalLink size={11} />
                              </a>
                              <div className="proof-filesize-text">
                                {(proof.sizeBytes / 1024).toFixed(0)} KB • {proof.mimeType}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td>
                          <div className="proof-dt-item">
                            <Calendar size={13} />
                            <span>{new Date(proof.paymentDate).toLocaleDateString()}</span>
                          </div>
                          <div className="proof-dt-sub">
                            <Clock size={12} />
                            <span>{new Date(proof.paymentDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                        </td>

                        <td>
                          <div className="proof-dt-item">
                            <Calendar size={13} />
                            <span>{new Date(proof.createdAt).toLocaleDateString()}</span>
                          </div>
                          <div className="proof-dt-sub">
                            <Clock size={12} />
                            <span>{new Date(proof.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                        </td>

                        <td>
                          {proof.amount ? (
                            <div className="proof-amount-text">₹{proof.amount.toLocaleString('en-IN')}</div>
                          ) : (
                            <span className="proof-dash">—</span>
                          )}
                          {proof.transactionRef && (
                            <div className="proof-utr-text">UTR: {proof.transactionRef}</div>
                          )}
                        </td>

                        <td>
                          {proof.status === 'VERIFIED' && (
                            <span className="proof-badge is-verified">
                              <CheckCircle2 size={13} /> Verified
                            </span>
                          )}
                          {proof.status === 'PENDING' && (
                            <span className="proof-badge is-pending">
                              <Clock size={13} /> Pending Review
                            </span>
                          )}
                          {proof.status === 'REJECTED' && (
                            <span className="proof-badge is-rejected">
                              <AlertCircle size={13} /> Rejected
                            </span>
                          )}
                        </td>

                        <td>
                          {proof.adminRemark ? (
                            <div className="proof-admin-remark">“{proof.adminRemark}”</div>
                          ) : (
                            <span className="proof-dash">—</span>
                          )}
                          {proof.note && (
                            <div className="proof-candidate-note">Note: {proof.note}</div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </main>
      </div>

      {/* Lightbox Preview Modal */}
      {lightboxProof && (
        <div className="proof-lightbox-modal" onClick={() => setLightboxProof(null)}>
          <div className="proof-lightbox-content" onClick={(e) => e.stopPropagation()}>
            <div className="proof-lightbox-header">
              <div className="proof-lightbox-meta">
                <strong>{lightboxProof.originalName}</strong>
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
