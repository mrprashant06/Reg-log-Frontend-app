import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Mail,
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
import { forgotPassword, verifyOtp, resetPasswordWithOtp } from '../services/api';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();

  // Wizard Steps: 1: Identifier -> 2: OTP -> 3: New Password
  const [step, setStep] = useState(1);

  // Form Fields
  const [identifier, setIdentifier] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // OTP Timer State
  const [timer, setTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);

  // UI Feedback
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // 60-second timer countdown
  useEffect(() => {
    let interval = null;
    if (step >= 2 && timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    } else if (timer === 0) {
      setCanResend(true);
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [step, timer]);

  // Step 1: Request Password Reset OTP
  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!identifier.trim()) {
      setErrorMsg('Please enter your registered email address or mobile number.');
      return;
    }

    try {
      setLoading(true);
      const res = await forgotPassword(identifier.trim());
      setSuccessMsg(res.message || `Password reset code sent to ${identifier.trim()}`);
      setStep(2);
      setTimer(60);
      setCanResend(false);
    } catch (err) {
      setErrorMsg(err.message || 'No account found with this identifier.');
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify OTP
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (otpCode.length !== 6) {
      setErrorMsg('Please enter the full 6-digit verification code.');
      return;
    }

    try {
      setLoading(true);
      await verifyOtp(identifier.trim(), otpCode.trim(), 'PASSWORD_RESET');
      setSuccessMsg('Code verified! Please create your new secure password.');
      setStep(3);
    } catch (err) {
      setErrorMsg(err.message || 'Invalid or expired OTP code.');
    } finally {
      setLoading(false);
    }
  };

  // Step 3: Set New Password
  const handleSetNewPassword = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (newPassword.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    try {
      setLoading(true);
      await resetPasswordWithOtp({
        identifier: identifier.trim(),
        otpCode: otpCode.trim(),
        newPassword,
        confirmPassword,
      });

      setSuccessMsg('Password reset successful! Redirecting to sign in...');
      setTimeout(() => {
        navigate('/login', {
          state: { prefillIdentifier: identifier.trim(), justReset: true },
        });
      }, 1200);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ backgroundColor: 'var(--aura-bg)', minHeight: '100vh', color: 'var(--aura-text)' }}>
      <CustomerHeader />

      <main style={{ maxWidth: '480px', margin: '3rem auto 6rem auto', padding: '0 1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1.25rem' }}>
          <ThemeToggle compact />
        </div>

        <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
          <span className="aura-title-sub">ACCOUNT RECOVERY</span>
          <h1 style={{ fontSize: '1.85rem', fontWeight: 300, letterSpacing: '0.08em', textTransform: 'uppercase', margin: '0.35rem 0 0.5rem 0' }}>
            RESET PASSWORD
          </h1>
          <p style={{ fontSize: '0.82rem', color: 'var(--aura-text-muted)', margin: 0, lineHeight: 1.5 }}>
            {step === 1 && 'Enter your registered email or WhatsApp phone to receive a reset code.'}
            {step === 2 && 'Enter the 6-digit verification code sent to your email or WhatsApp.'}
            {step === 3 && 'Choose a new strong password for your account.'}
          </p>
        </div>

        {/* Step Indicator */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginBottom: '2rem' }}>
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              style={{
                width: '32px',
                height: '4px',
                backgroundColor: step >= s ? 'var(--aura-border-dark)' : 'var(--aura-border)',
                transition: 'background-color 0.3s ease',
              }}
            />
          ))}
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

        {/* Step 1: Identifier */}
        {step === 1 && (
          <form onSubmit={handleRequestOtp} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div>
              <label style={{ fontSize: '0.72rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--aura-text-muted)', display: 'block', marginBottom: '6px' }}>
                REGISTERED EMAIL OR MOBILE NUMBER
              </label>
              <input
                type="text"
                required
                placeholder="name@example.com or +91..."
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

            <button
              type="submit"
              disabled={loading}
              className="aura-btn aura-btn-primary aura-btn-full"
              style={{ padding: '0.95rem', fontSize: '0.8rem' }}
            >
              {loading ? 'SENDING CODE...' : 'CONTINUE'}
            </button>
          </form>
        )}

        {/* Step 2: OTP Verification */}
        {step === 2 && (
          <form onSubmit={handleVerifyOtp} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <label style={{ fontSize: '0.72rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--aura-text-muted)' }}>
                  6-DIGIT CODE
                </label>
                <button
                  type="button"
                  onClick={handleRequestOtp}
                  disabled={loading || !canResend}
                  style={{
                    background: 'none',
                    border: 'none',
                    fontSize: '0.72rem',
                    color: 'var(--aura-text)',
                    textDecoration: 'underline',
                    cursor: canResend ? 'pointer' : 'not-allowed',
                  }}
                >
                  {canResend ? 'RESEND CODE' : `RESEND IN ${timer}S`}
                </button>
              </div>

              <OtpInput length={6} value={otpCode} onChange={(val) => setOtpCode(val)} />

              <p style={{ marginTop: '0.65rem', fontSize: '0.72rem', color: 'var(--aura-text-muted)', marginBottom: 0 }}>
                Check your email inbox or WhatsApp messages for the 6-digit password reset code.
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="aura-btn aura-btn-primary aura-btn-full"
              style={{ padding: '0.95rem', fontSize: '0.8rem' }}
            >
              {loading ? 'VERIFYING...' : 'VERIFY CODE'}
            </button>

            <button
              type="button"
              onClick={() => setStep(1)}
              className="aura-btn aura-btn-ghost aura-btn-full"
              style={{ fontSize: '0.75rem' }}
            >
              CHANGE CONTACT IDENTIFIER
            </button>
          </form>
        )}

        {/* Step 3: New Password */}
        {step === 3 && (
          <form onSubmit={handleSetNewPassword} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div>
              <label style={{ fontSize: '0.72rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--aura-text-muted)', display: 'block', marginBottom: '6px' }}>
                NEW PASSWORD
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  required
                  placeholder="Minimum 8 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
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
                  onClick={() => setShowNewPassword(!showNewPassword)}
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
                  {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div>
              <label style={{ fontSize: '0.72rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--aura-text-muted)', display: 'block', marginBottom: '6px' }}>
                CONFIRM NEW PASSWORD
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

            {newPassword && <PasswordRequirements password={newPassword} />}

            <button
              type="submit"
              disabled={loading}
              className="aura-btn aura-btn-primary aura-btn-full"
              style={{ padding: '0.95rem', fontSize: '0.8rem' }}
            >
              {loading ? 'UPDATING PASSWORD...' : 'RESET PASSWORD & SIGN IN'}
            </button>
          </form>
        )}

        <div style={{ textAlign: 'center', marginTop: '2.5rem', borderTop: '1px solid var(--aura-border)', paddingTop: '2rem' }}>
          <Link
            to="/login"
            style={{
              fontSize: '0.75rem',
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: 'var(--aura-text)',
              textDecoration: 'underline',
            }}
          >
            &larr; BACK TO SIGN IN
          </Link>
        </div>
      </main>
    </div>
  );
}
