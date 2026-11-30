import React, { useState } from 'react';
import {
  Clock,
  CheckCircle2,
  ArrowRight,
  RefreshCw,
  ShieldAlert,
  ArrowLeft
} from 'lucide-react';
import axios from 'axios';
import StepwayLogo from './StepwayLogo';
import { API_BASE } from '../config/api';

export default function UnderReviewScreen({ registrationDetails, onNavigateToLogin }) {
  const [checking, setChecking] = useState(false);
  const [statusResult, setStatusResult] = useState(null);

  const email = registrationDetails?.email || 'test@example.com';
  const name = registrationDetails?.name || 'Applicant';
  const trainingId = registrationDetails?.trainingId || 'ST-2026-NEW';
  const applicationNumber = registrationDetails?.applicationNumber || '';
  const phone = registrationDetails?.phone || 'N/A';
  const city = registrationDetails?.city || 'N/A';
  const state = registrationDetails?.state || 'N/A';
  const ipAddress = registrationDetails?.ipAddress || '192.168.1.24';

  const checkStatus = async () => {
    setChecking(true);
    setStatusResult(null);

    try {
      const res = await axios.get(`${API_BASE}/auth/status?email=${encodeURIComponent(email)}`);
      if (res.data) {
        if (res.data.isApproved) {
          setStatusResult({
            approved: true,
            message: 'Congratulations! Your account has been approved by admin. You can now log in!'
          });
        } else {
          setStatusResult({
            approved: false,
            message: 'Your details are still under review. Please contact admin for approval.'
          });
        }
      }
    } catch (err) {
      console.error('Failed to check status:', err);
      setStatusResult({
        approved: false,
        message: 'Unable to connect to verification server. Please try again.'
      });
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="login-screen-wrapper">
      <div className="login-content-box review-content-box">
        {/* Brand Header */}
        <div className="login-brand-header">
          <StepwayLogo height={78} className="login-logo-svg-wrap" />
          <h1 className="login-main-title">Stepway Trainings Application Status</h1>
          <div className="title-green-divider" />
        </div>

        {/* Glossy Review Card */}
        <div className="glassy-login-card review-card">
          <div className="glossy-sheen-overlay" />

          {/* Status Badge */}
          <div className="review-status-header">
            <div className={`review-badge-circle ${statusResult?.approved ? 'badge-approved' : 'badge-pending'}`}>
              {statusResult?.approved ? <CheckCircle2 size={36} /> : <Clock size={36} />}
            </div>

            <h2 className="review-card-title">
              {statusResult?.approved ? 'Registration Approved!' : 'Application Under Review'}
            </h2>

            {/* Exact Required Review Message */}
            <div className={`review-alert-banner ${statusResult?.approved ? 'banner-approved' : 'banner-pending'}`}>
              <ShieldAlert size={22} className="alert-icon-pulse" />
              <p className="review-alert-text">
                {statusResult?.message || 'Your details are under review please contact admin for approval'}
              </p>
            </div>
          </div>

          {/* Registered Details Summary */}
          <div className="review-details-summary">
            <h3 className="summary-title">Submitted Registration Details:</h3>

            <div className="summary-fields-table">
              <div className="summary-row">
                <span className="summary-label">Full Name:</span>
                <span className="summary-value font-bold">{name}</span>
              </div>
              {applicationNumber && (
                <div className="summary-row">
                  <span className="summary-label">Application Number:</span>
                  <span className="summary-value mono-font font-bold" style={{ color: 'var(--green, #7A9A1E)' }}>{applicationNumber}</span>
                </div>
              )}
              <div className="summary-row">
                <span className="summary-label">Training ID:</span>
                <span className="summary-value mono-font">{trainingId}</span>
              </div>
              <div className="summary-row">
                <span className="summary-label">Email:</span>
                <span className="summary-value">{email}</span>
              </div>
              <div className="summary-row">
                <span className="summary-label">Phone:</span>
                <span className="summary-value">{phone}</span>
              </div>
              <div className="summary-row">
                <span className="summary-label">Location:</span>
                <span className="summary-value">{city}, {state}</span>
              </div>
              <div className="summary-row">
                <span className="summary-label">Authorized IP:</span>
                <span className="summary-value mono-font">{ipAddress}</span>
              </div>
              <div className="summary-row">
                <span className="summary-label">Course:</span>
                <span className="summary-value">Professional Accountant Training Course</span>
              </div>
              <div className="summary-row">
                <span className="summary-label">Type of course required:</span>
                <span className="summary-value font-bold" style={{ color: 'var(--green, #7A9A1E)' }}>
                  {statusResult?.courseType || registrationDetails?.courseType || 'Pending Admin Assignment'}
                </span>
              </div>
              <div className="summary-row">
                <span className="summary-label">Status:</span>
                <span className="summary-value">
                  <span className={`status-pill ${statusResult?.approved ? 'status-active' : 'status-review'}`}>
                    {statusResult?.approved ? 'Approved (Active)' : 'Under Review'}
                  </span>
                </span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="review-actions-group">
            {statusResult?.approved ? (
              <button
                type="button"
                className="login-submit-btn btn-proceed-login"
                onClick={onNavigateToLogin}
              >
                <div className="button-gleam" />
                <span>Proceed to Sign in</span>
                <ArrowRight size={18} />
              </button>
            ) : (
              <button
                type="button"
                className="btn-check-status"
                onClick={checkStatus}
                disabled={checking}
              >
                <RefreshCw size={17} className={checking ? 'spin-icon' : ''} />
                <span>{checking ? 'Checking Status...' : 'Check Approval Status'}</span>
              </button>
            )}

            <button
              type="button"
              className="btn-return-login"
              onClick={onNavigateToLogin}
            >
              <ArrowLeft size={16} />
              <span>Back to Sign in</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

