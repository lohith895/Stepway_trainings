import React from 'react';
import { Edit3, CreditCard } from 'lucide-react';
import PortalHeader from './PortalHeader';
import AccountSidebar from './AccountSidebar';

export default function AccountDetailsScreen({ profile, onNavigate, onLogout }) {
  // Extract display name or fallback
  const firstName = profile?.name ? profile.name.split(' ').pop() : 'Lohith';

  return (
    <div className="portal-screen-container">
      {/* Top Header */}
      <PortalHeader
        profile={profile}
        activeScreen="account"
        onNavigate={onNavigate}
        onLogout={onLogout}
      />

      {/* Main Screen Layout: Sidebar + Content */}
      <div className="portal-main-body">
        <AccountSidebar activeTab="account" onNavigate={onNavigate} isAdmin={profile?.role === 'ADMIN'} />

        <main className="portal-content-area">
          <div className="portal-title-block">
            <h1 className="portal-screen-title">Account Details</h1>
            <div className="portal-title-underline" />
          </div>

          <h2 className="welcome-greeting">
            Welcome back, {firstName}
          </h2>

          <div className="account-details-card glossy-card">
            <div className="glossy-sheen-overlay" />

            {/* Card Header with Large Avatar Circle and Edit Profile Button */}
            <div className="card-top-row">
              <div className="large-avatar-circle">
                {profile?.avatarInitials || 'AL'}
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {profile?.role !== 'ADMIN' && (
                  <button
                    type="button"
                    className="btn-edit-profile"
                    onClick={() => onNavigate('payments')}
                  >
                    <CreditCard size={15} /> Payment Proofs
                  </button>
                )}
                <button
                  type="button"
                  className="btn-edit-profile"
                  onClick={() => onNavigate('edit-profile')}
                >
                  <Edit3 size={15} /> Edit Profile
                </button>
              </div>
            </div>

            {/* Profile Fields List */}
            <div className="profile-fields-table">
              <div className="profile-field-row">
                <span className="field-label-pill">Name:</span>
                <span className="field-value-cell">{profile?.name || 'A. Lohith'}</span>
              </div>

              <div className="profile-field-row">
                <span className="field-label-pill">Email:</span>
                <span className="field-value-cell">{profile?.email || 'lohith@example.com'}</span>
              </div>

              <div className="profile-field-row">
                <span className="field-label-pill">Training ID:</span>
                <span className="field-value-cell">{profile?.trainingId || 'ST-2026-014'}</span>
              </div>

              <div className="profile-field-row">
                <span className="field-label-pill">Course:</span>
                <span className="field-value-cell">{profile?.course || 'Professional Accountant Training Course'}</span>
              </div>

              {profile?.role !== 'ADMIN' && (
                <>
                  <div className="profile-field-row">
                    <span className="field-label-pill">Enrolled Plan:</span>
                    <span className="field-value-cell font-bold" style={{ color: 'var(--green, #7A9A1E)' }}>
                      {profile?.courseType || 'All three courses'}
                    </span>
                  </div>

                  <div className="profile-field-row">
                    <span className="field-label-pill">Batch:</span>
                    <span className="field-value-cell">{profile?.batch || '2026'}</span>
                  </div>
                </>
              )}

              <div className="profile-field-row">
                <span className="field-label-pill">IP Address:</span>
                <span className="field-value-cell mono-font">{profile?.ipAddress || '192.168.1.24'}</span>
              </div>

              <div className="profile-field-row">
                <span className="field-label-pill">Status:</span>
                <span className="field-value-cell">
                  <span className="status-badge-active">
                    {profile?.status || 'Active'}
                  </span>
                </span>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
