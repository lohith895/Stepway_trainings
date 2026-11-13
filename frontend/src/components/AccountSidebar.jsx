import React from 'react';
import { User, LayoutGrid, UserCheck, FileCheck2 } from 'lucide-react';

export default function AccountSidebar({ activeTab = 'account', onNavigate, isAdmin = false }) {
  const isAccountActive = activeTab === 'account' || activeTab === 'edit-profile';
  const isPortalsActive = activeTab === 'portals';
  const isApprovalsActive = activeTab === 'approvals';
  const isVerificationsActive = activeTab === 'verifications';

  return (
    <aside className="account-sidebar">
      <nav className="sidebar-nav">
        {/* Account Details tab with two-line label matching reference screenshot */}
        <button
          type="button"
          className={`sidebar-nav-item ${isAccountActive ? 'active' : ''}`}
          onClick={() => onNavigate('account')}
          title="Account Details"
        >
          <User size={22} className="sidebar-icon" strokeWidth={2} />
          <div className="sidebar-label-multiline">
            <span>Account</span>
            <span>Details</span>
          </div>
        </button>

        {/* Portals tab */}
        <button
          type="button"
          className={`sidebar-nav-item ${isPortalsActive ? 'active' : ''}`}
          onClick={() => onNavigate('portals')}
          title="Portals"
        >
          <LayoutGrid size={22} className="sidebar-icon" strokeWidth={2} />
          <span className="sidebar-label-single">Portals</span>
        </button>

        {/* Admin Approvals tab (Available for Admin) */}
        {isAdmin && (
          <>
            <button
              type="button"
              className={`sidebar-nav-item ${isApprovalsActive ? 'active' : ''}`}
              onClick={() => onNavigate('approvals')}
              title="Registration Approvals"
            >
              <UserCheck size={22} className="sidebar-icon" strokeWidth={2} />
              <div className="sidebar-label-multiline">
                <span>Admin</span>
                <span>Approvals</span>
              </div>
            </button>

            <button
              type="button"
              className={`sidebar-nav-item ${isVerificationsActive ? 'active' : ''}`}
              onClick={() => onNavigate('verifications')}
              title="Application Verifications (GST Portal)"
            >
              <FileCheck2 size={22} className="sidebar-icon" strokeWidth={2} />
              <div className="sidebar-label-multiline">
                <span>GST</span>
                <span>Verifications</span>
              </div>
            </button>
          </>
        )}
      </nav>
    </aside>
  );
}
