import React from 'react';
import { AlertTriangle, LogOut } from 'lucide-react';
import PortalHeader from './PortalHeader';

export default function AccessStoppedScreen({ profile, onLogout }) {
  return (
    <div className="portal-app-wrapper access-stopped-wrapper">
      {/* Header section preserved exactly as requested */}
      <PortalHeader
        profile={profile}
        onNavigate={() => {}}
        onLogout={onLogout}
        isStopped={true}
      />

      {/* Main Content Area - Center Stage Card, NO left sidebar shown or allowed */}
      <main className="access-stopped-main">
        <div className="access-stopped-card glossy-card">
          <div className="glossy-sheen-overlay" />

          <div className="access-stopped-icon-wrap">
            <AlertTriangle size={52} strokeWidth={2.2} />
          </div>

          <h2 className="access-stopped-title">
            Your Portal Access has been Stopped
          </h2>

          <div className="access-stopped-banner">
            <p className="access-stopped-lead">
              Your Portal Access has been Stopped. Contact admin for further updates
            </p>
          </div>

          <p className="access-stopped-desc">
            The administrator has temporarily paused simulation portal and learning dashboard privileges for your account.
            If you believe this is an error or need to renew your enrollment, please reach out to the Stepway Trainings administration.
          </p>

          <div className="access-stopped-candidate-info">
            <div className="info-row">
              <span className="info-label">Candidate Name:</span>
              <span className="info-value font-bold">{profile?.name || 'Candidate'}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Registered Email:</span>
              <span className="info-value mono-font">{profile?.email || 'N/A'}</span>
            </div>
            {profile?.trainingId && (
              <div className="info-row">
                <span className="info-label">Training ID:</span>
                <span className="info-value font-bold">{profile.trainingId}</span>
              </div>
            )}
            {profile?.courseType && (
              <div className="info-row">
                <span className="info-label">Assigned Course:</span>
                <span className="info-value">{profile.courseType}</span>
              </div>
            )}
          </div>

          <div className="access-stopped-actions">
            <button
              type="button"
              className="btn-access-logout"
              onClick={onLogout}
            >
              <LogOut size={16} />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
