import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  Clock,
  CheckCircle2,
  AlertCircle,
  Shield,
  ArrowRight,
  LogOut,
} from 'lucide-react';
import CustomerHeader from '../components/CustomerHeader';
import OtpInput from '../components/OtpInput';
import ThemeToggle from '../components/ThemeToggle';
import { sendOtp, loginUser } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { login, logout, currentUser, authToken, isAdmin } = useAuth();

  const [identifier, setIdentifier] = useState('');
  const [authMode, setAuthMode] = useState('PASSWORD'); // 'PASSWORD' | 'OTP'
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // OTP State
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [timer, setTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);

  // UI State
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Pre-fill from registration
  useEffect(() => {
    if (location.state?.prefillIdentifier) {
      setIdentifier(location.state.prefillIdentifier);
      if (location.state.justRegistered) {
        setSuccessMsg(`Welcome to VASTRA! Account ready for ${location.state.prefillIdentifier}. Please sign in.`);
      } else if (location.state.justReset) {
        setSuccessMsg(`Password successfully updated. Please log in.`);
      }
    }
  }, [location.state]);

  // Real-time Identifier Auto-Detection
  const detectedType = React.useMemo(() => {
    const trimmed = identifier.trim();
    if (!trimmed) return null;
    if (trimmed.includes('@') || /[a-zA-Z]/.test(trimmed)) {
      return 'Email';
    }
    if (/^[+0-9\s\-()]+$/.test(trimmed)) {
      return 'Phone Number';
    }
    return null;
  }, [identifier]);

  // 60-Second Countdown Timer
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

  // Trigger Send / Resend OTP for Login
  const handleSendOtp = async () => {
    setErrorMsg('');
    setSuccessMsg('');

    if (!identifier.trim()) {
      setErrorMsg('Please enter your registered email or phone number first.');
      return;
    }

    try {
      setLoading(true);
      const res = await sendOtp(identifier.trim(), 'LOGIN');
      setAuthMode('OTP');
      setOtpCode('');
      setOtpSent(true);
      setTimer(60);
      setCanResend(false);
      setSuccessMsg(res.message || `6-digit verification code sent to ${identifier.trim()}`);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to dispatch verification OTP.');
    } finally {
      setLoading(false);
    }
  };

  // Submit Login
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!identifier.trim()) {
      setErrorMsg('Please enter your email or phone number.');
      return;
    }

    if (authMode === 'PASSWORD') {
      if (!password) {
        setErrorMsg('Please enter your account password.');
        return;
      }
    } else {
      if (!otpSent) {
        setErrorMsg('Please click "Send OTP" to receive your 6-digit login code.');
        return;
      }
      if (otpCode.length !== 6) {
        setErrorMsg('Please enter the complete 6-digit OTP code.');
        return;
      }
    }

    try {
      setLoading(true);
      const result = await loginUser({
        identifier: identifier.trim(),
        authMode,
        password: authMode === 'PASSWORD' ? password : null,
        otpCode: authMode === 'OTP' ? otpCode : null,
      });

      login(result.token, result.user);

      const userIsAdmin =
        result.user?.role === 'ROLE_ADMIN' ||
        result.user?.role === 'ADMIN' ||
        result.user?.roles?.includes('ROLE_ADMIN') ||
        result.user?.roles?.includes('ADMIN');

      setSuccessMsg(`Welcome back, ${result.user?.fullName || 'Member'}!`);

      const destination = location.state?.from || (userIsAdmin ? '/admin' : '/dashboard');
      setTimeout(() => {
        navigate(destination);
      }, 700);
    } catch (err) {
      setErrorMsg(err.message || 'Authentication failed. Please verify credentials.');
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

        {/* Already Logged In Card */}
        {authToken && currentUser ? (
          <div
            style={{
              backgroundColor: 'var(--aura-bg-subtle)',
              border: '1px solid var(--aura-border)',
              padding: '2.5rem',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                width: '64px',
                height: '64px',
                backgroundColor: 'var(--aura-btn-bg)',
                color: 'var(--aura-btn-text)',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1.5rem auto',
                fontSize: '1.5rem',
                fontWeight: 300,
              }}
            >
              {currentUser.fullName ? currentUser.fullName.charAt(0).toUpperCase() : 'A'}
            </div>

            <span className="aura-title-sub">CURRENT SESSION ACTIVE</span>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 400, margin: '0.35rem 0' }}>
              {currentUser.fullName}
            </h2>
            <p style={{ fontSize: '0.82rem', color: 'var(--aura-text-muted)', margin: '0 0 1.5rem 0' }}>
              {currentUser.email || currentUser.phone}
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {isAdmin && (
                <Link
                  to="/admin"
                  className="aura-btn aura-btn-primary aura-btn-full"
                  style={{ backgroundColor: '#2563EB', borderColor: '#2563EB', color: '#FFFFFF' }}
                >
                  <Shield size={16} /> GO TO ADMIN PORTAL
                </Link>
              )}

              <Link to="/dashboard" className="aura-btn aura-btn-primary aura-btn-full">
                GO TO STOREFRONT
              </Link>

              <button
                onClick={logout}
                className="aura-btn aura-btn-secondary aura-btn-full"
                style={{ borderColor: 'var(--aura-sale)', color: 'var(--aura-sale)' }}
              >
                <LogOut size={14} /> SIGN OUT
              </button>
            </div>
          </div>
        ) : (
          /* Login Form (Zara Luxury Fashion Style) */
          <div>
            <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
              <span className="aura-title-sub">MEMBER ACCESS</span>
              <h1 style={{ fontSize: '1.85rem', fontWeight: 300, letterSpacing: '0.08em', textTransform: 'uppercase', margin: '0.35rem 0 0.5rem 0' }}>
                SIGN IN
              </h1>
              <p style={{ fontSize: '0.82rem', color: 'var(--aura-text-muted)', margin: 0, lineHeight: 1.5 }}>
                Access your orders, saved wishlist items, and member privileges.
              </p>
            </div>

            {/* Alerts */}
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

            <form onSubmit={handleLoginSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {/* Identifier Input */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <label style={{ fontSize: '0.72rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--aura-text-muted)' }}>
                    EMAIL OR MOBILE NUMBER
                  </label>
                  {detectedType && (
                    <span style={{ fontSize: '0.7rem', color: 'var(--aura-text)', fontWeight: 500 }}>
                      Detected: {detectedType} ({detectedType === 'Phone Number' ? 'WhatsApp OTP' : 'Email OTP'})
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  required
                  placeholder="name@example.com or +91 mobile"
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

              {/* Credential Choice: Enter Password OR Send OTP */}
              {authMode === 'PASSWORD' ? (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <label style={{ fontSize: '0.72rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--aura-text-muted)' }}>
                      PASSWORD
                    </label>
                    <Link
                      to="/forgot-password"
                      style={{ fontSize: '0.72rem', color: 'var(--aura-text-muted)', textDecoration: 'underline' }}
                    >
                      FORGOT PASSWORD?
                    </Link>
                  </div>
                  <div style={{ display: 'flex', gap: '0.65rem', alignItems: 'stretch' }}>
                    <div style={{ position: 'relative', flex: 1 }}>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required={authMode === 'PASSWORD'}
                        placeholder="Enter your password"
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
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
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

                    <button
                      type="button"
                      onClick={handleSendOtp}
                      disabled={loading}
                      style={{
                        padding: '0 1.05rem',
                        fontSize: '0.72rem',
                        letterSpacing: '0.08em',
                        textTransform: 'uppercase',
                        fontWeight: 600,
                        backgroundColor: 'var(--aura-bg-subtle)',
                        color: 'var(--aura-text)',
                        border: '1px solid var(--aura-border-dark)',
                        whiteSpace: 'nowrap',
                        cursor: loading ? 'not-allowed' : 'pointer',
                      }}
                    >
                      {loading ? 'SENDING...' : 'SEND OTP'}
                    </button>
                  </div>
                  <p style={{ marginTop: '0.55rem', fontSize: '0.72rem', color: 'var(--aura-text-muted)', marginBottom: 0 }}>
                    Enter your password above, or click Send OTP for a 6-digit code via Email or WhatsApp.
                  </p>
                </div>
              ) : (
                /* OTP Entry State (after Send OTP) */
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <label style={{ fontSize: '0.72rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--aura-text-muted)' }}>
                      6-DIGIT VERIFICATION CODE
                    </label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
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
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMode('PASSWORD');
                          setErrorMsg('');
                        }}
                        style={{
                          background: 'none',
                          border: 'none',
                          fontSize: '0.72rem',
                          color: 'var(--aura-text-muted)',
                          textDecoration: 'underline',
                          cursor: 'pointer',
                        }}
                      >
                        USE PASSWORD
                      </button>
                    </div>
                  </div>

                  <OtpInput
                    length={6}
                    value={otpCode}
                    onChange={(val) => setOtpCode(val)}
                  />

                  <p style={{ marginTop: '0.65rem', fontSize: '0.72rem', color: 'var(--aura-text-muted)', marginBottom: 0 }}>
                    {detectedType === 'Phone Number'
                      ? 'Please check your WhatsApp messages for the 6-digit login code.'
                      : 'Please check your email inbox (and spam folder) for the 6-digit login code.'}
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
                {loading ? 'VERIFYING CREDENTIALS...' : 'SIGN IN'}
              </button>
            </form>

            {/* Registration Prompt */}
            <div style={{ textAlign: 'center', marginTop: '2.5rem', borderTop: '1px solid var(--aura-border)', paddingTop: '2rem' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--aura-text-muted)', display: 'block', marginBottom: '0.75rem' }}>
                DO NOT HAVE AN ACCOUNT YET?
              </span>
              <Link
                to="/signup"
                className="aura-btn aura-btn-secondary aura-btn-full"
                style={{ padding: '0.85rem', fontSize: '0.75rem' }}
              >
                CREATE AN ACCOUNT
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
