import React, { useState } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import CustomerHeader from '../components/CustomerHeader';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { initiatePayuPayment, processCodPayment } from '../services/api';
import { navigateToPayuGateway } from '../utils/paymentHelpers';
import { AlertTriangle, RotateCcw, ShoppingBag, Banknote } from 'lucide-react';

function formatReadableError(rawError) {
  if (!rawError) {
    return 'The transaction was declined by the bank or cancelled before completion.';
  }
  try {
    return decodeURIComponent(rawError);
  } catch {
    return rawError;
  }
}

export default function PaymentFailure() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { authToken } = useAuth();
  const { refreshCart } = useCart();

  const orderId = searchParams.get('orderId');
  const txnid = searchParams.get('txnid');
  const errorMessage = formatReadableError(searchParams.get('error'));

  const [actionLoading, setActionLoading] = useState('');
  const [actionError, setActionError] = useState('');

  const handleRetryOrderPayment = async () => {
    if (!orderId || !authToken || actionLoading) return;
    try {
      setActionLoading('RETRY');
      setActionError('');
      const payuData = await initiatePayuPayment(orderId, authToken);
      navigateToPayuGateway(navigate, payuData, `/orders/${orderId}`);
    } catch (err) {
      setActionError(err.message || 'Unable to restart PayU payment for this order.');
    } finally {
      setActionLoading('');
    }
  };

  const handleSwitchToCod = async () => {
    if (!orderId || !authToken || actionLoading) return;
    try {
      setActionLoading('COD');
      setActionError('');
      await processCodPayment(orderId, authToken);
      if (typeof refreshCart === 'function') {
        await refreshCart();
      }
      navigate(`/orders/${orderId}`, { state: { codConfirmed: true } });
    } catch (err) {
      setActionError(err.message || 'Unable to switch this order to Cash on Delivery.');
    } finally {
      setActionLoading('');
    }
  };

  const canDirectRetry = Boolean(orderId && authToken);

  return (
    <div className="aura-page-wrapper" style={{ backgroundColor: '#FBFBFB', minHeight: '100vh' }}>
      <CustomerHeader />

      <main style={{ maxWidth: '680px', margin: '4rem auto 6rem auto', padding: '0 1.5rem' }}>
        <div
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #EBEBEB',
            boxShadow: '0 20px 40px -15px rgba(0,0,0,0.05)',
            padding: '3.5rem 2.5rem',
            textAlign: 'center',
          }}
        >
          {/* Failure Alert Icon */}
          <div
            style={{
              width: '72px',
              height: '72px',
              borderRadius: '50%',
              backgroundColor: '#FEF2F2',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1.5rem auto',
            }}
          >
            <AlertTriangle size={38} color="#DC2626" strokeWidth={1.8} />
          </div>

          <span
            style={{
              display: 'inline-block',
              fontSize: '0.72rem',
              letterSpacing: '0.15em',
              fontWeight: 700,
              color: '#DC2626',
              backgroundColor: '#FEE2E2',
              padding: '4px 12px',
              marginBottom: '1rem',
              textTransform: 'uppercase',
            }}
          >
            Payment Incomplete
          </span>

          <h1
            style={{
              fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif",
              fontSize: '2rem',
              fontWeight: 700,
              letterSpacing: '-0.02em',
              color: '#111111',
              margin: '0 0 0.75rem 0',
            }}
          >
            PAYMENT UNFULFILLED
          </h1>

          <p style={{ color: '#666666', fontSize: '0.92rem', lineHeight: 1.6, maxWidth: '480px', margin: '0 auto 2rem auto' }}>
            We could not complete your online transaction via <strong>PayU</strong>. Please rest assured that your shopping bag items remain saved and your order record is safe.
          </p>

          {/* Failure Details Card */}
          <div
            style={{
              backgroundColor: '#FFF5F5',
              border: '1px solid #FED7D7',
              padding: '1.25rem 1.5rem',
              textAlign: 'left',
              marginBottom: '1.75rem',
            }}
          >
            <div style={{ fontSize: '0.82rem', color: '#9B2C2C', marginBottom: '0.75rem' }}>
              <strong>Decline Notice:</strong> {errorMessage}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', fontSize: '0.78rem', color: '#742A2A', borderTop: '1px solid #FED7D7', paddingTop: '0.75rem' }}>
              {orderId && (
                <div>
                  <span style={{ display: 'block', opacity: 0.8 }}>Associated Order:</span>
                  <strong>#{orderId}</strong>
                </div>
              )}
              {txnid && (
                <div>
                  <span style={{ display: 'block', opacity: 0.8 }}>PayU Transaction ID:</span>
                  <span style={{ fontFamily: 'monospace' }}>{txnid}</span>
                </div>
              )}
            </div>
          </div>

          {actionError && (
            <div
              style={{
                backgroundColor: '#FEF2F2',
                border: '1px solid #FECACA',
                color: '#B91C1C',
                fontSize: '0.82rem',
                padding: '0.85rem 1rem',
                marginBottom: '1.5rem',
                textAlign: 'left',
              }}
            >
              {actionError}
            </div>
          )}

          {/* Action CTAs */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', justifyContent: 'center' }}>
            {canDirectRetry ? (
              <>
                <button
                  type="button"
                  onClick={handleRetryOrderPayment}
                  disabled={Boolean(actionLoading)}
                  className="aura-btn aura-btn-primary"
                  style={{
                    padding: '0.9rem 2rem',
                    fontSize: '0.8rem',
                    letterSpacing: '0.08em',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    cursor: 'pointer',
                  }}
                >
                  <RotateCcw size={16} />
                  {actionLoading === 'RETRY' ? 'LAUNCHING PAYU...' : `RETRY PAYMENT (#${orderId})`}
                </button>

                <button
                  type="button"
                  onClick={handleSwitchToCod}
                  disabled={Boolean(actionLoading)}
                  className="aura-btn aura-btn-secondary"
                  style={{
                    padding: '0.9rem 1.75rem',
                    fontSize: '0.8rem',
                    letterSpacing: '0.08em',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    cursor: 'pointer',
                  }}
                >
                  <Banknote size={16} />
                  {actionLoading === 'COD' ? 'SWITCHING TO COD...' : 'SWITCH TO CASH ON DELIVERY'}
                </button>
              </>
            ) : (
              <Link
                to="/checkout"
                className="aura-btn aura-btn-primary"
                style={{
                  padding: '0.9rem 2.25rem',
                  fontSize: '0.8rem',
                  letterSpacing: '0.08em',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  textDecoration: 'none',
                }}
              >
                <RotateCcw size={16} /> RETURN TO CHECKOUT
              </Link>
            )}

            <Link
              to={orderId ? `/orders/${orderId}` : '/orders'}
              className="aura-btn aura-btn-secondary"
              style={{
                padding: '0.9rem 1.75rem',
                fontSize: '0.8rem',
                letterSpacing: '0.08em',
                textDecoration: 'none',
              }}
            >
              {orderId ? `VIEW ORDER #${orderId}` : 'MY ORDERS'}
            </Link>

            <Link
              to="/cart"
              className="aura-btn"
              style={{
                backgroundColor: 'transparent',
                color: '#666666',
                border: '1px solid #D1D5DB',
                padding: '0.9rem 1.5rem',
                fontSize: '0.8rem',
                letterSpacing: '0.08em',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                textDecoration: 'none',
              }}
            >
              <ShoppingBag size={16} /> RETURN TO BAG
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
