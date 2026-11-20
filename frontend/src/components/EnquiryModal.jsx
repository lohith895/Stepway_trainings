import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { X, CheckCircle2, AlertCircle, Send, User, Phone, Mail, Layers } from 'lucide-react';
import { API_BASE } from '../config/api';

const NAME_REGEX = /^[A-Za-z.\s]{2,60}$/;
const MOBILE_REGEX = /^[6-9]\d{9}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function EnquiryModal({ isOpen, onClose }) {
  const [form, setForm] = useState({
    name: '',
    mobile: '',
    email: '',
    batch: 'Online',
    website: '' // honeypot
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitState, setSubmitState] = useState('idle'); // 'idle' | 'success' | 'error'
  const [serverError, setServerError] = useState('');

  const modalRef = useRef(null);
  const firstInputRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    const prevFocus = document.activeElement;
    setTimeout(() => firstInputRef.current?.focus(), 20);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab' && modalRef.current) {
        const focusables = modalRef.current.querySelectorAll(
          'button:not([disabled]), input:not([disabled]):not([tabindex="-1"]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (prevFocus && typeof prevFocus.focus === 'function') {
        prevFocus.focus();
      }
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const validate = (values = form) => {
    const next = {};
    const nameTrim = values.name.trim();
    const mobileTrim = values.mobile.trim();
    const emailTrim = values.email.trim();

    if (!NAME_REGEX.test(nameTrim)) {
      next.name = 'Enter 2–60 characters using letters, spaces, and dots only.';
    }
    if (!MOBILE_REGEX.test(mobileTrim)) {
      next.mobile = 'Enter a valid 10-digit Indian mobile number starting with 6–9.';
    }
    if (!EMAIL_REGEX.test(emailTrim)) {
      next.email = 'Enter a valid email address.';
    }
    if (!['Online', 'Offline'].includes(values.batch)) {
      next.batch = 'Please select Online or Offline.';
    }
    return next;
  };

  const handleChange = (field, value) => {
    const cleaned = field === 'mobile' ? value.replace(/\D/g, '').slice(0, 10) : value;
    const updated = { ...form, [field]: cleaned };
    setForm(updated);
    if (errors[field]) {
      const nextErrors = validate(updated);
      setErrors((prev) => ({ ...prev, [field]: nextErrors[field] }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    setSubmitState('idle');
    setServerError('');
    try {
      await axios.post(`${API_BASE}/enquiries`, {
        name: form.name.trim(),
        mobile: form.mobile.trim(),
        email: form.email.trim(),
        batch: form.batch.toLowerCase(),
        website: form.website
      });
      setSubmitState('success');
    } catch (err) {
      setSubmitState('error');
      setServerError(
        err.response?.data?.message ||
        'Unable to submit your enquiry right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetAndClose = () => {
    setForm({ name: '', mobile: '', email: '', batch: 'Online', website: '' });
    setErrors({});
    setSubmitState('idle');
    setServerError('');
    onClose();
  };

  return (
    <div
      className="enq-modal-backdrop"
      role="presentation"
      onClick={handleResetAndClose}
    >
      <div
        ref={modalRef}
        className="enq-modal-dialog glossy-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="enq-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="enq-modal-header">
          <div>
            <h2 id="enq-modal-title" className="enq-modal-title">Course Enquiry</h2>
            <p className="enq-modal-subtitle">Share your details and our team will call you back.</p>
          </div>
          <button
            type="button"
            className="enq-modal-close"
            onClick={handleResetAndClose}
            aria-label="Close enquiry form"
          >
            <X size={20} />
          </button>
        </div>

        {submitState === 'success' ? (
          <div className="enq-success-box" role="status">
            <CheckCircle2 size={44} className="enq-success-icon" />
            <h3>Thanks! Our team will contact you shortly.</h3>
            <p>We have received your {form.batch} batch enquiry for Stepway Trainings.</p>
            <button type="button" className="btn-signin-glossy" onClick={handleResetAndClose}>
              <span className="btn-sheen" />
              <span className="btn-label">Done</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="enq-form">
            {submitState === 'error' && (
              <div className="login-alert alert-error" role="alert">
                <AlertCircle size={18} />
                <span>{serverError}</span>
              </div>
            )}

            {/* Honeypot for spam bots */}
            <div style={{ position: 'absolute', left: '-9999px', width: '1px', height: '1px', overflow: 'hidden' }} aria-hidden="true">
              <label htmlFor="enq-website">Website</label>
              <input
                id="enq-website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={form.website}
                onChange={(e) => handleChange('website', e.target.value)}
              />
            </div>

            <div className="enq-field">
              <label htmlFor="enq-name">Full Name *</label>
              <div className="enq-input-wrap">
                <User size={17} className="enq-input-icon" aria-hidden="true" />
                <input
                  ref={firstInputRef}
                  id="enq-name"
                  type="text"
                  required
                  maxLength={60}
                  placeholder="e.g. Ananya Sharma"
                  value={form.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? 'enq-name-err' : undefined}
                />
              </div>
              {errors.name && <p id="enq-name-err" className="enq-field-error">{errors.name}</p>}
            </div>

            <div className="enq-field">
              <label htmlFor="enq-mobile">Mobile Number *</label>
              <div className="enq-input-wrap enq-phone-wrap">
                <Phone size={17} className="enq-input-icon" aria-hidden="true" />
                <span className="enq-phone-prefix">+91</span>
                <input
                  id="enq-mobile"
                  type="tel"
                  inputMode="numeric"
                  required
                  maxLength={10}
                  placeholder="10-digit mobile number"
                  value={form.mobile}
                  onChange={(e) => handleChange('mobile', e.target.value)}
                  aria-invalid={Boolean(errors.mobile)}
                  aria-describedby={errors.mobile ? 'enq-mobile-err' : undefined}
                />
              </div>
              {errors.mobile && <p id="enq-mobile-err" className="enq-field-error">{errors.mobile}</p>}
            </div>

            <div className="enq-field">
              <label htmlFor="enq-email">Email *</label>
              <div className="enq-input-wrap">
                <Mail size={17} className="enq-input-icon" aria-hidden="true" />
                <input
                  id="enq-email"
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={form.email}
                  onChange={(e) => handleChange('email', e.target.value)}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'enq-email-err' : undefined}
                />
              </div>
              {errors.email && <p id="enq-email-err" className="enq-field-error">{errors.email}</p>}
            </div>

            <div className="enq-field">
              <label htmlFor="enq-batch">Batch Type *</label>
              <div className="enq-input-wrap">
                <Layers size={17} className="enq-input-icon" aria-hidden="true" />
                <select
                  id="enq-batch"
                  required
                  value={form.batch}
                  onChange={(e) => handleChange('batch', e.target.value)}
                  aria-invalid={Boolean(errors.batch)}
                >
                  <option value="Online">Online</option>
                  <option value="Offline">Offline</option>
                </select>
              </div>
              {errors.batch && <p className="enq-field-error">{errors.batch}</p>}
            </div>

            <button
              type="submit"
              className="btn-signin-glossy enq-submit-btn"
              disabled={submitting}
            >
              <span className="btn-sheen" />
              <span className="btn-label sw-btn-label-flex">
                <Send size={16} aria-hidden="true" />
                <span>
                  {submitting
                    ? 'Submitting...'
                    : submitState === 'error'
                      ? 'Retry Submission'
                      : 'Submit Enquiry'}
                </span>
              </span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
