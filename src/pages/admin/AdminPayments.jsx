import React, { useState, useEffect } from 'react';
import AdminLayout from './AdminLayout';
import { useAuth } from '../../context/AuthContext';
import { getAdminPaymentSummary } from '../../services/api';
import {
  CreditCard,
  DollarSign,
  Clock,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';

export default function AdminPayments() {
  const { authToken } = useAuth();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await getAdminPaymentSummary(authToken);
      setSummary(data);
    } catch (err) {
      setError(err.message || 'Failed to load payment settlement summary');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [authToken]);

  const formatPrice = (val) => {
    if (val === undefined || val === null) return '₹0';
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  const recentTransactions = summary?.recentTransactions || [];

  return (
    <AdminLayout title="Payments & Gateway Settlements" section="Fulfillment & CRM">
      <div className="admin-page-header">
        <div className="admin-page-header-text">
          <h2>Payment Gateways & Settlement Operations</h2>
          <p>Real-time database payment volume across PayU, COD, Card, and historical settlements.</p>
        </div>
        <div className="admin-page-header-actions">
          <button onClick={loadData} className="admin-btn admin-btn-secondary admin-btn-sm">
            <RefreshCw size={14} className={loading ? 'admin-spin' : ''} />
            <span>Sync Gateway</span>
          </button>
        </div>
      </div>

      {error && (
        <div style={{ padding: '1rem', backgroundColor: '#FEE2E2', color: '#DC2626', borderRadius: '8px', marginBottom: '1.5rem' }}>
          {error}
        </div>
      )}

      {/* Gateway Metrics (100% Real DB) */}
      <div className="admin-metrics-grid">
        <div className="admin-metric-card">
          <div className="admin-metric-header">
            <span className="admin-metric-title">Total Order Payment Volume</span>
            <div className="admin-metric-icon-wrap green">
              <DollarSign size={20} />
            </div>
          </div>
          <div className="admin-metric-value">{formatPrice(summary?.totalVolume ?? 0)}</div>
          <div className="admin-metric-footer">
            <span style={{ fontWeight: 700, color: '#0F172A' }}>
              {summary?.totalOrders ?? 0} total orders
            </span>
            <span>{summary?.paidCount ?? 0} Paid</span>
          </div>
        </div>

        <div className="admin-metric-card">
          <div className="admin-metric-header">
            <span className="admin-metric-title">PayU Online Volume</span>
            <div className="admin-metric-icon-wrap">
              <CreditCard size={20} />
            </div>
          </div>
          <div className="admin-metric-value">{formatPrice(summary?.payuVolume ?? 0)}</div>
          <div className="admin-metric-footer">
            <span>{summary?.payuCount ?? 0} PayU order(s)</span>
            <span>Pending: {summary?.pendingCount ?? 0}</span>
          </div>
        </div>

        <div className="admin-metric-card">
          <div className="admin-metric-header">
            <span className="admin-metric-title">Cash on Delivery (COD)</span>
            <div className="admin-metric-icon-wrap amber">
              <Clock size={20} />
            </div>
          </div>
          <div className="admin-metric-value">{formatPrice(summary?.codVolume ?? 0)}</div>
          <div className="admin-metric-footer">
            <span>{summary?.codCount ?? 0} COD order(s)</span>
            <span>Doorstep settlement</span>
          </div>
        </div>

        <div className="admin-metric-card">
          <div className="admin-metric-header">
            <span className="admin-metric-title">Paid Settlement Share</span>
            <div className="admin-metric-icon-wrap green">
              <ShieldCheck size={20} />
            </div>
          </div>
          <div className="admin-metric-value">{summary?.successRate ?? 0}%</div>
          <div className="admin-metric-footer">
            <span>{summary?.paidCount ?? 0} Paid &bull; {summary?.pendingCount ?? 0} Pending</span>
            <span style={{ color: (summary?.failedCount ?? 0) > 0 ? '#DC2626' : '#16A34A', fontWeight: 600 }}>
              {summary?.failedCount ?? 0} Failed
            </span>
          </div>
        </div>
      </div>

      {/* Real Gateway Ledger Table */}
      <div className="admin-table-container" style={{ marginBottom: '2rem' }}>
        <div className="admin-table-toolbar">
          <div>
            <h3 className="admin-table-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <ShieldCheck size={18} color="#0F172A" /> Database Payment Transaction Ledger
            </h3>
            <span style={{ fontSize: '0.78rem', color: '#64748B' }}>
              Actual gateway &amp; COD payment records stored in MySQL (`payments` table)
            </span>
          </div>
        </div>

        <div className="admin-table-responsive">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Order Number</th>
                <th>Transaction Ref</th>
                <th>Method</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Amount</th>
              </tr>
            </thead>
            <tbody>
              {recentTransactions.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '2.5rem 1rem', color: '#64748B' }}>
                    No payment records found in database.
                  </td>
                </tr>
              ) : (
                recentTransactions.map((tx) => {
                  const st = tx.status || 'PENDING';
                  const cls =
                    st === 'PAID' || st === 'SUCCESS'
                      ? 'admin-badge-success'
                      : st === 'FAILED'
                      ? 'admin-badge-danger'
                      : st === 'REFUNDED'
                      ? 'admin-badge-blue'
                      : 'admin-badge-warning';
                  return (
                    <tr key={tx.id}>
                      <td style={{ fontSize: '0.8rem', color: '#64748B' }}>
                        {tx.createdAt ? new Date(tx.createdAt).toLocaleString('en-IN') : '—'}
                      </td>
                      <td style={{ fontWeight: 700, fontFamily: 'monospace', color: '#0F172A' }}>
                        {tx.orderNumber}
                      </td>
                      <td style={{ fontSize: '0.78rem', fontFamily: 'monospace', color: '#64748B' }}>
                        {tx.transactionId || '—'}
                      </td>
                      <td>
                        <span className="admin-badge admin-badge-neutral">{tx.paymentMethod}</span>
                      </td>
                      <td>
                        <span className={`admin-badge ${cls}`}>{st}</span>
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 700, color: '#0F172A' }}>
                        {formatPrice(tx.amount)}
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
