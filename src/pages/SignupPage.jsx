import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Clock,
  ArrowRight,
} from 'lucide-react';
import CustomerHeader from '../components/CustomerHeader';
import OtpInput from '../components/OtpInput';
import PasswordRequirements from '../components/PasswordRequirements';
import ThemeToggle from '../components/ThemeToggle';
import { sendOtp, registerUser } from '../services/api';

export default function SignupPage() {
  const navigate = useNavigate();

  // Form Fields
  const [fullName, setFullName] = useState('');
  const [identifierType, setIdentifierType] = useState('EMAIL'); // 'EMAIL' | 'PHONE'
  const [identifier, setIdentifier] = useState('');
  const [verificationMode, setVerificationMode] = useState('PASSWORD'); // 'PASSWORD' | 'OTP'
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // OTP State
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [timer, setTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);

  // UI State
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // 60-Second Countdown Timer for OTP
  useEffect(() => {
    let interval = null;
    if (otpSent && timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    } else if (timer === 0) {
      setCanResend(true);
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [otpSent, timer]);

  // Send / Resend OTP
  const handleSendOtp = async () => {
    setErrorMsg('');
    setSuccessMsg('');

    if (!identifier.trim()) {
      setErrorMsg(`Please enter your ${identifierType === 'EMAIL' ? 'Email Address' : 'Phone Number'} first.`);
      return;
    }

    if (identifierType === 'EMAIL' && !identifier.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    try {
      setLoading(true);
      const res = await sendOtp(identifier.trim(), 'REGISTRATION');
      setOtpSent(true);
      setTimer(60);
      setCanResend(false);
      setSuccessMsg(res.message || `Verification code sent to ${identifier}`);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to dispatch verification code');
    } finally {
      setLoading(false);
    }
  };

  // Submit Registration
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!fullName.trim() || fullName.trim().length < 3) {
      setErrorMsg('Full Name must be at least 3 characters long.');
      return;
    }
    if (!identifier.trim()) {
      setErrorMsg(`Please enter your ${identifierType === 'EMAIL' ? 'Email' : 'Mobile Number'}.`);
      return;
    }

    if (verificationMode === 'PASSWORD') {
      if (!password) {
        setErrorMsg('Please enter a secure password.');
        return;
      }
      if (password.length < 8) {
        setErrorMsg('Password must be at least 8 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Confirmed password does not match.');
        return;
      }
    } else {
      if (!otpSent) {
        setErrorMsg('Please click "Send Code" to verify your identity.');
        return;
      }
      if (otpCode.length !== 6) {
        setErrorMsg('Please enter the full 6-digit verification code.');
        return;
      }
    }

    try {
      setLoading(true);
      const payload = {
        fullName: fullName.trim(),
        identifier: identifier.trim(),
        identifierType,
        authPreference: verificationMode,
        password: verificationMode === 'PASSWORD' ? password : null,
        confirmPassword: verificationMode === 'PASSWORD' ? confirmPassword : null,
        otpCode: verificationMode === 'OTP' ? otpCode : null,
      };

      await registerUser(payload);
      setSuccessMsg('Account created successfully! Redirecting to sign in...');

      setTimeout(() => {
        navigate('/login', {
          state: { prefillIdentifier: identifier.trim(), justRegistered: true },
        });
      }, 1000);
    } catch (err) {
      setErrorMsg(err.message || 'Registration failed. Identifier may already be registered.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ backgroundColor: 'var(--aura-bg)', minHeight: '100vh', color: 'var(--aura-text)' }}>
      <CustomerHeader />

      <main style={{ maxWidth: '520px', margin: '3rem auto 6rem auto', padding: '0 1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1.25rem' }}>
          <ThemeToggle compact />
        </div>

        <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
          <span className="aura-title-sub">JOIN THE COLLECTIVE</span>
          <h1 style={{ fontSize: '1.85rem', fontWeight: 300, letterSpacing: '0.08em', textTransform: 'uppercase', margin: '0.35rem 0 0.5rem 0' }}>
            CREATE AN ACCOUNT
          </h1>
          <p style={{ fontSize: '0.82rem', color: 'var(--aura-text-muted)', margin: 0, lineHeight: 1.5 }}>
            Enjoy customized recommendations, express checkout, and saved preferences.
          </p>
        </div>

        {errorMsg && (
          <div
            style={{
              padding: '0.75rem 1rem',
              backgroundColor: 'rgba(198, 40, 40, 0.12)',
              borderLeft: '3px solid var(--aura-sale)',
              color: 'var(--aura-sale)',
              fontSize: '0.8rem',
              marginBottom: '1.5rem',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <AlertCircle size={15} />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div
            style={{
              padding: '0.75rem 1rem',
              backgroundColor: 'rgba(40, 125, 70, 0.14)',
              borderLeft: '3px solid var(--aura-success)',
              color: 'var(--aura-success)',
              fontSize: '0.8rem',
              marginBottom: '1.5rem',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <CheckCircle2 size={15} />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Contact Identifier Type Switcher */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', border: '1px solid var(--aura-border)', marginBottom: '1.5rem' }}>
          <button
            type="button"
            onClick={() => {
              setIdentifierType('EMAIL');
              setIdentifier('');
              setOtpSent(false);
              setOtpCode('');
              setErrorMsg('');
              setSuccessMsg('');
            }}
            style={{
              padding: '0.7rem',
              fontSize: '0.75rem',
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              fontWeight: identifierType === 'EMAIL' ? 600 : 400,
              backgroundColor: identifierType === 'EMAIL' ? 'var(--aura-btn-bg)' : 'var(--aura-bg)',
              color: identifierType === 'EMAIL' ? 'var(--aura-btn-text)' : 'var(--aura-text-muted)',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            EMAIL ADDRESS
          </button>
          <button
            type="button"
            onClick={() => {
              setIdentifierType('PHONE');
              setIdentifier('');
              setOtpSent(false);
              setOtpCode('');
              setErrorMsg('');
              setSuccessMsg('');
            }}
            style={{
              padding: '0.7rem',
              fontSize: '0.75rem',
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              fontWeight: identifierType === 'PHONE' ? 600 : 400,
              backgroundColor: identifierType === 'PHONE' ? 'var(--aura-btn-bg)' : 'var(--aura-bg)',
              color: identifierType === 'PHONE' ? 'var(--aura-btn-text)' : 'var(--aura-text-muted)',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            MOBILE PHONE
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Full Name */}
          <div>
            <label style={{ fontSize: '0.72rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--aura-text-muted)', display: 'block', marginBottom: '6px' }}>
              FULL NAME
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Eleanor Vance"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              style={{
                width: '100%',
                padding: '0.85rem 1rem',
                fontSize: '0.82rem',
                border: '1px solid var(--aura-border-dark)',
                outline: 'none',
                backgroundColor: 'var(--aura-bg)',
                color: 'var(--aura-text)',
              }}
            />
          </div>

          {/* Identifier Input */}
          <div>
            <label style={{ fontSize: '0.72rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--aura-text-muted)', display: 'block', marginBottom: '6px' }}>
              {identifierType === 'EMAIL' ? 'EMAIL ADDRESS' : 'WHATSAPP MOBILE NUMBER (+91)'}
            </label>
            <input
              type={identifierType === 'EMAIL' ? 'email' : 'tel'}
              required
              placeholder={identifierType === 'EMAIL' ? 'name@example.com' : '+91 98765 43210'}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              style={{
                width: '100%',
                padding: '0.85rem 1rem',
                fontSize: '0.82rem',
                border: '1px solid var(--aura-border-dark)',
                outline: 'none',
                backgroundColor: 'var(--aura-bg)',
                color: 'var(--aura-text)',
              }}
            />
          </div>

          {/* Verification Mode Selector */}
          <div>
            <label style={{ fontSize: '0.72rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--aura-text-muted)', display: 'block', marginBottom: '6px' }}>
              AUTHENTICATION PREFERENCE
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', border: '1px solid var(--aura-border)' }}>
              <button
                type="button"
                onClick={() => setVerificationMode('PASSWORD')}
                style={{
                  padding: '0.65rem',
                  fontSize: '0.72rem',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  fontWeight: verificationMode === 'PASSWORD' ? 600 : 400,
                  backgroundColor: verificationMode === 'PASSWORD' ? 'var(--aura-btn-bg)' : 'var(--aura-bg)',
                  color: verificationMode === 'PASSWORD' ? 'var(--aura-btn-text)' : 'var(--aura-text-muted)',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                PASSWORD
              </button>
              <button
                type="button"
                onClick={() => setVerificationMode('OTP')}
                style={{
                  padding: '0.65rem',
                  fontSize: '0.72rem',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  fontWeight: verificationMode === 'OTP' ? 600 : 400,
                  backgroundColor: verificationMode === 'OTP' ? 'var(--aura-btn-bg)' : 'var(--aura-bg)',
                  color: verificationMode === 'OTP' ? 'var(--aura-btn-text)' : 'var(--aura-text-muted)',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                ONE-TIME OTP
              </button>
            </div>
          </div>

          {/* Password Mode Fields */}
          {verificationMode === 'PASSWORD' ? (
            <>
              <div>
                <label style={{ fontSize: '0.72rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--aura-text-muted)', display: 'block', marginBottom: '6px' }}>
                  CREATE PASSWORD
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Minimum 8 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.85rem 2.5rem 0.85rem 1rem',
                      fontSize: '0.82rem',
                      border: '1px solid var(--aura-border-dark)',
                      outline: 'none',
                      backgroundColor: 'var(--aura-bg)',
                      color: 'var(--aura-text)',
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: 'absolute',
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: 'var(--aura-text-muted)',
                      cursor: 'pointer',
                    }}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.72rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--aura-text-muted)', display: 'block', marginBottom: '6px' }}>
                  CONFIRM PASSWORD
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    placeholder="Re-enter password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.85rem 2.5rem 0.85rem 1rem',
                      fontSize: '0.82rem',
                      border: '1px solid var(--aura-border-dark)',
                      outline: 'none',
                      backgroundColor: 'var(--aura-bg)',
                      color: 'var(--aura-text)',
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    style={{
                      position: 'absolute',
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: 'var(--aura-text-muted)',
                      cursor: 'pointer',
                    }}
                  >
                    {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {password && <PasswordRequirements password={password} />}
            </>
          ) : (
            /* OTP Mode Fields */
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <label style={{ fontSize: '0.72rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--aura-text-muted)' }}>
                  6-DIGIT VERIFICATION CODE
                </label>
                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={loading || (otpSent && !canResend)}
                  style={{
                    background: 'none',
                    border: 'none',
                    fontSize: '0.72rem',
                    color: 'var(--aura-text)',
                    fontWeight: 600,
                    textDecoration: 'underline',
                    cursor: (loading || (otpSent && !canResend)) ? 'not-allowed' : 'pointer',
                  }}
                >
                  {otpSent && !canResend ? `RESEND IN ${timer}S` : otpSent ? 'RESEND CODE' : 'SEND CODE'}
                </button>
              </div>

              <OtpInput
                length={6}
                value={otpCode}
                onChange={(val) => setOtpCode(val)}
              />

              <p style={{ marginTop: '0.65rem', fontSize: '0.72rem', color: 'var(--aura-text-muted)', marginBottom: 0 }}>
                {otpSent
                  ? (identifierType === 'PHONE'
                      ? 'Please enter the 6-digit verification code sent to your WhatsApp.'
                      : 'Please enter the 6-digit verification code sent to your email inbox.')
                  : (identifierType === 'PHONE'
                      ? 'Enter your WhatsApp mobile number above and click "Send Code" to receive your OTP on WhatsApp.'
                      : 'Enter your email address above and click "Send Code" to receive your OTP.')}
              </p>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="aura-btn aura-btn-primary aura-btn-full"
            style={{ padding: '0.95rem', fontSize: '0.8rem', marginTop: '0.5rem' }}
          >
            {loading ? 'CREATING ACCOUNT...' : 'COMPLETE REGISTRATION'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '2.5rem', borderTop: '1px solid var(--aura-border)', paddingTop: '2rem' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--aura-text-muted)', display: 'block', marginBottom: '0.75rem' }}>
            ALREADY REGISTERED AS A MEMBER?
          </span>
          <Link
            to="/login"
            className="aura-btn aura-btn-secondary aura-btn-full"
            style={{ padding: '0.85rem', fontSize: '0.75rem' }}
          >
            SIGN IN
          </Link>
        </div>
      </main>
    </div>
  );
}
