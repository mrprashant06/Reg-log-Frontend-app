import React, { useState, useEffect } from 'react';
import AdminLayout from './AdminLayout';
import {
  getAdminOrders,
  updateAdminOrderStatus,
  adminDeleteOrder,
} from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  ShoppingBag,
  RefreshCw,
  Search,
  Trash2,
  Eye,
  CheckCircle2,
  Clock,
  Truck,
  PackageCheck,
  XCircle,
  X,
  CreditCard,
  MapPin,
  User,
  ExternalLink,
} from 'lucide-react';

export default function AdminOrders() {
  const { authToken } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('ALL');
  const [search, setSearch] = useState('');

  // Selected Order Drawer
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await getAdminOrders({ size: 100 }, authToken);
      setOrders(data?.content || []);
    } catch (err) {
      setError(err.message || 'Failed to load customer orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [authToken]);

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      await updateAdminOrderStatus(orderId, newStatus, authToken);
      const applyUpdate = (o) => ({
        ...o,
        orderStatus: newStatus,
        paymentStatus: o.paymentMethod === 'COD' && newStatus === 'DELIVERED' ? 'PAID' : o.paymentStatus,
      });
      setOrders((prev) => prev.map((o) => (o.id === orderId ? applyUpdate(o) : o)));
      if (selectedOrder && selectedOrder.id === orderId) {
        setSelectedOrder((prev) => applyUpdate(prev));
      }
    } catch (err) {
      alert('Failed to update status: ' + err.message);
    }
  };

  const handleDeleteOrder = async (orderId) => {
    if (
      !window.confirm(
        `Are you sure you want to permanently delete order #${orderId}? This will restore available garment stock.`
      )
    ) {
      return;
    }
    try {
      await adminDeleteOrder(orderId, authToken);
      setOrders((prev) => prev.filter((o) => o.id !== orderId));
      if (selectedOrder && selectedOrder.id === orderId) {
        setDrawerOpen(false);
      }
    } catch (err) {
      alert('Failed to delete order: ' + err.message);
    }
  };

  const openDrawer = (order) => {
    setSelectedOrder(order);
    setDrawerOpen(true);
  };

  const formatPrice = (val) => {
    if (val === undefined || val === null) return '₹0';
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  // Status mapping and count calculations
  const counts = {
    ALL: orders.length,
    PLACED: orders.filter((o) => o.orderStatus === 'PLACED' || o.orderStatus === 'ORDER_PLACED').length,
    CONFIRMED: orders.filter((o) => o.orderStatus === 'CONFIRMED').length,
    SHIPPED: orders.filter((o) => o.orderStatus === 'SHIPPED').length,
    OUT_FOR_DELIVERY: orders.filter((o) => o.orderStatus === 'OUT_FOR_DELIVERY').length,
    DELIVERED: orders.filter((o) => o.orderStatus === 'DELIVERED').length,
    CANCELLED: orders.filter((o) => o.orderStatus === 'CANCELLED' || o.orderStatus === 'RETURNED').length,
  };

  const filteredOrders = orders.filter((o) => {
    const matchesSearch =
      o.orderNumber?.toLowerCase().includes(search.toLowerCase()) ||
      o.customerName?.toLowerCase().includes(search.toLowerCase());

    if (activeTab === 'ALL') return matchesSearch;
    if (activeTab === 'PLACED')
      return matchesSearch && (o.orderStatus === 'PLACED' || o.orderStatus === 'ORDER_PLACED');
    return matchesSearch && o.orderStatus === activeTab;
  });

  return (
    <AdminLayout title="Orders & Dispatch Station" section="Fulfillment & CRM">
      <div className="admin-page-header">
        <div className="admin-page-header-text">
          <h2>Order Fulfilment & Dispatch Lifecycle</h2>
          <p>Supervise Pan-India dispatches, shipment transitions, customer addresses, and order cancellations.</p>
        </div>
        <div className="admin-page-header-actions">
          <button onClick={fetchOrders} className="admin-btn admin-btn-secondary admin-btn-sm">
            <RefreshCw size={14} className={loading ? 'admin-spin' : ''} />
            <span>Sync Orders</span>
          </button>
        </div>
      </div>

      {error && (
        <div style={{ padding: '1rem', backgroundColor: '#FEE2E2', color: '#DC2626', borderRadius: '8px', marginBottom: '1.5rem' }}>
          {error}
        </div>
      )}

      {/* Main Orders Table Container */}
      <div className="admin-table-container">
        {/* Tab Strip */}
        <div className="admin-tabs" style={{ padding: '0 1.5rem', margin: 0, backgroundColor: '#FFFFFF' }}>
          {[
            { key: 'ALL', label: 'All Orders' },
            { key: 'PLACED', label: 'Pending Confirmation' },
            { key: 'CONFIRMED', label: 'Confirmed / Packing' },
            { key: 'SHIPPED', label: 'In Transit' },
            { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
            { key: 'DELIVERED', label: 'Delivered' },
            { key: 'CANCELLED', label: 'Cancelled / Refunded' },
          ].map((t) => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              className={`admin-tab-btn ${activeTab === t.key ? 'active' : ''}`}
            >
              {t.label} ({counts[t.key] || 0})
            </button>
          ))}
        </div>

        {/* Toolbar */}
        <div className="admin-table-toolbar">
          <div className="admin-table-search">
            <Search size={16} color="#64748B" />
            <input
              type="text"
              placeholder="Search by order number or customer name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="admin-input"
              style={{ height: '36px' }}
            />
          </div>
        </div>

        {/* Table */}
        <div className="admin-table-responsive">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Order Number</th>
                <th>Placement Date</th>
                <th>Customer</th>
                <th>Items Count</th>
                <th>Total Value</th>
                <th>Payment Mode</th>
                <th>Fulfilment Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', padding: '3rem 1rem', color: '#64748B' }}>
                    No orders match the current status or search filter.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((ord) => {
                  let badgeCls = 'admin-badge-blue';
                  if (ord.orderStatus === 'DELIVERED') badgeCls = 'admin-badge-success';
                  if (ord.orderStatus === 'CANCELLED' || ord.orderStatus === 'RETURNED')
                    badgeCls = 'admin-badge-danger';
                  if (ord.orderStatus === 'SHIPPED' || ord.orderStatus === 'OUT_FOR_DELIVERY')
                    badgeCls = 'admin-badge-warning';

                  return (
                    <tr key={ord.id}>
                      <td style={{ fontWeight: 800, color: '#0F172A' }}>
                        {ord.orderNumber || `#VAS-${ord.id}`}
                      </td>
                      <td style={{ fontSize: '0.8rem', color: '#64748B' }}>
                        {ord.createdAt ? new Date(ord.createdAt).toLocaleDateString() : 'Today'}
                      </td>
                      <td style={{ fontWeight: 600 }}>{ord.customerName || 'Customer'}</td>
                      <td>{ord.itemCount || 1} garment(s)</td>
                      <td style={{ fontWeight: 800, color: '#0F172A' }}>
                        {formatPrice(ord.totalAmount)}
                      </td>
                      <td>
                        <span className="admin-badge admin-badge-neutral">
                          {ord.paymentMethod || 'PAYU'}
                        </span>
                      </td>
                      <td>
                        <span className={`admin-badge ${badgeCls}`}>{ord.orderStatus}</span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <button
                            onClick={() => openDrawer(ord)}
                            className="admin-btn admin-btn-secondary admin-btn-sm"
                            title="Inspect complete order details"
                          >
                            <Eye size={14} /> View
                          </button>
                          <button
                            onClick={() => handleDeleteOrder(ord.id)}
                            className="admin-btn admin-btn-ghost admin-btn-icon"
                            style={{ color: '#DC2626' }}
                            title="Delete order record"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ====================================================================
          ORDER DETAIL SLIDE-OVER DRAWER
          ==================================================================== */}
      {drawerOpen && selectedOrder && (
        <div className="admin-drawer-overlay" onClick={() => setDrawerOpen(false)}>
          <div className="admin-drawer-panel" onClick={(e) => e.stopPropagation()}>
            <div className="admin-drawer-header">
              <div>
                <span style={{ fontSize: '0.72rem', color: '#0F172A', fontWeight: 800, letterSpacing: '0.08em' }}>
                  ORDER DETAILS
                </span>
                <h3 className="admin-drawer-title">{selectedOrder.orderNumber || `#VAS-${selectedOrder.id}`}</h3>
              </div>
              <button onClick={() => setDrawerOpen(false)} className="admin-btn admin-btn-ghost admin-btn-icon">
                <X size={18} />
              </button>
            </div>

            <div className="admin-drawer-body">
              {/* Order Status Action Card */}
              <div
                style={{
                  padding: '1.25rem',
                  borderRadius: '10px',
                  backgroundColor: '#EFF6FF',
                  border: '1px solid #BFDBFE',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.85rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#1E40AF' }}>
                    CURRENT FULFILLMENT STATE
                  </span>
                  <span className="admin-badge admin-badge-blue">{selectedOrder.orderStatus}</span>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <button
                    onClick={() => handleStatusChange(selectedOrder.id, 'CONFIRMED')}
                    disabled={selectedOrder.orderStatus === 'CONFIRMED'}
                    className="admin-btn admin-btn-primary admin-btn-sm"
                  >
                    Confirm Order
                  </button>
                  <button
                    onClick={() => handleStatusChange(selectedOrder.id, 'SHIPPED')}
                    disabled={selectedOrder.orderStatus === 'SHIPPED'}
                    className="admin-btn admin-btn-secondary admin-btn-sm"
                  >
                    Dispatch / Ship
                  </button>
                  <button
                    onClick={() => handleStatusChange(selectedOrder.id, 'OUT_FOR_DELIVERY')}
                    disabled={selectedOrder.orderStatus === 'OUT_FOR_DELIVERY'}
                    className="admin-btn admin-btn-secondary admin-btn-sm"
                  >
                    Out for Delivery
                  </button>
                  <button
                    onClick={() => handleStatusChange(selectedOrder.id, 'DELIVERED')}
                    disabled={selectedOrder.orderStatus === 'DELIVERED'}
                    className="admin-btn admin-btn-primary admin-btn-sm"
                    style={{ backgroundColor: '#16A34A', borderColor: '#16A34A' }}
                  >
                    Mark Delivered
                  </button>
                  <button
                    onClick={() => handleStatusChange(selectedOrder.id, 'CANCELLED')}
                    disabled={selectedOrder.orderStatus === 'CANCELLED'}
                    className="admin-btn admin-btn-secondary admin-btn-sm"
                    style={{ color: '#DC2626' }}
                  >
                    Cancel / Void
                  </button>
                </div>
              </div>

              {/* Customer Information */}
              <div>
                <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0F172A', marginBottom: '0.75rem' }}>
                  Customer & Shipping Destination
                </h4>
                <div
                  style={{
                    padding: '1rem',
                    border: '1px solid #E2E8F0',
                    borderRadius: '8px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#0F172A', fontWeight: 600 }}>
                    <User size={16} color="#64748B" />
                    {selectedOrder.customerName || 'Registered Customer'}
                    {selectedOrder.customerEmail ? ` (${selectedOrder.customerEmail})` : ''}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', color: '#64748B', fontSize: '0.85rem' }}>
                    <MapPin size={16} color="#64748B" style={{ flexShrink: 0, marginTop: '2px' }} />
                    <span>
                      {selectedOrder.shippingAddress || 'Shipping address recorded on order'}
                      {selectedOrder.shippingMobileNumber ? ` • Mob: ${selectedOrder.shippingMobileNumber}` : ''}
                    </span>
                  </div>
                </div>
              </div>

              {/* Financial Breakdown */}
              <div>
                <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0F172A', marginBottom: '0.75rem' }}>
                  Financial & Gateway Settlement
                </h4>
                <div
                  style={{
                    padding: '1rem',
                    border: '1px solid #E2E8F0',
                    borderRadius: '8px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                    <span style={{ color: '#64748B' }}>Payment Gateway:</span>
                    <span style={{ fontWeight: 600, color: '#0F172A' }}>
                      {selectedOrder.paymentMethod || 'PAYU'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                    <span style={{ color: '#64748B' }}>Payment Settlement:</span>
                    <span style={{ fontWeight: 600, color: '#16A34A' }}>
                      {selectedOrder.paymentStatus || 'CAPTURED'}
                    </span>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '1rem',
                      fontWeight: 800,
                      color: '#0F172A',
                      paddingTop: '0.5rem',
                      borderTop: '1px solid #E2E8F0',
                    }}
                  >
                    <span>Total Amount Charged:</span>
                    <span>{formatPrice(selectedOrder.totalAmount)}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="admin-drawer-footer">
              <button
                onClick={() => handleDeleteOrder(selectedOrder.id)}
                className="admin-btn admin-btn-danger admin-btn-sm"
              >
                Delete Order Record
              </button>
              <button onClick={() => setDrawerOpen(false)} className="admin-btn admin-btn-primary admin-btn-sm">
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
