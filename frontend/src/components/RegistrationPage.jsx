import React, { useState, useEffect, useCallback } from 'react';
import {
  User,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Building2,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  RefreshCw,
  FileText,
  CheckCircle2,
  CheckSquare,
  ShieldCheck,
  CreditCard
} from 'lucide-react';
import axios from 'axios';
import StepwayLogo from './StepwayLogo';
import { API_BASE } from '../config/api';

const QUALIFICATION_OPTIONS = [
  'B.Com (General / Computers)',
  'M.Com',
  'MBA (Finance / Other)',
  'BBA / BBM',
  'B.Sc / B.Tech / BCA',
  'Chartered Accountancy (CA Inter / Final)',
  'Graduate / Degree',
  'Post Graduate',
  'Intermediate (+2)',
  'Other'
];

export default function RegistrationPage({ onNavigateToLogin, onRegistrationSubmitted }) {
  const getTodayFormatted = () => {
    const d = new Date();
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  };

  const [formData, setFormData] = useState({
    formNo: 'STEP-2.0',
    registrationDate: getTodayFormatted(),
    // Personal Information
    name: '',
    phone: '',
    parentName: '',
    parentPhone: '',
    dob: '',
    nationality: 'Indian',
    email: '',
    qualification: 'B.Com (General / Computers)',
    gender: 'Male',
    aadhaarNo: '',
    maritalStatus: 'Single',
    timeSlot: '',
    // Address
    address: '',
    city: '',
    state: 'Andhra Pradesh',
    pincode: '',
    // Security & Credentials
    password: '',
    confirmPassword: '',
    ipAddress: '',
    batchType: 'Online',
    // Declaration & Student Signature
    studentSignature: '',
    termsAccepted: false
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
    setFormData((prev) => ({ ...prev, ipAddress: '' }));

    // 1. Primary: Query backend client-ip endpoint
    try {
      const res = await axios.get(`${API_BASE}/auth/client-ip`, { timeout: 4000 });
      const serverIp = res.data?.ip;
      const isLoopback = res.data?.isLoopback;
      if (serverIp && typeof serverIp === 'string' && serverIp.trim() && !isLoopback && serverIp !== '127.0.0.1' && serverIp !== '::1') {
        const cleaned = serverIp.replace(/^::ffff:/, '').trim();
        setFormData((prev) => ({ ...prev, ipAddress: cleaned }));
        setIsFetchingIp(false);
        return;
      }
    } catch (err) {
      console.warn('[IP fetch] Backend /client-ip failed:', err?.message);
    }

    // 2. Fallback: Query public IP providers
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

    setFormData((prev) => ({ ...prev, ipAddress: '' }));
    setIsFetchingIp(false);
    setIpFetchError('Unable to detect network IP address. Please check your connection and click Retry.');
  }, []);

  useEffect(() => {
    fetchNetworkIp();
  }, [fetchNetworkIp]);

  // Real-time date synchronization
  useEffect(() => {
    const dateInterval = setInterval(() => {
      setFormData((prev) => {
        const liveToday = getTodayFormatted();
        if (prev.registrationDate !== liveToday) {
          return { ...prev, registrationDate: liveToday };
        }
        return prev;
      });
    }, 30000);

    return () => clearInterval(dateInterval);
  }, []);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errorMsg) setErrorMsg('');
  };

  const handleAadhaarChange = (e) => {
    // Only digits, limit 12 digits
    const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 12);
    handleChange('aadhaarNo', digitsOnly);
  };

  const handlePhoneChange = (field, e) => {
    const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 10);
    handleChange(field, digitsOnly);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (isFetchingIp) {
      setErrorMsg('Please wait for IP detection to complete.');
      return;
    }

    if (!formData.ipAddress || !formData.ipAddress.trim() || ipFetchError) {
      setErrorMsg('IP address detection failed or is missing. Please click Retry before registering.');
      return;
    }

    // Required fields check
    if (!formData.name.trim()) {
      setErrorMsg('Full Name is required.');
      return;
    }
    if (!formData.phone.trim() || formData.phone.length !== 10) {
      setErrorMsg('Please enter a valid 10-digit Mobile Number.');
      return;
    }
    if (!formData.parentName.trim()) {
      setErrorMsg('Parent Name is required.');
      return;
    }
    if (!formData.parentPhone.trim() || formData.parentPhone.length !== 10) {
      setErrorMsg('Please enter a valid 10-digit Parent Mobile Number.');
      return;
    }
    if (!formData.dob.trim()) {
      setErrorMsg('Date of Birth is required.');
      return;
    }
    if (!formData.email.trim() || !formData.email.includes('@')) {
      setErrorMsg('A valid Email address is required.');
      return;
    }
    if (!formData.aadhaarNo.trim() || formData.aadhaarNo.length !== 12) {
      setErrorMsg('Please enter a valid 12-digit Aadhaar Number.');
      return;
    }
    if (!formData.address.trim()) {
      setErrorMsg('Present Address is required.');
      return;
    }
    if (!formData.city.trim()) {
      setErrorMsg('City / District is required.');
      return;
    }
    if (!formData.pincode.trim() || formData.pincode.length < 5) {
      setErrorMsg('Please enter a valid Postal Pin Code.');
      return;
    }
    if (!formData.password || formData.password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setErrorMsg('Password and Confirm Password do not match.');
      return;
    }
    if (!formData.studentSignature.trim()) {
      setErrorMsg('Please enter your full name as your digital Student Signature.');
      return;
    }
    if (!formData.termsAccepted) {
      setErrorMsg('You must declare and accept the Terms & Conditions to complete your admission.');
      return;
    }

    setIsLoading(true);

    try {
      const response = await axios.post(`${API_BASE}/auth/register`, {
        formNo: formData.formNo,
        registrationDate: formData.registrationDate,
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        parentName: formData.parentName.trim(),
        parentPhone: formData.parentPhone.trim(),
        dob: formData.dob.trim(),
        nationality: formData.nationality.trim(),
        qualification: formData.qualification.trim(),
        gender: formData.gender,
        aadhaarNo: formData.aadhaarNo.trim(),
        maritalStatus: formData.maritalStatus,
        timeSlot: formData.timeSlot,
        address: formData.address.trim(),
        pincode: formData.pincode.trim(),
        city: formData.city.trim(),
        state: formData.state.trim(),
        ipAddress: formData.ipAddress.trim(),
        batchType: formData.batchType,
        password: formData.password,
        confirmPassword: formData.confirmPassword,
        studentSignature: formData.studentSignature.trim(),
        termsAccepted: Boolean(formData.termsAccepted)
      });

      if (response.data) {
        if (onRegistrationSubmitted) {
          onRegistrationSubmitted({
            ...formData,
            trainingId: response.data.trainingId || 'ST-2026-NEW',
            applicationNumber: response.data.applicationNumber || '',
            message: response.data.message || 'Your admission form has been submitted and is under review. Please contact admin for approval.'
          });
        }
      }
    } catch (err) {
      console.error('Admission registration failed:', err);
      const serverMsg = err.response?.data?.message;
      setErrorMsg(serverMsg || 'Failed to submit admission form. Please verify connection to server.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-screen-wrapper" style={{ minHeight: '100vh', padding: '2rem 1rem' }}>
      <div className="register-content-box" style={{ maxWidth: '980px', width: '100%', margin: '0 auto' }}>
        
        {/* Brand & Admission Form Header */}
        <div className="login-brand-header" style={{ marginBottom: '1.5rem', textAlign: 'center' }}>
          <StepwayLogo height={76} className="login-logo-svg-wrap" />
          <h1 className="login-main-title" style={{ fontSize: '2.1rem', marginTop: '0.5rem' }}>
            Admission <span style={{ color: 'var(--green, #7A9A1E)' }}>Form</span>
          </h1>
          <div className="title-green-divider" style={{ margin: '0.75rem auto 1.5rem auto' }} />
        </div>

        {/* Glassy Admission Card */}
        <div className="glassy-login-card glassy-register-card" style={{ padding: '2rem 2.25rem', position: 'relative' }}>
          <div className="glossy-sheen-overlay" />

          {/* Form Meta Header Row: Date & Form Number */}
          <div style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
            padding: '0.85rem 1.25rem',
            background: 'rgba(122, 154, 30, 0.08)',
            border: '1px solid rgba(122, 154, 30, 0.25)',
            borderRadius: '10px',
            marginBottom: '1.75rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', color: '#1e293b' }}>
              <Calendar size={18} style={{ color: 'var(--green, #7A9A1E)' }} />
              <span style={{ fontWeight: 600, color: '#475569' }}>DATE OF REGISTRATION:</span>
              <input
                type="text"
                value={formData.registrationDate}
                onChange={(e) => handleChange('registrationDate', e.target.value)}
                title="Real-time date of registration (DD/MM/YYYY) - you can edit if needed"
                placeholder="DD/MM/YYYY"
                style={{
                  fontWeight: 700,
                  color: '#0f172a',
                  background: '#ffffff',
                  border: '1px solid #cbd5e1',
                  borderRadius: '6px',
                  padding: '3px 8px',
                  fontSize: '0.92rem',
                  outline: 'none',
                  width: '115px'
                }}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', color: '#1e293b' }}>
              <FileText size={18} style={{ color: 'var(--green, #7A9A1E)' }} />
              <span style={{ fontWeight: 600, color: '#475569' }}>FORM NO:</span>
              <span style={{
                background: '#ffffff',
                border: '1px solid #cbd5e1',
                borderRadius: '6px',
                padding: '3px 12px',
                fontWeight: 700,
                color: 'var(--green, #7A9A1E)',
                fontFamily: 'monospace',
                fontSize: '0.95rem',
                letterSpacing: '0.04em'
              }}>
                {formData.formNo}
              </span>
            </div>
          </div>

          {errorMsg && (
            <div className="login-alert alert-error" style={{ marginBottom: '1.5rem' }}>
              <AlertCircle size={18} />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="reg-form-element">
            
            {/* ---------------- SECTION 1: PERSONAL INFORMATION ---------------- */}
            <div style={{ marginBottom: '2rem' }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                borderBottom: '2px solid rgba(122, 154, 30, 0.35)',
                paddingBottom: '0.5rem',
                marginBottom: '1.25rem'
              }}>
                <User size={20} style={{ color: 'var(--green, #7A9A1E)' }} />
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#0f172a', margin: 0, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Personal Information
                </h3>
              </div>

              <div className="reg-fields-grid">
                {/* Full Name */}
                <div className="reg-field-group">
                  <label className="reg-field-label">Full Name *</label>
                  <div className="reg-input-wrapper">
                    <User className="reg-input-icon" size={19} />
                    <input
                      type="text"
                      required
                      placeholder="Candidate full name"
                      value={formData.name}
                      onChange={(e) => handleChange('name', e.target.value)}
                      className="reg-input"
                    />
                  </div>
                </div>

                {/* Mobile Number */}
                <div className="reg-field-group">
                  <label className="reg-field-label">Mobile Number (10 Digits) *</label>
                  <div className="reg-input-wrapper" style={{ display: 'flex', alignItems: 'center' }}>
                    <span style={{ padding: '0 8px 0 12px', color: '#64748b', fontWeight: 600, fontSize: '0.9rem' }}>+91</span>
                    <input
                      type="tel"
                      required
                      placeholder="Mobile number"
                      value={formData.phone}
                      onChange={(e) => handlePhoneChange('phone', e)}
                      className="reg-input"
                      style={{ paddingLeft: '4px' }}
                    />
                  </div>
                </div>

                {/* Parent Name */}
                <div className="reg-field-group">
                  <label className="reg-field-label">Parent Name *</label>
                  <div className="reg-input-wrapper">
                    <User className="reg-input-icon" size={19} />
                    <input
                      type="text"
                      required
                      placeholder="Father / Mother / Guardian name"
                      value={formData.parentName}
                      onChange={(e) => handleChange('parentName', e.target.value)}
                      className="reg-input"
                    />
                  </div>
                </div>

                {/* Parent Mobile Number */}
                <div className="reg-field-group">
                  <label className="reg-field-label">Parent Mobile Number *</label>
                  <div className="reg-input-wrapper" style={{ display: 'flex', alignItems: 'center' }}>
                    <span style={{ padding: '0 8px 0 12px', color: '#64748b', fontWeight: 600, fontSize: '0.9rem' }}>+91</span>
                    <input
                      type="tel"
                      required
                      placeholder="Parent mobile number"
                      value={formData.parentPhone}
                      onChange={(e) => handlePhoneChange('parentPhone', e)}
                      className="reg-input"
                      style={{ paddingLeft: '4px' }}
                    />
                  </div>
                </div>

                {/* Date of Birth */}
                <div className="reg-field-group">
                  <label className="reg-field-label">Date of Birth *</label>
                  <div className="reg-input-wrapper">
                    <Calendar className="reg-input-icon" size={19} />
                    <input
                      type="date"
                      required
                      value={formData.dob}
                      onChange={(e) => handleChange('dob', e.target.value)}
                      className="reg-input"
                      max={new Date().toISOString().split('T')[0]}
                    />
                  </div>
                </div>

                {/* Nationality */}
                <div className="reg-field-group">
                  <label className="reg-field-label">Nationality *</label>
                  <div className="reg-input-wrapper">
                    <input
                      type="text"
                      required
                      placeholder="Nationality"
                      value={formData.nationality}
                      onChange={(e) => handleChange('nationality', e.target.value)}
                      className="reg-input"
                      style={{ paddingLeft: '1rem' }}
                    />
                  </div>
                </div>

                {/* Email Address */}
                <div className="reg-field-group">
                  <label className="reg-field-label">Email Address *</label>
                  <div className="reg-input-wrapper">
                    <Mail className="reg-input-icon" size={19} />
                    <input
                      type="email"
                      required
                      placeholder="name@example.com"
                      value={formData.email}
                      onChange={(e) => handleChange('email', e.target.value)}
                      className="reg-input"
                    />
                  </div>
                </div>

                {/* Qualification */}
                <div className="reg-field-group">
                  <label className="reg-field-label">Qualification *</label>
                  <div className="reg-input-wrapper">
                    <select
                      value={formData.qualification}
                      onChange={(e) => handleChange('qualification', e.target.value)}
                      className="reg-input"
                      style={{ paddingLeft: '1rem' }}
                    >
                      {QUALIFICATION_OPTIONS.map((q) => (
                        <option key={q} value={q}>{q}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Gender */}
                <div className="reg-field-group">
                  <label className="reg-field-label">Gender *</label>
                  <div style={{ display: 'flex', gap: '1rem', marginTop: '6px' }}>
                    {['Male', 'Female'].map((g) => (
                      <label
                        key={g}
                        style={{
                          flex: 1,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '8px',
                          padding: '10px 14px',
                          border: formData.gender === g ? '2px solid var(--green, #7A9A1E)' : '1px solid #cbd5e1',
                          background: formData.gender === g ? 'rgba(122, 154, 30, 0.1)' : '#ffffff',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          fontWeight: 600,
                          fontSize: '0.9rem',
                          color: formData.gender === g ? '#0f172a' : '#475569',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        <input
                          type="radio"
                          name="gender"
                          value={g}
                          checked={formData.gender === g}
                          onChange={(e) => handleChange('gender', e.target.value)}
                          style={{ accentColor: 'var(--green, #7A9A1E)' }}
                        />
                        <span>{g}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Aadhaar Number */}
                <div className="reg-field-group">
                  <label className="reg-field-label">Adhaar No (12 Digits) *</label>
                  <div className="reg-input-wrapper">
                    <CreditCard className="reg-input-icon" size={19} />
                    <input
                      type="text"
                      required
                      placeholder="12 digit Aadhaar number"
                      value={formData.aadhaarNo}
                      onChange={handleAadhaarChange}
                      className="reg-input"
                      maxLength={12}
                    />
                  </div>
                </div>

                {/* Marital Status */}
                <div className="reg-field-group">
                  <label className="reg-field-label">Marital Status *</label>
                  <div style={{ display: 'flex', gap: '1rem', marginTop: '6px' }}>
                    {['Single', 'Married'].map((m) => (
                      <label
                        key={m}
                        style={{
                          flex: 1,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '8px',
                          padding: '10px 14px',
                          border: formData.maritalStatus === m ? '2px solid var(--green, #7A9A1E)' : '1px solid #cbd5e1',
                          background: formData.maritalStatus === m ? 'rgba(122, 154, 30, 0.1)' : '#ffffff',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          fontWeight: 600,
                          fontSize: '0.9rem',
                          color: formData.maritalStatus === m ? '#0f172a' : '#475569',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        <input
                          type="radio"
                          name="maritalStatus"
                          value={m}
                          checked={formData.maritalStatus === m}
                          onChange={(e) => handleChange('maritalStatus', e.target.value)}
                          style={{ accentColor: 'var(--green, #7A9A1E)' }}
                        />
                        <span>{m}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* ---------------- SECTION 2: ADDRESS ---------------- */}
            <div style={{ marginBottom: '2rem' }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                borderBottom: '2px solid rgba(122, 154, 30, 0.35)',
                paddingBottom: '0.5rem',
                marginBottom: '1.25rem'
              }}>
                <MapPin size={20} style={{ color: 'var(--green, #7A9A1E)' }} />
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#0f172a', margin: 0, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Address
                </h3>
              </div>

              <div className="reg-fields-grid">
                {/* Present Address - spans 2 cols */}
                <div className="reg-field-group reg-full-col">
                  <label className="reg-field-label">Present Address *</label>
                  <div className="reg-input-wrapper">
                    <MapPin className="reg-input-icon" size={19} />
                    <input
                      type="text"
                      required
                      placeholder="Door no, street, locality, landmark"
                      value={formData.address}
                      onChange={(e) => handleChange('address', e.target.value)}
                      className="reg-input"
                    />
                  </div>
                </div>

                {/* City / District */}
                <div className="reg-field-group">
                  <label className="reg-field-label">City / District *</label>
                  <div className="reg-input-wrapper">
                    <Building2 className="reg-input-icon" size={19} />
                    <input
                      type="text"
                      required
                      placeholder="e.g. Vijayawada, Krishna"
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
                    <input
                      type="text"
                      required
                      placeholder="e.g. Andhra Pradesh"
                      value={formData.state}
                      onChange={(e) => handleChange('state', e.target.value)}
                      className="reg-input"
                      style={{ paddingLeft: '1rem' }}
                    />
                  </div>
                </div>

                {/* Postal Pin Code */}
                <div className="reg-field-group">
                  <label className="reg-field-label">Postal Pin Code *</label>
                  <div className="reg-input-wrapper">
                    <input
                      type="text"
                      required
                      placeholder="6-digit pin code"
                      value={formData.pincode}
                      onChange={(e) => handleChange('pincode', e.target.value.replace(/\D/g, '').slice(0, 6))}
                      className="reg-input"
                      style={{ paddingLeft: '1rem' }}
                      maxLength={6}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* ---------------- SECTION 3: ACCOUNT CREDENTIALS & SECURITY ---------------- */}
            <div style={{ marginBottom: '2rem' }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                borderBottom: '2px solid rgba(122, 154, 30, 0.35)',
                paddingBottom: '0.5rem',
                marginBottom: '1.25rem'
              }}>
                <Lock size={20} style={{ color: 'var(--green, #7A9A1E)' }} />
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#0f172a', margin: 0, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Account Security & Login Credentials
                </h3>
              </div>

              <div className="reg-fields-grid">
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
                  <label className="reg-field-label">Confirm Password *</label>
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

                {/* Auto-detected Network IP */}
                <div className="reg-field-group reg-full-col">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label className="reg-field-label">Authorized Network IP Address *</label>
                    <button
                      type="button"
                      onClick={fetchNetworkIp}
                      disabled={isFetchingIp}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--green, #7A9A1E)',
                        fontWeight: 600,
                        fontSize: '0.82rem',
                        cursor: isFetchingIp ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      <RefreshCw size={13} className={isFetchingIp ? 'spin-icon' : ''} />
                      <span>{isFetchingIp ? 'Detecting...' : 'Re-detect IP'}</span>
                    </button>
                  </div>
                  <div className="reg-input-wrapper">
                    <ShieldCheck className="reg-input-icon" size={19} />
                    <input
                      type="text"
                      readOnly
                      placeholder={isFetchingIp ? 'Detecting your network IP...' : 'Authorized IP Address'}
                      value={formData.ipAddress}
                      className="reg-input"
                      style={{ background: '#f8fafc', color: '#0f172a', fontWeight: 600, fontFamily: 'monospace' }}
                    />
                  </div>
                  {ipFetchError && (
                    <span style={{ fontSize: '0.8rem', color: '#ef4444', marginTop: '4px', display: 'block' }}>
                      {ipFetchError}
                    </span>
                  )}
                </div>

                {/* Batch Type */}
                <div className="reg-field-group reg-full-col">
                  <label className="reg-field-label">Batch Type *</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    {['Online', 'Offline'].map((mode) => {
                      const active = formData.batchType === mode;
                      return (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => handleChange('batchType', mode)}
                          style={{
                            height: '48px',
                            borderRadius: '9px',
                            border: active ? '2px solid var(--stepway-green-accent, #7A9A1E)' : '1.5px solid var(--stepway-border, #d1d5db)',
                            background: active ? 'rgba(124, 176, 42, 0.1)' : '#ffffff',
                            color: active ? '#365314' : '#374151',
                            fontWeight: 700,
                            fontSize: '0.95rem',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease'
                          }}
                        >
                          {mode}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* ---------------- SECTION 4: STUDENT SIGNATURE ---------------- */}
            <div style={{ marginBottom: '2rem' }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                borderBottom: '2px solid rgba(122, 154, 30, 0.35)',
                paddingBottom: '0.5rem',
                marginBottom: '1.25rem'
              }}>
                <CheckCircle2 size={20} style={{ color: 'var(--green, #7A9A1E)' }} />
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#0f172a', margin: 0, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Student Signature
                </h3>
              </div>

              <div className="reg-field-group">
                <label className="reg-field-label">Student Digital Signature (Type Your Full Legal Name) *</label>
                <div className="reg-input-wrapper">
                  <input
                    type="text"
                    required
                    placeholder="Enter your full name as digital signature"
                    value={formData.studentSignature}
                    onChange={(e) => handleChange('studentSignature', e.target.value)}
                    className="reg-input"
                    style={{
                      fontFamily: '"Caveat", "Brush Script MT", cursive, sans-serif',
                      fontSize: '1.35rem',
                      fontWeight: 700,
                      color: '#0f172a',
                      paddingLeft: '1rem',
                      letterSpacing: '1px'
                    }}
                  />
                </div>
                <span style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '4px', display: 'block' }}>
                  By typing your full legal name above, you acknowledge this as your authentic digital signature for enrollment.
                </span>
              </div>
            </div>

            {/* ---------------- SECTION 5: TERMS & CONDITIONS (PAGE 2 OF FORM) ---------------- */}
            <div style={{ marginBottom: '2rem' }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                borderBottom: '2px solid rgba(122, 154, 30, 0.35)',
                paddingBottom: '0.5rem',
                marginBottom: '1rem'
              }}>
                <FileText size={20} style={{ color: 'var(--green, #7A9A1E)' }} />
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#0f172a', margin: 0, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Terms & Conditions
                </h3>
              </div>

              {/* Scrollable Terms Box */}
              <div style={{
                maxHeight: '260px',
                overflowY: 'auto',
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                padding: '1rem 1.25rem',
                fontSize: '0.85rem',
                lineHeight: 1.6,
                color: '#334155',
                marginBottom: '1rem'
              }}>
                <ol style={{ paddingLeft: '1.25rem', margin: 0, display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                  <li>Fees are non-refundable and non-convertible under any circumstances.</li>
                  <li>Fees must be paid on or before the due date as mentioned in the admission form. Failure to adhere to this may result in the cancellation of enrollment.</li>
                  <li>The course duration is 3 months from the batch start date. Holidays and leaves are excluded when calculating the duration.</li>
                  <li>STEPWAY TRAININGS does not offer a 100% job guarantee scheme. However, we provide assistance in job placement.</li>
                  <li>Placement is subject to our company guidelines and will be provided to those who demonstrate good learning and knowledge.</li>
                  <li>Attendance to all classes is mandatory for students.</li>
                  <li>Students are required to arrive at least 10 minutes before the scheduled start time of each class.</li>
                  <li>Leave requests are allowed on a permission basis only. A maximum of 3 days of leave is permitted throughout the course duration.</li>
                  <li>Sundays and festivals are designated holidays. However, classes may be conducted on some Sundays based on special requests.</li>
                  <li>Certificates will only be issued to students who successfully complete the course requirements.</li>
                  <li>If a student exceeds 3 absences, a certificate may not be issued. However, in exceptional cases, with permission from the trainer, a test may be conducted for certification.</li>
                  <li>Students are required to practice pre and post-class exercises for a minimum of 4 hours within the course duration. This practice is essential for effective learning and skill development.</li>
                  <li>Students must adhere to the trainer's classes and guidelines strictly. Outside content, including references from YouTube or other providers, is not permitted during classes. While students are encouraged to ask questions and seek clarification on any topic, comparing content with other providers' materials is not allowed.</li>
                  <li>Our trainers are highly experienced and possess a practical approach to training. They offer real-time practice sessions to enhance practical knowledge. It is imperative for students to follow each step carefully to gain a thorough understanding of the subject matter and acquire valuable practical skills.</li>
                </ol>
              </div>

              {/* Declaration Checkbox */}
              <label style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '10px',
                padding: '12px 14px',
                background: formData.termsAccepted ? 'rgba(122, 154, 30, 0.08)' : '#ffffff',
                border: formData.termsAccepted ? '1.5px solid var(--green, #7A9A1E)' : '1px solid #cbd5e1',
                borderRadius: '8px',
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}>
                <input
                  type="checkbox"
                  required
                  checked={formData.termsAccepted}
                  onChange={(e) => handleChange('termsAccepted', e.target.checked)}
                  style={{
                    width: '18px',
                    height: '18px',
                    marginTop: '2px',
                    accentColor: 'var(--green, #7A9A1E)',
                    cursor: 'pointer'
                  }}
                />
                <span style={{ fontSize: '0.9rem', color: '#1e293b', fontWeight: 600, lineHeight: 1.45 }}>
                  I hereby declare that I have read and understood all the terms and conditions stated above and agree to abide by them throughout the duration of the Accountant Course at STEPWAY TRAININGS. *
                </span>
              </label>
            </div>

            {/* Submit Button */}
            <div className="reg-submit-wrap" style={{ marginTop: '1.5rem' }}>
              <button
                type="submit"
                disabled={isLoading || isFetchingIp || !formData.ipAddress || Boolean(ipFetchError) || !formData.termsAccepted}
                className="btn-signin-glossy reg-submit-btn"
                style={{
                  opacity: (isLoading || isFetchingIp || !formData.ipAddress || Boolean(ipFetchError) || !formData.termsAccepted) ? 0.65 : 1,
                  cursor: (isLoading || isFetchingIp || !formData.ipAddress || Boolean(ipFetchError) || !formData.termsAccepted) ? 'not-allowed' : 'pointer',
                  padding: '14px',
                  fontSize: '1.05rem',
                  fontWeight: 700
                }}
              >
                <span className="btn-sheen" />
                <span className="btn-label">
                  {isLoading ? 'Submitting Admission Form...' : isFetchingIp ? 'Detecting Network IP...' : 'Submit Admission Form →'}
                </span>
              </button>
            </div>
          </form>

          {/* Toggle back to Sign In */}
          <div className="login-register-prompt" style={{ marginTop: '1.5rem', textAlign: 'center' }}>
            <span style={{ color: '#475569' }}>Already registered with Stepway Trainings?</span>
            <button
              type="button"
              className="link-register-btn"
              onClick={onNavigateToLogin}
              style={{ fontWeight: 700, marginLeft: '6px' }}
            >
              Sign in here
            </button>
          </div>

          {/* Official Institute Address Footer matching PDF */}
          <div style={{
            marginTop: '2rem',
            paddingTop: '1.25rem',
            borderTop: '1px solid #e2e8f0',
            textAlign: 'center',
            fontSize: '0.8rem',
            color: '#64748b',
            lineHeight: 1.5
          }}>
            <p style={{ margin: '0 0 4px 0', fontWeight: 600, color: '#334155' }}>
              INSTITUTE ADDRESS: 12-8-19/6, Tadigadapa Donka Road, Pappulamill Center, Beside TVS Showroom Road, Bundar Road, Vijayawada 520007
            </p>
            <p style={{ margin: 0 }}>
              Phone: <strong style={{ color: '#0f172a' }}>9010952291</strong> &nbsp;|&nbsp; Email: <strong style={{ color: '#0f172a' }}>stepwaytrainings@gmail.com</strong>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
