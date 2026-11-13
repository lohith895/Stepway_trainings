import React, { useState, useEffect, useCallback } from 'react';
import {
  User,
  Mail,
  Phone,
  MapPin,
  Hash,
  Building2,
  Compass,
  Globe,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  RefreshCw
} from 'lucide-react';
import axios from 'axios';
import StepwayLogo from './StepwayLogo';
import { API_BASE } from '../config/api';

export default function RegistrationPage({ onNavigateToLogin, onRegistrationSubmitted }) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    pincode: '',
    city: '',
    state: '',
    ipAddress: '',
    password: '',
    confirmPassword: ''
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingIp, setIsFetchingIp] = useState(false);
  const [ipFetchError, setIpFetchError] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const fetchNetworkIp = useCallback(async () => {
    setIsFetchingIp(true);
    setIpFetchError('');
    // Ensure field is empty while fetching
    setFormData((prev) => ({ ...prev, ipAddress: '' }));

    // 1. Primary: Query backend client-ip endpoint (extracts real client IP from reverse proxy headers)
    try {
      const res = await axios.get(`${API_BASE}/auth/client-ip`, { timeout: 4000 });
      const serverIp = res.data?.ip;
      const isLoopback = res.data?.isLoopback;
      // If server returned a real client IP (non-loopback behind reverse proxy or remote network), use it
      if (serverIp && typeof serverIp === 'string' && serverIp.trim() && !isLoopback && serverIp !== '127.0.0.1' && serverIp !== '::1') {
        const cleaned = serverIp.replace(/^::ffff:/, '').trim();
        setFormData((prev) => ({ ...prev, ipAddress: cleaned }));
        setIsFetchingIp(false);
        return;
      }
    } catch (err) {
      console.warn('[IP fetch] Backend /client-ip failed:', err?.message);
    }

    // 2. Fallback: If running on local dev loopback (127.0.0.1) or backend proxy header missing, query public IP providers
    const publicProviders = [
      { url: 'https://api.ipify.org?format=json', key: 'ip' },
      { url: 'https://api64.ipify.org?format=json', key: 'ip' },
      { url: 'https://ipinfo.io/json', key: 'ip' },
      { url: 'https://api.seeip.org/jsonip', key: 'ip' }
    ];

    for (const provider of publicProviders) {
      try {
        const response = await fetch(provider.url, {
          method: 'GET',
          headers: { Accept: 'application/json' },
          signal: AbortSignal.timeout(3000)
        });
        if (response.ok) {
          const data = await response.json();
          let detectedIp = data?.[provider.key];
          if (detectedIp && typeof detectedIp === 'string' && detectedIp.trim()) {
            detectedIp = detectedIp.replace(/^::ffff:/, '').trim();
            setFormData((prev) => ({ ...prev, ipAddress: detectedIp }));
            setIsFetchingIp(false);
            return;
          }
        }
      } catch (err) {
        console.warn(`[IP fetch] ${provider.url} failed:`, err?.message);
      }
    }

    // 3. JSONP fallback for ipify (ad-blocker immune)
    try {
      const jsonpIp = await new Promise((resolve, reject) => {
        const callbackName = `__stepway_cb_${Date.now()}`;
        const script = document.createElement('script');
        const timeoutId = setTimeout(() => {
          cleanup();
          reject(new Error('JSONP timeout'));
        }, 3000);

        function cleanup() {
          clearTimeout(timeoutId);
          delete window[callbackName];
          if (script.parentNode) script.parentNode.removeChild(script);
        }

        window[callbackName] = (data) => {
          cleanup();
          if (data && data.ip) resolve(data.ip);
          else reject(new Error('No IP in response'));
        };

        script.src = `https://api.ipify.org?format=jsonp&callback=${callbackName}`;
        script.onerror = () => {
          cleanup();
          reject(new Error('Script load error'));
        };
        document.body.appendChild(script);
      });

      if (jsonpIp && typeof jsonpIp === 'string' && jsonpIp.trim()) {
        const cleaned = jsonpIp.replace(/^::ffff:/, '').trim();
        setFormData((prev) => ({ ...prev, ipAddress: cleaned }));
        setIsFetchingIp(false);
        return;
      }
    } catch (jsonpErr) {
      console.warn('[IP fetch] JSONP fallback failed:', jsonpErr?.message);
    }

    // 4. If all detection attempts fail: keep field EMPTY, show error with Retry option, block submission
    setFormData((prev) => ({ ...prev, ipAddress: '' }));
    setIsFetchingIp(false);
    setIpFetchError('Unable to detect network IP address. Please check your connection and click Retry.');
  }, []);

  useEffect(() => {
    fetchNetworkIp();
  }, [fetchNetworkIp]);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errorMsg) setErrorMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (isFetchingIp) {
      setErrorMsg('Please wait for IP detection to complete.');
      return;
    }

    if (!formData.ipAddress || !formData.ipAddress.trim() || ipFetchError) {
      setErrorMsg('IP address detection failed or is missing. Please click Retry to detect your network IP before registering.');
      return;
    }

    // Strict validation for all mandatory fields
    const mandatoryFields = [
      { key: 'name', label: 'Full Name' },
      { key: 'email', label: 'Email address' },
      { key: 'phone', label: 'Phone number' },
      { key: 'ipAddress', label: 'IP address' },
      { key: 'address', label: 'Address' },
      { key: 'city', label: 'City' },
      { key: 'state', label: 'State' },
      { key: 'pincode', label: 'Pincode' },
      { key: 'password', label: 'Password' },
      { key: 'confirmPassword', label: 'Confirm password' }
    ];

    for (const field of mandatoryFields) {
      if (!formData[field.key] || !formData[field.key].trim()) {
        setErrorMsg(`"${field.label}" is required. All fields are mandatory.`);
        return;
      }
    }

    if (formData.password !== formData.confirmPassword) {
      setErrorMsg('Password and Confirm Password do not match.');
      return;
    }

    if (formData.password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    setIsLoading(true);

    try {
      const response = await axios.post(`${API_BASE}/auth/register`, {
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        address: formData.address.trim(),
        pincode: formData.pincode.trim(),
        city: formData.city.trim(),
        state: formData.state.trim(),
        ipAddress: formData.ipAddress.trim(),
        password: formData.password,
        confirmPassword: formData.confirmPassword
      });

      if (response.data) {
        // Registration submitted -> Transition to Under Review screen
        if (onRegistrationSubmitted) {
          onRegistrationSubmitted({
            ...formData,
            trainingId: response.data.trainingId || 'ST-2026-NEW',
            message: response.data.message || 'Your details are under review. Please contact admin for approval.'
          });
        }
      }
    } catch (err) {
      console.error('Registration failed:', err);
      const serverMsg = err.response?.data?.message;
      setErrorMsg(serverMsg || 'Failed to submit registration. Please verify connection to server.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-screen-wrapper">
      <div className="register-content-box">
        {/* Brand Header */}
        <div className="login-brand-header">
          <StepwayLogo height={76} className="login-logo-svg-wrap" />
          <h1 className="login-main-title">Stepway Trainings Registration page</h1>
          <div className="title-green-divider" />
        </div>

        {/* Glassy Registration Card */}
        <div className="glassy-login-card glassy-register-card">
          <div className="glossy-sheen-overlay" />

          {errorMsg && (
            <div className="login-alert alert-error">
              <AlertCircle size={18} />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="reg-form-element">
            <div className="reg-fields-grid">
              {/* Full Name */}
              <div className="reg-field-group">
                <label className="reg-field-label">Full Name *</label>
                <div className="reg-input-wrapper">
                  <User className="reg-input-icon" size={19} />
                  <input
                    type="text"
                    required
                    placeholder="Full name"
                    value={formData.name}
                    onChange={(e) => handleChange('name', e.target.value)}
                    className="reg-input"
                  />
                </div>
              </div>

              {/* Email */}
              <div className="reg-field-group">
                <label className="reg-field-label">Email address *</label>
                <div className="reg-input-wrapper">
                  <Mail className="reg-input-icon" size={19} />
                  <input
                    type="email"
                    required
                    placeholder="Email address"
                    value={formData.email}
                    onChange={(e) => handleChange('email', e.target.value)}
                    className="reg-input"
                  />
                </div>
              </div>

              {/* Phone Number */}
              <div className="reg-field-group">
                <label className="reg-field-label">Phone number *</label>
                <div className="reg-input-wrapper">
                  <Phone className="reg-input-icon" size={19} />
                  <input
                    type="tel"
                    required
                    placeholder="Phone number"
                    value={formData.phone}
                    onChange={(e) => handleChange('phone', e.target.value)}
                    className="reg-input"
                  />
                </div>
              </div>

              {/* Address (Spans Full Width on Desktop) */}
              <div className="reg-field-group reg-full-col">
                <label className="reg-field-label">Address *</label>
                <div className="reg-input-wrapper">
                  <MapPin className="reg-input-icon" size={19} />
                  <input
                    type="text"
                    required
                    placeholder="Street address / Flat No."
                    value={formData.address}
                    onChange={(e) => handleChange('address', e.target.value)}
                    className="reg-input"
                  />
                </div>
              </div>

              {/* City */}
              <div className="reg-field-group">
                <label className="reg-field-label">City *</label>
                <div className="reg-input-wrapper">
                  <Building2 className="reg-input-icon" size={19} />
                  <input
                    type="text"
                    required
                    placeholder="City"
                    value={formData.city}
                    onChange={(e) => handleChange('city', e.target.value)}
                    className="reg-input"
                  />
                </div>
              </div>

              {/* State */}
              <div className="reg-field-group">
                <label className="reg-field-label">State *</label>
                <div className="reg-input-wrapper">
                  <Compass className="reg-input-icon" size={19} />
                  <input
                    type="text"
                    required
                    placeholder="State"
                    value={formData.state}
                    onChange={(e) => handleChange('state', e.target.value)}
                    className="reg-input"
                  />
                </div>
              </div>

              {/* Pincode */}
              <div className="reg-field-group">
                <label className="reg-field-label">Pincode *</label>
                <div className="reg-input-wrapper">
                  <Hash className="reg-input-icon" size={19} />
                  <input
                    type="text"
                    required
                    placeholder="Pincode (e.g. 500081)"
                    value={formData.pincode}
                    onChange={(e) => handleChange('pincode', e.target.value)}
                    className="reg-input"
                  />
                </div>
              </div>

              {/* IP Address */}
              <div className="reg-field-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label className="reg-field-label" style={{ marginBottom: 0 }}>IP address *</label>
                  {isFetchingIp ? (
                    <span style={{ fontSize: '12px', color: '#669900', display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
                      <RefreshCw size={12} className="spin-icon" />
                      Detecting IP...
                    </span>
                  ) : ipFetchError ? (
                    <button
                      type="button"
                      onClick={() => fetchNetworkIp()}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#dc2626',
                        fontSize: '12px',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '0 4px',
                        fontWeight: 600
                      }}
                    >
                      <RefreshCw size={12} />
                      Retry
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => fetchNetworkIp()}
                      title="Re-detect IP address"
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--stepway-green-accent, #669900)',
                        fontSize: '12px',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '0 4px',
                        fontWeight: 600
                      }}
                    >
                      <RefreshCw size={12} />
                      <span>Auto-detect</span>
                    </button>
                  )}
                </div>
                <div className="reg-input-wrapper">
                  <Globe className="reg-input-icon" size={19} />
                  <input
                    type="text"
                    required
                    readOnly
                    autoComplete="off"
                    name="registration_client_ip_no_autofill"
                    id="registration_client_ip"
                    placeholder={isFetchingIp ? 'Detecting IP...' : (ipFetchError ? 'IP detection failed — Click Retry' : '')}
                    value={formData.ipAddress}
                    className={`reg-input ${ipFetchError ? 'reg-input-error' : ''}`}
                    style={{
                      backgroundColor: '#f9fafb',
                      cursor: 'not-allowed',
                      color: isFetchingIp ? '#9ca3af' : '#111827'
                    }}
                  />
                </div>
                {ipFetchError && (
                  <p style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px', marginBottom: 0, display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <AlertCircle size={13} />
                    <span>{ipFetchError}</span>
                  </p>
                )}
              </div>

              {/* Password */}
              <div className="reg-field-group">
                <label className="reg-field-label">Password *</label>
                <div className="reg-input-wrapper">
                  <Lock className="reg-input-icon" size={19} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Password (min 6 characters)"
                    value={formData.password}
                    onChange={(e) => handleChange('password', e.target.value)}
                    className="reg-input"
                  />
                  <button
                    type="button"
                    className="reg-eye-btn"
                    onClick={() => setShowPassword(!showPassword)}
                    tabIndex={-1}
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {/* Confirm Password */}
              <div className="reg-field-group">
                <label className="reg-field-label">Confirm password *</label>
                <div className="reg-input-wrapper">
                  <Lock className="reg-input-icon" size={19} />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    placeholder="Confirm password"
                    value={formData.confirmPassword}
                    onChange={(e) => handleChange('confirmPassword', e.target.value)}
                    className="reg-input"
                  />
                  <button
                    type="button"
                    className="reg-eye-btn"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    tabIndex={-1}
                    aria-label="Toggle confirm password visibility"
                  >
                    {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
            </div>

            {/* Glossy Register Button */}
            <div className="reg-submit-wrap">
              <button
                type="submit"
                disabled={isLoading || isFetchingIp || !formData.ipAddress || Boolean(ipFetchError)}
                className="btn-signin-glossy reg-submit-btn"
                style={{
                  opacity: (isLoading || isFetchingIp || !formData.ipAddress || Boolean(ipFetchError)) ? 0.65 : 1,
                  cursor: (isLoading || isFetchingIp || !formData.ipAddress || Boolean(ipFetchError)) ? 'not-allowed' : 'pointer'
                }}
              >
                <span className="btn-sheen" />
                <span className="btn-label">
                  {isLoading ? 'Submitting Registration...' : isFetchingIp ? 'Detecting IP...' : 'Register →'}
                </span>
              </button>
            </div>
          </form>

          {/* Toggle back to Sign In */}
          <div className="login-register-prompt">
            <span>Already have an account?</span>
            <button
              type="button"
              className="link-register-btn"
              onClick={onNavigateToLogin}
            >
              Sign in here
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
