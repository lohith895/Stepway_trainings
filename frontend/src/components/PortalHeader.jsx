import React, { useState, useEffect, useRef } from 'react';
import { ChevronDown, User, Edit3, LayoutGrid, LogOut, Home, Sparkles } from 'lucide-react';
import StepwayLogo from './StepwayLogo';
import NotificationBell from './NotificationBell';

export default function PortalHeader({
  profile,
  onNavigate,
  onLogout,
  centered = false,
  isStopped = false,
  notificationsProps = null
}) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };

    if (dropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [dropdownOpen]);

  if (centered) {
    return (
      <header className="portal-header centered-header">
        <div className="header-sheen-wrap">
          <div className="glossy-sheen-overlay" />
        </div>
        <div className="header-inner-centered">
          <button
            type="button"
            className="brand-logo-btn"
            onClick={() => onNavigate('welcome')}
            title="Stepway Trainings"
          >
            <StepwayLogo height={38} />
          </button>
        </div>
      </header>
    );
  }

  return (
    <header className="portal-header">
      {/* Subtle glossy glass reflection overlay safely contained in sheen wrap */}
      <div className="header-sheen-wrap">
        <div className="glossy-sheen-overlay" />
      </div>

      <div className="header-inner">
        {/* Left: Perfectly Proportioned Crisp Brand Logo */}
        <div className="header-brand-section">
          <button
            type="button"
            className="brand-logo-btn"
            onClick={() => { if (!isStopped && onNavigate) onNavigate('welcome'); }}
            title="Stepway Trainings"
            style={{ cursor: isStopped ? 'default' : 'pointer' }}
          >
            <StepwayLogo height={38} />
          </button>
        </div>

        {/* Right: Notification Bell (Admin) + Profile Pill */}
        <div className="header-right-cluster">
          {profile?.role === 'ADMIN' && !isStopped && notificationsProps && (
            <NotificationBell
              notifications={notificationsProps.notifications}
              unreadCount={notificationsProps.unreadCount}
              onMarkRead={notificationsProps.onMarkRead}
              onOpenEnquiries={() => onNavigate && onNavigate('enquiries')}
            />
          )}

          <div className="profile-pill-wrapper" ref={dropdownRef}>
          <button
            type="button"
            className={`profile-pill-btn glossy-header-pill ${dropdownOpen ? 'menu-active' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              setDropdownOpen((prev) => !prev);
            }}
            aria-expanded={dropdownOpen}
          >
            <div className="profile-avatar-circle">
              {profile?.avatarInitials || 'AL'}
            </div>
            <div className="profile-pill-meta">
              <span className="profile-pill-name">{profile?.name || 'A. Lohith'}</span>
              <span className="profile-pill-role">
                <span className="status-dot-pulse" /> {profile?.role === 'ADMIN' ? 'ADMIN' : 'STUDENT'}
              </span>
            </div>
            <ChevronDown size={14} className={`pill-chevron ${dropdownOpen ? 'open' : ''}`} />
          </button>

          {dropdownOpen && (
            <div className="profile-dropdown-menu glossy-card">
              <div className="dropdown-user-info">
                <p className="dd-name">{profile?.name || 'A. Lohith'}</p>
                <p className="dd-email">{profile?.email || 'lohith@example.com'}</p>
              </div>
              <div className="dropdown-divider" />
              {!isStopped && (
                <>
                  <button
                    type="button"
                    className="dropdown-item"
                    onClick={() => { onNavigate('welcome'); setDropdownOpen(false); }}
                  >
                    <Home size={15} /> Welcome Dashboard
                  </button>
                  <button
                    type="button"
                    className="dropdown-item"
                    onClick={() => { onNavigate('account'); setDropdownOpen(false); }}
                  >
                    <User size={15} /> Account Details
                  </button>
                  <button
                    type="button"
                    className="dropdown-item"
                    onClick={() => { onNavigate('edit-profile'); setDropdownOpen(false); }}
                  >
                    <Edit3 size={15} /> Edit Profile
                  </button>
                  <button
                    type="button"
                    className="dropdown-item"
                    onClick={() => { onNavigate('portals'); setDropdownOpen(false); }}
                  >
                    <LayoutGrid size={15} /> Simulation Portals
                  </button>
                  {profile?.role === 'ADMIN' && (
                    <>
                      <button
                        type="button"
                        className="dropdown-item"
                        onClick={() => { onNavigate('approvals'); setDropdownOpen(false); }}
                      >
                        <Sparkles size={15} /> Candidate Access
                      </button>
                      <button
                        type="button"
                        className="dropdown-item"
                        onClick={() => { onNavigate('verifications'); setDropdownOpen(false); }}
                      >
                        <Sparkles size={15} /> Application Verifications
                      </button>
                      <button
                        type="button"
                        className="dropdown-item"
                        onClick={() => { onNavigate('enquiries'); setDropdownOpen(false); }}
                      >
                        <Sparkles size={15} /> Enquired Students
                      </button>
                    </>
                  )}
                  <div className="dropdown-divider" />
                </>
              )}
              <button
                type="button"
                className="dropdown-item logout"
                onClick={() => { if (onLogout) onLogout(); setDropdownOpen(false); }}
              >
                <LogOut size={15} /> Sign out
              </button>
            </div>
          )}
          </div>
        </div>
      </div>
    </header>
  );
}
