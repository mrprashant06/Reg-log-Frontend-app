import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Shield,
  Key,
  Smartphone,
  LogOut,
  Check,
  AlertCircle,
  Lock,
  Monitor,
  Trash2,
  Download,
} from 'lucide-react';
import {
  changePassword,
  updateSecuritySettings,
  updatePrivacySettings,
  getAccountSessions,
  revokeAccountSession,
  logoutOtherAccountSessions,
} from '../../services/api';
import { formatAccountDateTime } from './accountUtils';

export default function AccountSecurityPrivacySection({
  mode = 'security', // 'security' | 'privacy'
  profile,
  ordersCount = 0,
  addressesCount = 0,
  authToken,
  onProfileRefreshed,
  onLogout,
  onNavigateSection,
}) {
  const [sessions, setSessions] = useState([]);
  const [loadingSessions, setLoadingSessions] = useState(false);

  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [pwBusy, setPwBusy] = useState(false);

  const [secPrefs, setSecPrefs] = useState({
    authPreference: profile?.authPreference || 'PASSWORD',
    securityAlertsOptIn: profile?.securityAlertsOptIn ?? true,
  });

  const [privacyPrefs, setPrivacyPrefs] = useState({
    whatsappOrderUpdatesOptIn: profile?.whatsappOrderUpdatesOptIn ?? true,
    whatsappMarketingOptIn: profile?.whatsappMarketingOptIn ?? false,
    marketingEmailOptIn: profile?.marketingEmailOptIn ?? false,
    securityAlertsOptIn: profile?.securityAlertsOptIn ?? true,
  });

  const [busyAction, setBusyAction] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  useEffect(() => {
    if (profile) {
      setSecPrefs({
        authPreference: profile.authPreference || 'PASSWORD',
        securityAlertsOptIn: profile.securityAlertsOptIn ?? true,
      });
      setPrivacyPrefs({
        whatsappOrderUpdatesOptIn: profile.whatsappOrderUpdatesOptIn ?? true,
        whatsappMarketingOptIn: profile.whatsappMarketingOptIn ?? false,
        marketingEmailOptIn: profile.marketingEmailOptIn ?? false,
        securityAlertsOptIn: profile.securityAlertsOptIn ?? true,
      });
    }
  }, [profile]);

  const loadSessions = async () => {
    if (!authToken) return;
    try {
      setLoadingSessions(true);
      const list = await getAccountSessions(authToken);
      setSessions(Array.isArray(list) ? list : []);
    } catch {
      setSessions([]);
    } finally {
      setLoadingSessions(false);
    }
  };

  useEffect(() => {
    if (mode === 'security') {
      loadSessions();
    }
  }, [mode, authToken]);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setFeedback({ type: 'error', text: 'New password and confirmation do not match.' });
      return;
    }
    try {
      setPwBusy(true);
      setFeedback({ type: '', text: '' });
      await changePassword(pwForm, authToken);
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setFeedback({ type: 'success', text: 'Password updated successfully.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Password update failed.' });
    } finally {
      setPwBusy(false);
    }
  };

  const handleSaveSecuritySettings = async (nextPref) => {
    try {
      setBusyAction(true);
      setFeedback({ type: '', text: '' });
      await updateSecuritySettings(nextPref, authToken);
      await onProfileRefreshed?.();
      setFeedback({ type: 'success', text: 'Login and security preferences saved.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Could not update security preferences.' });
    } finally {
      setBusyAction(false);
    }
  };

  const handleRevokeSession = async (id) => {
    try {
      setBusyAction(true);
      await revokeAccountSession(id, authToken);
      await loadSessions();
      setFeedback({ type: 'success', text: 'Device session revoked.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Unable to revoke session.' });
    } finally {
      setBusyAction(false);
    }
  };

  const handleLogoutOthers = async () => {
    try {
      setBusyAction(true);
      setFeedback({ type: '', text: '' });
      const res = await logoutOtherAccountSessions(authToken);
      await onProfileRefreshed?.(res?.token || res?.accessToken || null);
      await loadSessions();
      setFeedback({ type: 'success', text: res?.message || 'Signed out from all other sessions cleanly.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to log out other sessions.' });
    } finally {
      setBusyAction(false);
    }
  };

  const handleSavePrivacy = async () => {
    try {
      setBusyAction(true);
      setFeedback({ type: '', text: '' });
      await updatePrivacySettings(privacyPrefs, authToken);
      await onProfileRefreshed?.();
      setFeedback({ type: 'success', text: 'Privacy and communication consents saved.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to save privacy settings.' });
    } finally {
      setBusyAction(false);
    }
  };

  const handleDownloadAccountSummary = () => {
    const safeSummary = {
      exportedAt: new Date().toISOString(),
      account: {
        fullName: profile?.fullName,
        email: profile?.email,
        phone: profile?.phone || profile?.phoneNumber,
        gender: profile?.gender || null,
        dateOfBirth: profile?.dateOfBirth || null,
        authPreference: profile?.authPreference,
        isEmailVerified: profile?.isEmailVerified,
        isPhoneVerified: profile?.isPhoneVerified,
        memberSince: profile?.createdAt,
      },
      activitySummary: {
        savedAddressesCount: addressesCount,
        ordersPlacedCount: ordersCount,
      },
      communicationConsents: privacyPrefs,
    };
    const blob = new Blob([JSON.stringify(safeSummary, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'VASTRA-Account-Summary.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  if (mode === 'privacy') {
    return (
      <div className="vastra-acc-panel">
        <div className="vastra-acc-panel-header">
          <div>
            <span className="vastra-acc-eyebrow">DATA GOVERNANCE</span>
            <h2 className="vastra-acc-panel-heading">Privacy &amp; Security Controls</h2>
          </div>
          <button type="button" onClick={handleDownloadAccountSummary} className="vastra-acc-btn-outline">
            <Download size={14} /> Export My Data Summary
          </button>
        </div>

        {feedback.text && (
          <div className={`vastra-acc-alert ${feedback.type === 'error' ? 'error' : 'success'}`}>
            {feedback.type === 'error' ? <AlertCircle size={16} /> : <Check size={16} />}
            {feedback.text}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem', marginBottom: '1.75rem' }}>
          {[
            {
              key: 'whatsappOrderUpdatesOptIn',
              title: 'WhatsApp Transactional Order & Dispatch Updates',
              desc: 'Essential confirmations, dispatch milestones, and refund alerts sent via WhatsApp.',
            },
            {
              key: 'whatsappMarketingOptIn',
              title: 'WhatsApp Seasonal Drops & Early Access',
              desc: 'Receive occasional previews for new collections and member-only sales.',
            },
            {
              key: 'marketingEmailOptIn',
              title: 'Email Editorial Newsletters & Coupons',
              desc: 'Receive curated lookbooks and exclusive VASTRA privilege codes by email.',
            },
            {
              key: 'securityAlertsOptIn',
              title: 'Account Security & Session Alerts',
              desc: 'Immediate alerts whenever your password, email, mobile number, or sessions change.',
            },
          ].map((item) => (
            <label
              key={item.key}
              className="vastra-acc-subcard"
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', cursor: 'pointer' }}
            >
              <div>
                <strong style={{ display: 'block', fontSize: '0.86rem' }}>{item.title}</strong>
                <span style={{ fontSize: '0.77rem', color: 'var(--aura-text-muted)' }}>{item.desc}</span>
              </div>
              <input
                type="checkbox"
                checked={Boolean(privacyPrefs[item.key])}
                onChange={(e) => setPrivacyPrefs((p) => ({ ...p, [item.key]: e.target.checked }))}
                style={{ width: '20px', height: '20px', accentColor: '#111111', flexShrink: 0 }}
              />
            </label>
          ))}
        </div>

        <button type="button" onClick={handleSavePrivacy} disabled={busyAction} className="vastra-acc-btn-primary">
          {busyAction ? 'SAVING PREFERENCES...' : 'SAVE PRIVACY PREFERENCES'}
        </button>

        <div className="vastra-acc-subcard" style={{ marginTop: '1.75rem' }}>
          <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Lock size={16} color="#B8A58A" /> VASTRA Security Architecture
          </h3>
          <p style={{ margin: 0, fontSize: '0.8rem', lineHeight: 1.6, color: 'var(--aura-text-muted)' }}>
            Customer passwords are encrypted with BCrypt, JWT tokens support instant multi-session revocation,
            and all online card/UPI credentials are processed strictly by PayU Hosted Checkout without touching VASTRA databases.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="vastra-acc-panel">
      <div className="vastra-acc-panel-header">
        <div>
          <span className="vastra-acc-eyebrow">ACCOUNT PROTECTION</span>
          <h2 className="vastra-acc-panel-heading">Login &amp; Security</h2>
        </div>
        <button type="button" onClick={onLogout} className="vastra-acc-btn-outline" style={{ color: '#9E2A2B', borderColor: '#9E2A2B' }}>
          <LogOut size={14} /> Sign Out Current Device
        </button>
      </div>

      {feedback.text && (
        <div className={`vastra-acc-alert ${feedback.type === 'error' ? 'error' : 'success'}`}>
          {feedback.type === 'error' ? <AlertCircle size={16} /> : <Check size={16} />}
          {feedback.text}
        </div>
      )}

      {/* Verification Badges + Sign-in Mode */}
      <div className="vastra-acc-grid-2" style={{ marginBottom: '1.75rem' }}>
        <div className="vastra-acc-subcard">
          <span className="vastra-acc-field-label">Verification Status</span>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', marginTop: '0.4rem', fontSize: '0.82rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
              <span>Email: {profile?.email || 'Not set'}</span>
              <strong style={{ color: profile?.isEmailVerified ? '#065F46' : '#B45309' }}>
                {profile?.isEmailVerified ? 'Verified' : 'Verify'}
              </strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
              <span>Mobile: {profile?.phone || profile?.phoneNumber || 'Not set'}</span>
              <strong style={{ color: profile?.isPhoneVerified ? '#065F46' : '#B45309' }}>
                {profile?.isPhoneVerified ? 'Verified' : 'Verify'}
              </strong>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateSection('edit-profile')}
            className="vastra-acc-btn-outline"
            style={{ marginTop: '0.85rem' }}
          >
            Update Verified Contact
          </button>
        </div>

        <div className="vastra-acc-subcard">
          <span className="vastra-acc-field-label">Preferred Sign-In Mode</span>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
            {[
              { id: 'PASSWORD', label: 'Password Sign-In' },
              { id: 'OTP', label: 'Email / WhatsApp OTP' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                disabled={busyAction}
                onClick={() => {
                  const next = { ...secPrefs, authPreference: opt.id };
                  setSecPrefs(next);
                  handleSaveSecuritySettings(next);
                }}
                className={`vastra-acc-chip ${secPrefs.authPreference === opt.id ? 'active' : ''}`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <p style={{ margin: '0.7rem 0 0 0', fontSize: '0.75rem', color: 'var(--aura-text-muted)' }}>
            Both methods remain available at sign-in; this controls your primary login mode.
          </p>
        </div>
      </div>

      {/* Password Update */}
      <div className="vastra-acc-subcard" style={{ marginBottom: '1.75rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem' }}>
          <h3 style={{ margin: 0, fontSize: '0.96rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Key size={16} /> Change Password
          </h3>
          <Link to="/forgot-password" style={{ fontSize: '0.75rem', color: 'var(--aura-text)', textDecoration: 'underline' }}>
            Forgot Password via OTP?
          </Link>
        </div>

        <form onSubmit={handleChangePassword} className="vastra-acc-grid-3" style={{ alignItems: 'end' }}>
          <div>
            <label className="vastra-acc-field-label">Current Password</label>
            <input
              type="password"
              required
              className="vastra-acc-input"
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm((p) => ({ ...p, currentPassword: e.target.value }))}
            />
          </div>
          <div>
            <label className="vastra-acc-field-label">New Password</label>
            <input
              type="password"
              required
              className="vastra-acc-input"
              value={pwForm.newPassword}
              onChange={(e) => setPwForm((p) => ({ ...p, newPassword: e.target.value }))}
            />
          </div>
          <div>
            <label className="vastra-acc-field-label">Confirm Password</label>
            <input
              type="password"
              required
              className="vastra-acc-input"
              value={pwForm.confirmPassword}
              onChange={(e) => setPwForm((p) => ({ ...p, confirmPassword: e.target.value }))}
            />
          </div>
          <div style={{ gridColumn: '1 / -1' }}>
            <button type="submit" disabled={pwBusy} className="vastra-acc-btn-primary">
              {pwBusy ? 'UPDATING PASSWORD...' : 'UPDATE PASSWORD'}
            </button>
          </div>
        </form>
      </div>

      {/* Active Sessions & Logout Others */}
      <div className="vastra-acc-subcard">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '0.96rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Monitor size={16} /> Active &amp; Recent Sessions
            </h3>
            <span style={{ fontSize: '0.75rem', color: 'var(--aura-text-muted)' }}>
              Revoke unrecognised devices or sign out everywhere except this browser.
            </span>
          </div>
          <button
            type="button"
            disabled={busyAction}
            onClick={handleLogoutOthers}
            className="vastra-acc-btn-primary"
          >
            <Smartphone size={14} /> Logout Other Sessions
          </button>
        </div>

        {loadingSessions ? (
          <p style={{ fontSize: '0.8rem', color: 'var(--aura-text-muted)' }}>Loading sessions...</p>
        ) : sessions.length === 0 ? (
          <p style={{ fontSize: '0.8rem', color: 'var(--aura-text-muted)', margin: 0 }}>
            Current authenticated JWT session is active. New sign-ins appear here with device details.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {sessions.map((s) => (
              <div
                key={s.id}
                style={{
                  backgroundColor: 'var(--aura-bg)',
                  border: '1px solid var(--aura-border)',
                  padding: '0.85rem 1rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.75rem',
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: '0.84rem' }}>{s.deviceInfo}</strong>
                    {s.isCurrent && (
                      <span className="vastra-acc-status-pill" style={{ backgroundColor: '#111111', color: '#FFFFFF' }}>
                        Current Session
                      </span>
                    )}
                    {!s.active && (
                      <span className="vastra-acc-status-pill" style={{ backgroundColor: '#F3F4F6', color: '#6B7280' }}>
                        Signed Out
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--aura-text-muted)', marginTop: '3px' }}>
                    IP: {s.ipAddress} · Last Active: {formatAccountDateTime(s.lastActiveAt)}
                  </div>
                </div>

                {s.active && !s.isCurrent && (
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => handleRevokeSession(s.id)}
                    className="vastra-acc-btn-outline"
                    style={{ color: '#9E2A2B', borderColor: '#9E2A2B' }}
                  >
                    <Trash2 size={14} /> Revoke
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
