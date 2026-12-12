import React, { useState, useEffect } from 'react';
import {
  User,
  Mail,
  Phone,
  Calendar,
  CheckCircle2,
  Edit3,
  Ruler,
  Camera,
  ShieldCheck,
  Check,
  AlertCircle,
} from 'lucide-react';
import {
  updateProfileDetails,
  sendContactChangeOtp,
  verifyContactChangeOtp,
} from '../../services/api';
import { formatAccountDate, resizeImageFileToDataUri } from './accountUtils';

const GENDER_OPTIONS = [
  { value: '', label: 'Prefer not to specify' },
  { value: 'FEMALE', label: 'Woman' },
  { value: 'MALE', label: 'Man' },
  { value: 'NON_BINARY', label: 'Non-Binary' },
  { value: 'OTHER', label: 'Other' },
];

export default function AccountProfileSection({
  mode = 'profile', // 'profile' | 'edit-profile'
  profile,
  authToken,
  onNavigateSection,
  onProfileRefreshed,
}) {
  const [form, setForm] = useState({
    fullName: '',
    gender: '',
    dateOfBirth: '',
    profileImageUrl: '',
  });
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // Verified Email & Phone change state
  const [contactFlow, setContactFlow] = useState({
    type: null, // 'EMAIL' | 'PHONE'
    newValue: '',
    otpCode: '',
    otpSent: false,
    busy: false,
    msg: '',
    err: '',
  });

  // Sartorial Size Passport (Preserved existing luxury feature)
  const [sizePassport, setSizePassport] = useState(() => {
    try {
      const saved = localStorage.getItem('vastra_size_passport');
      if (saved) return JSON.parse(saved);
    } catch {
      // Ignore storage errors
    }
    return {
      topSize: 'M',
      bottomSize: '32',
      shoeSize: '42',
      fitPreference: 'Tailored Architectural Fit',
    };
  });
  const [passportSaved, setPassportSaved] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setForm({
      fullName: profile.fullName || `${profile.firstName || ''} ${profile.lastName || ''}`.trim(),
      gender: profile.gender || '',
      dateOfBirth: profile.dateOfBirth || '',
      profileImageUrl: profile.profileImageUrl || '',
    });
  }, [profile]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!form.fullName.trim()) {
      setFeedback({ type: 'error', text: 'Full name is required.' });
      return;
    }
    try {
      setSaving(true);
      setFeedback({ type: '', text: '' });
      const parts = form.fullName.trim().split(/\s+/);
      await updateProfileDetails(
        {
          fullName: form.fullName.trim(),
          firstName: parts[0],
          lastName: parts.slice(1).join(' ') || parts[0],
          gender: form.gender,
          dateOfBirth: form.dateOfBirth || null,
          profileImageUrl: form.profileImageUrl || '',
        },
        authToken
      );
      await onProfileRefreshed?.();
      setFeedback({ type: 'success', text: 'Your VASTRA Atelier profile details were saved.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Unable to update profile.' });
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setFeedback({ type: '', text: '' });
      const dataUri = await resizeImageFileToDataUri(file, 200, 0.82);
      setForm((prev) => ({ ...prev, profileImageUrl: dataUri }));
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Image could not be loaded.' });
    }
  };

  const openContactVerification = (type) => {
    const current = type === 'EMAIL' ? profile?.email || '' : profile?.phone || profile?.phoneNumber || '';
    setContactFlow({
      type,
      newValue: current,
      otpCode: '',
      otpSent: false,
      busy: false,
      msg: '',
      err: '',
    });
  };

  const handleSendContactOtp = async () => {
    if (!contactFlow.newValue.trim()) {
      setContactFlow((prev) => ({ ...prev, err: 'Please enter a valid contact value first.' }));
      return;
    }
    try {
      setContactFlow((prev) => ({ ...prev, busy: true, err: '', msg: '' }));
      const res = await sendContactChangeOtp(
        { type: contactFlow.type, newValue: contactFlow.newValue.trim() },
        authToken
      );
      setContactFlow((prev) => ({
        ...prev,
        busy: false,
        otpSent: true,
        msg: res?.message || '6-digit verification OTP sent.',
      }));
    } catch (err) {
      setContactFlow((prev) => ({ ...prev, busy: false, err: err.message || 'Failed to send verification code.' }));
    }
  };

  const handleVerifyContactOtp = async () => {
    if (!contactFlow.otpCode.trim()) {
      setContactFlow((prev) => ({ ...prev, err: 'Enter the 6-digit OTP code.' }));
      return;
    }
    try {
      setContactFlow((prev) => ({ ...prev, busy: true, err: '' }));
      const res = await verifyContactChangeOtp(
        {
          type: contactFlow.type,
          newValue: contactFlow.newValue.trim(),
          otpCode: contactFlow.otpCode.trim(),
        },
        authToken
      );
      await onProfileRefreshed?.(res?.token || res?.accessToken || null);
      setFeedback({
        type: 'success',
        text: res?.message || `${contactFlow.type === 'EMAIL' ? 'Email' : 'Mobile number'} verified and updated.`,
      });
      setContactFlow({ type: null, newValue: '', otpCode: '', otpSent: false, busy: false, msg: '', err: '' });
    } catch (err) {
      setContactFlow((prev) => ({ ...prev, busy: false, err: err.message || 'OTP verification failed.' }));
    }
  };

  const handleSavePassport = (e) => {
    e.preventDefault();
    try {
      localStorage.setItem('vastra_size_passport', JSON.stringify(sizePassport));
      setPassportSaved(true);
      setTimeout(() => setPassportSaved(false), 3000);
    } catch {
      // Ignore storage failures
    }
  };

  if (mode === 'profile') {
    const infoRows = [
      { label: 'Full Name', value: profile?.fullName || 'Member', icon: User },
      {
        label: 'Email Address',
        value: profile?.email || 'Not linked',
        verified: Boolean(profile?.isEmailVerified),
        icon: Mail,
      },
      {
        label: 'Mobile Number',
        value: profile?.phone || profile?.phoneNumber || 'Not linked',
        verified: Boolean(profile?.isPhoneVerified),
        icon: Phone,
      },
      {
        label: 'Gender',
        value: GENDER_OPTIONS.find((g) => g.value === (profile?.gender || ''))?.label || profile?.gender || 'Not specified',
        icon: User,
      },
      {
        label: 'Date of Birth',
        value: profile?.dateOfBirth ? formatAccountDate(profile.dateOfBirth) : 'Not set',
        icon: Calendar,
      },
      {
        label: 'Member Since',
        value: profile?.createdAt ? formatAccountDate(profile.createdAt) : 'VASTRA Member',
        icon: ShieldCheck,
      },
    ];

    return (
      <div className="vastra-acc-panel">
        <div className="vastra-acc-panel-header">
          <div>
            <span className="vastra-acc-eyebrow">PERSONAL IDENTITY</span>
            <h2 className="vastra-acc-panel-heading">Profile Information</h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigateSection('edit-profile')}
            className="vastra-acc-btn-primary"
          >
            <Edit3 size={14} /> Edit Profile
          </button>
        </div>

        <div className="vastra-acc-grid-2" style={{ marginBottom: '1.75rem' }}>
          {infoRows.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.label} className="vastra-acc-subcard">
                <span className="vastra-acc-field-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Icon size={12} /> {item.label}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.25rem' }}>
                  <strong style={{ fontSize: '0.92rem', wordBreak: 'break-word' }}>{item.value}</strong>
                  {item.verified !== undefined && (
                    <span
                      className="vastra-acc-status-pill"
                      style={{
                        backgroundColor: item.verified ? '#ECFDF5' : '#FEF3C7',
                        color: item.verified ? '#065F46' : '#92400E',
                        borderColor: item.verified ? '#A7F3D0' : '#FDE68A',
                      }}
                    >
                      <CheckCircle2 size={11} /> {item.verified ? 'Verified' : 'Unverified'}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Preserved Sartorial Size Passport */}
        <div className="vastra-acc-subcard">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
            <div>
              <span className="vastra-acc-eyebrow">SARTORIAL SIZE PASSPORT</span>
              <h3 style={{ margin: '0.15rem 0 0 0', fontSize: '1rem', fontWeight: 600 }}>Saved Fit &amp; Tailoring Benchmarks</h3>
            </div>
            <Ruler size={18} color="#B8A58A" />
          </div>

          {passportSaved && (
            <div className="vastra-acc-alert success">
              <Check size={15} /> Size passport updated.
            </div>
          )}

          <form onSubmit={handleSavePassport} className="vastra-acc-grid-3" style={{ alignItems: 'end' }}>
            <div>
              <label className="vastra-acc-field-label">Top / Blazer Size</label>
              <select
                className="vastra-acc-select"
                value={sizePassport.topSize}
                onChange={(e) => setSizePassport((p) => ({ ...p, topSize: e.target.value }))}
              >
                {['XS', 'S', 'M', 'L', 'XL', 'XXL'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="vastra-acc-field-label">Trouser / Waist Size</label>
              <select
                className="vastra-acc-select"
                value={sizePassport.bottomSize}
                onChange={(e) => setSizePassport((p) => ({ ...p, bottomSize: e.target.value }))}
              >
                {['28', '30', '32', '34', '36', '38'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <button type="submit" className="vastra-acc-btn-outline">
              Save Fit Passport
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="vastra-acc-panel">
      <div className="vastra-acc-panel-header">
        <div>
          <span className="vastra-acc-eyebrow">PROFILE SETTINGS</span>
          <h2 className="vastra-acc-panel-heading">Edit Profile &amp; Contact Verification</h2>
        </div>
        <button
          type="button"
          onClick={() => onNavigateSection('profile')}
          className="vastra-acc-btn-outline"
        >
          Back to Profile Overview
        </button>
      </div>

      {feedback.text && (
        <div className={`vastra-acc-alert ${feedback.type === 'error' ? 'error' : 'success'}`}>
          {feedback.type === 'error' ? <AlertCircle size={16} /> : <Check size={16} />}
          {feedback.text}
        </div>
      )}

      {/* Personal Identity Form */}
      <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', marginBottom: '2rem' }}>
        <div className="vastra-acc-subcard" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexWrap: 'wrap' }}>
          <div className="vastra-acc-avatar" style={{ width: '68px', height: '68px', fontSize: '1.5rem' }}>
            {form.profileImageUrl ? (
              <img src={form.profileImageUrl} alt={form.fullName || 'Avatar'} />
            ) : (
              (form.fullName || 'V').charAt(0).toUpperCase()
            )}
          </div>
          <div style={{ flex: 1, minWidth: '210px' }}>
            <span className="vastra-acc-field-label">Profile Portrait</span>
            <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <label className="vastra-acc-btn-outline" style={{ cursor: 'pointer' }}>
                <Camera size={14} /> Upload Photo
                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleAvatarUpload} style={{ display: 'none' }} />
              </label>
              {form.profileImageUrl && (
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, profileImageUrl: '' }))}
                  className="vastra-acc-btn-outline"
                >
                  Remove Photo
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="vastra-acc-grid-2">
          <div>
            <label htmlFor="edit-full-name" className="vastra-acc-field-label">Full Name *</label>
            <input
              id="edit-full-name"
              type="text"
              className="vastra-acc-input"
              required
              value={form.fullName}
              onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
            />
          </div>

          <div>
            <label htmlFor="edit-gender" className="vastra-acc-field-label">Gender</label>
            <select
              id="edit-gender"
              className="vastra-acc-select"
              value={form.gender}
              onChange={(e) => setForm((p) => ({ ...p, gender: e.target.value }))}
            >
              {GENDER_OPTIONS.map((g) => (
                <option key={g.value} value={g.value}>{g.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="vastra-acc-grid-2">
          <div>
            <label htmlFor="edit-dob" className="vastra-acc-field-label">Date of Birth</label>
            <input
              id="edit-dob"
              type="date"
              max={new Date().toISOString().split('T')[0]}
              className="vastra-acc-input"
              value={form.dateOfBirth || ''}
              onChange={(e) => setForm((p) => ({ ...p, dateOfBirth: e.target.value }))}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-end' }}>
            <button type="submit" disabled={saving} className="vastra-acc-btn-primary" style={{ width: '100%' }}>
              {saving ? 'SAVING PROFILE...' : 'SAVE PROFILE DETAILS'}
            </button>
          </div>
        </div>
      </form>

      {/* Verified Email & Mobile Update Blocks */}
      <div style={{ borderTop: '1px solid var(--aura-border)', paddingTop: '1.75rem' }}>
        <span className="vastra-acc-eyebrow">OTP-VERIFIED CONTACT UPDATES</span>
        <h3 style={{ margin: '0.2rem 0 1rem 0', fontSize: '1.05rem', fontWeight: 600 }}>
          Email Address &amp; Mobile Number
        </h3>

        <div className="vastra-acc-grid-2">
          <div className="vastra-acc-subcard">
            <span className="vastra-acc-field-label">Registered Email</span>
            <p style={{ margin: '0.2rem 0 0.9rem 0', fontWeight: 600, wordBreak: 'break-word' }}>
              {profile?.email || 'Not set'}
            </p>
            <button
              type="button"
              onClick={() => openContactVerification('EMAIL')}
              className="vastra-acc-btn-outline"
            >
              <Mail size={14} /> {profile?.email ? 'Update / Verify Email' : 'Verify Email'}
            </button>
          </div>

          <div className="vastra-acc-subcard">
            <span className="vastra-acc-field-label">Registered Mobile Number</span>
            <p style={{ margin: '0.2rem 0 0.9rem 0', fontWeight: 600 }}>
              {profile?.phone || profile?.phoneNumber || 'Not set'}
            </p>
            <button
              type="button"
              onClick={() => openContactVerification('PHONE')}
              className="vastra-acc-btn-outline"
            >
              <Phone size={14} /> {profile?.phone || profile?.phoneNumber ? 'Update / Verify Mobile' : 'Verify Mobile'}
            </button>
          </div>
        </div>

        {contactFlow.type && (
          <div className="vastra-acc-subcard" style={{ marginTop: '1.25rem', borderColor: '#111111' }}>
            <h4 style={{ margin: '0 0 0.75rem 0', fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              {contactFlow.type === 'EMAIL' ? 'Verify New Email Address' : 'Verify Mobile Number via WhatsApp OTP'}
            </h4>

            {contactFlow.err && (
              <div className="vastra-acc-alert error">{contactFlow.err}</div>
            )}
            {contactFlow.msg && (
              <div className="vastra-acc-alert success">{contactFlow.msg}</div>
            )}

            <div className="vastra-acc-grid-2">
              <div>
                <label className="vastra-acc-field-label">
                  {contactFlow.type === 'EMAIL' ? 'New Email Address' : '10-Digit Mobile Number (+91 optional)'}
                </label>
                <input
                  type={contactFlow.type === 'EMAIL' ? 'email' : 'tel'}
                  className="vastra-acc-input"
                  value={contactFlow.newValue}
                  onChange={(e) => setContactFlow((p) => ({ ...p, newValue: e.target.value }))}
                  placeholder={contactFlow.type === 'EMAIL' ? 'name@example.com' : '9876543210'}
                />
              </div>

              {contactFlow.otpSent && (
                <div>
                  <label className="vastra-acc-field-label">6-Digit OTP Code</label>
                  <input
                    type="text"
                    maxLength={6}
                    className="vastra-acc-input"
                    value={contactFlow.otpCode}
                    onChange={(e) => setContactFlow((p) => ({ ...p, otpCode: e.target.value }))}
                    placeholder="Enter 6-digit code"
                  />
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '1rem' }}>
              <button
                type="button"
                onClick={handleSendContactOtp}
                disabled={contactFlow.busy}
                className="vastra-acc-btn-outline"
              >
                {contactFlow.otpSent ? 'Resend OTP' : 'Send Verification OTP'}
              </button>

              {contactFlow.otpSent && (
                <button
                  type="button"
                  onClick={handleVerifyContactOtp}
                  disabled={contactFlow.busy}
                  className="vastra-acc-btn-primary"
                >
                  Confirm &amp; Verify
                </button>
              )}

              <button
                type="button"
                onClick={() => setContactFlow({ type: null, newValue: '', otpCode: '', otpSent: false, busy: false, msg: '', err: '' })}
                className="vastra-acc-btn-outline"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
