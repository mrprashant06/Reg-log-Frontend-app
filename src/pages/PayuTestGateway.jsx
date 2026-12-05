import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import CustomerHeader from '../components/CustomerHeader';
import PageTransition from '../components/common/PageTransition';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { verifyPayuPayment, processCodPayment } from '../services/api';
import {
  PAYU_TEST_SESSION_KEY,
  submitPayuHostedForm,
} from '../utils/paymentHelpers';
import {
  ArrowLeft,
  ShieldCheck,
  Smartphone,
  CreditCard,
  Banknote,
  AlertTriangle,
  ExternalLink,
  CheckCircle2,
  Lock,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

function readStoredPayuSession() {
  try {
    const raw = sessionStorage.getItem(PAYU_TEST_SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function clearStoredPayuSession() {
  try {
    sessionStorage.removeItem(PAYU_TEST_SESSION_KEY);
  } catch {
    // Ignore storage removal errors in restricted environments
  }
}

const inputStyle = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '0.72rem 0.9rem',
  border: '1px solid #D4D4D4',
  backgroundColor: '#FFFFFF',
  fontSize: '0.88rem',
  color: '#111111',
  outline: 'none',
};

const labelStyle = {
  display: 'block',
  fontSize: '0.68rem',
  fontWeight: 700,
  letterSpacing: '0.12em',
  textTransform: 'uppercase',
  color: '#555555',
  marginBottom: '0.4rem',
};

export default function PayuTestGateway() {
  const location = useLocation();
  const navigate = useNavigate();
  const { authToken } = useAuth();
  const { refreshCart } = useCart();

  const initialSession =
    location.state && location.state.payuData
      ? location.state
      : readStoredPayuSession();

  const [sessionPayload, setSessionPayload] = useState(initialSession);
  const [activeTab, setActiveTab] = useState('UPI'); // 'UPI' | 'CARD' | 'COD'
  const [upiId, setUpiId] = useState('anything@payu');
  const [cardNumber, setCardNumber] = useState('4012 0010 3714 1112');
  const [cardExpiry, setCardExpiry] = useState('05/30');
  const [cardCvv, setCardCvv] = useState('123');
  const [cardOtp, setCardOtp] = useState('123456');
  const [showHostedAdvanced, setShowHostedAdvanced] = useState(false);
  const [processingAction, setProcessingAction] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (location.state && location.state.payuData) {
      setSessionPayload(location.state);
      try {
        sessionStorage.setItem(
          PAYU_TEST_SESSION_KEY,
          JSON.stringify(location.state)
        );
      } catch {
        // Ignore storage errors
      }
    }
  }, [location.state]);

  const payuData = sessionPayload?.payuData || null;
  const returnTo = sessionPayload?.returnTo || '/orders';

  const formatAmount = (val) => {
    const num = Number(val || 0);
    return `₹${num.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
  };

  const handleReturnBack = () => {
    if (processingAction) return;
    clearStoredPayuSession();
    navigate(returnTo);
  };

  const handleCompleteTestPayment = async (paymentMode, label) => {
    if (!payuData?.orderId || processingAction) return;

    if (paymentMode === 'UPI' && !upiId.trim()) {
      setErrorMsg('Please enter a sandbox UPI ID (for example anything@payu).');
      return;
    }

    try {
      setProcessingAction(label);
      setErrorMsg('');

      const txnid = payuData.txnid || `TXN_TEST_${Date.now()}_${payuData.orderId}`;
      const suffix = String(Date.now()).slice(-6);

      await verifyPayuPayment(
        {
          orderId: payuData.orderId,
          txnid,
          amount: String(payuData.amount ?? '0.00'),
          status: 'success',
          mode: paymentMode,
          mihpayid: `PAYU_TEST_${paymentMode}_${Date.now()}`,
          bankRefNum: `${paymentMode}REF${suffix}`,
          udf1: String(payuData.orderId),
        },
        authToken
      );

      if (typeof refreshCart === 'function') {
        await refreshCart();
      }
      clearStoredPayuSession();

      const params = new URLSearchParams({
        orderId: String(payuData.orderId),
        txnid,
        amount: String(payuData.amount ?? ''),
      });
      navigate(`/payment/success?${params.toString()}`, { replace: true });
    } catch (err) {
      setErrorMsg(
        err.message || 'Unable to verify test payment with backend.'
      );
    } finally {
      setProcessingAction('');
    }
  };

  const handleSimulateFailure = async () => {
    if (!payuData?.orderId || processingAction) return;

    const failureReason = 'Simulated bank decline in PayU Test Mode';
    try {
      setProcessingAction('FAILURE');
      setErrorMsg('');

      const txnid = payuData.txnid || `TXN_FAIL_${Date.now()}`;
      await verifyPayuPayment(
        {
          orderId: payuData.orderId,
          txnid,
          amount: String(payuData.amount ?? '0.00'),
          status: 'failure',
          mode: activeTab,
          mihpayid: `PAYU_TEST_FAIL_${Date.now()}`,
          errorMessage: failureReason,
          udf1: String(payuData.orderId),
        },
        authToken
      );

      clearStoredPayuSession();
      const params = new URLSearchParams({
        orderId: String(payuData.orderId),
        txnid,
        error: failureReason,
      });
      navigate(`/payment/failure?${params.toString()}`, { replace: true });
    } catch {
      clearStoredPayuSession();
      const params = new URLSearchParams({
        orderId: String(payuData.orderId),
        txnid: payuData.txnid || '',
        error: failureReason,
      });
      navigate(`/payment/failure?${params.toString()}`, { replace: true });
    } finally {
      setProcessingAction('');
    }
  };

  const handleSwitchToCod = async () => {
    if (!payuData?.orderId || processingAction) return;

    try {
      setProcessingAction('COD');
      setErrorMsg('');

      await processCodPayment(payuData.orderId, authToken);
      if (typeof refreshCart === 'function') {
        await refreshCart();
      }
      clearStoredPayuSession();
      navigate(`/orders/${payuData.orderId}`, {
        replace: true,
        state: { codConfirmed: true },
      });
    } catch (err) {
      setErrorMsg(
        err.message || 'Unable to convert this order to Cash on Delivery.'
      );
    } finally {
      setProcessingAction('');
    }
  };

  const handleLaunchHostedSandbox = () => {
    if (!payuData || processingAction) return;
    try {
      setProcessingAction('HOSTED');
      setErrorMsg('');
      submitPayuHostedForm(payuData);
    } catch (err) {
      setProcessingAction('');
      setErrorMsg(err.message || 'Unable to launch external PayU sandbox.');
    }
  };

  if (!payuData) {
    return (
      <div className="aura-page-wrapper" style={{ backgroundColor: '#FBFBFB', minHeight: '100vh' }}>
        <CustomerHeader />
        <PageTransition>
          <main style={{ maxWidth: '640px', margin: '4rem auto', padding: '0 1.5rem' }}>
            <div
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #E5E5E5',
                padding: '3rem 2rem',
                textAlign: 'center',
                boxShadow: '0 20px 40px -15px rgba(0,0,0,0.04)',
              }}
            >
              <AlertTriangle size={38} color="#D97706" style={{ margin: '0 auto 1rem auto' }} />
              <h1
                style={{
                  fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif",
                  fontSize: '1.5rem',
                  fontWeight: 700,
                  color: '#111111',
                  margin: '0 0 0.65rem 0',
                }}
              >
                No Active PayU Test Session
              </h1>
              <p style={{ fontSize: '0.88rem', color: '#666666', lineHeight: 1.6, margin: '0 0 1.75rem 0' }}>
                This test payment session has expired or was already completed.
                You can return to your orders or restart checkout anytime.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0.85rem' }}>
                <Link
                  to="/orders"
                  className="aura-btn aura-btn-primary"
                  style={{ padding: '0.85rem 1.75rem', fontSize: '0.78rem', letterSpacing: '0.12em', textDecoration: 'none' }}
                >
                  GO TO MY ORDERS
                </Link>
                <Link
                  to="/checkout"
                  className="aura-btn aura-btn-secondary"
                  style={{ padding: '0.85rem 1.75rem', fontSize: '0.78rem', letterSpacing: '0.12em', textDecoration: 'none' }}
                >
                  BACK TO CHECKOUT
                </Link>
              </div>
            </div>
          </main>
        </PageTransition>
      </div>
    );
  }

  return (
    <div className="aura-page-wrapper" style={{ backgroundColor: '#FBFBFB', minHeight: '100vh' }}>
      <CustomerHeader />

      <PageTransition>
        <main style={{ maxWidth: '1060px', margin: '0 auto', padding: '2rem 1.5rem 5rem 1.5rem' }}>
          {/* Top Escape Hatch Bar */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.85rem',
              marginBottom: '1.5rem',
            }}
          >
            <button
              type="button"
              onClick={handleReturnBack}
              disabled={Boolean(processingAction)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.55rem',
                padding: '0.68rem 1.2rem',
                backgroundColor: '#FFFFFF',
                border: '1px solid #111111',
                color: '#111111',
                fontSize: '0.74rem',
                fontWeight: 600,
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                cursor: processingAction ? 'not-allowed' : 'pointer',
                opacity: processingAction ? 0.5 : 1,
              }}
            >
              <ArrowLeft size={15} />
              <span>
                Cancel & Return Back{' '}
                {returnTo === '/checkout' ? 'to Checkout' : 'to Orders'}
              </span>
            </button>

            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.45rem 0.85rem',
                backgroundColor: '#EEF2FF',
                border: '1px solid #C7D2FE',
                color: '#3730A3',
                fontSize: '0.7rem',
                fontWeight: 700,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
              }}
            >
              <ShieldCheck size={14} />
              <span>PayU Test Mode · Safe Sandbox</span>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: '1.75rem',
              alignItems: 'start',
            }}
          >
            {/* Left Column: 1-Click Payment Simulator */}
            <div
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #E5E5E5',
                padding: '2rem',
                boxShadow: '0 20px 40px -15px rgba(0,0,0,0.04)',
              }}
            >
              <div style={{ borderBottom: '1px solid #EFEFEF', paddingBottom: '1.25rem', marginBottom: '1.5rem' }}>
                <span
                  style={{
                    display: 'block',
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    letterSpacing: '0.16em',
                    textTransform: 'uppercase',
                    color: '#707070',
                    marginBottom: '0.4rem',
                  }}
                >
                  VASTRA EXPRESS TEST CHECKOUT
                </span>
                <h1
                  style={{
                    fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif",
                    fontSize: '1.55rem',
                    fontWeight: 700,
                    color: '#111111',
                    margin: 0,
                  }}
                >
                  Complete Test Payment Effortlessly
                </h1>
                <p style={{ fontSize: '0.82rem', color: '#666666', margin: '0.5rem 0 0 0', lineHeight: 1.6 }}>
                  No real money is charged in Test Mode. Pick an instant 1-click
                  method below, switch to Cash on Delivery, or return back
                  anytime without getting stuck.
                </p>
              </div>

              {errorMsg && (
                <div
                  style={{
                    marginBottom: '1.25rem',
                    padding: '0.85rem 1rem',
                    backgroundColor: '#FEF2F2',
                    border: '1px solid #FECACA',
                    color: '#B91C1C',
                    fontSize: '0.8rem',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '0.55rem',
                  }}
                >
                  <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Method Switcher Tabs */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                  gap: '0.65rem',
                  marginBottom: '1.5rem',
                }}
              >
                {[
                  { id: 'UPI', title: 'Test UPI', sub: '1-Click Instant', Icon: Smartphone },
                  { id: 'CARD', title: 'Test Card', sub: 'Pre-filled Visa', Icon: CreditCard },
                  { id: 'COD', title: 'Pay COD', sub: 'Switch to Cash', Icon: Banknote },
                ].map(({ id, title, sub, Icon }) => {
                  const selected = activeTab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setActiveTab(id);
                        setErrorMsg('');
                      }}
                      style={{
                        padding: '0.9rem 0.75rem',
                        border: selected ? '2px solid #111111' : '1px solid #E5E5E5',
                        backgroundColor: selected ? '#FAFAFA' : '#FFFFFF',
                        textAlign: 'left',
                        cursor: 'pointer',
                        transition: 'border-color 0.2s ease',
                      }}
                    >
                      <Icon size={17} color="#111111" style={{ marginBottom: '0.45rem' }} />
                      <div
                        style={{
                          fontSize: '0.76rem',
                          fontWeight: 700,
                          color: '#111111',
                          letterSpacing: '0.06em',
                          textTransform: 'uppercase',
                        }}
                      >
                        {title}
                      </div>
                      <div style={{ fontSize: '0.7rem', color: '#707070', marginTop: '0.2rem' }}>
                        {sub}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Active Method Body */}
              {activeTab === 'UPI' && (
                <div>
                  <div style={{ marginBottom: '1.15rem' }}>
                    <label htmlFor="payu-test-upi" style={labelStyle}>
                      Sandbox VPA / UPI ID
                    </label>
                    <input
                      id="payu-test-upi"
                      type="text"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="anything@payu"
                      style={inputStyle}
                    />
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.55rem' }}>
                      {['anything@payu', 'vastra@okaxis', 'test@ybl'].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setUpiId(preset)}
                          style={{
                            padding: '0.32rem 0.65rem',
                            backgroundColor: upiId === preset ? '#111111' : '#F5F5F5',
                            color: upiId === preset ? '#FFFFFF' : '#333333',
                            border: '1px solid #E5E5E5',
                            fontSize: '0.72rem',
                            cursor: 'pointer',
                          }}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCompleteTestPayment('UPI', 'UPI')}
                    disabled={Boolean(processingAction)}
                    className="aura-btn aura-btn-primary"
                    style={{
                      width: '100%',
                      padding: '0.95rem 1.25rem',
                      fontSize: '0.78rem',
                      letterSpacing: '0.12em',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.55rem',
                      cursor: processingAction ? 'not-allowed' : 'pointer',
                    }}
                  >
                    <CheckCircle2 size={16} />
                    <span>
                      {processingAction === 'UPI'
                        ? 'VERIFYING TEST UPI PAYMENT...'
                        : `PAY ${formatAmount(payuData.amount)} INSTANTLY (TEST UPI)`}
                    </span>
                  </button>
                </div>
              )}

              {activeTab === 'CARD' && (
                <div>
                  <div style={{ marginBottom: '1rem' }}>
                    <label style={labelStyle}>PayU Sandbox Test Card Number</label>
                    <input
                      type="text"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      style={inputStyle}
                    />
                  </div>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                      gap: '0.75rem',
                      marginBottom: '1.25rem',
                    }}
                  >
                    <div>
                      <label style={labelStyle}>Expiry</label>
                      <input
                        type="text"
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        style={inputStyle}
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>CVV</label>
                      <input
                        type="text"
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value)}
                        style={inputStyle}
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>Test OTP</label>
                      <input
                        type="text"
                        value={cardOtp}
                        onChange={(e) => setCardOtp(e.target.value)}
                        style={inputStyle}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCompleteTestPayment('CC', 'CARD')}
                    disabled={Boolean(processingAction)}
                    className="aura-btn aura-btn-primary"
                    style={{
                      width: '100%',
                      padding: '0.95rem 1.25rem',
                      fontSize: '0.78rem',
                      letterSpacing: '0.12em',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.55rem',
                      cursor: processingAction ? 'not-allowed' : 'pointer',
                    }}
                  >
                    <Lock size={16} />
                    <span>
                      {processingAction === 'CARD'
                        ? 'AUTHORIZING TEST CARD...'
                        : `AUTHORIZE & PAY ${formatAmount(payuData.amount)} (TEST CARD)`}
                    </span>
                  </button>
                </div>
              )}

              {activeTab === 'COD' && (
                <div>
                  <div
                    style={{
                      padding: '1rem 1.15rem',
                      backgroundColor: '#FAFAFA',
                      border: '1px solid #E5E5E5',
                      fontSize: '0.82rem',
                      color: '#555555',
                      lineHeight: 1.6,
                      marginBottom: '1.15rem',
                    }}
                  >
                    Prefer to pay upon delivery? Convert order{' '}
                    <strong style={{ color: '#111111' }}>
                      #{payuData.orderNumber || payuData.orderId}
                    </strong>{' '}
                    to Cash on Delivery right away without re-adding items to
                    your bag.
                  </div>

                  <button
                    type="button"
                    onClick={handleSwitchToCod}
                    disabled={Boolean(processingAction)}
                    className="aura-btn aura-btn-primary"
                    style={{
                      width: '100%',
                      padding: '0.95rem 1.25rem',
                      fontSize: '0.78rem',
                      letterSpacing: '0.12em',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.55rem',
                      cursor: processingAction ? 'not-allowed' : 'pointer',
                    }}
                  >
                    <Banknote size={16} />
                    <span>
                      {processingAction === 'COD'
                        ? 'CONVERTING ORDER TO COD...'
                        : 'CONFIRM WITH CASH ON DELIVERY (COD)'}
                    </span>
                  </button>
                </div>
              )}

              {/* Secondary Test & Escape Controls */}
              <div
                style={{
                  marginTop: '1.5rem',
                  paddingTop: '1.15rem',
                  borderTop: '1px solid #EFEFEF',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.75rem',
                }}
              >
                <button
                  type="button"
                  onClick={handleSimulateFailure}
                  disabled={Boolean(processingAction)}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    color: '#B91C1C',
                    textDecoration: 'underline',
                    cursor: 'pointer',
                  }}
                >
                  {processingAction === 'FAILURE'
                    ? 'Simulating failure...'
                    : 'Simulate Declined / Failed Payment'}
                </button>

                <button
                  type="button"
                  onClick={handleReturnBack}
                  disabled={Boolean(processingAction)}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    color: '#555555',
                    textDecoration: 'underline',
                    cursor: 'pointer',
                  }}
                >
                  Cancel & Stay Safe in Storefront
                </button>
              </div>

              {/* Optional External PayU Hosted Sandbox Accordion */}
              <div style={{ marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid #F3F3F3' }}>
                <button
                  type="button"
                  onClick={() => setShowHostedAdvanced((prev) => !prev)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    fontSize: '0.72rem',
                    fontWeight: 600,
                    color: '#707070',
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    cursor: 'pointer',
                  }}
                >
                  <span>Advanced: External PayU Hosted Sandbox</span>
                  {showHostedAdvanced ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>

                {showHostedAdvanced && (
                  <div
                    style={{
                      marginTop: '0.85rem',
                      padding: '0.95rem 1rem',
                      backgroundColor: '#FAFAFA',
                      border: '1px solid #E5E5E5',
                    }}
                  >
                    <p style={{ fontSize: '0.76rem', color: '#666666', lineHeight: 1.55, margin: '0 0 0.85rem 0' }}>
                      Only use this if you explicitly want to inspect{' '}
                      <code>test.payu.in</code>. It redirects your tab away from
                      VASTRA, where PayU&apos;s third-party test OTP screens can
                      be slower or harder to back out of.
                    </p>
                    <button
                      type="button"
                      onClick={handleLaunchHostedSandbox}
                      disabled={Boolean(processingAction)}
                      className="aura-btn aura-btn-secondary"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.45rem',
                        padding: '0.6rem 1rem',
                        fontSize: '0.72rem',
                        letterSpacing: '0.09em',
                        cursor: 'pointer',
                      }}
                    >
                      <span>Open Hosted test.payu.in Page</span>
                      <ExternalLink size={13} />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: Order Snapshot & Quick Navigation */}
            <div
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #E5E5E5',
                padding: '1.75rem',
                boxShadow: '0 20px 40px -15px rgba(0,0,0,0.04)',
              }}
            >
              <span
                style={{
                  display: 'block',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  letterSpacing: '0.15em',
                  textTransform: 'uppercase',
                  color: '#707070',
                  marginBottom: '1.15rem',
                }}
              >
                TRANSACTION DETAILS
              </span>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.85rem',
                  fontSize: '0.85rem',
                  borderBottom: '1px solid #EFEFEF',
                  paddingBottom: '1.1rem',
                  marginBottom: '1.15rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
                  <span style={{ color: '#707070' }}>Order Reference</span>
                  <span style={{ fontWeight: 700, color: '#111111', textAlign: 'right' }}>
                    {payuData.orderNumber || `#${payuData.orderId}`}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
                  <span style={{ color: '#707070' }}>PayU Txn ID</span>
                  <span
                    style={{
                      fontFamily: 'monospace',
                      fontSize: '0.76rem',
                      color: '#333333',
                      textAlign: 'right',
                      wordBreak: 'break-all',
                    }}
                  >
                    {payuData.txnid}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
                  <span style={{ color: '#707070' }}>Customer</span>
                  <span style={{ color: '#111111', fontWeight: 500, textAlign: 'right' }}>
                    {payuData.firstname}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
                  <span style={{ color: '#707070' }}>Email</span>
                  <span style={{ color: '#333333', textAlign: 'right', wordBreak: 'break-all' }}>
                    {payuData.email}
                  </span>
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'baseline',
                  justifyContent: 'space-between',
                  marginBottom: '1.5rem',
                }}
              >
                <span
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    letterSpacing: '0.12em',
                    textTransform: 'uppercase',
                    color: '#555555',
                  }}
                >
                  Payable Total
                </span>
                <span
                  style={{
                    fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif",
                    fontSize: '1.65rem',
                    fontWeight: 700,
                    color: '#111111',
                  }}
                >
                  {formatAmount(payuData.amount)}
                </span>
              </div>

              <div
                style={{
                  padding: '1rem',
                  backgroundColor: '#FAFAFA',
                  border: '1px solid #E5E5E5',
                  fontSize: '0.78rem',
                  color: '#555555',
                  lineHeight: 1.6,
                }}
              >
                <div
                  style={{
                    fontWeight: 700,
                    color: '#111111',
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    fontSize: '0.68rem',
                    marginBottom: '0.4rem',
                  }}
                >
                  Changed your mind?
                </div>
                <p style={{ margin: 0 }}>
                  Your order stays safely recorded if you cancel now. You can
                  return directly to{' '}
                  <Link
                    to={`/orders/${payuData.orderId}`}
                    onClick={() => clearStoredPayuSession()}
                    style={{ color: '#111111', fontWeight: 600, textDecoration: 'underline' }}
                  >
                    Order Details
                  </Link>{' '}
                  or{' '}
                  <Link
                    to="/orders"
                    onClick={() => clearStoredPayuSession()}
                    style={{ color: '#111111', fontWeight: 600, textDecoration: 'underline' }}
                  >
                    My Orders
                  </Link>{' '}
                  to retry payment or switch to Cash on Delivery.
                </p>
              </div>
            </div>
          </div>
        </main>
      </PageTransition>
    </div>
  );
}
