import React, { useState, useEffect } from 'react';
import { ExternalLink, RefreshCw, Lock, CheckCircle2, AlertTriangle, ShieldCheck } from 'lucide-react';
import axios from 'axios';
import PortalHeader from './PortalHeader';
import AccountSidebar from './AccountSidebar';
import { GstIcon, IncomeTaxIcon, EWayBillIcon } from './PortalIcons';
import { API_BASE } from '../config/api';

export default function PortalsScreen({ profile, onNavigate, onLogout, onAccessRevoked }) {
  const [portals, setPortals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activePortalModal, setActivePortalModal] = useState(null);
  const [lockedModal, setLockedModal] = useState(null);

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

  const GST_PORTAL_BASE = import.meta.env.VITE_GST_PORTAL_URL || `${window.location.protocol}//${window.location.hostname}:5173/`;
  const INCOMETAX_PORTAL_BASE = import.meta.env.VITE_INCOMETAX_PORTAL_URL || 'https://eportal.incometax.gov.in/iec/foservices/#/login';
  const EWAYBILL_PORTAL_BASE = import.meta.env.VITE_EWAYBILL_PORTAL_URL || 'https://ewaybillgst.gov.in/';

  const getPortalLaunchUrl = (portal) => {
    const key = (portal?.iconKey || '').toLowerCase();
    if (key === 'gst' || (portal?.title || '').toLowerCase().includes('gst')) {
      return GST_PORTAL_BASE;
    }
    if (key === 'incometax' || (portal?.title || '').toLowerCase().includes('income')) {
      return INCOMETAX_PORTAL_BASE;
    }
    if (key === 'ewaybill' || (portal?.title || '').toLowerCase().includes('eway') || (portal?.title || '').toLowerCase().includes('way bill')) {
      return EWAYBILL_PORTAL_BASE;
    }
    return portal?.url || GST_PORTAL_BASE;
  };

  const handlePortalClick = async (portal) => {
    const portalKey = (portal?.iconKey || '').toLowerCase();

    // Verify access against Stepway single source of truth
    if (profile?.role !== 'ADMIN' && profile?.email) {
      try {
        const res = await axios.get(
          `${API_BASE}/auth/verify-portal-access?email=${encodeURIComponent(profile.email)}&portal=${encodeURIComponent(portalKey)}`
        );
        if (!res.data?.valid) {
          if (res.data?.reason === 'PORTAL_ACCESS_STOPPED') {
            if (onAccessRevoked) {
              onAccessRevoked('Your Portal Access has been Stopped. Contact admin for further updates');
            } else {
              setLockedModal(portal);
            }
          } else {
            setLockedModal(portal);
          }
          return;
        }
      } catch (err) {
        if (err.response?.status === 403) {
          const reason = err.response?.data?.reason;
          if (reason === 'PORTAL_ACCESS_STOPPED') {
            if (onAccessRevoked) {
              onAccessRevoked('Your Portal Access has been Stopped. Contact admin for further updates');
            } else {
              setLockedModal(portal);
            }
            return;
          }
        }
        console.error('Failed to verify live portal access against main server:', err);
      }
    }

    if (checkAccess(portal)) {
      const launchUrl = getPortalLaunchUrl(portal);
      if (launchUrl) {
        const separator = launchUrl.includes('?') ? '&' : '?';
        const finalUrl = profile?.email
          ? `${launchUrl}${separator}studentEmail=${encodeURIComponent(profile.email)}`
          : launchUrl;
        window.open(finalUrl, '_blank', 'noopener,noreferrer');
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

                return (
                  <div
                    key={portal.id || portal.title}
                    className={`portal-item-card glossy-card ${hasAccess ? 'portal-accessible' : 'portal-restricted'}`}
                    onClick={() => handlePortalClick(portal)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handlePortalClick(portal);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    title={hasAccess ? `Launch ${portal.title}` : `Locked: Not included in ${studentCourseType}`}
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
                            <Lock size={13} /> Locked (Not Enrolled)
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
                          <span>Enter</span>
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
                  <h3 style={{ margin: 0, color: '#991b1b' }}>Access Restricted</h3>
                  <span className="dialog-sub-badge locked-sub-badge">
                    <AlertTriangle size={13} /> Not in your course plan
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

            <p className="dialog-desc" style={{ marginTop: '1rem' }}>
              You are currently registered for <strong>{studentCourseType}</strong>, which does not include access to the <strong>{lockedModal.title}</strong>.
            </p>

            <div className="dialog-meta-box locked-meta-box">
              <p><strong>Required Course:</strong> <code>All three courses</code> or specific <code>{lockedModal.title}</code> module</p>
              <p><strong>Current Plan:</strong> <code>{studentCourseType}</code></p>
              <p><strong>To Unlock:</strong> Please contact the Stepway Trainings administrator to upgrade your registration to <em>All three courses</em>.</p>
            </div>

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
