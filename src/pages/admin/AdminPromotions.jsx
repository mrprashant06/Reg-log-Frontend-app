import React, { useState, useEffect } from 'react';
import AdminLayout from './AdminLayout';
import { useAuth } from '../../context/AuthContext';
import {
  getAdminPromotions,
  createAdminPromotion,
  toggleAdminPromotion,
  deleteAdminPromotion,
} from '../../services/api';
import {
  Tag,
  Plus,
  RefreshCw,
  Trash2,
  Calendar,
  Percent,
  CheckCircle2,
  X,
  Copy,
} from 'lucide-react';

export default function AdminPromotions() {
  const { authToken } = useAuth();
  const [promotions, setPromotions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    code: '',
    discountType: 'PERCENT',
    discountValue: 10,
    minOrder: 2999,
    expiresAt: '2026-12-31',
  });

  const loadPromotions = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await getAdminPromotions(authToken);
      setPromotions(data || []);
    } catch (err) {
      setError(err.message || 'Failed to load promotions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPromotions();
  }, [authToken]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.code) return;
    try {
      setSubmitting(true);
      await createAdminPromotion(form, authToken);
      setModalOpen(false);
      loadPromotions();
    } catch (err) {
      alert('Failed to create promotion: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggle = async (id) => {
    try {
      await toggleAdminPromotion(id, authToken);
      loadPromotions();
    } catch (err) {
      alert('Failed to toggle promotion: ' + err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this promotion coupon?')) return;
    try {
      await deleteAdminPromotion(id, authToken);
      loadPromotions();
    } catch (err) {
      alert('Failed to delete promotion: ' + err.message);
    }
  };

  return (
    <AdminLayout title="Promotions & Coupons" section="Enterprise Management">
      <div className="admin-page-header">
        <div className="admin-page-header-text">
          <h2>Voucher Codes & Customer Incentives</h2>
          <p>Create percentage discounts, flat atelier rebates, and minimum order basket rules.</p>
        </div>
        <div className="admin-page-header-actions">
          <button onClick={loadPromotions} className="admin-btn admin-btn-secondary admin-btn-sm">
            <RefreshCw size={14} className={loading ? 'admin-spin' : ''} />
            <span>Refresh</span>
          </button>
          <button onClick={() => setModalOpen(true)} className="admin-btn admin-btn-primary admin-btn-sm">
            <Plus size={14} />
            <span>Create Coupon Code</span>
          </button>
        </div>
      </div>

      {error && (
        <div style={{ padding: '1rem', backgroundColor: '#FEE2E2', color: '#DC2626', borderRadius: '8px', marginBottom: '1.5rem' }}>
          {error}
        </div>
      )}

      {/* Coupons Table */}
      <div className="admin-table-container">
        <div className="admin-table-toolbar">
          <div>
            <h3 className="admin-table-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Tag size={18} color="#0F172A" /> Active Promotional Coupons
            </h3>
            <span style={{ fontSize: '0.78rem', color: '#64748B' }}>
              Coupons can be applied at checkout by retail customers
            </span>
          </div>
        </div>

        <div className="admin-table-responsive">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Coupon Code</th>
                <th>Discount Value</th>
                <th>Minimum Order Spend</th>
                <th>Times Redeemed</th>
                <th>Expiry Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {promotions.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '3rem 1rem', color: '#64748B' }}>
                    No promotion codes created yet.
                  </td>
                </tr>
              ) : (
                promotions.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <span
                        style={{
                          fontFamily: 'monospace',
                          fontSize: '0.95rem',
                          fontWeight: 800,
                          backgroundColor: '#EFF6FF',
                          color: '#1E40AF',
                          padding: '0.25rem 0.65rem',
                          borderRadius: '6px',
                          border: '1px dashed #BFDBFE',
                        }}
                      >
                        {p.code}
                      </span>
                    </td>
                    <td style={{ fontWeight: 700, color: '#16A34A', fontSize: '0.95rem' }}>
                      {p.discountType === 'PERCENT' ? `${p.discountValue}% OFF` : `₹${p.discountValue} FLAT OFF`}
                    </td>
                    <td>₹{p.minOrder}</td>
                    <td style={{ fontWeight: 600 }}>{p.usageCount || 0} times</td>
                    <td style={{ color: '#64748B', fontSize: '0.8rem' }}>{p.expiresAt || 'Never'}</td>
                    <td>
                      <button
                        onClick={() => handleToggle(p.id)}
                        className={`admin-badge ${p.isActive ? 'admin-badge-success' : 'admin-badge-neutral'}`}
                        style={{ cursor: 'pointer', border: 'none' }}
                      >
                        {p.isActive ? 'ACTIVE' : 'PAUSED'}
                      </button>
                    </td>
                    <td>
                      <button
                        onClick={() => handleDelete(p.id)}
                        className="admin-btn admin-btn-ghost admin-btn-icon"
                        style={{ color: '#DC2626' }}
                        title="Remove coupon"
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
              <h3 className="admin-drawer-title">Create Promotional Coupon</h3>
              <button onClick={() => setModalOpen(false)} className="admin-btn admin-btn-ghost admin-btn-icon">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="admin-drawer-body">
                <div className="admin-form-group">
                  <label className="admin-label">
                    Coupon Code (Uppercase) <span className="required">*</span>
                  </label>
                  <input
                    type="text"
                    className="admin-input"
                    placeholder="e.g. VASTRA15"
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                    required
                  />
                </div>

                <div className="admin-form-row">
                  <div className="admin-form-group">
                    <label className="admin-label">Discount Type</label>
                    <select
                      className="admin-select"
                      value={form.discountType}
                      onChange={(e) => setForm({ ...form, discountType: e.target.value })}
                    >
                      <option value="PERCENT">Percentage (%) Off</option>
                      <option value="FLAT">Flat Amount (₹) Off</option>
                    </select>
                  </div>

                  <div className="admin-form-group">
                    <label className="admin-label">Discount Value</label>
                    <input
                      type="number"
                      className="admin-input"
                      value={form.discountValue}
                      onChange={(e) => setForm({ ...form, discountValue: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="admin-form-row">
                  <div className="admin-form-group">
                    <label className="admin-label">Minimum Order Basket (₹)</label>
                    <input
                      type="number"
                      className="admin-input"
                      value={form.minOrder}
                      onChange={(e) => setForm({ ...form, minOrder: e.target.value })}
                      required
                    />
                  </div>

                  <div className="admin-form-group">
                    <label className="admin-label">Expiration Date</label>
                    <input
                      type="date"
                      className="admin-input"
                      value={form.expiresAt}
                      onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
                    />
                  </div>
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
                  {submitting ? 'Creating...' : 'Issue Coupon'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
