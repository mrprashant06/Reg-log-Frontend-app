import React, { useState, useEffect } from 'react';
import AdminLayout from './AdminLayout';
import { useAuth } from '../../context/AuthContext';
import { getAdminMonthlyReports } from '../../services/api';
import {
  FileText,
  Download,
  Printer,
  RefreshCw,
  TrendingUp,
  DollarSign,
  Calendar,
} from 'lucide-react';

export default function AdminReports() {
  const { authToken } = useAuth();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReports = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await getAdminMonthlyReports(authToken);
      setReports(data || []);
    } catch (err) {
      setError(err.message || 'Failed to load business intelligence reports');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, [authToken]);

  const formatPrice = (val) => {
    if (val === undefined || val === null) return '₹0';
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  const handleExportCSV = () => {
    if (!reports.length) return;
    const headers = [
      'Month',
      'Gross Revenue (INR)',
      'COGS (INR)',
      'Gross Profit (INR)',
      'Operating Expenses (INR)',
      'Net Profit (INR)',
      'Net Margin %',
      'Order Count',
      'AOV (INR)',
    ];
    const rows = reports.map((r) => [
      r.month,
      r.grossRevenue,
      r.cogs,
      r.grossProfit,
      r.operatingExpenses,
      r.netProfit,
      r.netMarginPercent + '%',
      r.orderCount,
      r.aov,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers, ...rows].map((e) => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `VASTRA_Annual_BI_Report_2026.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const totalYearRevenue = reports.reduce((acc, curr) => acc + (Number(curr.grossRevenue) || 0), 0);
  const totalYearProfit = reports.reduce((acc, curr) => acc + (Number(curr.netProfit) || 0), 0);
  const avgMarginPct = totalYearRevenue > 0 ? ((totalYearProfit / totalYearRevenue) * 100).toFixed(1) : '0.0';

  return (
    <AdminLayout title="BI Reports & Annual Statements" section="Enterprise Management">
      <div className="admin-page-header">
        <div className="admin-page-header-text">
          <h2>Monthly Consolidated Commerce Statements</h2>
          <p>Real database performance, COGS ratios, logged operating expenses, and realized EBITDA margins.</p>
        </div>
        <div className="admin-page-header-actions">
          <button onClick={loadReports} className="admin-btn admin-btn-secondary admin-btn-sm">
            <RefreshCw size={14} className={loading ? 'admin-spin' : ''} />
            <span>Refresh</span>
          </button>
          <button onClick={() => window.print()} className="admin-btn admin-btn-secondary admin-btn-sm">
            <Printer size={14} />
            <span>Print Report</span>
          </button>
          <button onClick={handleExportCSV} className="admin-btn admin-btn-primary admin-btn-sm">
            <Download size={14} />
            <span>Export to CSV</span>
          </button>
        </div>
      </div>

      {error && (
        <div style={{ padding: '1rem', backgroundColor: '#FEE2E2', color: '#DC2626', borderRadius: '8px', marginBottom: '1.5rem' }}>
          {error}
        </div>
      )}

      {/* Annual Summary Metrics */}
      <div className="admin-metrics-grid">
        <div className="admin-metric-card">
          <div className="admin-metric-header">
            <span className="admin-metric-title">Consolidated Realized Billing</span>
            <div className="admin-metric-icon-wrap">
              <DollarSign size={20} />
            </div>
          </div>
          <div className="admin-metric-value">{formatPrice(totalYearRevenue)}</div>
          <div className="admin-metric-footer">
            <span>Across {reports.length} active month(s) in DB</span>
          </div>
        </div>

        <div className="admin-metric-card">
          <div className="admin-metric-header">
            <span className="admin-metric-title">Consolidated Net Profit</span>
            <div className="admin-metric-icon-wrap green">
              <TrendingUp size={20} />
            </div>
          </div>
          <div className="admin-metric-value">{formatPrice(totalYearProfit)}</div>
          <div className="admin-metric-footer">
            <span style={{ fontWeight: 700, color: '#16A34A' }}>{avgMarginPct}% Weighted Net Margin</span>
          </div>
        </div>
      </div>

      {/* 12-Month Report Table */}
      <div className="admin-table-container">
        <div className="admin-table-toolbar">
          <div>
            <h3 className="admin-table-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <FileText size={18} color="#0F172A" /> 2026 Monthly Operating Ledger
            </h3>
            <span style={{ fontSize: '0.78rem', color: '#64748B' }}>
              Full financial reconciliation for executive presentation and investor audits
            </span>
          </div>
        </div>

        <div className="admin-table-responsive">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Billing Month</th>
                <th style={{ textAlign: 'right' }}>Gross Revenue</th>
                <th style={{ textAlign: 'right' }}>COGS (Cost)</th>
                <th style={{ textAlign: 'right' }}>Gross Profit</th>
                <th style={{ textAlign: 'right' }}>Operating Expenses</th>
                <th style={{ textAlign: 'right' }}>Net Profit (EBITDA)</th>
                <th style={{ textAlign: 'right' }}>Net Margin %</th>
                <th style={{ textAlign: 'center' }}>Total Orders</th>
                <th style={{ textAlign: 'right' }}>AOV (₹)</th>
              </tr>
            </thead>
            <tbody>
              {reports.length === 0 ? (
                <tr>
                  <td colSpan="9" style={{ textAlign: 'center', padding: '2.5rem 1rem', color: '#64748B' }}>
                    No non-cancelled order or expense ledger entries found in database yet.
                  </td>
                </tr>
              ) : (
                reports.map((r, idx) => (
                <tr key={idx}>
                  <td style={{ fontWeight: 700, color: '#0F172A' }}>{r.month}</td>
                  <td style={{ textAlign: 'right', fontWeight: 700, color: '#0F172A' }}>
                    {formatPrice(r.grossRevenue)}
                  </td>
                  <td style={{ textAlign: 'right', color: '#64748B' }}>
                    {formatPrice(r.cogs)}
                  </td>
                  <td style={{ textAlign: 'right', fontWeight: 600, color: '#16A34A' }}>
                    {formatPrice(r.grossProfit)}
                  </td>
                  <td style={{ textAlign: 'right', color: '#DC2626' }}>
                    -{formatPrice(r.operatingExpenses)}
                  </td>
                  <td style={{ textAlign: 'right', fontWeight: 800, color: '#1E40AF' }}>
                    {formatPrice(r.netProfit)}
                  </td>
                  <td style={{ textAlign: 'right', fontWeight: 700, color: '#16A34A' }}>
                    {r.netMarginPercent}%
                  </td>
                  <td style={{ textAlign: 'center', fontWeight: 600 }}>{r.orderCount}</td>
                  <td style={{ textAlign: 'right', color: '#64748B' }}>
                    {formatPrice(r.aov)}
                  </td>
                </tr>
              ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}
