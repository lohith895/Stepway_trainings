import React from 'react';
import { User, LayoutGrid, UserCheck, FileCheck2, Users, CreditCard } from 'lucide-react';

export default function AccountSidebar({
  activeTab = 'account',
  onNavigate,
  isAdmin = false,
  enquiryBadgeCount = 0,
  pendingProofsCount = 0
}) {
  const isAccountActive = activeTab === 'account' || activeTab === 'edit-profile';
  const isPortalsActive = activeTab === 'portals';
  const isPaymentsActive = activeTab === 'payments';
  const isApprovalsActive = activeTab === 'approvals';
  const isVerificationsActive = activeTab === 'verifications';
  const isEnquiriesActive = activeTab === 'enquiries';
  const isAdminPaymentsActive = activeTab === 'admin-payments';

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

        {/* Student Payment Proofs tab (Available for Candidates) */}
        {!isAdmin && (
          <button
            type="button"
            className={`sidebar-nav-item ${isPaymentsActive ? 'active' : ''}`}
            onClick={() => onNavigate('payments')}
            title="Payment Receipts & Screenshots"
          >
            <CreditCard size={22} className="sidebar-icon" strokeWidth={2} />
            <div className="sidebar-label-multiline">
              <span>Payment</span>
              <span>Proofs</span>
            </div>
          </button>
        )}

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

            <button
              type="button"
              className={`sidebar-nav-item ${isEnquiriesActive ? 'active' : ''}`}
              onClick={() => onNavigate('enquiries')}
              title="Enquired Students"
            >
              <Users size={22} className="sidebar-icon" strokeWidth={2} />
              <div className="sidebar-label-multiline">
                <span>Enquired</span>
                <span>Students</span>
              </div>
              {enquiryBadgeCount > 0 && (
                <span className="sidebar-badge" aria-label={`${enquiryBadgeCount} pending enquiries`}>
                  {enquiryBadgeCount > 99 ? '99+' : enquiryBadgeCount}
                </span>
              )}
            </button>

            <button
              type="button"
              className={`sidebar-nav-item ${isAdminPaymentsActive ? 'active' : ''}`}
              onClick={() => onNavigate('admin-payments')}
              title="Candidate Payment Proofs"
            >
              <CreditCard size={22} className="sidebar-icon" strokeWidth={2} />
              <div className="sidebar-label-multiline">
                <span>Payment</span>
                <span>Proofs</span>
              </div>
              {pendingProofsCount > 0 && (
                <span className="sidebar-badge" aria-label={`${pendingProofsCount} pending proofs`}>
                  {pendingProofsCount > 99 ? '99+' : pendingProofsCount}
                </span>
              )}
            </button>
          </>
        )}
      </nav>
    </aside>
  );
}
