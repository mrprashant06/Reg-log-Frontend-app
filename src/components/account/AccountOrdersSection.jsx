import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  Search,
  Truck,
  Download,
  RefreshCw,
  XCircle,
  Check,
  AlertCircle,
  ChevronRight,
  RotateCcw,
} from 'lucide-react';
import {
  getOrders,
  cancelOrder,
  returnOrder,
  exchangeOrder,
  downloadOrderInvoice,
} from '../../services/api';
import { formatINR, formatAccountDate } from './accountUtils';

const ORDER_FILTERS = [
  { id: 'ALL', label: 'All Orders' },
  { id: 'PROCESSING', label: 'Processing' },
  { id: 'SHIPPED', label: 'Shipped' },
  { id: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
  { id: 'DELIVERED', label: 'Delivered' },
  { id: 'CANCELLED', label: 'Cancelled' },
];

const TRACKING_STEPS = [
  { key: 'ORDER_PLACED', label: 'Placed' },
  { key: 'CONFIRMED', label: 'Confirmed' },
  { key: 'PROCESSING', label: 'Atelier Prep' },
  { key: 'SHIPPED', label: 'Shipped' },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
  { key: 'DELIVERED', label: 'Delivered' },
];

function getStepIndex(orderStatus) {
  const idx = TRACKING_STEPS.findIndex((s) => s.key === orderStatus);
  return idx >= 0 ? idx : 0;
}

export default function AccountOrdersSection({ authToken, onOrdersUpdated }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterId, setFilterId] = useState('ALL');
  const [searchText, setSearchText] = useState('');
  const [expandedTrackId, setExpandedTrackId] = useState(null);

  const [actionModal, setActionModal] = useState({ type: null, order: null, reason: '', busy: false });
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const loadOrders = useCallback(async () => {
    if (!authToken) return;
    try {
      setLoading(true);
      const params = { size: 30, sortBy: 'newest' };
      if (searchText.trim()) params.query = searchText.trim();
      if (filterId === 'PROCESSING') {
        params.statuses = ['ORDER_PLACED', 'CONFIRMED', 'PROCESSING'];
      } else if (filterId !== 'ALL') {
        params.status = filterId;
      }
      const data = await getOrders(params, authToken);
      const list = Array.isArray(data) ? data : data?.content || [];
      setOrders(list);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Could not load orders.' });
    } finally {
      setLoading(false);
    }
  }, [authToken, filterId, searchText]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleConfirmAction = async (e) => {
    e.preventDefault();
    const { type, order, reason } = actionModal;
    if (!order) return;
    try {
      setActionModal((prev) => ({ ...prev, busy: true }));
      setFeedback({ type: '', text: '' });
      if (type === 'CANCEL') {
        await cancelOrder(order.id, reason.trim() || 'Cancelled by customer', authToken);
        setFeedback({ type: 'success', text: `Order #${order.orderNumber} was cancelled.` });
      } else if (type === 'RETURN') {
        await returnOrder(order.id, reason.trim() || 'Return requested', authToken);
        setFeedback({ type: 'success', text: `Return request logged for Order #${order.orderNumber}.` });
      } else if (type === 'EXCHANGE') {
        await exchangeOrder(order.id, reason.trim() || 'Size/colour exchange requested', authToken);
        setFeedback({ type: 'success', text: `Exchange request logged for Order #${order.orderNumber}.` });
      }
      setActionModal({ type: null, order: null, reason: '', busy: false });
      await loadOrders();
      onOrdersUpdated?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Action failed.' });
      setActionModal((prev) => ({ ...prev, busy: false }));
    }
  };

  const handleDownloadInvoice = async (order) => {
    try {
      await downloadOrderInvoice(order.id, order.orderNumber, authToken);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Unable to download invoice.' });
    }
  };

  return (
    <div className="vastra-acc-panel">
      <div className="vastra-acc-panel-header">
        <div>
          <span className="vastra-acc-eyebrow">PURCHASE HISTORY &amp; LOGISTICS</span>
          <h2 className="vastra-acc-panel-heading">My Orders ({orders.length})</h2>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadOrders();
          }}
          style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}
        >
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#8A8A8A' }} />
            <input
              type="text"
              className="vastra-acc-input"
              placeholder="Order # or item name"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              style={{ paddingLeft: '2rem', minWidth: '210px' }}
            />
          </div>
          <button type="submit" className="vastra-acc-btn-outline">Search</button>
        </form>
      </div>

      {/* Filter Pills */}
      <div className="vastra-acc-filter-row" style={{ marginBottom: '1.5rem' }}>
        {ORDER_FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilterId(f.id)}
            className={`vastra-acc-chip ${filterId === f.id ? 'active' : ''}`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {feedback.text && (
        <div className={`vastra-acc-alert ${feedback.type === 'error' ? 'error' : 'success'}`}>
          {feedback.type === 'error' ? <AlertCircle size={16} /> : <Check size={16} />}
          {feedback.text}
        </div>
      )}

      {loading ? (
        <p style={{ fontSize: '0.84rem', color: 'var(--aura-text-muted)', padding: '2rem 0' }}>Loading your orders...</p>
      ) : orders.length === 0 ? (
        <div className="vastra-acc-subcard" style={{ textAlign: 'center', padding: '3rem 1.5rem' }}>
          <Package size={36} strokeWidth={1.25} style={{ opacity: 0.45, marginBottom: '0.75rem' }} />
          <h3 style={{ margin: '0 0 0.4rem 0', fontSize: '1.05rem' }}>No Orders Match This Filter</h3>
          <p style={{ margin: '0 0 1.25rem 0', fontSize: '0.82rem', color: 'var(--aura-text-muted)' }}>
            Explore new seasonal collections or clear your active status filter.
          </p>
          <Link to="/products" className="vastra-acc-btn-primary">Browse Collection</Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
          {orders.map((ord) => {
            const firstItem = ord.items?.[0];
            const canCancel = ['ORDER_PLACED', 'CONFIRMED', 'PROCESSING'].includes(ord.orderStatus);
            const isDelivered = ord.orderStatus === 'DELIVERED';
            const isTrackingOpen = expandedTrackId === ord.id;
            const currentStep = getStepIndex(ord.orderStatus);

            return (
              <div key={ord.id} className="vastra-acc-subcard" style={{ padding: '1.35rem' }}>
                {/* Top Summary */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem', paddingBottom: '0.9rem', borderBottom: '1px solid var(--aura-border)' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: '0.92rem' }}>Order #{ord.orderNumber}</strong>
                      <span
                        className="vastra-acc-status-pill"
                        style={{
                          backgroundColor: ord.orderStatus === 'CANCELLED' ? '#FEE2E2' : ord.orderStatus === 'DELIVERED' ? '#ECFDF5' : '#111111',
                          color: ord.orderStatus === 'CANCELLED' ? '#991B1B' : ord.orderStatus === 'DELIVERED' ? '#065F46' : '#FFFFFF',
                        }}
                      >
                        {String(ord.orderStatus || '').replaceAll('_', ' ')}
                      </span>
                      {ord.exchangeRequested && (
                        <span className="vastra-acc-status-pill" style={{ backgroundColor: '#FEF3C7', color: '#92400E' }}>
                          Exchange Requested
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--aura-text-muted)', marginTop: '4px' }}>
                      Placed on {formatAccountDate(ord.createdAt)} · {ord.paymentMethod} ({ord.paymentStatus})
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{ fontSize: '1.05rem', fontWeight: 700 }}>{formatINR(ord.totalAmount)}</span>
                  </div>
                </div>

                {/* Items Preview */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', padding: '0.9rem 0' }}>
                  {(ord.items && ord.items.length > 0 ? ord.items : [firstItem].filter(Boolean)).map((item, idx) => (
                    <div key={item.id || idx} style={{ display: 'flex', gap: '0.9rem', alignItems: 'center' }}>
                      <img
                        src={item.productImageUrl || 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=240&auto=format&fit=crop'}
                        alt={item.productName}
                        style={{ width: '60px', height: '76px', objectFit: 'cover', border: '1px solid var(--aura-border)', flexShrink: 0 }}
                      />
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <strong style={{ fontSize: '0.86rem', display: 'block' }}>{item.productName}</strong>
                        <div style={{ fontSize: '0.75rem', color: 'var(--aura-text-muted)', marginTop: '2px' }}>
                          Size: {item.selectedSize || 'Standard'} · Colour: {item.selectedColor || 'Standard'} · Qty: {item.quantity}
                        </div>
                        <div style={{ fontSize: '0.78rem', fontWeight: 600, marginTop: '2px' }}>
                          {formatINR(item.totalPrice || item.unitPrice)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Live Real-DB Order Tracker */}
                {isTrackingOpen && (
                  <div style={{ backgroundColor: 'var(--aura-bg)', border: '1px solid var(--aura-border)', padding: '1rem', marginBottom: '0.9rem' }}>
                    <span className="vastra-acc-field-label" style={{ marginBottom: '0.65rem' }}>
                      Live Fulfillment Progress
                    </span>
                    {ord.orderStatus === 'CANCELLED' || ord.orderStatus === 'RETURNED' ? (
                      <p style={{ margin: 0, fontSize: '0.8rem', color: '#9E2A2B' }}>
                        Order status: <strong>{ord.orderStatus}</strong>
                        {ord.cancellationReason ? ` — Reason: ${ord.cancellationReason}` : ''}
                        {ord.returnReason ? ` — Reason: ${ord.returnReason}` : ''}
                      </p>
                    ) : (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(95px, 1fr))', gap: '0.5rem' }}>
                        {TRACKING_STEPS.map((st, idx) => {
                          const done = idx <= currentStep;
                          return (
                            <div
                              key={st.key}
                              style={{
                                padding: '0.5rem',
                                borderTop: `3px solid ${done ? '#111111' : '#D4D4D4'}`,
                                fontSize: '0.72rem',
                                fontWeight: done ? 700 : 400,
                                color: done ? 'var(--aura-text)' : 'var(--aura-text-muted)',
                              }}
                            >
                              {st.label}
                            </div>
                          );
                        })}
                      </div>
                    )}
                    {ord.estimatedDeliveryInfo && (
                      <div style={{ fontSize: '0.74rem', color: 'var(--aura-text-muted)', marginTop: '0.65rem' }}>
                        {ord.estimatedDeliveryInfo}
                      </div>
                    )}
                  </div>
                )}

                {/* Order Action Bar */}
                <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', borderTop: '1px solid var(--aura-border)', paddingTop: '0.9rem' }}>
                  <Link to={`/orders/${ord.id}`} className="vastra-acc-btn-primary">
                    View Details <ChevronRight size={14} />
                  </Link>

                  <button
                    type="button"
                    onClick={() => setExpandedTrackId(isTrackingOpen ? null : ord.id)}
                    className="vastra-acc-btn-outline"
                  >
                    <Truck size={14} /> {isTrackingOpen ? 'Hide Tracker' : 'Track Order'}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDownloadInvoice(ord)}
                    className="vastra-acc-btn-outline"
                  >
                    <Download size={14} /> Invoice
                  </button>

                  {canCancel && (
                    <button
                      type="button"
                      onClick={() => setActionModal({ type: 'CANCEL', order: ord, reason: '', busy: false })}
                      className="vastra-acc-btn-outline"
                      style={{ color: '#9E2A2B', borderColor: '#9E2A2B' }}
                    >
                      <XCircle size={14} /> Cancel Order
                    </button>
                  )}

                  {isDelivered && (
                    <>
                      <button
                        type="button"
                        onClick={() => setActionModal({ type: 'RETURN', order: ord, reason: '', busy: false })}
                        className="vastra-acc-btn-outline"
                      >
                        <RotateCcw size={14} /> Request Return
                      </button>
                      {!ord.exchangeRequested && (
                        <button
                          type="button"
                          onClick={() => setActionModal({ type: 'EXCHANGE', order: ord, reason: '', busy: false })}
                          className="vastra-acc-btn-outline"
                        >
                          <RefreshCw size={14} /> Request Exchange
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Order Action Prompt */}
      {actionModal.type && actionModal.order && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.55)',
            zIndex: 2100,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
          onClick={() => setActionModal({ type: null, order: null, reason: '', busy: false })}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleConfirmAction}
            className="vastra-acc-panel"
            style={{ maxWidth: '460px', width: '100%' }}
          >
            <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.05rem', textTransform: 'uppercase' }}>
              {actionModal.type === 'CANCEL'
                ? `Cancel Order #${actionModal.order.orderNumber}`
                : actionModal.type === 'RETURN'
                ? `Return Order #${actionModal.order.orderNumber}`
                : `Exchange Request — #${actionModal.order.orderNumber}`}
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--aura-text-muted)', marginBottom: '1rem' }}>
              {actionModal.type === 'CANCEL'
                ? 'Reserved stock is restored automatically and any prepaid PayU payment enters refund processing.'
                : actionModal.type === 'RETURN'
                ? 'Courier pickup will be scheduled for eligible delivered garments in unworn condition.'
                : 'Specify the size or colour you would like to exchange for.'}
            </p>
            <textarea
              rows={3}
              required
              className="vastra-acc-textarea"
              placeholder={
                actionModal.type === 'EXCHANGE'
                  ? 'e.g. Please exchange Black Silk Shirt from Size M to Size L'
                  : 'Enter brief reason...'
              }
              value={actionModal.reason}
              onChange={(e) => setActionModal((p) => ({ ...p, reason: e.target.value }))}
            />
            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
              <button type="submit" disabled={actionModal.busy} className="vastra-acc-btn-primary" style={{ flex: 1 }}>
                {actionModal.busy ? 'PROCESSING...' : 'CONFIRM'}
              </button>
              <button
                type="button"
                onClick={() => setActionModal({ type: null, order: null, reason: '', busy: false })}
                className="vastra-acc-btn-outline"
              >
                Close
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
