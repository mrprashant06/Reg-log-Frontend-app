import React, { useState, useEffect } from 'react';
import AdminLayout from './AdminLayout';
import { useAuth } from '../../context/AuthContext';
import { getAdminProfitAnalytics } from '../../services/api';
import {
  DollarSign,
  TrendingUp,
  BarChart3,
  Percent,
  RefreshCw,
  Plus,
} from 'lucide-react';
import { Link } from 'react-router-dom';

export default function AdminProfitAnalytics() {
  const { authToken } = useAuth();
  const [pnl, setPnl] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await getAdminProfitAnalytics(authToken);
      setPnl(data);
    } catch (err) {
      setError(err.message || 'Failed to load financial statement');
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

  const netSales = Number(pnl?.netSales ?? 0);
  const pctOfNet = (amount) => {
    if (netSales <= 0) return '0.0%';
    return `${((Number(amount || 0) / netSales) * 100).toFixed(1)}%`;
  };

  return (
    <AdminLayout title="Profit & Financial Statement" section="Executive">
      <div className="admin-page-header">
        <div className="admin-page-header-text">
          <h2>Profit & Loss (P&L) Statement & Margins</h2>
          <p>Real MySQL calculated revenue, Cost of Goods Sold (COGS), operating expenses, and realized margins.</p>
        </div>
        <div className="admin-page-header-actions">
          <button onClick={loadData} className="admin-btn admin-btn-secondary admin-btn-sm">
            <RefreshCw size={14} className={loading ? 'admin-spin' : ''} />
            <span>Recalculate P&L</span>
          </button>
          <Link to="/admin/expenses" className="admin-btn admin-btn-primary admin-btn-sm">
            <Plus size={14} />
            <span>Manage OpEx</span>
          </Link>
        </div>
      </div>

      {error && (
        <div style={{ padding: '1rem', backgroundColor: '#FEE2E2', color: '#DC2626', borderRadius: '8px', marginBottom: '1.5rem' }}>
          {error}
        </div>
      )}

      {/* Margins Row */}
      <div className="admin-metrics-grid">
        <div className="admin-metric-card">
          <div className="admin-metric-header">
            <span className="admin-metric-title">Gross Profit</span>
            <div className="admin-metric-icon-wrap green">
              <TrendingUp size={20} />
            </div>
          </div>
          <div className="admin-metric-value">{formatPrice(pnl?.grossProfit ?? 0)}</div>
          <div className="admin-metric-footer">
            <span style={{ fontWeight: 700, color: '#16A34A' }}>
              {pnl?.grossMarginPercent ?? 0}% Gross Margin
            </span>
            <span>Billed Sales - COGS</span>
          </div>
        </div>

        <div className="admin-metric-card">
          <div className="admin-metric-header">
            <span className="admin-metric-title">Cost of Goods Sold (COGS)</span>
            <div className="admin-metric-icon-wrap amber">
              <DollarSign size={20} />
            </div>
          </div>
          <div className="admin-metric-value">{formatPrice(pnl?.cogs ?? 0)}</div>
          <div className="admin-metric-footer">
            <span>Direct garment sourcing cost</span>
          </div>
        </div>

        <div className="admin-metric-card">
          <div className="admin-metric-header">
            <span className="admin-metric-title">Operating Expenses (OpEx)</span>
            <div className="admin-metric-icon-wrap red">
              <DollarSign size={20} />
            </div>
          </div>
          <div className="admin-metric-value">{formatPrice(pnl?.operatingExpenses ?? 0)}</div>
          <div className="admin-metric-footer">
            <span>Logged store expenditures</span>
          </div>
        </div>

        <div className="admin-metric-card">
          <div className="admin-metric-header">
            <span className="admin-metric-title">Net Operating Profit</span>
            <div className="admin-metric-icon-wrap green">
              <Percent size={20} />
            </div>
          </div>
          <div className="admin-metric-value">{formatPrice(pnl?.netOperatingProfit ?? 0)}</div>
          <div className="admin-metric-footer">
            <span style={{ fontWeight: 700, color: (pnl?.netMarginPercent ?? 0) >= 0 ? '#16A34A' : '#DC2626' }}>
              {pnl?.netMarginPercent ?? 0}% Net Margin
            </span>
            <span>Realized EBITDA</span>
          </div>
        </div>
      </div>

      {/* P&L Statement Card */}
      <div className="admin-card" style={{ marginBottom: '2rem' }}>
        <div className="admin-card-header">
          <div>
            <h3 className="admin-card-title">
              <BarChart3 size={18} color="#0F172A" /> Consolidated Income Statement (P&L)
            </h3>
            <div className="admin-card-subtitle">
              Real accounting breakdown derived directly from purchase orders and logged expenses
            </div>
          </div>
        </div>

        <div className="admin-table-responsive">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Statement Line Item</th>
                <th>Accounting Description</th>
                <th style={{ textAlign: 'right' }}>Amount (INR ₹)</th>
                <th style={{ textAlign: 'right' }}>% of Net Sales</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ fontWeight: 700, color: '#0F172A' }}>Catalog MRP List Value (Reference)</td>
                <td style={{ color: '#64748B' }}>Pre-markdown original list price of active orders</td>
                <td style={{ textAlign: 'right', fontWeight: 600 }}>
                  {formatPrice(pnl?.catalogListValue ?? 0)}
                </td>
                <td style={{ textAlign: 'right', color: '#64748B' }}>{pctOfNet(pnl?.catalogListValue)}</td>
              </tr>
              <tr>
                <td style={{ color: '#D97706' }}>Less: Catalog Markdown Savings</td>
                <td style={{ color: '#64748B' }}>Markdown difference between MRP and selling price</td>
                <td style={{ textAlign: 'right', color: '#D97706', fontWeight: 600 }}>
                  -{formatPrice(pnl?.discounts ?? 0)}
                </td>
                <td style={{ textAlign: 'right', color: '#D97706' }}>-{pctOfNet(pnl?.discounts)}</td>
              </tr>
              <tr style={{ backgroundColor: '#F8FAFC' }}>
                <td style={{ fontWeight: 800, color: '#0F172A' }}>Net Billed Sales Realized</td>
                <td style={{ fontWeight: 600, color: '#0F172A' }}>Actual total customer order revenue (non-cancelled)</td>
                <td style={{ textAlign: 'right', fontWeight: 800, color: '#0F172A' }}>
                  {formatPrice(netSales)}
                </td>
                <td style={{ textAlign: 'right', fontWeight: 800, color: '#0F172A' }}>{netSales > 0 ? '100.0%' : '0.0%'}</td>
              </tr>
              <tr>
                <td style={{ color: '#DC2626' }}>Less: Cost of Goods Sold (COGS)</td>
                <td style={{ color: '#64748B' }}>Direct item sourcing cost recorded on order line items</td>
                <td style={{ textAlign: 'right', color: '#DC2626', fontWeight: 600 }}>
                  -{formatPrice(pnl?.cogs ?? 0)}
                </td>
                <td style={{ textAlign: 'right', color: '#64748B' }}>{pctOfNet(pnl?.cogs)}</td>
              </tr>
              <tr style={{ backgroundColor: '#F0FDF4' }}>
                <td style={{ fontWeight: 800, color: '#16A34A' }}>Gross Profit</td>
                <td style={{ fontWeight: 600, color: '#16A34A' }}>Realized margin before operating expenses</td>
                <td style={{ textAlign: 'right', fontWeight: 800, color: '#16A34A' }}>
                  {formatPrice(pnl?.grossProfit ?? 0)}
                </td>
                <td style={{ textAlign: 'right', fontWeight: 800, color: '#16A34A' }}>
                  {pnl?.grossMarginPercent ?? 0}%
                </td>
              </tr>
              <tr>
                <td style={{ color: '#DC2626' }}>Less: Operating Expenses (OpEx)</td>
                <td style={{ color: '#64748B' }}>Logged logistics, marketing, and packaging expenses</td>
                <td style={{ textAlign: 'right', color: '#DC2626', fontWeight: 600 }}>
                  -{formatPrice(pnl?.operatingExpenses ?? 0)}
                </td>
                <td style={{ textAlign: 'right', color: '#64748B' }}>{pctOfNet(pnl?.operatingExpenses)}</td>
              </tr>
              <tr style={{ backgroundColor: '#F8FAFC', borderTop: '2px solid #0F172A' }}>
                <td style={{ fontWeight: 800, color: '#0F172A', fontSize: '1rem' }}>
                  Net Operating Profit (EBITDA)
                </td>
                <td style={{ fontWeight: 700, color: '#0F172A' }}>
                  Net retainable commerce profit
                </td>
                <td style={{ textAlign: 'right', fontWeight: 900, color: (pnl?.netOperatingProfit ?? 0) >= 0 ? '#059669' : '#DC2626', fontSize: '1.1rem' }}>
                  {formatPrice(pnl?.netOperatingProfit ?? 0)}
                </td>
                <td style={{ textAlign: 'right', fontWeight: 900, color: (pnl?.netOperatingProfit ?? 0) >= 0 ? '#059669' : '#DC2626' }}>
                  {pnl?.netMarginPercent ?? 0}%
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}
