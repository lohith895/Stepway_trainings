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
  const [forgotStep, setForgotStep] = useState('request'); // "request" | "reset"
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotFeedback, setForgotFeedback] = useState(null);

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    const targetEmail = email.trim();
    const targetPassword = password;

    if (!targetEmail || !targetPassword) {
      setErrorMsg('Please enter both your email address and password.');
      setIsLoading(false);
      return;
    }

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

    const targetForgotEmail = forgotEmail.trim();
    if (!targetForgotEmail) {
      setForgotFeedback({ type: 'error', text: 'Please enter your registered email address.' });
      setForgotLoading(false);
      return;
    }

    try {
      const response = await axios.post(`${API_BASE}/auth/forgot-password`, {
        email: targetForgotEmail
      });
      setForgotEmail(targetForgotEmail);
      setForgotStep('reset');
      setForgotFeedback({
        type: 'success',
        text: response.data.message || 'Password reset instructions have been sent!'
      });
    } catch (err) {
      console.error('Forgot password error:', err);
      setForgotFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to dispatch reset email. Please ensure backend is active.'
      });
    } finally {
      setForgotLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setForgotFeedback(null);

    const trimmedCode = resetCode.trim().toUpperCase();
    if (!trimmedCode) {
      setForgotFeedback({ type: 'error', text: 'Please enter the 6-digit reset code from your email.' });
      return;
    }
    if (newPassword.length < 6) {
      setForgotFeedback({ type: 'error', text: 'New password must be at least 6 characters.' });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setForgotFeedback({ type: 'error', text: 'Passwords do not match.' });
      return;
    }

    setForgotLoading(true);
    try {
      const response = await axios.post(`${API_BASE}/auth/reset-password`, {
        email: forgotEmail.trim(),
        resetCode: trimmedCode,
        newPassword
      });

      setEmail(forgotEmail.trim());
      setPassword('');
      setErrorMsg('');
      setSuccessMsg(
        response.data.message || 'Password has been successfully updated. You can now sign in with your new password.'
      );
      setResetCode('');
      setNewPassword('');
      setConfirmNewPassword('');
      setForgotStep('request');
      setForgotFeedback(null);
      setMode('login');
    } catch (err) {
      console.error('Reset password error:', err);
      setForgotFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Invalid or expired reset code. Please check the code and try again.'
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
                    required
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
                    required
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
                    setForgotStep('request');
                    setForgotFeedback(null);
                    setResetCode('');
                    setNewPassword('');
                    setConfirmNewPassword('');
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
          ) : forgotStep === 'request' ? (
            /* Forgot Password Step 1: Request Reset Code */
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
                  onClick={() => {
                    setMode('login');
                    setForgotStep('request');
                    setForgotFeedback(null);
                  }}
                >
                  ← Back to Sign in
                </button>
              </div>
            </form>
          ) : (
            /* Forgot Password Step 2: Enter Reset Code & New Password */
            <form onSubmit={handleResetPassword} className="login-form">
              <div className="forgot-header">
                <KeyRound size={28} className="forgot-icon" />
                <h3>Enter Reset Code</h3>
                <p>
                  Enter the 6-character security code sent to <strong>{forgotEmail}</strong> and set your new password.
                </p>
              </div>

              {forgotFeedback && (
                <div className={`login-alert alert-${forgotFeedback.type}`}>
                  {forgotFeedback.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
                  <span>{forgotFeedback.text}</span>
                </div>
              )}

              <div className="login-field-group">
                <label className="login-field-label" htmlFor="reset-code-input">
                  Security Reset Code
                </label>
                <div className="login-input-wrapper">
                  <KeyRound className="login-input-icon" size={20} strokeWidth={1.8} />
                  <input
                    id="reset-code-input"
                    type="text"
                    required
                    maxLength={6}
                    placeholder="e.g. E4F004"
                    className="login-input"
                    style={{ letterSpacing: '0.15em', fontWeight: 600 }}
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value.toUpperCase())}
                    autoComplete="one-time-code"
                  />
                </div>
              </div>

              <div className="login-field-group">
                <label className="login-field-label" htmlFor="new-password-input">
                  New Password
                </label>
                <div className="login-input-wrapper">
                  <Lock className="login-input-icon" size={20} strokeWidth={1.8} />
                  <input
                    id="new-password-input"
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    placeholder="At least 6 characters"
                    className="login-input"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                  >
                    {showNewPassword ? <EyeOff size={19} strokeWidth={1.8} /> : <Eye size={19} strokeWidth={1.8} />}
                  </button>
                </div>
              </div>

              <div className="login-field-group">
                <label className="login-field-label" htmlFor="confirm-new-password-input">
                  Confirm New Password
                </label>
                <div className="login-input-wrapper">
                  <Lock className="login-input-icon" size={20} strokeWidth={1.8} />
                  <input
                    id="confirm-new-password-input"
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    placeholder="Re-enter new password"
                    className="login-input"
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    autoComplete="new-password"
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
                  {forgotLoading ? 'Updating Password...' : 'Reset Password'}
                </span>
              </button>

              <div className="login-link-row" style={{ justifyContent: 'space-between', marginTop: '6px' }}>
                <button
                  type="button"
                  className="forgot-password-link"
                  onClick={() => {
                    setForgotStep('request');
                    setForgotFeedback(null);
                  }}
                >
                  ← Resend / Change Email
                </button>
                <button
                  type="button"
                  className="forgot-password-link"
                  onClick={() => {
                    setMode('login');
                    setForgotStep('request');
                    setForgotFeedback(null);
                  }}
                >
                  Back to Sign in
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
