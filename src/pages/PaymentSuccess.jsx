import React, { useEffect } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import CustomerHeader from '../components/CustomerHeader';
import { useCart } from '../context/CartContext';
import { CheckCircle2, ShieldCheck, ArrowRight, Package, ShoppingBag } from 'lucide-react';

export default function PaymentSuccess() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { refreshCart } = useCart();

  const orderId = searchParams.get('orderId');
  const txnid = searchParams.get('txnid');
  const amount = searchParams.get('amount');

  useEffect(() => {
    // Clear and synchronize customer cart after verified PayU payment
    if (refreshCart) {
      refreshCart();
    }
  }, [refreshCart]);

  const formatPrice = (val) => {
    if (!val) return '₹0';
    const num = parseFloat(val);
    if (isNaN(num)) return `₹${val}`;
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(num);
  };

  return (
    <div className="aura-page-wrapper" style={{ backgroundColor: '#FBFBFB', minHeight: '100vh' }}>
      <CustomerHeader />

      <main style={{ maxWidth: '720px', margin: '4rem auto 6rem auto', padding: '0 1.5rem' }}>
        <div
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #EBEBEB',
            boxShadow: '0 20px 40px -15px rgba(0,0,0,0.05)',
            padding: '3.5rem 2.5rem',
            textAlign: 'center',
          }}
        >
          {/* Animated or High-Impact Check Icon */}
          <div
            style={{
              width: '72px',
              height: '72px',
              borderRadius: '50%',
              backgroundColor: '#ECFDF5',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1.5rem auto',
            }}
          >
            <CheckCircle2 size={40} color="#059669" strokeWidth={1.8} />
          </div>

          <span
            style={{
              display: 'inline-block',
              fontSize: '0.72rem',
              letterSpacing: '0.15em',
              fontWeight: 700,
              color: '#059669',
              backgroundColor: '#DEF7EC',
              padding: '4px 12px',
              marginBottom: '1rem',
              textTransform: 'uppercase',
            }}
          >
            Payment Captured & Verified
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
            ORDER CONFIRMED
          </h1>

          <p style={{ color: '#666666', fontSize: '0.92rem', lineHeight: 1.6, maxWidth: '480px', margin: '0 auto 2.5rem auto' }}>
            Thank you for shopping with VASTRA. Your payment via <strong>PayU Payment Gateway</strong> has been authenticated and your sartorial garments are being prepared for dispatch.
          </p>

          {/* Transaction Metadata Card */}
          <div
            style={{
              backgroundColor: '#F9FAFB',
              border: '1px solid #E5E7EB',
              padding: '1.5rem',
              textAlign: 'left',
              marginBottom: '2.5rem',
            }}
          >
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', fontSize: '0.82rem' }}>
              <div>
                <span style={{ color: '#6B7280', display: 'block', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Order Number
                </span>
                <strong style={{ color: '#111111', fontSize: '0.95rem' }}>
                  #{orderId || 'CONFIRMED'}
                </strong>
              </div>

              <div>
                <span style={{ color: '#6B7280', display: 'block', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  PayU Reference (Txn ID)
                </span>
                <span style={{ fontFamily: 'monospace', color: '#374151', fontSize: '0.85rem' }}>
                  {txnid || 'N/A'}
                </span>
              </div>

              {amount && (
                <div>
                  <span style={{ color: '#6B7280', display: 'block', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Total Settled Amount
                  </span>
                  <strong style={{ color: '#111111', fontSize: '1rem' }}>
                    {formatPrice(amount)}
                  </strong>
                </div>
              )}

              <div>
                <span style={{ color: '#6B7280', display: 'block', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Gateway Status
                </span>
                <span style={{ color: '#059669', fontWeight: 600 }}>
                  Paid (PayU Hosted 256-Bit SSL)
                </span>
              </div>
            </div>

            <div
              style={{
                marginTop: '1.25rem',
                paddingTop: '1rem',
                borderTop: '1px dashed #E5E7EB',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                color: '#4B5563',
                fontSize: '0.78rem',
              }}
            >
              <ShieldCheck size={16} color="#059669" />
              <span>A digital invoice and dispatch tracking link have been dispatched to your registered email.</span>
            </div>
          </div>

          {/* Action CTAs */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: 'center' }}>
            {orderId && (
              <Link
                to={`/orders/${orderId}`}
                className="aura-btn aura-btn-primary"
                style={{
                  padding: '0.9rem 2rem',
                  fontSize: '0.8rem',
                  letterSpacing: '0.08em',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  textDecoration: 'none',
                }}
              >
                <Package size={16} /> VIEW ORDER DETAILS
              </Link>
            )}

            <Link
              to="/orders"
              className="aura-btn aura-btn-secondary"
              style={{
                padding: '0.9rem 2rem',
                fontSize: '0.8rem',
                letterSpacing: '0.08em',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                textDecoration: 'none',
              }}
            >
              MY ORDERS
            </Link>

            <Link
              to="/"
              className="aura-btn"
              style={{
                backgroundColor: 'transparent',
                color: '#666666',
                border: '1px solid #D1D5DB',
                padding: '0.9rem 1.75rem',
                fontSize: '0.8rem',
                letterSpacing: '0.08em',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                textDecoration: 'none',
              }}
            >
              <ShoppingBag size={16} /> CONTINUE BROWSING
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
