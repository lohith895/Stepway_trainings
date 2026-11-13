import React, { useState } from 'react';
import { Lock, Save, Info, AlertCircle, CheckCircle2 } from 'lucide-react';
import axios from 'axios';
import PortalHeader from './PortalHeader';
import AccountSidebar from './AccountSidebar';
import { API_BASE } from '../config/api';

export default function EditProfileScreen({ profile, onProfileUpdated, onNavigate, onLogout }) {
  const [ipAddress, setIpAddress] = useState(profile?.ipAddress || '192.168.1.24');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const response = await axios.put(`${API_BASE}/profile`, {
        email: profile?.email || 'lohith@example.com',
        ipAddress: ipAddress.trim()
      });

      if (response.data) {
        setSuccessMsg('Profile updated successfully in MongoDB!');
        if (onProfileUpdated) {
          onProfileUpdated(response.data);
        }
        setTimeout(() => {
          onNavigate('account');
        }, 500);
      }
    } catch (err) {
      console.error('Failed to update profile:', err);
      setErrorMsg('Failed to update profile in MongoDB. Ensure backend is running.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="portal-screen-container">
      <PortalHeader
        profile={profile}
        activeScreen="edit-profile"
        onNavigate={onNavigate}
        onLogout={onLogout}
      />

      <div className="portal-main-body">
        <AccountSidebar activeTab="edit-profile" onNavigate={onNavigate} isAdmin={profile?.role === 'ADMIN'} />

        <main className="portal-content-area">
          <div className="portal-title-block">
            <h1 className="portal-screen-title">Edit Profile</h1>
            <div className="portal-title-underline" />
          </div>

          <div className="edit-profile-card">
            {errorMsg && (
              <div className="portal-alert alert-error">
                <AlertCircle size={16} />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="portal-alert alert-success">
                <CheckCircle2 size={16} />
                <span>{successMsg}</span>
              </div>
            )}

            <form onSubmit={handleSave} className="edit-profile-form">
              {/* Name - Locked */}
              <div className="edit-field-row">
                <label className="edit-label">Name:</label>
                <div className="locked-field-box">
                  <span className="locked-text">{profile?.name || 'A. Lohith'}</span>
                  <Lock size={15} className="lock-icon" />
                </div>
              </div>

              {/* Email - Locked */}
              <div className="edit-field-row">
                <label className="edit-label">Email:</label>
                <div className="locked-field-box">
                  <span className="locked-text">{profile?.email || 'lohith@example.com'}</span>
                  <Lock size={15} className="lock-icon" />
                </div>
              </div>

              {/* Training ID - Locked */}
              <div className="edit-field-row">
                <label className="edit-label">Training ID:</label>
                <div className="locked-field-box">
                  <span className="locked-text">{profile?.trainingId || 'ST-2026-014'}</span>
                  <Lock size={15} className="lock-icon" />
                </div>
              </div>

              {/* Course - Locked */}
              <div className="edit-field-row">
                <label className="edit-label">Course:</label>
                <div className="locked-field-box">
                  <span className="locked-text">{profile?.course || 'Professional Accountant Training Course'}</span>
                  <Lock size={15} className="lock-icon" />
                </div>
              </div>

              {/* Batch - Locked (students only) */}
              {profile?.role !== 'ADMIN' && (
                <div className="edit-field-row">
                  <label className="edit-label">Batch:</label>
                  <div className="locked-field-box">
                    <span className="locked-text">{profile?.batch || '2026'}</span>
                    <Lock size={15} className="lock-icon" />
                  </div>
                </div>
              )}

              {/* Status - Locked */}
              <div className="edit-field-row">
                <label className="edit-label">Status:</label>
                <div className="locked-field-box">
                  <span className="status-badge-active">
                    {profile?.status || 'Active'}
                  </span>
                  <Lock size={15} className="lock-icon" />
                </div>
              </div>

              {/* IP Address - Editable */}
              <div className="edit-field-row">
                <label className="edit-label">IP Address:</label>
                <div className="editable-input-box">
                  <input
                    type="text"
                    required
                    value={ipAddress}
                    onChange={(e) => setIpAddress(e.target.value)}
                    className="editable-ip-input"
                    placeholder="192.168.1.24"
                  />
                </div>
              </div>

              {/* Helper text */}
              <div className="field-hint-row">
                <Info size={14} className="hint-info-icon" />
                <span>Only your IP address can be changed.</span>
              </div>

              {/* Action Buttons */}
              <div className="edit-actions-row">
                <button
                  type="submit"
                  className="btn-save-changes"
                  disabled={isSaving}
                >
                  <Save size={16} />
                  <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
                </button>

                <button
                  type="button"
                  className="btn-cancel-edit"
                  onClick={() => onNavigate('account')}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </main>
      </div>
    </div>
  );
}

