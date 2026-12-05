import React, { useState, useEffect } from 'react';
import AdminLayout from './AdminLayout';
import { useAuth } from '../../context/AuthContext';
import {
  getAdminExpenses,
  addAdminExpense,
  deleteAdminExpense,
} from '../../services/api';
import {
  Receipt,
  Plus,
  RefreshCw,
  Trash2,
  DollarSign,
  Calendar,
  X,
  Truck,
  Megaphone,
  Box,
} from 'lucide-react';

export default function AdminExpenses() {
  const { authToken } = useAuth();
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    title: '',
    category: 'LOGISTICS',
    amount: '',
    date: new Date().toISOString().split('T')[0],
    notes: '',
  });

  const loadExpenses = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await getAdminExpenses(authToken);
      setExpenses(data || []);
    } catch (err) {
      setError(err.message || 'Failed to load expenses');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExpenses();
  }, [authToken]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title || !form.amount) return;
    try {
      setSubmitting(true);
      await addAdminExpense(
        {
          title: form.title,
          category: form.category,
          amount: parseFloat(form.amount),
          date: form.date,
          notes: form.notes,
        },
        authToken
      );
      setModalOpen(false);
      loadExpenses();
    } catch (err) {
      alert('Failed to log expense: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this expense line item?')) return;
    try {
      await deleteAdminExpense(id, authToken);
      loadExpenses();
    } catch (err) {
      alert('Failed to delete expense: ' + err.message);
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

  const totalOpEx = expenses.reduce((acc, curr) => acc + (parseFloat(curr.amount) || 0), 0);
  const logisticsTotal = expenses
    .filter((e) => e.category === 'LOGISTICS')
    .reduce((acc, curr) => acc + (parseFloat(curr.amount) || 0), 0);
  const marketingTotal = expenses
    .filter((e) => e.category === 'MARKETING')
    .reduce((acc, curr) => acc + (parseFloat(curr.amount) || 0), 0);

  return (
    <AdminLayout title="Operating Expenses (OpEx)" section="Enterprise Management">
      <div className="admin-page-header">
        <div className="admin-page-header-text">
          <h2>Operational Expenditure & Cost Center Tracking</h2>
          <p>Record logistics courier contracts, digital media marketing, luxury packaging, and overhead.</p>
        </div>
        <div className="admin-page-header-actions">
          <button onClick={loadExpenses} className="admin-btn admin-btn-secondary admin-btn-sm">
            <RefreshCw size={14} className={loading ? 'admin-spin' : ''} />
            <span>Refresh</span>
          </button>
          <button onClick={() => setModalOpen(true)} className="admin-btn admin-btn-primary admin-btn-sm">
            <Plus size={14} />
            <span>Log Operating Expense</span>
          </button>
        </div>
      </div>

      {error && (
        <div style={{ padding: '1rem', backgroundColor: '#FEE2E2', color: '#DC2626', borderRadius: '8px', marginBottom: '1.5rem' }}>
          {error}
        </div>
      )}

      {/* Expense Summary Grid */}
      <div className="admin-metrics-grid">
        <div className="admin-metric-card">
          <div className="admin-metric-header">
            <span className="admin-metric-title">Total Tracked OpEx</span>
            <div className="admin-metric-icon-wrap red">
              <Receipt size={20} />
            </div>
          </div>
          <div className="admin-metric-value">{formatPrice(totalOpEx)}</div>
          <div className="admin-metric-footer">
            <span>Deducted from Gross Profit</span>
          </div>
        </div>

        <div className="admin-metric-card">
          <div className="admin-metric-header">
            <span className="admin-metric-title">Logistics & Express Freight</span>
            <div className="admin-metric-icon-wrap">
              <Truck size={20} />
            </div>
          </div>
          <div className="admin-metric-value">{formatPrice(logisticsTotal)}</div>
          <div className="admin-metric-footer">
            <span>Pan-India dispatches</span>
          </div>
        </div>

        <div className="admin-metric-card">
          <div className="admin-metric-header">
            <span className="admin-metric-title">Advertising & Editorial Ads</span>
            <div className="admin-metric-icon-wrap amber">
              <Megaphone size={20} />
            </div>
          </div>
          <div className="admin-metric-value">{formatPrice(marketingTotal)}</div>
          <div className="admin-metric-footer">
            <span>Customer acquisition</span>
          </div>
        </div>
      </div>

      {/* Expenses Table */}
      <div className="admin-table-container">
        <div className="admin-table-toolbar">
          <div>
            <h3 className="admin-table-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Receipt size={18} color="#0F172A" /> Operating Expense Ledger
            </h3>
            <span style={{ fontSize: '0.78rem', color: '#64748B' }}>
              Audited line items factored into monthly profit statements
            </span>
          </div>
        </div>

        <div className="admin-table-responsive">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Category</th>
                <th>Expense Description</th>
                <th>Notes / Invoice Reference</th>
                <th style={{ textAlign: 'right' }}>Amount (₹)</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {expenses.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '3rem 1rem', color: '#64748B' }}>
                    No operating expenses recorded yet.
                  </td>
                </tr>
              ) : (
                expenses.map((e) => (
                  <tr key={e.id}>
                    <td style={{ color: '#64748B', fontSize: '0.8rem' }}>{e.date}</td>
                    <td>
                      <span className="admin-badge admin-badge-neutral">{e.category}</span>
                    </td>
                    <td style={{ fontWeight: 700, color: '#0F172A' }}>{e.title}</td>
                    <td style={{ color: '#64748B', fontSize: '0.85rem' }}>{e.notes || '—'}</td>
                    <td style={{ textAlign: 'right', fontWeight: 800, color: '#DC2626' }}>
                      -{formatPrice(e.amount)}
                    </td>
                    <td>
                      <button
                        onClick={() => handleDelete(e.id)}
                        className="admin-btn admin-btn-ghost admin-btn-icon"
                        style={{ color: '#DC2626' }}
                        title="Delete expense"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {modalOpen && (
        <div className="admin-modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="admin-modal-card" style={{ maxWidth: '480px' }} onClick={(e) => e.stopPropagation()}>
            <div className="admin-drawer-header">
              <h3 className="admin-drawer-title">Log Operating Expense</h3>
              <button onClick={() => setModalOpen(false)} className="admin-btn admin-btn-ghost admin-btn-icon">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="admin-drawer-body">
                <div className="admin-form-group">
                  <label className="admin-label">
                    Expense Title <span className="required">*</span>
                  </label>
                  <input
                    type="text"
                    className="admin-input"
                    placeholder="e.g. Courier Shipping Freight (November)"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    required
                  />
                </div>

                <div className="admin-form-row">
                  <div className="admin-form-group">
                    <label className="admin-label">Category</label>
                    <select
                      className="admin-select"
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                    >
                      <option value="LOGISTICS">LOGISTICS</option>
                      <option value="MARKETING">MARKETING</option>
                      <option value="PACKAGING">PACKAGING</option>
                      <option value="FACILITY">FACILITY / RENT</option>
                      <option value="OPERATIONS">OPERATIONS</option>
                    </select>
                  </div>

                  <div className="admin-form-group">
                    <label className="admin-label">
                      Amount (₹) <span className="required">*</span>
                    </label>
                    <input
                      type="number"
                      className="admin-input"
                      placeholder="e.g. 18500"
                      value={form.amount}
                      onChange={(e) => setForm({ ...form, amount: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="admin-form-group">
                  <label className="admin-label">Date</label>
                  <input
                    type="date"
                    className="admin-input"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                  />
                </div>

                <div className="admin-form-group">
                  <label className="admin-label">Notes & Vendor Details</label>
                  <textarea
                    rows={3}
                    className="admin-textarea"
                    placeholder="Invoice #, vendor name, or contract details..."
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  />
                </div>
              </div>

              <div className="admin-drawer-footer">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="admin-btn admin-btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="admin-btn admin-btn-primary"
                >
                  {submitting ? 'Recording...' : 'Record Expense'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
