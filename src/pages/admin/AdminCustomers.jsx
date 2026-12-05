import React, { useState, useEffect } from 'react';
import AdminLayout from './AdminLayout';
import { useAuth } from '../../context/AuthContext';
import { getAdminCustomers } from '../../services/api';
import {
  Users,
  Search,
  RefreshCw,
  Mail,
  Phone,
  Calendar,
  ShoppingBag,
  ShieldCheck,
  Star,
  Eye,
  X,
} from 'lucide-react';

export default function AdminCustomers() {
  const { authToken } = useAuth();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState('ALL');

  // Customer Drawer
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const loadCustomers = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await getAdminCustomers({ size: 100 }, authToken);
      setCustomers(data?.content || []);
    } catch (err) {
      setError(err.message || 'Failed to load customers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
  }, [authToken]);

  const formatPrice = (val) => {
    if (val === undefined || val === null) return '₹0';
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  const filtered = customers.filter((c) => {
    const matchesSearch =
      c.fullName?.toLowerCase().includes(search.toLowerCase()) ||
      c.email?.toLowerCase().includes(search.toLowerCase()) ||
      c.phone?.includes(search);
    if (tierFilter === 'ALL') return matchesSearch;
    return matchesSearch && c.tier === tierFilter;
  });

  return (
    <AdminLayout title="Customer Directory & CRM" section="Fulfillment & CRM">
      <div className="admin-page-header">
        <div className="admin-page-header-text">
          <h2>Customer Intelligence & Lifetime Value (LTV)</h2>
          <p>Supervise buyer profiles, segmentation tiers, order frequency, and loyalty engagement.</p>
        </div>
        <div className="admin-page-header-actions">
          <button onClick={loadCustomers} className="admin-btn admin-btn-secondary admin-btn-sm">
            <RefreshCw size={14} className={loading ? 'admin-spin' : ''} />
            <span>Sync CRM</span>
          </button>
        </div>
      </div>

      {error && (
        <div style={{ padding: '1rem', backgroundColor: '#FEE2E2', color: '#DC2626', borderRadius: '8px', marginBottom: '1.5rem' }}>
          {error}
        </div>
      )}

      {/* CRM Table Container */}
      <div className="admin-table-container">
        {/* Tier Filter Tabs */}
        <div className="admin-tabs" style={{ padding: '0 1.5rem', margin: 0, backgroundColor: '#FFFFFF' }}>
          {['ALL', 'VIP', 'REPEAT', 'NEW', 'PROSPECT'].map((t) => (
            <button
              key={t}
              onClick={() => setTierFilter(t)}
              className={`admin-tab-btn ${tierFilter === t ? 'active' : ''}`}
            >
              {t === 'ALL' ? 'All Customers' : `${t} Tier`} (
              {t === 'ALL' ? customers.length : customers.filter((c) => c.tier === t).length})
            </button>
          ))}
        </div>

        {/* Toolbar */}
        <div className="admin-table-toolbar">
          <div className="admin-table-search">
            <Search size={16} color="#64748B" />
            <input
              type="text"
              placeholder="Search by name, email, or phone number..."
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
                <th>Customer Profile</th>
                <th>Contact Channels</th>
                <th>Joined Date</th>
                <th>Total Orders</th>
                <th>Lifetime Spend (LTV)</th>
                <th>Segment Tier</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '3rem 1rem', color: '#64748B' }}>
                    No customers found matching this filter.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => {
                  let tierCls = 'admin-badge-blue';
                  if (c.tier === 'VIP') tierCls = 'admin-badge-warning';
                  if (c.tier === 'REPEAT') tierCls = 'admin-badge-success';
                  if (c.tier === 'PROSPECT') tierCls = 'admin-badge-neutral';

                  return (
                    <tr key={c.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          <div className="admin-avatar">
                            {c.fullName ? c.fullName.charAt(0).toUpperCase() : 'C'}
                          </div>
                          <div>
                            <div style={{ fontWeight: 700, color: '#0F172A', fontSize: '0.88rem' }}>
                              {c.fullName || 'Anonymous Customer'}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                              ID: #{c.id} • Status: {c.status}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                          <div style={{ fontSize: '0.8rem', color: '#0F172A', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                            <Mail size={12} color="#64748B" /> {c.email}
                          </div>
                          {c.phone && (
                            <div style={{ fontSize: '0.75rem', color: '#64748B', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                              <Phone size={12} color="#64748B" /> {c.phone}
                            </div>
                          )}
                        </div>
                      </td>
                      <td style={{ fontSize: '0.8rem', color: '#64748B' }}>
                        {c.createdAt ? new Date(c.createdAt).toLocaleDateString() : 'Active Member'}
                      </td>
                      <td style={{ fontWeight: 700, color: '#0F172A' }}>
                        {c.orderCount} garment order(s)
                      </td>
                      <td style={{ fontWeight: 800, color: '#0F172A', fontSize: '0.95rem' }}>
                        {formatPrice(c.totalSpend)}
                      </td>
                      <td>
                        <span className={`admin-badge ${tierCls}`}>
                          {c.tier === 'VIP' && <Star size={10} style={{ marginRight: '2px' }} />}
                          {c.tier}
                        </span>
                      </td>
                      <td>
                        <button
                          onClick={() => {
                            setSelectedCustomer(c);
                            setDrawerOpen(true);
                          }}
                          className="admin-btn admin-btn-secondary admin-btn-sm"
                        >
                          <Eye size={14} /> Profile
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer Detail Drawer */}
      {drawerOpen && selectedCustomer && (
        <div className="admin-drawer-overlay" onClick={() => setDrawerOpen(false)}>
          <div className="admin-drawer-panel" onClick={(e) => e.stopPropagation()}>
            <div className="admin-drawer-header">
              <div>
                <span style={{ fontSize: '0.72rem', color: '#0F172A', fontWeight: 800, letterSpacing: '0.08em' }}>
                  CUSTOMER CRM PROFILE
                </span>
                <h3 className="admin-drawer-title">{selectedCustomer.fullName}</h3>
              </div>
              <button onClick={() => setDrawerOpen(false)} className="admin-btn admin-btn-ghost admin-btn-icon">
                <X size={18} />
              </button>
            </div>

            <div className="admin-drawer-body">
              <div
                style={{
                  padding: '1.25rem',
                  borderRadius: '12px',
                  backgroundColor: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '1rem',
                }}
              >
                <div
                  style={{
                    width: '52px',
                    height: '52px',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #090D16 0%, #1E293B 100%)',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    color: '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.3rem',
                    fontWeight: 800,
                  }}
                >
                  {selectedCustomer.fullName?.charAt(0) || 'C'}
                </div>
                <div>
                  <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#0F172A' }}>
                    {selectedCustomer.fullName}
                  </h4>
                  <p style={{ margin: '0.2rem 0', fontSize: '0.85rem', color: '#64748B' }}>
                    {selectedCustomer.email}
                  </p>
                  <span className="admin-badge admin-badge-blue">{selectedCustomer.tier} MEMBER</span>
                </div>
              </div>

              <div>
                <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0F172A', marginBottom: '0.75rem' }}>
                  Purchasing Performance Metrics
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div style={{ padding: '0.85rem', border: '1px solid #E2E8F0', borderRadius: '8px' }}>
                    <span style={{ fontSize: '0.75rem', color: '#64748B' }}>Total Completed Orders</span>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0F172A' }}>
                      {selectedCustomer.orderCount}
                    </div>
                  </div>
                  <div style={{ padding: '0.85rem', border: '1px solid #E2E8F0', borderRadius: '8px' }}>
                    <span style={{ fontSize: '0.75rem', color: '#64748B' }}>Lifetime Value (LTV)</span>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0F172A' }}>
                      {formatPrice(selectedCustomer.totalSpend)}
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0F172A', marginBottom: '0.75rem' }}>
                  Direct Customer Communications
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <a
                    href={`mailto:${selectedCustomer.email}`}
                    className="admin-btn admin-btn-secondary"
                    style={{ justifyContent: 'flex-start' }}
                  >
                    <Mail size={16} /> Send Concierge Email
                  </a>
                  {selectedCustomer.phone && (
                    <a
                      href={`tel:${selectedCustomer.phone}`}
                      className="admin-btn admin-btn-secondary"
                      style={{ justifyContent: 'flex-start' }}
                    >
                      <Phone size={16} /> Call Registered Phone
                    </a>
                  )}
                </div>
              </div>
            </div>

            <div className="admin-drawer-footer">
              <button onClick={() => setDrawerOpen(false)} className="admin-btn admin-btn-primary admin-btn-sm">
                Close Profile
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
