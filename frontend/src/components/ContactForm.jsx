import React, { useState } from 'react';
import { Mail, Send, CheckCircle2, AlertCircle } from 'lucide-react';
import axios from 'axios';
import { API_BASE } from '../config/api';

export default function ContactForm({ selectedTraining }) {
  const [formData, setFormData] = useState({
    senderName: '',
    to: '',
    subject: selectedTraining ? `Inquiry for ${selectedTraining.title}` : 'Training Program Inquiry',
    message: ''
  });

  const [status, setStatus] = useState({ state: 'idle', message: '' });

  React.useEffect(() => {
    if (selectedTraining) {
      setFormData((prev) => ({
        ...prev,
        subject: `Inquiry for ${selectedTraining.title}`,
        message: `Hi, I am interested in enrolling in ${selectedTraining.title} (${selectedTraining.duration}). Please provide details.`
      }));
    }
  }, [selectedTraining]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ state: 'loading', message: 'Sending email notification via Spring Boot Mail Extension...' });

    try {
      const response = await axios.post(`${API_BASE}/trainings/send-email`, formData);
      setStatus({
        state: 'success',
        message: response.data.message || 'Email sent successfully via Spring Boot JavaMail!'
      });
      setFormData({
        senderName: '',
        to: '',
        subject: 'Training Program Inquiry',
        message: ''
      });
    } catch (err) {
      console.error(err);
      setStatus({
        state: 'error',
        message:
          err.response?.data?.message ||
          'Failed to dispatch email. Make sure Spring Boot backend and SMTP settings are configured.'
      });
    }
  };

  return (
    <section id="contact" className="contact-section">
      <div className="section-header">
        <div className="section-title-wrap">
          <Mail className="section-icon" />
          <h2>Send Training Inquiry</h2>
        </div>
        <p className="section-subtitle">
          Dispatched in real-time through the Spring Boot Mail Extension (JavaMailSender).
        </p>
      </div>

      <div className="form-container">
        <form onSubmit={handleSubmit} className="inquiry-form">
          <div className="form-group">
            <label htmlFor="senderName">Your Full Name</label>
            <input
              id="senderName"
              name="senderName"
              type="text"
              required
              placeholder="e.g. Jane Doe"
              value={formData.senderName}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label htmlFor="to">Recipient Email Address</label>
            <input
              id="to"
              name="to"
              type="email"
              required
              placeholder="name@example.com"
              value={formData.to}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label htmlFor="subject">Subject</label>
            <input
              id="subject"
              name="subject"
              type="text"
              required
              value={formData.subject}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label htmlFor="message">Message / Questions</label>
            <textarea
              id="message"
              name="message"
              rows={4}
              required
              placeholder="Tell us about your learning goals or questions..."
              value={formData.message}
              onChange={handleChange}
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-submit"
            disabled={status.state === 'loading'}
          >
            {status.state === 'loading' ? (
              'Dispatching Email...'
            ) : (
              <>
                <Send size={18} /> Send Message via Spring Mail
              </>
            )}
          </button>

          {status.state === 'success' && (
            <div className="alert alert-success">
              <CheckCircle2 size={18} />
              <span>{status.message}</span>
            </div>
          )}

          {status.state === 'error' && (
            <div className="alert alert-error">
              <AlertCircle size={18} />
              <span>{status.message}</span>
            </div>
          )}
        </form>
      </div>
    </section>
  );
}

