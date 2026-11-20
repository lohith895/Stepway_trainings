import React, { useState } from 'react';
import { User, LayoutGrid, ArrowRight, Lock, AlertTriangle } from 'lucide-react';
import PortalHeader from './PortalHeader';
import AccountSidebar from './AccountSidebar';

export default function WelcomeScreen({ profile, onNavigate, onLogout }) {
  const firstName = profile?.name ? profile.name.split(' ').pop() : 'Lohith';
  const [showPortalDisabledModal, setShowPortalDisabledModal] = useState(false);
  const isPortalOff = profile?.role !== 'ADMIN' && (!profile?.portalAccessEnabled || profile?.portalAccessEnabled === false);

  const handlePortalAction = (e) => {
    if (e) e.stopPropagation();
    if (isPortalOff) {
      setShowPortalDisabledModal(true);
    } else {
      onNavigate('portals');
    }
  };

  return (
    <div className="portal-screen-container">
      {/* Top Header */}
      <PortalHeader
        profile={profile}
        activeScreen="welcome"
        onNavigate={onNavigate}
        onLogout={onLogout}
      />

      {/* Main Screen Layout: Sidebar + Welcome Content */}
      <div className="portal-main-body">
        <AccountSidebar activeTab="welcome" onNavigate={onNavigate} isAdmin={profile?.role === 'ADMIN'} />

        <main className="portal-content-area">
          <div className="portal-title-block">
            <h1 className="portal-screen-title">Welcome To StepWay Trainings</h1>
            <div className="portal-title-underline" />
            <p className="welcome-tagline">
              Welcome back, <strong>{firstName}</strong>! Your enterprise training portal is ready. Access your student credentials or explore simulation portals below.
            </p>
          </div>

          {/* Glossy & Glassy Welcome Grid */}
          <div className="welcome-cards-grid">
            {/* Account Details Card */}
            <div className="welcome-card glossy-card" onClick={() => onNavigate('account')}>
              <div className="glossy-sheen-overlay" />
              <div className="welcome-card-header">
                <div className="welcome-card-icon-wrap">
                  <User size={24} className="welcome-card-icon" />
                </div>
                <div className="welcome-card-header-text">
                  <h3>Account Details</h3>
                  <span className="welcome-badge">ST-2026-014</span>
                </div>
              </div>

              <p className="welcome-card-desc">
                Review your registered student profile, training ID, enrolled batch, and security IP authorization.
              </p>

              <div className="welcome-card-summary">
                <div className="summary-chip">
                  <span className="chip-label">Student:</span>
                  <span className="chip-value">{profile?.name || 'A. Lohith'}</span>
                </div>
                <div className="summary-chip">
                  <span className="chip-label">Course:</span>
                  <span className="chip-value">{profile?.course || 'Professional Accountant Training Course'}</span>
                </div>
                <div className="summary-chip">
                  <span className="chip-label">Status:</span>
                  <span className="chip-value status-active">Active</span>
                </div>
              </div>

              <button
                type="button"
                className="btn-welcome-cta"
                onClick={(e) => {
                  e.stopPropagation();
                  onNavigate('account');
                }}
              >
                <span>View Account Details</span>
                <ArrowRight size={16} />
              </button>
            </div>

            {/* Portals Card */}
            <div className="welcome-card glossy-card" onClick={handlePortalAction}>
              <div className="glossy-sheen-overlay" />
              <div className="welcome-card-header">
                <div className="welcome-card-icon-wrap">
                  <LayoutGrid size={24} className="welcome-card-icon" />
                </div>
                <div className="welcome-card-header-text">
                  <h3>Simulation Portals</h3>
                  <span className={`welcome-badge ${isPortalOff ? 'badge-locked' : 'badge-portals'}`}>
                    {isPortalOff
                      ? 'Access Not Enabled'
                      : profile?.courseType
                        ? (profile.courseType.includes('All') ? '3 Portals Active' : `${profile.courseType} Active`)
                        : '3 Portals Active'}
                  </span>
                </div>
              </div>

              <p className="welcome-card-desc">
                Launch interactive sandbox portals for hands-on GST filing, Income Tax verification, and E-way bill generation.
              </p>

              <div className="portals-preview-chips">
                <span
                  className="portal-pill-chip"
                  onClick={handlePortalAction}
                  style={{ cursor: 'pointer' }}
                  title={isPortalOff ? 'Our portal has not been enabled' : 'GST Portal'}
                >
                  GST Portal
                </span>
                <span
                  className="portal-pill-chip"
                  onClick={handlePortalAction}
                  style={{ cursor: 'pointer' }}
                  title={isPortalOff ? 'Our portal has not been enabled' : 'Income Tax'}
                >
                  Income Tax
                </span>
                <span
                  className="portal-pill-chip"
                  onClick={handlePortalAction}
                  style={{ cursor: 'pointer' }}
                  title={isPortalOff ? 'Our portal has not been enabled' : 'E-way Bill'}
                >
                  E-way Bill
                </span>
              </div>

              <button
                type="button"
                className="btn-welcome-cta"
                onClick={handlePortalAction}
              >
                <span>{isPortalOff ? 'Check Portal Access' : 'Explore Portals'}</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </main>
      </div>

      {/* Modal: Our portal has not been enabled */}
      {showPortalDisabledModal && (
        <div className="portal-launch-backdrop" onClick={() => setShowPortalDisabledModal(false)}>
          <div className="portal-launch-dialog locked-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="dialog-header locked-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div className="locked-dialog-icon">
                  <Lock size={24} />
                </div>
                <div>
                  <h3 style={{ margin: 0, color: '#991b1b' }}>Our portal has not been enabled</h3>
                  <span className="dialog-sub-badge locked-sub-badge">
                    <AlertTriangle size={13} /> Portal Access Disabled
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="dialog-close-btn"
                onClick={() => setShowPortalDisabledModal(false)}
              >
                ✕
              </button>
            </div>

            <div style={{ padding: '0.75rem 0' }}>
              <div style={{
                background: '#fef2f2',
                border: '1.5px solid #ef4444',
                borderRadius: '10px',
                padding: '1.25rem',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '12px',
                marginBottom: '1.25rem'
              }}>
                <AlertTriangle size={26} style={{ color: '#dc2626', flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <h4 style={{ margin: '0 0 6px 0', color: '#991b1b', fontSize: '1.15rem', fontWeight: 700 }}>
                    Our portal has not been enabled
                  </h4>
                  <p style={{ margin: 0, color: '#7f1d1d', fontSize: '0.92rem', lineHeight: 1.5 }}>
                    Access to the <strong>GST portal</strong> is currently turned off by the administration. You can continue using your dashboard, profile, and account details as usual. Please contact your administrator to enable portal access.
                  </p>
                </div>
              </div>

              <div className="dialog-meta-box locked-meta-box">
                <p><strong>Portal:</strong> <code>GST Portal</code></p>
                <p><strong>Access Status:</strong> <span style={{ color: '#dc2626', fontWeight: 600 }}>Disabled by Admin</span></p>
                <p><strong>Dashboard Status:</strong> <span style={{ color: '#16a34a', fontWeight: 600 }}>Active (Login &amp; Profile Enabled)</span></p>
                <p><strong>Instruction:</strong> When the administrator enables portal access, you will be able to launch the simulation portals immediately.</p>
              </div>
            </div>

            <div className="dialog-actions">
              <button
                type="button"
                className="btn-dialog-secondary"
                onClick={() => setShowPortalDisabledModal(false)}
              >
                Dismiss
              </button>
              <button
                type="button"
                className="btn-dialog-primary"
                onClick={() => {
                  setShowPortalDisabledModal(false);
                  onNavigate('portals');
                }}
              >
                View Portals Screen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

