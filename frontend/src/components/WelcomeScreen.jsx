import React from 'react';
import { User, LayoutGrid, ArrowRight } from 'lucide-react';
import PortalHeader from './PortalHeader';
import AccountSidebar from './AccountSidebar';

export default function WelcomeScreen({ profile, onNavigate, onLogout }) {
  const firstName = profile?.name ? profile.name.split(' ').pop() : 'Lohith';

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
            <div className="welcome-card glossy-card" onClick={() => onNavigate('portals')}>
              <div className="glossy-sheen-overlay" />
              <div className="welcome-card-header">
                <div className="welcome-card-icon-wrap">
                  <LayoutGrid size={24} className="welcome-card-icon" />
                </div>
                <div className="welcome-card-header-text">
                  <h3>Simulation Portals</h3>
                  <span className="welcome-badge badge-portals">
                    {profile?.courseType ? (profile.courseType.includes('All') ? '3 Portals Active' : `${profile.courseType} Active`) : '3 Portals Active'}
                  </span>
                </div>
              </div>

              <p className="welcome-card-desc">
                Launch interactive sandbox portals for hands-on GST filing, Income Tax verification, and E-way bill generation.
              </p>

              <div className="portals-preview-chips">
                <span className="portal-pill-chip">GST Portal</span>
                <span className="portal-pill-chip">Income Tax</span>
                <span className="portal-pill-chip">E-way Bill</span>
              </div>

              <button
                type="button"
                className="btn-welcome-cta"
                onClick={(e) => {
                  e.stopPropagation();
                  onNavigate('portals');
                }}
              >
                <span>Explore Portals</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

