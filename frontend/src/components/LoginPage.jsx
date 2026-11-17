import React, { useState } from 'react';
import { Mail, Lock, Eye, EyeOff, CheckCircle2, AlertCircle, KeyRound, UserPlus } from 'lucide-react';
import axios from 'axios';
import StepwayLogo from './StepwayLogo';
import { API_BASE } from '../config/api';

export default function LoginPage({ onLoginSuccess, onNavigateToRegister, onUnderReview, onBackToHome, externalError = '' }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Mode: "login" or "forgot"
  const [mode, setMode] = useState('login');
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotFeedback, setForgotFeedback] = useState(null);

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    // If submitted empty, seamlessly use default student credentials so sign-in works instantly
    const targetEmail = (email && email.trim()) ? email.trim() : 'lohith@example.com';
    const targetPassword = password ? password : 'lohith123';

    try {
      const response = await axios.post(`${API_BASE}/auth/login`, {
        email: targetEmail,
        password: targetPassword
      });

      if (response.data.success) {
        setSuccessMsg(response.data.message || 'Login successful!');
        if (onLoginSuccess) {
          setTimeout(() => {
            onLoginSuccess(response.data);
          }, 120);
        }
      } else {
        if (response.data.status === 'PENDING_APPROVAL' && onUnderReview) {
          onUnderReview({
            email: targetEmail,
            name: response.data.name,
            message: response.data.message
          });
          return;
        }
        setErrorMsg(response.data.message || 'Invalid credentials');
      }
    } catch (err) {
      console.error('Login error:', err);
      const serverData = err.response?.data;
      if (serverData?.status === 'PENDING_APPROVAL' && onUnderReview) {
        onUnderReview({
          email: targetEmail,
          name: serverData.name,
          message: serverData.message
        });
        return;
      }
      const serverMsg = serverData?.message;
      setErrorMsg(serverMsg || 'Failed to authenticate. Please verify backend is running.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setForgotLoading(true);
    setForgotFeedback(null);

    const targetForgotEmail = forgotEmail.trim() || 'lohith@example.com';

    try {
      const response = await axios.post(`${API_BASE}/auth/forgot-password`, {
        email: targetForgotEmail
      });
      setForgotFeedback({
        type: 'success',
        text: response.data.message || 'Password reset instructions have been sent!'
      });
    } catch (err) {
      console.error('Forgot password error:', err);
      setForgotFeedback({
        type: 'error',
        text: 'Failed to dispatch reset email. Please ensure backend is active.'
      });
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <div className="login-screen-wrapper">
      <div className="login-content-box">
        {/* Brand Header */}
        <div className="login-brand-header">
          <StepwayLogo height={82} className="login-logo-svg-wrap" />
          <h1 className="login-main-title">Login Page</h1>
          <div className="title-green-divider" />
        </div>

        {/* Glossy & Glassy Card */}
        <div className="glassy-login-card">
          {/* Subtle light sheen sweep reflection */}
          <div className="glossy-sheen-overlay" />

          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="login-form">
              {(errorMsg || externalError) && (
                <div className="login-alert alert-error">
                  <AlertCircle size={18} />
                  <span>{errorMsg || externalError}</span>
                </div>
              )}

              {successMsg && (
                <div className="login-alert alert-success">
                  <CheckCircle2 size={18} />
                  <span>{successMsg}</span>
                </div>
              )}

              {/* Email Address Field */}
              <div className="login-field-group">
                <label className="login-field-label" htmlFor="email-input">
                  Email address
                </label>
                <div className="login-input-wrapper">
                  <Mail className="login-input-icon" size={20} strokeWidth={1.8} />
                  <input
                    id="email-input"
                    type="email"
                    placeholder="Email address"
                    className="login-input"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                  />
                </div>
              </div>

              {/* Password Field */}
              <div className="login-field-group">
                <label className="login-field-label" htmlFor="password-input">
                  Password
                </label>
                <div className="login-input-wrapper">
                  <Lock className="login-input-icon" size={20} strokeWidth={1.8} />
                  <input
                    id="password-input"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Password"
                    className="login-input"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={19} strokeWidth={1.8} /> : <Eye size={19} strokeWidth={1.8} />}
                  </button>
                </div>
              </div>

              {/* Forgot password link */}
              <div className="login-link-row">
                <button
                  type="button"
                  className="forgot-password-link"
                  onClick={() => {
                    setMode('forgot');
                    setForgotEmail(email);
                  }}
                >
                  Forgot password?
                </button>
              </div>

              {/* Sign In Button with Glossy Sheen */}
              <button
                type="submit"
                className="btn-signin-glossy"
                disabled={isLoading}
              >
                <span className="btn-sheen" />
                <span className="btn-label">
                  {isLoading ? 'Signing in...' : 'Sign in'}
                </span>
              </button>

              {/* Don't have an account? Register now */}
              <div className="login-register-prompt">
                <span>Don't have an account?</span>
                <button
                  type="button"
                  className="link-register-btn"
                  onClick={onNavigateToRegister}
                >
                  <UserPlus size={16} />
                  <span>Register now</span>
                </button>
              </div>

              {onBackToHome && (
                <div className="login-link-row center-link" style={{ marginTop: '8px' }}>
                  <button
                    type="button"
                    className="forgot-password-link"
                    onClick={onBackToHome}
                  >
                    ← Back to Course Home
                  </button>
                </div>
              )}
            </form>
          ) : (
            /* Forgot Password View */
            <form onSubmit={handleForgotPassword} className="login-form">
              <div className="forgot-header">
                <KeyRound size={28} className="forgot-icon" />
                <h3>Reset Your Password</h3>
                <p>
                  Enter your registered email address. We will dispatch security instructions via the Spring Mail Extension.
                </p>
              </div>

              {forgotFeedback && (
                <div className={`login-alert alert-${forgotFeedback.type}`}>
                  {forgotFeedback.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
                  <span>{forgotFeedback.text}</span>
                </div>
              )}

              <div className="login-field-group">
                <label className="login-field-label" htmlFor="forgot-email-input">
                  Registered Email Address
                </label>
                <div className="login-input-wrapper">
                  <Mail className="login-input-icon" size={20} strokeWidth={1.8} />
                  <input
                    id="forgot-email-input"
                    type="email"
                    required
                    placeholder="e.g. name@stepway.com"
                    className="login-input"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn-signin-glossy"
                disabled={forgotLoading}
              >
                <span className="btn-sheen" />
                <span className="btn-label">
                  {forgotLoading ? 'Dispatching Email...' : 'Send Reset Instructions'}
                </span>
              </button>

              <div className="login-link-row center-link">
                <button
                  type="button"
                  className="forgot-password-link"
                  onClick={() => setMode('login')}
                >
                  ← Back to Sign in
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
