import React, { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import axios from 'axios';
import AnimatedBackground from './components/AnimatedBackground';
import CoursePage from './pages/CoursePage';
import { API_BASE } from './config/api';
import { ACTION_LINKS } from './config/siteConfig';
import './App.css';

const PracticePage = lazy(() => import('./pages/PracticePage'));
const SuccessStoriesPage = lazy(() => import('./pages/SuccessStoriesPage'));
const ReviewsPage = lazy(() => import('./pages/ReviewsPage'));
const JobPortalPage = lazy(() => import('./pages/JobPortalPage'));
import PublicLayout from './components/PublicLayout';
const LoginPage = lazy(() => import('./components/LoginPage'));
const RegistrationPage = lazy(() => import('./components/RegistrationPage'));
const UnderReviewScreen = lazy(() => import('./components/UnderReviewScreen'));
const WelcomeScreen = lazy(() => import('./components/WelcomeScreen'));
const AccountDetailsScreen = lazy(() => import('./components/AccountDetailsScreen'));
const EditProfileScreen = lazy(() => import('./components/EditProfileScreen'));
const PortalsScreen = lazy(() => import('./components/PortalsScreen'));
const AdminApprovalsScreen = lazy(() => import('./components/AdminApprovalsScreen'));
const AdminVerificationsScreen = lazy(() => import('./components/AdminVerificationsScreen'));
const AdminEnquiriesScreen = lazy(() => import('./components/AdminEnquiriesScreen'));
const AccessStoppedScreen = lazy(() => import('./components/AccessStoppedScreen'));
const CandidatePaymentProofsScreen = lazy(() => import('./components/CandidatePaymentProofsScreen'));
const AdminPaymentProofsScreen = lazy(() => import('./components/AdminPaymentProofsScreen'));

const SESSION_STORAGE_KEY = 'stepway_active_session';

function loadInitialSession() {
  try {
    const navEntries = window.performance?.getEntriesByType?.('navigation');
    const navType = navEntries && navEntries.length > 0 ? navEntries[0].type : '';
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    // Log out on explicit page refresh OR when redirected back to /login from an external portal
    if (navType === 'reload' || window.location.pathname === '/login') {
      if (raw && window.location.pathname === '/login') {
        try {
          const parsed = JSON.parse(raw);
          if (parsed?.email) {
            axios.post(`${API_BASE}/auth/logout`, { email: parsed.email }).catch(() => {});
          }
        } catch {
          // Ignore malformed storage
        }
      }
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function App() {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(() => loadInitialSession());
  const [activeScreen, setActiveScreen] = useState(() => {
    const initial = loadInitialSession();
    return initial?.role === 'ADMIN' ? 'approvals' : 'welcome';
  });
  const [pendingDetails, setPendingDetails] = useState(null);
  const [profile, setProfile] = useState(null);
  const [sessionNotice, setSessionNotice] = useState('');
  const [adminNotifications, setAdminNotifications] = useState([]);
  const [unreadNotifCount, setUnreadNotifCount] = useState(0);
  const [enquiryBadgeCount, setEnquiryBadgeCount] = useState(0);
  const [pendingProofsCount, setPendingProofsCount] = useState(0);
  const [sseRefreshKey, setSseRefreshKey] = useState(0);
  const [liveToast, setLiveToast] = useState(null);

  const fetchPendingProofsCount = useCallback(() => {
    if (currentUser?.role === 'ADMIN') {
      axios.get(`${API_BASE}/admin/payment-proofs?status=PENDING`)
        .then(res => {
          if (res.data?.success) {
            setPendingProofsCount(res.data.pendingCount || 0);
          }
        })
        .catch(() => {});
    }
  }, [currentUser]);

  useEffect(() => {
    fetchPendingProofsCount();
  }, [fetchPendingProofsCount, activeScreen]);

  const fetchProfile = useCallback((email) => {
    const targetEmail = email;
    if (!targetEmail) return;
    axios.get(`${API_BASE}/profile?email=${encodeURIComponent(targetEmail)}`)
      .then(res => {
        setProfile(res.data);
      })
      .catch(err => {
        console.error('Failed to load profile from MongoDB:', err);
      });
  }, []);

  const revokeStudentSession = useCallback((noticeText) => {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
    setCurrentUser(null);
    setProfile(null);
    setPendingDetails(null);
    setActiveScreen('welcome');
    setSessionNotice(noticeText || 'Your Portal Access has been Stopped. Contact admin for further updates');
    navigate('/login');
  }, [navigate]);

  // Admin live notifications + SSE stream for enquiry:new and enquiry:due
  const fetchAdminNotifications = useCallback(async () => {
    if (currentUser?.role !== 'ADMIN' || !currentUser?.email || !currentUser?.token) return;
    try {
      const res = await axios.get(`${API_BASE}/admin/notifications`, {
        headers: {
          'X-Admin-Email': currentUser.email,
          'X-Admin-Token': currentUser.token
        }
      });
      setAdminNotifications(res.data?.items || []);
      setUnreadNotifCount(res.data?.unreadTotal || 0);
      setEnquiryBadgeCount(res.data?.badgeCount || 0);
    } catch {
      // Ignore transient errors
    }
  }, [currentUser]);

  const handleMarkNotificationRead = useCallback(async (id) => {
    if (currentUser?.role !== 'ADMIN' || !currentUser?.email || !currentUser?.token) return;
    try {
      await axios.patch(`${API_BASE}/admin/notifications/${id}/read`, {}, {
        headers: {
          'X-Admin-Email': currentUser.email,
          'X-Admin-Token': currentUser.token
        }
      });
      fetchAdminNotifications();
    } catch {
      // Ignore
    }
  }, [currentUser, fetchAdminNotifications]);

  useEffect(() => {
    if (currentUser?.role !== 'ADMIN' || !currentUser?.email || !currentUser?.token) return;
    fetchAdminNotifications();

    const streamUrl = `${API_BASE}/admin/enquiries/stream?email=${encodeURIComponent(currentUser.email)}&token=${encodeURIComponent(currentUser.token)}`;
    const eventSource = new EventSource(streamUrl);

    const onAlertEvent = (evt) => {
      try {
        const data = JSON.parse(evt.data);
        const msg = data?.notification?.message || 'New enquiry update';
        setLiveToast({ id: Date.now(), text: msg });
        setTimeout(() => setLiveToast((prev) => (prev && Date.now() - prev.id >= 5500 ? null : prev)), 6000);
        setSseRefreshKey((k) => k + 1);
        fetchAdminNotifications();
      } catch {
        // Ignore malformed event
      }
    };

    eventSource.addEventListener('enquiry:new', onAlertEvent);
    eventSource.addEventListener('enquiry:due', onAlertEvent);

    return () => {
      eventSource.removeEventListener('enquiry:new', onAlertEvent);
      eventSource.removeEventListener('enquiry:due', onAlertEvent);
      eventSource.close();
    };
  }, [currentUser, fetchAdminNotifications]);

  const notificationsProps = currentUser?.role === 'ADMIN'
    ? {
        notifications: adminNotifications,
        unreadCount: unreadNotifCount,
        onMarkRead: handleMarkNotificationRead
      }
    : null;

  // Enforce single active browser session: if the user logs in from another browser, log this session out immediately
  useEffect(() => {
    if (!currentUser?.email || !currentUser?.token) return;

    let cancelled = false;
    const verifySingleSession = () => {
      axios.get(
        `${API_BASE}/auth/verify-session?email=${encodeURIComponent(currentUser.email)}&token=${encodeURIComponent(currentUser.token)}`
      ).catch((err) => {
        if (cancelled) return;
        if (err.response?.status === 401) {
          revokeStudentSession(
            err.response?.data?.message ||
            'You have been logged out because your account was signed in from another browser.'
          );
        }
      });
    };

    verifySingleSession();
    if (!profile) {
      fetchProfile(currentUser.email);
    }
    const intervalId = setInterval(verifySingleSession, 4000);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        verifySingleSession();
      }
    };
    window.addEventListener('focus', verifySingleSession);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelled = true;
      clearInterval(intervalId);
      window.removeEventListener('focus', verifySingleSession);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [currentUser, revokeStudentSession]);

  // Continuously verify live DB access: payment verification permits login; portal access controls practice portals
  useEffect(() => {
    if (!currentUser || currentUser.role === 'ADMIN') return;

    let cancelled = false;
    const verifyAccess = () => {
      axios.get(`${API_BASE}/auth/status?email=${encodeURIComponent(currentUser.email)}`)
        .then((res) => {
          if (cancelled) return;
          const data = res.data;
          // When portal access is offed, show dashboard as it is! Never kick out to access-stopped
          if (activeScreen === 'access-stopped') {
            setActiveScreen('welcome');
          }
          // If payment verification / approval was revoked
          if (!data?.isApproved && !data?.paymentVerified) {
            revokeStudentSession('Your account is under review or approval has been revoked.');
            return;
          }
          // If previously stopped and now active, return to welcome
          if (activeScreen === 'access-stopped' && (data?.isApproved || data?.paymentVerified)) {
            setActiveScreen('welcome');
          }
          setProfile((prev) => {
            if (!prev) return prev;
            return {
              ...prev,
              portalAccessEnabled: Boolean(data?.portalAccessEnabled),
              paymentVerified: Boolean(data?.paymentVerified)
            };
          });
        })
        .catch(() => {
          // Ignore transient network hiccups
        });
    };

    verifyAccess();
    const intervalId = setInterval(verifyAccess, 5000);
    window.addEventListener('focus', verifyAccess);

    return () => {
      cancelled = true;
      clearInterval(intervalId);
      window.removeEventListener('focus', verifyAccess);
    };
  }, [currentUser, activeScreen, revokeStudentSession]);

  // Dynamic client IP synchronization across networks without page refresh
  const syncNetworkIp = useCallback(async (source = 'PERIODIC_CHECK') => {
    if (!currentUser?.email || currentUser.role === 'ADMIN') return;

    try {
      let clientDetectedIp = '';
      try {
        const ipRes = await fetch('https://api.ipify.org?format=json', { signal: AbortSignal.timeout(2500) });
        if (ipRes.ok) {
          const data = await ipRes.json();
          clientDetectedIp = data?.ip || '';
        }
      } catch {
        // Fall back to server extraction
      }

      const res = await axios.post(`${API_BASE}/auth/sync-ip`, {
        email: currentUser.email,
        ipAddress: clientDetectedIp,
        source: source
      }, { timeout: 4000 });

      if (res.data?.success && res.data?.currentIp) {
        setProfile((prev) => prev ? { ...prev, ipAddress: res.data.currentIp } : prev);
        if (res.data?.changed) {
          console.log(`[Network IP] Synced updated IP: ${res.data.currentIp} (source: ${source})`);
        }
      }
    } catch (err) {
      console.warn('[Network IP] Failed to sync IP:', err?.message);
    }
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser || currentUser.role === 'ADMIN') return;

    const handleOnline = () => syncNetworkIp('ONLINE_EVENT');
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncNetworkIp('TAB_VISIBLE');
      }
    };

    window.addEventListener('online', handleOnline);
    document.addEventListener('visibilitychange', handleVisibility);
    // Light periodic check every 60 seconds
    const periodicTimer = setInterval(() => syncNetworkIp('PERIODIC_CHECK'), 60000);

    return () => {
      window.removeEventListener('online', handleOnline);
      document.removeEventListener('visibilitychange', handleVisibility);
      clearInterval(periodicTimer);
    };
  }, [currentUser, syncNetworkIp]);

  // Merge DB user role/course metadata with fetched profile so there is no hardcoded role fallback
  const effectiveProfile = currentUser
    ? {
        ...(profile || {}),
        role: currentUser.role,
        name: profile?.name || currentUser.name,
        email: profile?.email || currentUser.email,
        sessionToken: currentUser.token
      }
    : profile;

  const handleLoginSuccess = (authData) => {
    setSessionNotice('');
    try {
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(authData));
    } catch {
      // Ignore storage quota errors
    }
    setCurrentUser(authData);
    if (authData.role === 'ADMIN') {
      setActiveScreen('approvals');
    } else if (authData.status === 'ACCESS_DISABLED') {
      setActiveScreen('access-stopped');
    } else {
      setActiveScreen('welcome');
    }
    fetchProfile(authData.email);
  };

  const handleLogout = () => {
    const emailToClear = currentUser?.email;
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
    if (emailToClear) {
      axios.post(`${API_BASE}/auth/logout`, { email: emailToClear }).catch(() => {});
    }
    setCurrentUser(null);
    setActiveScreen('welcome');
    setProfile(null);
    setPendingDetails(null);
    setSessionNotice('');
    navigate('/login');
  };

  const handleProfileUpdated = (updatedProfile) => {
    setProfile(updatedProfile);
  };

  const handleRegistrationSubmitted = (details) => {
    setPendingDetails(details);
    navigate('/under-review');
  };

  const handleUnderReviewDetected = (details) => {
    setPendingDetails(details);
    navigate('/under-review');
  };

  return (
    <>
      {/* Continuously moving ambient glass background across all screens */}
      <AnimatedBackground />

      {/* Main Screen Router */}
      <Suspense fallback={null}>
      {!currentUser ? (
        <Routes>
          <Route path="/" element={<CoursePage />} />
          <Route path="/real-time-practice" element={<PracticePage />} />
          <Route path="/success-stories" element={<SuccessStoriesPage />} />
          <Route path="/reviews-ratings" element={<ReviewsPage />} />
          <Route path="/job-portal" element={<JobPortalPage />} />
          <Route
            path="/login"
            element={
              ACTION_LINKS.loginMode === 'coming-soon' ? (
                <PublicLayout
                  title="Login — Stepway Trainings"
                  description="Student and Admin Login destination for Stepway Trainings."
                >
                  <section className="sw-section sw-section-cream">
                    <div className="sw-container">
                      <div className="sw-empty-placeholder-card">
                        <h1 className="sw-placeholder-heading">Login Coming Soon</h1>
                        <p className="sw-placeholder-text">
                          The Login URL has not been configured yet. Configure{' '}
                          <code>ACTION_LINKS.loginMode</code> or <code>ACTION_LINKS.loginUrl</code>{' '}
                          in <code>frontend/src/config/siteConfig.js</code>.
                        </p>
                      </div>
                    </div>
                  </section>
                </PublicLayout>
              ) : (
                <LoginPage
                  onLoginSuccess={handleLoginSuccess}
                  onNavigateToRegister={() => navigate('/register')}
                  onUnderReview={handleUnderReviewDetected}
                  onBackToHome={() => navigate('/')}
                  externalError={sessionNotice}
                />
              )
            }
          />
          <Route
            path="/register"
            element={
              <RegistrationPage
                onNavigateToLogin={() => navigate('/login')}
                onRegistrationSubmitted={handleRegistrationSubmitted}
              />
            }
          />
          <Route
            path="/under-review"
            element={
              <UnderReviewScreen
                registrationDetails={pendingDetails}
                onNavigateToLogin={() => navigate('/login')}
              />
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      ) : (
        <div className="portal-app-wrapper">
          {activeScreen === 'welcome' && (
            <WelcomeScreen
              profile={effectiveProfile}
              onNavigate={setActiveScreen}
              onLogout={handleLogout}
            />
          )}

          {activeScreen === 'account' && (
            <AccountDetailsScreen
              profile={effectiveProfile}
              onNavigate={setActiveScreen}
              onLogout={handleLogout}
            />
          )}

          {activeScreen === 'edit-profile' && (
            <EditProfileScreen
              profile={effectiveProfile}
              onProfileUpdated={handleProfileUpdated}
              onNavigate={setActiveScreen}
              onLogout={handleLogout}
            />
          )}

          {activeScreen === 'portals' && (
            <PortalsScreen
              profile={effectiveProfile}
              onNavigate={setActiveScreen}
              onLogout={handleLogout}
              onAccessRevoked={revokeStudentSession}
            />
          )}

          {activeScreen === 'payments' && (
            <CandidatePaymentProofsScreen
              profile={effectiveProfile}
              onNavigate={setActiveScreen}
              onLogout={handleLogout}
            />
          )}

          {activeScreen === 'approvals' && (
            <AdminApprovalsScreen
              profile={effectiveProfile}
              onNavigate={setActiveScreen}
              onLogout={handleLogout}
              notificationsProps={notificationsProps}
              enquiryBadgeCount={enquiryBadgeCount}
            />
          )}

          {activeScreen === 'verifications' && (
            <AdminVerificationsScreen
              profile={effectiveProfile}
              onNavigate={setActiveScreen}
              onLogout={handleLogout}
              notificationsProps={notificationsProps}
              enquiryBadgeCount={enquiryBadgeCount}
            />
          )}

          {activeScreen === 'enquiries' && (
            <AdminEnquiriesScreen
              profile={effectiveProfile}
              onNavigate={setActiveScreen}
              onLogout={handleLogout}
              notificationsProps={notificationsProps}
              enquiryBadgeCount={enquiryBadgeCount}
              sseRefreshKey={sseRefreshKey}
              onCountsUpdated={fetchAdminNotifications}
            />
          )}

          {activeScreen === 'admin-payments' && (
            <AdminPaymentProofsScreen
              profile={effectiveProfile}
              onNavigate={setActiveScreen}
              onLogout={handleLogout}
            />
          )}

          {liveToast && currentUser?.role === 'ADMIN' && (
            <div className="enq-live-toast glossy-card" role="status">
              <span>{liveToast.text}</span>
              <button type="button" onClick={() => { setActiveScreen('enquiries'); setLiveToast(null); }}>
                View
              </button>
              <button type="button" onClick={() => setLiveToast(null)} aria-label="Dismiss alert">✕</button>
            </div>
          )}

          {activeScreen === 'access-stopped' && (
            <AccessStoppedScreen
              profile={effectiveProfile}
              onLogout={handleLogout}
            />
          )}
        </div>
      )}
      </Suspense>
    </>
  );
}

export default App;
