import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import AnimatedBackground from './components/AnimatedBackground';
import LoginPage from './components/LoginPage';
import RegistrationPage from './components/RegistrationPage';
import UnderReviewScreen from './components/UnderReviewScreen';
import WelcomeScreen from './components/WelcomeScreen';
import AccountDetailsScreen from './components/AccountDetailsScreen';
import EditProfileScreen from './components/EditProfileScreen';
import PortalsScreen from './components/PortalsScreen';
import AdminApprovalsScreen from './components/AdminApprovalsScreen';
import AdminVerificationsScreen from './components/AdminVerificationsScreen';
import AccessStoppedScreen from './components/AccessStoppedScreen';
import { API_BASE } from './config/api';
import './App.css';

function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [authScreen, setAuthScreen] = useState('login'); // 'login' | 'register' | 'under-review'
  const [activeScreen, setActiveScreen] = useState('welcome');
  const [pendingDetails, setPendingDetails] = useState(null);
  const [profile, setProfile] = useState(null);
  const [sessionNotice, setSessionNotice] = useState('');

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
    setCurrentUser(null);
    setProfile(null);
    setPendingDetails(null);
    setActiveScreen('welcome');
    setAuthScreen('login');
    setSessionNotice(noticeText || 'Your Portal Access has been Stopped. Contact admin for further updates');
  }, []);

  // Continuously verify live DB access so if Admin flips Portal Access OFF, active student sessions transition to access-stopped
  useEffect(() => {
    if (!currentUser || currentUser.role === 'ADMIN') return;

    let cancelled = false;
    const verifyAccess = () => {
      axios.get(`${API_BASE}/auth/status?email=${encodeURIComponent(currentUser.email)}`)
        .then((res) => {
          if (cancelled) return;
          const data = res.data;
          if (!data?.portalAccessEnabled || !data?.isApproved) {
            setActiveScreen('access-stopped');
            return;
          }
          if (activeScreen === 'access-stopped' && data?.portalAccessEnabled) {
            setActiveScreen('welcome');
          }
          fetchProfile(currentUser.email);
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
  }, [currentUser, activeScreen, fetchProfile, revokeStudentSession]);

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
    ? { ...(profile || {}), role: currentUser.role, name: profile?.name || currentUser.name, email: profile?.email || currentUser.email }
    : profile;

  const handleLoginSuccess = (authData) => {
    setSessionNotice('');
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
    setCurrentUser(null);
    setAuthScreen('login');
    setActiveScreen('welcome');
    setProfile(null);
    setPendingDetails(null);
    setSessionNotice('');
  };

  const handleProfileUpdated = (updatedProfile) => {
    setProfile(updatedProfile);
  };

  const handleRegistrationSubmitted = (details) => {
    setPendingDetails(details);
    setAuthScreen('under-review');
  };

  const handleUnderReviewDetected = (details) => {
    setPendingDetails(details);
    setAuthScreen('under-review');
  };

  return (
    <>
      {/* Continuously moving ambient glass background across all screens */}
      <AnimatedBackground />

      {/* Main Screen Router */}
      {!currentUser ? (
        <>
          {authScreen === 'login' && (
            <LoginPage
              onLoginSuccess={handleLoginSuccess}
              onNavigateToRegister={() => setAuthScreen('register')}
              onUnderReview={handleUnderReviewDetected}
              externalError={sessionNotice}
            />
          )}

          {authScreen === 'register' && (
            <RegistrationPage
              onNavigateToLogin={() => setAuthScreen('login')}
              onRegistrationSubmitted={handleRegistrationSubmitted}
            />
          )}

          {authScreen === 'under-review' && (
            <UnderReviewScreen
              registrationDetails={pendingDetails}
              onNavigateToLogin={() => setAuthScreen('login')}
            />
          )}
        </>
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

          {activeScreen === 'approvals' && (
            <AdminApprovalsScreen
              profile={effectiveProfile}
              onNavigate={setActiveScreen}
              onLogout={handleLogout}
            />
          )}

          {activeScreen === 'verifications' && (
            <AdminVerificationsScreen
              profile={effectiveProfile}
              onNavigate={setActiveScreen}
              onLogout={handleLogout}
            />
          )}

          {activeScreen === 'access-stopped' && (
            <AccessStoppedScreen
              profile={effectiveProfile}
              onLogout={handleLogout}
            />
          )}
        </div>
      )}
    </>
  );
}

export default App;
