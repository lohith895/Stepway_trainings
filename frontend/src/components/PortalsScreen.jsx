import React, { useState, useEffect } from 'react';
import { ExternalLink, RefreshCw, Lock, CheckCircle2, AlertTriangle, ShieldCheck } from 'lucide-react';
import axios from 'axios';
import PortalHeader from './PortalHeader';
import AccountSidebar from './AccountSidebar';
import { GstIcon, IncomeTaxIcon, EWayBillIcon } from './PortalIcons';
import { API_BASE } from '../config/api';
import { detectClientIp } from '../utils/ip';

export default function PortalsScreen({ profile, onNavigate, onLogout, onAccessRevoked }) {
  const [portals, setPortals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activePortalModal, setActivePortalModal] = useState(null);
  const [lockedModal, setLockedModal] = useState(null);
  const [verifyingPortal, setVerifyingPortal] = useState(null);

  const fetchPortals = () => {
    setLoading(true);
    axios.get(`${API_BASE}/portals`)
      .then(res => {
        if (Array.isArray(res.data) && res.data.length > 0) {
          setPortals(res.data);
        }
      })
      .catch(err => {
        console.error('Failed to load portals from MongoDB:', err);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchPortals();
  }, []);

  const getPortalIcon = (iconKey) => {
    switch (iconKey?.toLowerCase()) {
      case 'gst':
        return <GstIcon size={34} />;
      case 'incometax':
        return <IncomeTaxIcon size={34} />;
      case 'ewaybill':
        return <EWayBillIcon size={38} />;
      default:
        return <GstIcon size={34} />;
    }
  };

  // Determine if student has access to this portal based on DB portalAccessEnabled + courseType
  const checkAccess = (portal) => {
    if (profile?.role === 'ADMIN') {
      return true;
    }

    if (profile?.portalAccessEnabled === false) {
      return false;
    }

    const key = (portal?.iconKey || '').toLowerCase();
    const accessible = profile?.accessiblePortals || [];

    // Check specific accessible list if populated
    if (Array.isArray(accessible) && accessible.length > 0) {
      return accessible.some(k => k.toLowerCase() === key || k.toLowerCase().includes(key));
    }

    // Fallback based on courseType string
    const courseType = (profile?.courseType || '').toLowerCase();
    if (!courseType) {
      return false;
    }
    if (courseType.includes('all') || courseType.includes('three')) {
      return true;
    }
    if (courseType.includes('gst') && key === 'gst') {
      return true;
    }
    if ((courseType.includes('income') || courseType.includes('tax')) && key === 'incometax') {
      return true;
    }
    if ((courseType.includes('eway') || courseType.includes('e-way') || courseType.includes('bill')) && key === 'ewaybill') {
      return true;
    }

    return false;
  };

  // GST demo portal always launches the hosted portal; ignore stale localhost overrides from old .env values
  const DEFAULT_GST_PORTAL_URL = 'https://169.58.11.139/#home';
  const envGstUrl = (import.meta.env.VITE_GST_PORTAL_URL || '').trim();
  const GST_PORTAL_BASE = envGstUrl && !/localhost|127\.0\.0\.1/i.test(envGstUrl)
    ? envGstUrl
    : DEFAULT_GST_PORTAL_URL;

  const isPortalNavigationDisabled = (portal) => {
    const key = (portal?.iconKey || '').toLowerCase();
    const title = (portal?.title || '').toLowerCase();
    return (
      key === 'incometax' ||
      key === 'ewaybill' ||
      title.includes('income') ||
      title.includes('eway') ||
      title.includes('e-way') ||
      title.includes('way bill')
    );
  };

  const getPortalLaunchUrl = (portal) => {
    if (isPortalNavigationDisabled(portal)) {
      return '';
    }
    const key = (portal?.iconKey || '').toLowerCase();
    if (key === 'gst' || (portal?.title || '').toLowerCase().includes('gst')) {
      return GST_PORTAL_BASE;
    }
    return portal?.url || GST_PORTAL_BASE;
  };

  const handlePortalClick = async (portal) => {
    if (isPortalNavigationDisabled(portal)) {
      return;
    }
    const portalKey = (portal?.iconKey || '').toLowerCase();

    // Whenever portal access is offed, do not allow to access the portals and show message
    if (profile?.role !== 'ADMIN' && (!profile?.portalAccessEnabled || profile?.portalAccessEnabled === false)) {
      setLockedModal({
        ...portal,
        lockReason: 'PORTAL_NOT_ENABLED',
        lockMessage: 'Our portal has not been enabled'
      });
      return;
    }

    // Verify registration approval & live IP match against Stepway single source of truth
    if (profile?.role !== 'ADMIN' && profile?.email) {
      setVerifyingPortal(portal.id || portalKey);
      try {
        const currentIp = await detectClientIp();
        if (!currentIp) {
          setLockedModal({
            ...portal,
            lockReason: 'IP_NOT_DETECTED',
            lockMessage: 'Unable to detect your current IP address. Please connect to your registered IP network and try again.'
          });
          return;
        }

        const tokenQuery = profile?.sessionToken ? `&token=${encodeURIComponent(profile.sessionToken)}` : '';
        const res = await axios.get(
          `${API_BASE}/auth/verify-portal-access?email=${encodeURIComponent(profile.email)}&portal=${encodeURIComponent(portalKey)}&clientIp=${encodeURIComponent(currentIp)}${tokenQuery}`
        );
        if (!res.data?.valid) {
          const reason = res.data?.reason;
          if (reason === 'SESSION_REPLACED' && onAccessRevoked) {
            onAccessRevoked('You have been logged out ');
          } else if (reason === 'PORTAL_NOT_ENABLED' || reason === 'PORTAL_ACCESS_STOPPED') {
            setLockedModal({
              ...portal,
              lockReason: 'PORTAL_NOT_ENABLED',
              lockMessage: 'Our portal has not been enabled'
            });
          } else {
            setLockedModal({
              ...portal,
              lockReason: reason || 'ACCESS_DENIED',
              lockMessage: res.data?.message || 'Portal access is restricted.'
            });
          }
          return;
        }
      } catch (err) {
        if (err.response?.status === 401 && err.response?.data?.reason === 'SESSION_REPLACED' && onAccessRevoked) {
          onAccessRevoked(
            err.response?.data?.message ||
            'You have been logged out because your account was signed in from another browser.'
          );
          return;
        }
        if (err.response?.status === 403) {
          const reason = err.response?.data?.reason;
          if (reason === 'PORTAL_NOT_ENABLED' || reason === 'PORTAL_ACCESS_STOPPED') {
            setLockedModal({
              ...portal,
              lockReason: 'PORTAL_NOT_ENABLED',
              lockMessage: 'Our portal has not been enabled'
            });
          } else {
            setLockedModal({
              ...portal,
              lockReason: reason || 'ACCESS_DENIED',
              lockMessage: err.response?.data?.message || 'Portal access is restricted.'
            });
          }
          return;
        }
        console.error('Failed to verify live portal access against main server:', err);
        setLockedModal({
          ...portal,
          lockReason: 'VERIFICATION_FAILED',
          lockMessage: 'Could not verify your IP and registration status with the server. Please try again.'
        });
        return;
      } finally {
        setVerifyingPortal(null);
      }
    }

    if (checkAccess(portal)) {
      const launchUrl = getPortalLaunchUrl(portal);
      if (launchUrl) {
        // Open in the same tab without exposing studentEmail in the URL
        window.location.assign(launchUrl);
        return;
      }
      setActivePortalModal(portal);
    } else {
      setLockedModal(portal);
    }
  };

  const studentCourseType = profile?.courseType || 'Pending Admin Assignment';

  return (
    <div className="portal-screen-container">
      {/* Top Header */}
      <PortalHeader
        profile={profile}
        activeScreen="portals"
        onNavigate={onNavigate}
        onLogout={onLogout}
      />

      {/* Main Layout: Left Sidebar + Content */}
      <div className="portal-main-body">
        <AccountSidebar activeTab="portals" onNavigate={onNavigate} isAdmin={profile?.role === 'ADMIN'} />

        <main className="portal-content-area">
          <div className="portal-title-block">
            <h1 className="portal-screen-title">Simulation Portals</h1>
            <div className="portal-title-underline" />
          </div>

          <div className="portals-overview-bar">
            <h2 className="welcome-greeting" style={{ margin: 0 }}>
              Choose a demo portal
            </h2>
            {profile?.role !== 'ADMIN' && (
              <div className="student-plan-pill">
                <span className="plan-label">Your Enrolled Plan:</span>
                <span className="plan-value">{studentCourseType}</span>
              </div>
            )}
          </div>

          {/* Pending Portal Access Notice Banner */}
          {!profile?.portalAccessEnabled && profile?.role !== 'ADMIN' && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '1rem 1.25rem',
              background: '#fef2f2',
              border: '1.5px solid #ef4444',
              borderRadius: '10px',
              marginBottom: '1.5rem',
              color: '#991b1b'
            }}>
              <AlertTriangle size={24} style={{ flexShrink: 0, color: '#dc2626' }} />
              <div>
                <strong style={{ fontSize: '1rem', display: 'block', marginBottom: '2px', color: '#b91c1c' }}>
                  Our portal has not been enabled
                </strong>
                <span style={{ fontSize: '0.85rem', color: '#7f1d1d' }}>
                  Simulation portal access is currently turned off by the administration. You can browse your dashboard and course details as usual. Please contact your administrator to enable portal access.
                </span>
              </div>
            </div>
          )}

          {/* Dynamic Portals List */}
          <div className="portals-card-list">
            {loading ? (
              <div className="portals-loading">
                <RefreshCw size={24} className="spin-icon" />
                <span>Loading demo portals from MongoDB...</span>
              </div>
            ) : (
              portals.map((portal) => {
                const hasAccess = checkAccess(portal);
                const navDisabled = isPortalNavigationDisabled(portal);

                return (
                  <div
                    key={portal.id || portal.title}
                    className={`portal-item-card glossy-card ${hasAccess ? 'portal-accessible' : 'portal-restricted'}`}
                    style={navDisabled ? { cursor: 'default' } : undefined}
                    onClick={navDisabled ? undefined : () => handlePortalClick(portal)}
                    onKeyDown={
                      navDisabled
                        ? undefined
                        : (e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              handlePortalClick(portal);
                            }
                          }
                    }
                    role={navDisabled ? undefined : 'button'}
                    tabIndex={navDisabled ? -1 : 0}
                    aria-disabled={navDisabled ? 'true' : undefined}
                    title={
                      navDisabled
                        ? portal.title
                        : hasAccess
                          ? `Launch ${portal.title}`
                          : `Locked: Not included in ${studentCourseType}`
                    }
                  >
                    <div className="glossy-sheen-overlay" />

                    <div className="portal-icon-col">
                      {getPortalIcon(portal.iconKey)}
                    </div>

                    <div className="portal-info-col">
                      <div className="portal-title-row">
                        <h3 className="portal-card-title">{portal.title}</h3>
                        {hasAccess ? (
                          <span className="portal-status-tag access-active">
                            <CheckCircle2 size={13} /> Active Access
                          </span>
                        ) : (
                          <span className="portal-status-tag access-locked">
                            <Lock size={13} /> Locked
                          </span>
                        )}
                      </div>
                      <p className="portal-card-desc">
                        {portal.description}
                      </p>
                    </div>

                    <div className="portal-action-col">
                      {hasAccess ? (
                        <div className="portal-action-pill launch-pill">
                          <span>
                            {verifyingPortal === (portal.id || (portal.iconKey || '').toLowerCase())
                              ? 'Verifying IP...'
                              : 'Enter'}
                          </span>
                          <ExternalLink size={16} className="external-link-arrow" />
                        </div>
                      ) : (
                        <div className="portal-action-pill locked-pill">
                          <Lock size={15} />
                          <span>Locked</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </main>
      </div>

      {/* Demo Portal Launch Modal (When Accessible) */}
      {activePortalModal && (
        <div className="portal-launch-backdrop" onClick={() => setActivePortalModal(null)}>
          <div className="portal-launch-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="dialog-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                {getPortalIcon(activePortalModal.iconKey)}
                <div>
                  <h3 style={{ margin: 0 }}>{activePortalModal.title}</h3>
                  <span className="dialog-sub-badge">
                    <ShieldCheck size={13} /> Authorized Access ({studentCourseType})
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="dialog-close-btn"
                onClick={() => setActivePortalModal(null)}
              >
                ✕
              </button>
            </div>

            <p className="dialog-desc">
              {activePortalModal.description || 'Enterprise simulation environment for Stepway Trainings trainees.'}
            </p>

            <div className="dialog-meta-box">
              <p><strong>Environment:</strong> Secure Training Sandbox</p>
              <p><strong>Authorized IP:</strong> <code>{profile?.ipAddress || '192.168.1.24'}</code></p>
              <p><strong>Target Endpoint:</strong> <code>{activePortalModal.url}</code></p>
            </div>

            <div className="dialog-actions">
              <button
                type="button"
                className="btn-dialog-secondary"
                onClick={() => setActivePortalModal(null)}
              >
                Close
              </button>
              <a
                href={activePortalModal.url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-dialog-primary"
              >
                <ExternalLink size={16} /> Open Portal Endpoint
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Restricted Access Modal (When Not Enrolled) */}
      {lockedModal && (
        <div className="portal-launch-backdrop" onClick={() => setLockedModal(null)}>
          <div className="portal-launch-dialog locked-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="dialog-header locked-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div className="locked-dialog-icon">
                  <Lock size={24} />
                </div>
                <div>
                  <h3 style={{ margin: 0, color: '#991b1b' }}>
                    {lockedModal.lockReason === 'PORTAL_NOT_ENABLED'
                      ? 'Our portal has not been enabled'
                      : 'Access Restricted'}
                  </h3>
                  <span className="dialog-sub-badge locked-sub-badge">
                    <AlertTriangle size={13} />{' '}
                    {lockedModal.lockReason === 'PORTAL_NOT_ENABLED'
                      ? 'Portal Access Disabled'
                      : lockedModal.lockReason === 'IP_MISMATCH' || lockedModal.lockReason === 'IP_NOT_DETECTED' || lockedModal.lockReason === 'IP_NOT_REGISTERED'
                        ? 'IP Verification Required'
                        : lockedModal.lockReason === 'PENDING_APPROVAL'
                          ? 'Registration Approval Pending'
                          : 'Not in your course plan'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="dialog-close-btn"
                onClick={() => setLockedModal(null)}
              >
                ✕
              </button>
            </div>

            {lockedModal.lockReason === 'PORTAL_NOT_ENABLED' ? (
              <div style={{ padding: '0.5rem 0' }}>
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
                  <AlertTriangle size={24} style={{ color: '#dc2626', flexShrink: 0, marginTop: '2px' }} />
                  <div>
                    <h4 style={{ margin: '0 0 6px 0', color: '#991b1b', fontSize: '1.1rem', fontWeight: 700 }}>
                      Our portal has not been enabled
                    </h4>
                    <p style={{ margin: 0, color: '#7f1d1d', fontSize: '0.92rem', lineHeight: 1.5 }}>
                      Access to <strong>{lockedModal.title || 'the GST portal'}</strong> is currently turned off by the administration. You can continue browsing your dashboard and account details as usual. Please contact your administrator to enable portal access.
                    </p>
                  </div>
                </div>

                <div className="dialog-meta-box locked-meta-box">
                  <p><strong>Portal:</strong> <code>{lockedModal.title || 'GST Portal'}</code></p>
                  <p><strong>Access Status:</strong> <span style={{ color: '#dc2626', fontWeight: 600 }}>Disabled by Admin</span></p>
                  <p><strong>Dashboard Status:</strong> <span style={{ color: '#16a34a', fontWeight: 600 }}>Active (Login &amp; Profile Enabled)</span></p>
                  <p><strong>Instruction:</strong> When administrator enables portal access, you will be able to launch this simulation portal immediately.</p>
                </div>
              </div>
            ) : lockedModal.lockMessage ? (
              <>
                <p className="dialog-desc" style={{ marginTop: '1rem' }}>
                  {lockedModal.lockMessage}
                </p>
                <div className="dialog-meta-box locked-meta-box">
                  <p><strong>Portal:</strong> <code>{lockedModal.title}</code></p>
                  <p><strong>Registered IP:</strong> <code>{profile?.ipAddress || 'Not set'}</code></p>
                  <p><strong>Requirement:</strong> Registration must be approved and your current network IP must match your registered IP.</p>
                </div>
              </>
            ) : (
              <>
                <p className="dialog-desc" style={{ marginTop: '1rem' }}>
                  You are currently registered for <strong>{studentCourseType}</strong>, which does not include access to the <strong>{lockedModal.title}</strong>.
                </p>

                <div className="dialog-meta-box locked-meta-box">
                  <p><strong>Required Course:</strong> <code>All three courses</code> or specific <code>{lockedModal.title}</code> module</p>
                  <p><strong>Current Plan:</strong> <code>{studentCourseType}</code></p>
                  <p><strong>To Unlock:</strong> Please contact the Stepway Trainings administrator to upgrade your registration to <em>All three courses</em>.</p>
                </div>
              </>
            )}

            <div className="dialog-actions">
              <button
                type="button"
                className="btn-dialog-secondary"
                onClick={() => setLockedModal(null)}
              >
                Dismiss
              </button>
              <button
                type="button"
                className="btn-dialog-primary"
                onClick={() => {
                  setLockedModal(null);
                  onNavigate('account');
                }}
              >
                View Account Details
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
