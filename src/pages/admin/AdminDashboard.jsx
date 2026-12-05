import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from './AdminLayout';
import {
  getAdminAnalytics,
  getAdminOrders,
  updateAdminOrderStatus,
  getAdminInventorySummary,
} from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  Sparkline,
  InteractiveTrajectoryChart,
  DonutFulfillmentChart,
  CategoryInventoryBarChart,
  PaymentGatewayShareVisual,
  formatCurrency,
  formatCompactNumber,
} from '../../components/admin/AdminCharts';
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  ShoppingBag,
  Package,
  Users,
  ArrowUpRight,
  ArrowDownRight,
  Boxes,
  RefreshCw,
  Plus,
  ArrowRight,
  CheckCircle2,
  Truck,
  CreditCard,
  Layers,
  Activity,
  BarChart3,
  ShieldCheck,
} from 'lucide-react';

export default function AdminDashboard() {
  const { authToken } = useAuth();
  const [metrics, setMetrics] = useState(null);
  const [inventory, setInventory] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [timeRange, setTimeRange] = useState('30d');
  const [chartView, setChartView] = useState('all'); // 'all', 'revenue', 'profit'
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadData = React.useCallback(async (isManual = false) => {
    if (!authToken) return;
    try {
      if (isManual) setRefreshing(true);
      else setLoading(true);
      setError('');

      const [analyticsData, ordersData, invData] = await Promise.all([
        getAdminAnalytics(authToken, timeRange),
        getAdminOrders({ page: 0, size: 10 }, authToken),
        getAdminInventorySummary(authToken),
      ]);

      setMetrics(analyticsData);
      setRecentOrders(ordersData?.content || []);
      setInventory(invData);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
      setError(err.message || 'Could not load administrative analytics');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [authToken, timeRange]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      await updateAdminOrderStatus(orderId, newStatus, authToken);
      loadData(true);
    } catch (err) {
      alert('Failed to update order status: ' + err.message);
    }
  };

  // Real chronological trajectory directly from database aggregation
  const trajectoryData = useMemo(() => {
    return metrics?.trajectory || [];
  }, [metrics]);

  // Real fulfillment breakdown across all orders in selected period
  const fulfillmentSegments = useMemo(() => {
    return metrics?.fulfillmentBreakdown || [];
  }, [metrics]);

  // Real payment gateway distribution from database orders
  const paymentBreakdown = useMemo(() => {
    return metrics?.paymentBreakdown || [];
  }, [metrics]);

  // Top 6 real fashion categories ordered descending by database units & actual valuation
  const topCategories = useMemo(() => {
    const breakdown = inventory?.categoryBreakdown || [];
    const palette = ['#0F172A', '#334155', '#059669', '#D97706', '#6366F1', '#475569'];
    return breakdown.slice(0, 6).map((cat, idx) => ({
      name: cat.name,
      units: cat.units || 0,
      valuation: cat.retailValuation || 0,
      color: palette[idx % palette.length],
    }));
  }, [inventory]);

  if (loading && !metrics) {
    return (
      <AdminLayout title="Executive Overview" section="Executive">
        <div style={{ textAlign: 'center', padding: '6rem 0', color: '#64748B' }}>
          <RefreshCw size={32} className="admin-spin" style={{ margin: '0 auto 1rem auto' }} />
          <p style={{ fontWeight: 600 }}>Loading real-time database intelligence...</p>
        </div>
      </AdminLayout>
    );
  }

  const revSpark = metrics?.sparklines?.revenue || [];
  const profitSpark = metrics?.sparklines?.profit || [];
  const ordersSpark = metrics?.sparklines?.orders || [];
  const aovSpark = metrics?.sparklines?.aov || [];
  const custSpark = metrics?.sparklines?.customers || [];
  const valSpark = topCategories.map((c) => c.valuation);

  const totalRevenue = Number(metrics?.totalRevenue ?? 0);
  const netProfit = Number(metrics?.netProfit ?? 0);
  const profitMarginPercent = Number(metrics?.profitMarginPercent ?? 0);
  const revDelta = metrics?.revenueChangePercent;
  const aovDelta = metrics?.aovChangePercent;
  const stockHealthPct = Number(inventory?.stockHealthPercent ?? 100);
  const lowStockCount = Number(inventory?.lowStockCount ?? 0);
  const outOfStockCount = Number(inventory?.outOfStockCount ?? 0);
  const categoryCount = Number(metrics?.totalCategories ?? inventory?.categoryCount ?? 0);

  return (
    <AdminLayout title="Executive Overview" section="Executive">
      <div className="admin-page-header">
        <div className="admin-page-header-text">
          <h2>Retail Performance & Executive Intelligence</h2>
          <p>Live MySQL database aggregated sales, COGS, fulfillment velocity, and warehouse stock valuation.</p>
        </div>
        <div className="admin-page-header-actions">
          <div className="admin-segmented-control" role="tablist" aria-label="Time period selector">
            {[
              { id: 'today', label: 'Today' },
              { id: '7d', label: '7 Days' },
              { id: '30d', label: '30 Days' },
              { id: 'ytd', label: 'YTD' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setTimeRange(tab.id)}
                className={`admin-segmented-pill ${timeRange === tab.id ? 'active' : ''}`}
                role="tab"
                aria-selected={timeRange === tab.id}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => loadData(true)}
            className="admin-btn admin-btn-secondary admin-btn-sm"
            disabled={refreshing}
            title="Refresh database metrics"
          >
            <RefreshCw size={14} className={refreshing ? 'admin-spin' : ''} />
            <span>{refreshing ? 'Syncing...' : 'Sync Data'}</span>
          </button>

          <Link to="/admin/products" className="admin-btn admin-btn-primary admin-btn-sm">
            <Plus size={14} />
            <span>Add Garment</span>
          </Link>
        </div>
      </div>

      {error && (
        <div
          style={{
            padding: '1rem',
            backgroundColor: '#FEF2F2',
            border: '1px solid #FECACA',
            borderRadius: '8px',
            color: '#DC2626',
            fontSize: '0.875rem',
            marginBottom: '1.5rem',
          }}
        >
          {error}
        </div>
      )}

      {/* 8 REAL-TIME KPI METRIC CARDS */}
      <div className="admin-metrics-grid">
        {/* 1. Gross Revenue */}
        <div className="admin-metric-card">
          <div className="admin-metric-header">
            <span className="admin-metric-title">Billed Revenue</span>
            <div className="admin-metric-icon-wrap">
              <DollarSign size={18} />
            </div>
          </div>
          <div className="admin-metric-value-row">
            <div className="admin-metric-value">{formatCurrency(totalRevenue)}</div>
            {revDelta !== null && revDelta !== undefined ? (
              <span className={`admin-metric-trend ${revDelta >= 0 ? 'positive' : 'negative'}`}>
                {revDelta >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                {revDelta >= 0 ? `+${revDelta}%` : `${revDelta}%`}
              </span>
            ) : (
              <span style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 600 }}>Live DB</span>
            )}
          </div>
          <div className="admin-metric-sparkline">
            <Sparkline data={revSpark} color="#0F172A" type="area" width={220} height={36} />
          </div>
          <div className="admin-metric-footer">
            <span>{metrics?.activeOrders ?? 0} active orders</span>
            <span style={{ color: '#0F172A', fontWeight: 600 }}>{timeRange.toUpperCase()}</span>
          </div>
        </div>

        {/* 2. Net Operating Profit */}
        <div className="admin-metric-card">
          <div className="admin-metric-header">
            <span className="admin-metric-title">Net Operating Profit</span>
            <div className={`admin-metric-icon-wrap ${netProfit >= 0 ? 'green' : 'red'}`}>
              {netProfit >= 0 ? <TrendingUp size={18} /> : <TrendingDown size={18} />}
            </div>
          </div>
          <div className="admin-metric-value-row">
            <div className="admin-metric-value" style={{ color: netProfit >= 0 ? '#059669' : '#DC2626' }}>
              {formatCurrency(netProfit)}
            </div>
            <span className={`admin-metric-trend ${profitMarginPercent >= 0 ? 'positive' : 'negative'}`}>
              {profitMarginPercent}% margin
            </span>
          </div>
          <div className="admin-metric-sparkline">
            <Sparkline
              data={profitSpark}
              color={netProfit >= 0 ? '#059669' : '#DC2626'}
              type="area"
              width={220}
              height={36}
            />
          </div>
          <div className="admin-metric-footer">
            <span>COGS: {formatCurrency(metrics?.cogs ?? 0)}</span>
            <span>OpEx: {formatCurrency(metrics?.operatingExpenses ?? 0)}</span>
          </div>
        </div>

        {/* 3. Total Customer Orders */}
        <div className="admin-metric-card">
          <div className="admin-metric-header">
            <span className="admin-metric-title">Total Orders</span>
            <div className="admin-metric-icon-wrap">
              <ShoppingBag size={18} />
            </div>
          </div>
          <div className="admin-metric-value-row">
            <div className="admin-metric-value">{metrics?.totalOrders ?? 0}</div>
            <span style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 600 }}>
              {metrics?.cancelledOrders ?? 0} Cancelled
            </span>
          </div>
          <div className="admin-metric-sparkline">
            <Sparkline data={ordersSpark} color="#0F172A" type="bar" width={220} height={36} />
          </div>
          <div className="admin-metric-footer">
            <span>{metrics?.completedOrders ?? 0} Delivered</span>
            <span>{metrics?.pendingOrders ?? 0} In Dispatch</span>
          </div>
        </div>

        {/* 4. Average Order Value (AOV) */}
        <div className="admin-metric-card">
          <div className="admin-metric-header">
            <span className="admin-metric-title">Average Order Value</span>
            <div className="admin-metric-icon-wrap amber">
              <BarChart3 size={18} />
            </div>
          </div>
          <div className="admin-metric-value-row">
            <div className="admin-metric-value">{formatCurrency(metrics?.averageOrderValue ?? 0)}</div>
            {aovDelta !== null && aovDelta !== undefined ? (
              <span className={`admin-metric-trend ${aovDelta >= 0 ? 'positive' : 'negative'}`}>
                {aovDelta >= 0 ? `+${aovDelta}%` : `${aovDelta}%`}
              </span>
            ) : (
              <span style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 600 }}>
                {metrics?.activeOrders ?? 0} orders
              </span>
            )}
          </div>
          <div className="admin-metric-sparkline">
            <Sparkline data={aovSpark} color="#D97706" type="line" width={220} height={36} />
          </div>
          <div className="admin-metric-footer">
            <span>Per active garment order</span>
            <span>Real average</span>
          </div>
        </div>

        {/* 5. Registered Customer Base */}
        <div className="admin-metric-card">
          <div className="admin-metric-header">
            <span className="admin-metric-title">Customer Base</span>
            <div className="admin-metric-icon-wrap">
              <Users size={18} />
            </div>
          </div>
          <div className="admin-metric-value-row">
            <div className="admin-metric-value">{metrics?.totalCustomers ?? 0}</div>
            <span className="admin-metric-trend positive">
              <CheckCircle2 size={14} /> Active DB
            </span>
          </div>
          <div className="admin-metric-sparkline">
            <Sparkline data={custSpark} color="#0F172A" type="area" width={220} height={36} />
          </div>
          <div className="admin-metric-footer">
            <span>Registered accounts</span>
            <span>CRM Directory</span>
          </div>
        </div>

        {/* 6. Active Catalog Garments */}
        <div className="admin-metric-card">
          <div className="admin-metric-header">
            <span className="admin-metric-title">Catalog Garments</span>
            <div className="admin-metric-icon-wrap">
              <Package size={18} />
            </div>
          </div>
          <div className="admin-metric-value-row">
            <div className="admin-metric-value">{metrics?.totalProducts ?? 0}</div>
            <span style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 600 }}>
              {categoryCount} Categories
            </span>
          </div>
          <div className="admin-metric-sparkline">
            <Sparkline
              data={topCategories.map((c) => c.units)}
              color="#334155"
              type="bar"
              width={220}
              height={36}
            />
          </div>
          <div className="admin-metric-footer">
            <span>Live in catalog</span>
            <span style={{ color: '#059669', fontWeight: 600 }}>MySQL Synced</span>
          </div>
        </div>

        {/* 7. Warehouse Valuation */}
        <div className="admin-metric-card">
          <div className="admin-metric-header">
            <span className="admin-metric-title">Inventory Valuation</span>
            <div className="admin-metric-icon-wrap green">
              <Boxes size={18} />
            </div>
          </div>
          <div className="admin-metric-value-row">
            <div className="admin-metric-value">
              {formatCompactNumber(inventory?.totalValuationRetail ?? 0)}
            </div>
            <span style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 600 }}>Retail Value</span>
          </div>
          <div className="admin-metric-sparkline">
            <Sparkline data={valSpark} color="#059669" type="area" width={220} height={36} />
          </div>
          <div className="admin-metric-footer">
            <span>Cost: {formatCompactNumber(inventory?.totalValuationCost ?? 0)}</span>
            <span>{(inventory?.totalUnits ?? 0).toLocaleString()} units</span>
          </div>
        </div>

        {/* 8. Stock Health */}
        <div className="admin-metric-card">
          <div className="admin-metric-header">
            <span className="admin-metric-title">Stock Health</span>
            <div className={`admin-metric-icon-wrap ${outOfStockCount > 0 ? 'red' : lowStockCount > 0 ? 'amber' : 'green'}`}>
              <ShieldCheck size={18} />
            </div>
          </div>
          <div className="admin-metric-value-row">
            <div className="admin-metric-value" style={{ color: outOfStockCount > 0 ? '#D97706' : '#059669' }}>
              {stockHealthPct}%
            </div>
            <span style={{ fontSize: '0.75rem', color: outOfStockCount > 0 || lowStockCount > 0 ? '#D97706' : '#059669', fontWeight: 700 }}>
              {outOfStockCount > 0 || lowStockCount > 0 ? 'Monitor' : 'Optimal'}
            </span>
          </div>
          <div className="admin-metric-sparkline" style={{ alignItems: 'center' }}>
            <div style={{ width: '100%', height: 6, backgroundColor: '#ECFDF5', borderRadius: 999, overflow: 'hidden' }}>
              <div
                style={{
                  width: `${Math.min(100, Math.max(0, stockHealthPct))}%`,
                  height: '100%',
                  backgroundColor: outOfStockCount > 0 ? '#D97706' : '#059669',
                  borderRadius: 999,
                }}
              />
            </div>
          </div>
          <div className="admin-metric-footer">
            <span>{lowStockCount} Low Stock (&le; 5)</span>
            <span style={{ color: outOfStockCount > 0 ? '#DC2626' : '#059669', fontWeight: 600 }}>
              {outOfStockCount} Out of Stock
            </span>
          </div>
        </div>
      </div>

      {/* MAIN VISUAL CHARTS ROW */}
      <div className="admin-charts-grid">
        <div className="admin-card">
          <div className="admin-card-header">
            <div>
              <h3 className="admin-card-title">
                <Activity size={18} color="#0F172A" /> Financial Performance Trajectory
              </h3>
              <div className="admin-card-subtitle">
                Chronological database progression of billed revenue vs net operating profit
              </div>
            </div>
            <div className="admin-segmented-control" role="tablist">
              <button
                onClick={() => setChartView('all')}
                className={`admin-segmented-pill ${chartView === 'all' ? 'active' : ''}`}
              >
                All Dynamics
              </button>
              <button
                onClick={() => setChartView('revenue')}
                className={`admin-segmented-pill ${chartView === 'revenue' ? 'active' : ''}`}
              >
                Revenue
              </button>
              <button
                onClick={() => setChartView('profit')}
                className={`admin-segmented-pill ${chartView === 'profit' ? 'active' : ''}`}
              >
                Net Profit
              </button>
            </div>
          </div>

          <div className="admin-card-body">
            <InteractiveTrajectoryChart
              data={trajectoryData}
              viewMode={chartView}
              height={290}
            />
          </div>
        </div>

        <div className="admin-card">
          <div className="admin-card-header">
            <div>
              <h3 className="admin-card-title">
                <Truck size={18} color="#0F172A" /> Order Fulfillment Velocity
              </h3>
              <div className="admin-card-subtitle">
                Live breakdown of all customer orders in selected period
              </div>
            </div>
            <Link to="/admin/orders" className="admin-btn admin-btn-secondary admin-btn-sm">
              <span>View All</span>
              <ArrowRight size={12} />
            </Link>
          </div>

          <div className="admin-card-body" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <DonutFulfillmentChart
              segments={fulfillmentSegments}
              totalOrders={metrics?.totalOrders ?? 0}
              size={180}
            />
          </div>
        </div>
      </div>

      {/* SECONDARY VISUAL ANALYTICS ROW */}
      <div className="admin-charts-grid" style={{ marginBottom: '2rem' }}>
        <div className="admin-card">
          <div className="admin-card-header">
            <div>
              <h3 className="admin-card-title">
                <Layers size={18} color="#0F172A" /> Inventory Allocation & Valuation
              </h3>
              <div className="admin-card-subtitle">
                Top categories sorted by live stock units and retail valuation
              </div>
            </div>
            <Link to="/admin/inventory" className="admin-btn admin-btn-secondary admin-btn-sm">
              <span>Full Stock Room</span>
              <ArrowRight size={12} />
            </Link>
          </div>
          <div className="admin-card-body">
            <CategoryInventoryBarChart
              categories={topCategories}
              totalUnits={inventory?.totalUnits ?? 0}
            />
          </div>
        </div>

        <div className="admin-card">
          <div className="admin-card-header">
            <div>
              <h3 className="admin-card-title">
                <CreditCard size={18} color="#0F172A" /> Payment Gateway Velocity
              </h3>
              <div className="admin-card-subtitle">
                Actual transaction distribution across configured checkout channels
              </div>
            </div>
            <Link to="/admin/payments" className="admin-btn admin-btn-secondary admin-btn-sm">
              <span>Settlements</span>
              <ArrowRight size={12} />
            </Link>
          </div>
          <div className="admin-card-body">
            <PaymentGatewayShareVisual breakdown={paymentBreakdown} />
          </div>
        </div>
      </div>

      {/* RECENT ORDERS TABLE */}
      <div className="admin-table-container">
        <div className="admin-table-toolbar">
          <div>
            <h3 className="admin-table-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <ShoppingBag size={18} color="#0F172A" /> Recent Order Fulfilment Queue
            </h3>
            <span style={{ fontSize: '0.78rem', color: '#64748B' }}>
              Latest customer orders ordered newest-first from database
            </span>
          </div>
          <Link to="/admin/orders" className="admin-btn admin-btn-secondary admin-btn-sm">
            <span>Manage All Orders</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        <div className="admin-table-responsive">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Order Number</th>
                <th>Recipient</th>
                <th>Garments</th>
                <th>Total Value</th>
                <th>Payment Mode</th>
                <th>Fulfillment Status</th>
                <th>Quick Dispatch Action</th>
              </tr>
            </thead>
            <tbody>
              {recentOrders.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '3rem 1rem', color: '#64748B' }}>
                    No customer orders placed yet in database.
                  </td>
                </tr>
              ) : (
                recentOrders.map((ord) => {
                  let badgeCls = 'admin-badge-blue';
                  let statusLabel = ord.orderStatus;
                  if (ord.orderStatus === 'DELIVERED') {
                    badgeCls = 'admin-badge-success';
                    statusLabel = 'Delivered';
                  } else if (ord.orderStatus === 'OUT_FOR_DELIVERY') {
                    badgeCls = 'admin-badge-warning';
                    statusLabel = 'Out for Delivery';
                  } else if (ord.orderStatus === 'SHIPPED') {
                    badgeCls = 'admin-badge-warning';
                    statusLabel = 'Shipped';
                  } else if (ord.orderStatus === 'CONFIRMED') {
                    badgeCls = 'admin-badge-blue';
                    statusLabel = 'Confirmed';
                  } else if (ord.orderStatus === 'CANCELLED' || ord.orderStatus === 'RETURNED') {
                    badgeCls = 'admin-badge-danger';
                    statusLabel = ord.orderStatus === 'CANCELLED' ? 'Cancelled' : 'Returned';
                  } else if (ord.orderStatus === 'ORDER_PLACED' || ord.orderStatus === 'PLACED') {
                    badgeCls = 'admin-badge-neutral';
                    statusLabel = 'Order Placed';
                  }

                  const isPayU = (ord.paymentMethod || '').toUpperCase() === 'PAYU';
                  const isCOD = (ord.paymentMethod || '').toUpperCase() === 'COD';

                  return (
                    <tr key={ord.id}>
                      <td style={{ fontWeight: 700, color: '#0F172A', fontFamily: 'monospace' }}>
                        {ord.orderNumber || `#${ord.id}`}
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span
                            style={{
                              width: 26,
                              height: 26,
                              borderRadius: '50%',
                              backgroundColor: '#F1F5F9',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              color: '#0F172A',
                            }}
                          >
                            {(ord.customerName || 'C').charAt(0)}
                          </span>
                          <span>{ord.customerName || 'Customer'}</span>
                        </div>
                      </td>
                      <td>{ord.itemCount || 1} garment(s)</td>
                      <td style={{ fontWeight: 700, color: '#0F172A' }}>
                        {formatCurrency(ord.totalAmount)}
                      </td>
                      <td>
                        <span
                          className={`admin-badge ${isPayU ? 'admin-badge-blue' : isCOD ? 'admin-badge-success' : 'admin-badge-neutral'}`}
                        >
                          {ord.paymentMethod || 'N/A'}
                        </span>
                      </td>
                      <td>
                        <span className={`admin-badge ${badgeCls}`}>
                          <span className="admin-badge-dot" />
                          {statusLabel}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.35rem' }}>
                          {(ord.orderStatus === 'ORDER_PLACED' || ord.orderStatus === 'PLACED') && (
                            <button
                              onClick={() => handleStatusChange(ord.id, 'CONFIRMED')}
                              className="admin-btn admin-btn-primary admin-btn-sm"
                            >
                              Confirm
                            </button>
                          )}
                          {ord.orderStatus === 'CONFIRMED' && (
                            <button
                              onClick={() => handleStatusChange(ord.id, 'SHIPPED')}
                              className="admin-btn admin-btn-secondary admin-btn-sm"
                            >
                              Dispatch / Ship
                            </button>
                          )}
                          {ord.orderStatus === 'SHIPPED' && (
                            <>
                              <button
                                onClick={() => handleStatusChange(ord.id, 'OUT_FOR_DELIVERY')}
                                className="admin-btn admin-btn-secondary admin-btn-sm"
                              >
                                Out for Delivery
                              </button>
                              <button
                                onClick={() => handleStatusChange(ord.id, 'DELIVERED')}
                                className="admin-btn admin-btn-primary admin-btn-sm"
                                style={{ backgroundColor: '#059669', borderColor: '#059669' }}
                              >
                                Mark Delivered
                              </button>
                            </>
                          )}
                          {ord.orderStatus === 'OUT_FOR_DELIVERY' && (
                            <button
                              onClick={() => handleStatusChange(ord.id, 'DELIVERED')}
                              className="admin-btn admin-btn-primary admin-btn-sm"
                              style={{ backgroundColor: '#059669', borderColor: '#059669' }}
                            >
                              Mark Delivered
                            </button>
                          )}
                          {ord.orderStatus === 'DELIVERED' && (
                            <span style={{ fontSize: '0.78rem', color: '#059669', fontWeight: 600 }}>
                              Fulfilled
                            </span>
                          )}
                          {ord.orderStatus === 'CANCELLED' && (
                            <span style={{ fontSize: '0.78rem', color: '#DC2626', fontWeight: 600 }}>
                              Cancelled
                            </span>
                          )}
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
    </AdminLayout>
  );
}
