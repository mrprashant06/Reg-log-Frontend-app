import React, { useState, useEffect } from 'react';
import AdminLayout from './AdminLayout';
import { useAuth } from '../../context/AuthContext';
import { getAdminSalesAnalytics } from '../../services/api';
import {
  TrendingUp,
  DollarSign,
  ShoppingBag,
  Package,
  Calendar,
  Download,
  RefreshCw,
  ArrowUpRight,
  BarChart3,
} from 'lucide-react';

export default function AdminSalesAnalytics() {
  const { authToken } = useAuth();
  const [range, setRange] = useState('30d');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await getAdminSalesAnalytics(range, authToken);
      setData(res);
    } catch (err) {
      setError(err.message || 'Failed to load sales analytics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [range, authToken]);

  const formatPrice = (val) => {
    if (val === undefined || val === null) return '₹0';
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  const handleExportCSV = () => {
    if (!data) return;
    const rows = [
      ['Period', 'Gross Sales', 'Orders'],
      ...(data.chartData || []).map((pt) => [pt.period, pt.sales, pt.orders]),
    ];
    const csvContent =
      'data:text/csv;charset=utf-8,' + rows.map((e) => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `vastra_sales_analytics_${range}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const chartPoints = data?.chartData || [];
  const maxSales = Math.max(1, ...chartPoints.map((p) => p.sales || 0));

  return (
    <AdminLayout title="Sales Performance Analytics" section="Executive">
      <div className="admin-page-header">
        <div className="admin-page-header-text">
          <h2>Revenue Dynamics & Commerce Velocity</h2>
          <p>Gross sales, customer discounts, net billings, and daily volume velocity.</p>
        </div>
        <div className="admin-page-header-actions">
          {/* Minimalist Segmented Control */}
          <div className="admin-segmented-control" role="tablist">
            {['today', '7d', '30d', 'this_month', 'this_year'].map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={`admin-segmented-pill ${range === r ? 'active' : ''}`}
              >
                {r.replace('_', ' ')}
              </button>
            ))}
          </div>

          <button onClick={handleExportCSV} className="admin-btn admin-btn-secondary admin-btn-sm">
            <Download size={14} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {error && (
        <div style={{ padding: '1rem', backgroundColor: '#FEE2E2', color: '#DC2626', borderRadius: '8px', marginBottom: '1.5rem' }}>
          {error}
        </div>
      )}

      {/* Sales Metrics */}
      <div className="admin-metrics-grid">
        <div className="admin-metric-card">
          <div className="admin-metric-header">
            <span className="admin-metric-title">Billed Sales Revenue</span>
            <div className="admin-metric-icon-wrap">
              <DollarSign size={20} />
            </div>
          </div>
          <div className="admin-metric-value">{formatPrice(data?.grossSales ?? 0)}</div>
          <div className="admin-metric-footer">
            {data?.growthPercent !== null && data?.growthPercent !== undefined ? (
              <span className={`admin-metric-trend ${data.growthPercent >= 0 ? 'positive' : 'negative'}`}>
                <ArrowUpRight size={14} /> {data.growthPercent >= 0 ? `+${data.growthPercent}%` : `${data.growthPercent}%`}
              </span>
            ) : (
              <span style={{ color: '#64748B', fontWeight: 600 }}>Real DB period</span>
            )}
            <span>{data?.activeOrders ?? data?.totalOrders ?? 0} active orders</span>
          </div>
        </div>

        <div className="admin-metric-card">
          <div className="admin-metric-header">
            <span className="admin-metric-title">Catalog Markdowns</span>
            <div className="admin-metric-icon-wrap amber">
              <DollarSign size={20} />
            </div>
          </div>
          <div className="admin-metric-value">{formatPrice(data?.discounts ?? 0)}</div>
          <div className="admin-metric-footer">
            <span>MRP vs selling price savings</span>
          </div>
        </div>

        <div className="admin-metric-card">
          <div className="admin-metric-header">
            <span className="admin-metric-title">Net Sales Realized</span>
            <div className="admin-metric-icon-wrap green">
              <TrendingUp size={20} />
            </div>
          </div>
          <div className="admin-metric-value">{formatPrice(data?.netSales ?? 0)}</div>
          <div className="admin-metric-footer">
            <span>{data?.completedOrders ?? 0} delivered orders</span>
          </div>
        </div>

        <div className="admin-metric-card">
          <div className="admin-metric-header">
            <span className="admin-metric-title">Units Sold</span>
            <div className="admin-metric-icon-wrap">
              <Package size={20} />
            </div>
          </div>
          <div className="admin-metric-value">{data?.unitsSold ?? 0}</div>
          <div className="admin-metric-footer">
            <span>AOV: {formatPrice(data?.averageOrderValue ?? 0)}</span>
          </div>
        </div>
      </div>

      {/* Daily Sales Chart */}
      <div className="admin-card" style={{ marginBottom: '2rem' }}>
        <div className="admin-card-header">
          <div>
            <h3 className="admin-card-title">
              <BarChart3 size={18} color="#0F172A" /> Chronological Sales Velocity Chart
            </h3>
            <div className="admin-card-subtitle">
              Real database revenue volume and order count progression
            </div>
          </div>
        </div>
        <div className="admin-card-body">
          {chartPoints.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem 1rem', color: '#64748B' }}>
              No orders recorded in this period.
            </div>
          ) : (
            <div
              className="admin-chart-container"
              style={{
                display: 'flex',
                alignItems: 'flex-end',
                gap: '0.75rem',
                padding: '1.5rem 0 2rem 0',
                overflowX: 'auto',
              }}
            >
              {chartPoints.map((pt, idx) => {
                const salesVal = Number(pt.sales || 0);
                const hPct = salesVal > 0 ? Math.max(10, (salesVal / maxSales) * 100) : 3;
                const labelVal = salesVal >= 1000 ? `₹${(salesVal / 1000).toFixed(1)}k` : formatPrice(salesVal);
                return (
                  <div
                    key={idx}
                    style={{
                      flex: 1,
                      minWidth: '48px',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '0.45rem',
                      height: '100%',
                      justifyContent: 'flex-end',
                    }}
                  >
                    <div style={{ fontSize: '0.7rem', fontWeight: 700, color: salesVal > 0 ? '#0F172A' : '#94A3B8' }}>
                      {labelVal}
                    </div>
                    <div
                      style={{
                        width: '100%',
                        maxWidth: '48px',
                        height: `${hPct}%`,
                        background: salesVal > 0 ? 'linear-gradient(180deg, #0F172A 0%, #475569 100%)' : '#E2E8F0',
                        borderRadius: '6px 6px 0 0',
                        transition: 'height 0.3s ease',
                      }}
                      title={`${pt.period}: ${formatPrice(salesVal)} (${pt.orders} orders)`}
                    />
                    <div style={{ fontSize: '0.72rem', fontWeight: 600, color: '#64748B', whiteSpace: 'nowrap' }}>
                      {pt.period}
                    </div>
                    <div style={{ fontSize: '0.68rem', color: '#94A3B8' }}>{pt.orders} ord</div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
