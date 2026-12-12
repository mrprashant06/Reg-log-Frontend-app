import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import CustomerHeader from '../components/CustomerHeader';
import LazyImage from '../components/common/LazyImage';
import {
  getOrderById,
  cancelOrder,
  returnOrder,
  exchangeOrder,
  downloadOrderInvoice,
  initiatePayuPayment,
} from '../services/api';
import {
  canRetryOrderPayment,
  navigateToPayuGateway,
} from '../utils/paymentHelpers';
import { useAuth } from '../context/AuthContext';
import {
  Package,
  Calendar,
  Clock,
  Truck,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  MapPin,
  CreditCard,
  ShieldCheck,
  AlertCircle,
  X,
  RotateCcw,
} from 'lucide-react';

export default function OrderDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { authToken, isAuthenticated } = useAuth();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [retryLoading, setRetryLoading] = useState(false);
  const [showCancelPrompt, setShowCancelPrompt] = useState(false);
  const [showReturnPrompt, setShowReturnPrompt] = useState(false);
  const [reason, setReason] = useState('');
  const [actionMsg, setActionMsg] = useState('');

  const fetchOrder = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await getOrderById(id, authToken);
      setOrder(data);
    } catch (err) {
      setError(err.message || 'Failed to retrieve order details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/orders/${id}` } });
      return;
    }
    fetchOrder();
  }, [id, isAuthenticated, authToken]);

  const handleCancelOrder = async () => {
    try {
      setActionLoading(true);
      await cancelOrder(order.id, reason.trim() || 'Customer requested', authToken);
      setShowCancelPrompt(false);
      setReason('');
      setActionMsg('Order successfully cancelled.');
      fetchOrder();
    } catch (err) {
      setError(err.message || 'Failed to cancel order');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReturnOrder = async () => {
    try {
      setActionLoading(true);
      await returnOrder(order.id, reason.trim() || 'Customer return', authToken);
      setShowReturnPrompt(false);
      setReason('');
      setActionMsg('Return request submitted successfully.');
      fetchOrder();
    } catch (err) {
      setError(err.message || 'Failed to submit return request');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRetryPayment = async () => {
    try {
      setRetryLoading(true);
      setError('');
      setActionMsg('');

      const payuData = await initiatePayuPayment(order.id, authToken);
      navigateToPayuGateway(navigate, payuData, `/orders/${order.id}`);
    } catch (err) {
      setError(err.message || 'Failed to initiate payment retry');
    } finally {
      setRetryLoading(false);
    }
  };

  const formatPrice = (val) => {
    if (val === undefined || val === null) return '₹0';
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  if (loading) {
    return (
      <div style={{ backgroundColor: '#FFFFFF', minHeight: '100vh', color: '#111111' }}>
        <CustomerHeader />
        <div style={{ textAlign: 'center', padding: '10rem 2rem', fontSize: '0.85rem', color: '#707070' }}>
          LOADING ORDER DETAILS...
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div style={{ backgroundColor: '#FFFFFF', minHeight: '100vh', color: '#111111' }}>
        <CustomerHeader />
        <div style={{ textAlign: 'center', padding: '8rem 2rem' }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 300, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
            ORDER NOT FOUND
          </h2>
          <Link to="/orders" className="aura-btn aura-btn-primary" style={{ marginTop: '2rem' }}>
            BACK TO ORDERS
          </Link>
        </div>
      </div>
    );
  }

  const formattedDate = order.createdAt
    ? new Date(order.createdAt).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Recent';

  const orderStatus = order.orderStatus || order.status || 'ORDER_PLACED';
  const isPaymentPending = canRetryOrderPayment(order);

  return (
    <div style={{ backgroundColor: '#FFFFFF', minHeight: '100vh', color: '#111111' }}>
      <CustomerHeader />

      <main className="vastra-orders-main" style={{ maxWidth: '1200px', margin: '3rem auto 6rem auto', padding: '0 2rem' }}>
        {/* Breadcrumb & Title */}
        <div style={{ marginBottom: '2rem' }}>
          <Link to="/orders" style={{ fontSize: '0.75rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: '#707070', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            &larr; BACK TO ALL ORDERS
          </Link>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: '0.75rem', borderBottom: '1px solid #E5E5E5', paddingBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <span className="aura-title-sub">ORDER REFERENCE</span>
              <h1 className="aura-title-section" style={{ margin: '0.25rem 0 0 0' }}>
                #{order.orderNumber || order.id}
              </h1>
            </div>
            <span style={{ fontSize: '0.85rem', color: '#707070' }}>
              PLACED ON {formattedDate}
            </span>
          </div>
        </div>

        {/* Notifications */}
        {actionMsg && (
          <div style={{ padding: '0.85rem 1.25rem', backgroundColor: '#DEF7EC', color: '#03543F', fontSize: '0.8rem', marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CheckCircle2 size={16} />
            <span>{actionMsg}</span>
          </div>
        )}

        {isPaymentPending && (
          <div
            style={{
              padding: '1.25rem 1.5rem',
              backgroundColor: '#FFFBEB',
              border: '1px solid #FDE68A',
              marginBottom: '2rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '1rem',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#92400E', fontWeight: 600, fontSize: '0.85rem' }}>
                <AlertCircle size={16} />
                <span>PAYMENT PENDING</span>
              </div>
              <p style={{ margin: '4px 0 0 0', fontSize: '0.78rem', color: '#78350F' }}>
                Online payment of {formatPrice(order.totalAmount)} was not completed. You can complete the transaction now to confirm your garments.
              </p>
            </div>

            <button
              type="button"
              onClick={handleRetryPayment}
              disabled={retryLoading}
              className="aura-btn aura-btn-primary"
              style={{ padding: '0.65rem 1.5rem', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <CreditCard size={14} />
              {retryLoading ? 'PROCESSING...' : `PAY NOW (${formatPrice(order.totalAmount)})`}
            </button>
          </div>
        )}

        <div className="vastra-order-detail-grid">
          {/* Left Column: Order Garments */}
          <div>
            <h3 style={{ fontSize: '0.85rem', letterSpacing: '0.12em', textTransform: 'uppercase', margin: '0 0 1.5rem 0' }}>
              PURCHASED GARMENTS ({order.items?.length || 0})
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', borderTop: '1px solid #E5E5E5' }}>
              {order.items?.map((item) => (
                <div
                  key={item.id}
                  className="vastra-order-detail-item"
                >
                  <LazyImage
                    src={item.productImageUrl || 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=800&auto=format&fit=crop'}
                    alt={item.productName}
                    aspectRatio="2 / 3"
                    style={{ width: '100px' }}
                  />
                  <div>
                    <span className="aura-product-brand">{item.productBrand || 'VASTRA'}</span>
                    <h4 style={{ fontSize: '0.9rem', fontWeight: 500, margin: '2px 0 6px 0' }}>
                      {item.productName}
                    </h4>
                    <div style={{ fontSize: '0.75rem', color: '#707070', display: 'flex', gap: '1rem' }}>
                      <span>Size: {item.selectedSize || 'M'}</span>
                      <span>Color: {item.selectedColor || 'Standard'}</span>
                      <span>Qty: {item.quantity}</span>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', justifyContent: 'center' }}>
                    <span style={{ fontSize: '0.95rem', fontWeight: 500 }}>
                      {formatPrice(item.totalPrice || item.subtotal || ((item.unitPrice || 0) * item.quantity))}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Actions: Invoice, Cancel, Return & Exchange */}
            <div style={{ marginTop: '2.5rem', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <button
                onClick={() => downloadOrderInvoice(order.id, order.orderNumber, authToken).catch((err) => setError(err.message))}
                className="aura-btn aura-btn-primary"
              >
                DOWNLOAD INVOICE
              </button>

              {['ORDER_PLACED', 'CONFIRMED', 'PROCESSING'].includes(orderStatus) && (
                <button
                  onClick={() => setShowCancelPrompt(true)}
                  className="aura-btn aura-btn-secondary"
                  style={{ borderColor: '#C62828', color: '#C62828' }}
                >
                  CANCEL THIS ORDER
                </button>
              )}

              {orderStatus === 'DELIVERED' && (
                <>
                  <button
                    onClick={() => setShowReturnPrompt(true)}
                    className="aura-btn aura-btn-secondary"
                  >
                    REQUEST RETURN
                  </button>
                  {!order.exchangeRequested && (
                    <button
                      onClick={async () => {
                        const reqReason = window.prompt('Enter size or colour exchange details (e.g. Size M to L):');
                        if (!reqReason || !reqReason.trim()) return;
                        try {
                          setActionLoading(true);
                          await exchangeOrder(order.id, reqReason.trim(), authToken);
                          setActionMsg('Exchange request submitted successfully.');
                          fetchOrder();
                        } catch (err) {
                          setError(err.message || 'Failed to submit exchange request');
                        } finally {
                          setActionLoading(false);
                        }
                      }}
                      disabled={actionLoading}
                      className="aura-btn aura-btn-secondary"
                    >
                      REQUEST EXCHANGE
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Right Column: Invoice & Shipping Info */}
          <div style={{ backgroundColor: '#F7F7F7', border: '1px solid #E5E5E5', padding: '2rem' }}>
            <h3 style={{ fontSize: '0.85rem', letterSpacing: '0.12em', textTransform: 'uppercase', margin: '0 0 1.5rem 0' }}>
              INVOICE SUMMARY
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.82rem', borderBottom: '1px solid #E5E5E5', paddingBottom: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#707070' }}>Subtotal</span>
                <span>{formatPrice(order.subtotal || order.totalAmount)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#707070' }}>Delivery Charges</span>
                <span>{order.deliveryCharge === 0 ? 'FREE' : formatPrice(order.deliveryCharge || 0)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#707070' }}>Payment Method</span>
                <span style={{ textTransform: 'uppercase' }}>{order.paymentMethod || 'SECURE'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#707070' }}>Payment Status</span>
                <span style={{ color: (order.paymentStatus === 'PAID' || order.paymentStatus === 'SUCCESS') ? '#287D46' : '#B45309', fontWeight: 600 }}>
                  {order.paymentStatus || 'PENDING'}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', margin: '1.5rem 0' }}>
              <span style={{ fontSize: '0.9rem', fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                TOTAL PAYABLE
              </span>
              <span style={{ fontSize: '1.4rem', fontWeight: 600 }}>
                {formatPrice(order.totalAmount)}
              </span>
            </div>

            {/* Delivery Address Snapshot */}
            <div style={{ borderTop: '1px solid #E5E5E5', paddingTop: '1.5rem', fontSize: '0.8rem' }}>
              <span style={{ fontSize: '0.75rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: '#707070', display: 'block', marginBottom: '0.5rem' }}>
                SHIPPING DESTINATION
              </span>
              <p style={{ margin: '0 0 0.25rem 0', fontWeight: 600 }}>
                {order.shippingFullName || order.shippingAddress?.fullName || 'Customer'}
                <span style={{ fontSize: '0.65rem', marginLeft: '8px', padding: '1px 6px', backgroundColor: '#111111', color: '#FFFFFF', textTransform: 'uppercase' }}>
                  {order.shippingAddressType || order.shippingAddress?.addressType || 'HOME'}
                </span>
              </p>
              <p style={{ margin: 0, color: '#707070', lineHeight: 1.5 }}>
                {(order.shippingApartmentSuite || order.shippingAddress?.apartmentSuite) ? `${order.shippingApartmentSuite || order.shippingAddress?.apartmentSuite}, ` : ''}
                {order.shippingStreetAddress || order.shippingAddress?.streetAddress}
                {(order.shippingLandmark || order.shippingAddress?.landmark) ? `, Landmark: ${order.shippingLandmark || order.shippingAddress?.landmark}` : ''}
                , {order.shippingCity || order.shippingAddress?.city}, {order.shippingState || order.shippingAddress?.state} - {order.shippingPostalCode || order.shippingAddress?.postalCode}
              </p>
              <p style={{ margin: '0.5rem 0 0 0', color: '#707070' }}>
                Tel: {order.shippingMobileNumber || order.shippingAddress?.mobileNumber || 'N/A'}
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Cancel Prompt Modal */}
      {showCancelPrompt && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000, padding: '1rem' }}>
          <div style={{ backgroundColor: '#FFFFFF', maxWidth: '450px', width: '100%', padding: '2rem' }}>
            <h3 style={{ fontSize: '1rem', letterSpacing: '0.08em', textTransform: 'uppercase', margin: '0 0 1rem 0' }}>
              CANCEL ORDER
            </h3>
            <p style={{ fontSize: '0.82rem', color: '#707070', marginBottom: '1.5rem' }}>
              Are you sure you wish to cancel this order? Any payments made will be reversed to the original payment source.
            </p>
            <input
              type="text"
              placeholder="Reason for cancellation"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              style={{ width: '100%', padding: '0.75rem', fontSize: '0.8rem', border: '1px solid #E5E5E5', marginBottom: '1.5rem' }}
            />
            <div style={{ display: 'flex', gap: '1rem' }}>
              <button onClick={handleCancelOrder} disabled={actionLoading} className="aura-btn aura-btn-sale aura-btn-full">
                {actionLoading ? 'CANCELLING...' : 'CONFIRM CANCELLATION'}
              </button>
              <button onClick={() => setShowCancelPrompt(false)} className="aura-btn aura-btn-secondary aura-btn-full">
                KEEP ORDER
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Return Prompt Modal */}
      {showReturnPrompt && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000, padding: '1rem' }}>
          <div style={{ backgroundColor: '#FFFFFF', maxWidth: '450px', width: '100%', padding: '2rem' }}>
            <h3 style={{ fontSize: '1rem', letterSpacing: '0.08em', textTransform: 'uppercase', margin: '0 0 1rem 0' }}>
              REQUEST RETURN
            </h3>
            <p style={{ fontSize: '0.82rem', color: '#707070', marginBottom: '1.5rem' }}>
              Complimentary pickup will be arranged within 48 hours. Items must be unworn with tags attached.
            </p>
            <input
              type="text"
              placeholder="Reason for return"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              style={{ width: '100%', padding: '0.75rem', fontSize: '0.8rem', border: '1px solid #E5E5E5', marginBottom: '1.5rem' }}
            />
            <div style={{ display: 'flex', gap: '1rem' }}>
              <button onClick={handleReturnOrder} disabled={actionLoading} className="aura-btn aura-btn-primary aura-btn-full">
                {actionLoading ? 'SUBMITTING...' : 'SUBMIT RETURN'}
              </button>
              <button onClick={() => setShowReturnPrompt(false)} className="aura-btn aura-btn-secondary aura-btn-full">
                CANCEL
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
