import React, { useState, useEffect } from 'react';
import AdminLayout from './AdminLayout';
import { useAuth } from '../../context/AuthContext';
import {
  API_BASE,
  getAdminInventorySummary,
  adjustAdminStock,
  getAdminStockMovements,
} from '../../services/api';
import {
  Boxes,
  AlertTriangle,
  RefreshCw,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  Search,
  Filter,
  CheckCircle,
  X,
  History,
} from 'lucide-react';

export default function AdminInventory() {
  const { authToken } = useAuth();
  const [summary, setSummary] = useState(null);
  const [products, setProducts] = useState([]);
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('ALL');
  const [search, setSearch] = useState('');

  // Stock Adjustment Modal
  const [adjustModalOpen, setAdjustModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [adjustQty, setAdjustQty] = useState(10);
  const [adjustReason, setAdjustReason] = useState('Restock shipment from atelier');
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      setError('');
      const [sumData, prodRes, movData] = await Promise.all([
        getAdminInventorySummary(authToken),
        fetch(`${API_BASE}/v1/admin/products?size=500`, {
          headers: { Authorization: `Bearer ${authToken}` },
        }).then((r) => r.json()),
        getAdminStockMovements(authToken),
      ]);

      setSummary(sumData);
      setProducts(prodRes?.data?.content || []);
      setMovements(movData || []);
    } catch (err) {
      setError(err.message || 'Failed to load inventory warehouse data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [authToken]);

  const handleOpenAdjust = (p) => {
    setSelectedProduct(p);
    setAdjustQty(10);
    setAdjustReason('Restock shipment from atelier');
    setAdjustModalOpen(true);
  };

  const handleAdjustSubmit = async (e) => {
    e.preventDefault();
    if (!selectedProduct) return;
    try {
      setSubmitting(true);
      await adjustAdminStock(
        {
          productId: selectedProduct.id,
          adjustment: parseInt(adjustQty, 10),
          reason: adjustReason,
        },
        authToken
      );
      setAdjustModalOpen(false);
      loadData();
    } catch (err) {
      alert('Failed to adjust stock: ' + err.message);
    } finally {
      setSubmitting(false);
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

  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name?.toLowerCase().includes(search.toLowerCase()) ||
      p.brand?.toLowerCase().includes(search.toLowerCase());
    if (tab === 'LOW') return matchesSearch && p.availableStock <= 5 && p.availableStock > 0;
    if (tab === 'OUT') return matchesSearch && p.availableStock === 0;
    return matchesSearch;
  });

  return (
    <AdminLayout title="Stock & Warehouse Control" section="Catalog & Stock">
      <div className="admin-page-header">
        <div className="admin-page-header-text">
          <h2>Warehouse Inventory & Stock Valuation</h2>
          <p>Real-time SKU count, stock valuation at cost vs retail, and audit-logged movements.</p>
        </div>
        <div className="admin-page-header-actions">
          <button onClick={loadData} className="admin-btn admin-btn-secondary admin-btn-sm">
            <RefreshCw size={14} className={loading ? 'admin-spin' : ''} />
            <span>Refresh Stock</span>
          </button>
        </div>
      </div>

      {error && (
        <div style={{ padding: '1rem', backgroundColor: '#FEE2E2', color: '#DC2626', borderRadius: '8px', marginBottom: '1.5rem' }}>
          {error}
        </div>
      )}

      {/* Warehouse Valuation Metrics */}
      <div className="admin-metrics-grid">
        <div className="admin-metric-card">
          <div className="admin-metric-header">
            <span className="admin-metric-title">Retail Valuation</span>
            <div className="admin-metric-icon-wrap green">
              <Boxes size={20} />
            </div>
          </div>
          <div className="admin-metric-value">
            {formatPrice(summary?.totalValuationRetail ?? 0)}
          </div>
          <div className="admin-metric-footer">
            <span>Potential sales realization</span>
          </div>
        </div>

        <div className="admin-metric-card">
          <div className="admin-metric-header">
            <span className="admin-metric-title">Cost Valuation (COGS)</span>
            <div className="admin-metric-icon-wrap">
              <Boxes size={20} />
            </div>
          </div>
          <div className="admin-metric-value">
            {formatPrice(summary?.totalValuationCost ?? 0)}
          </div>
          <div className="admin-metric-footer">
            <span>Capital committed to inventory</span>
          </div>
        </div>

        <div className="admin-metric-card">
          <div className="admin-metric-header">
            <span className="admin-metric-title">Total Units In Warehouse</span>
            <div className="admin-metric-icon-wrap">
              <Boxes size={20} />
            </div>
          </div>
          <div className="admin-metric-value">{(summary?.totalUnits ?? 0).toLocaleString()}</div>
          <div className="admin-metric-footer">
            <span>Across {summary?.totalSkus ?? 0} active SKUs</span>
          </div>
        </div>

        <div className="admin-metric-card">
          <div className="admin-metric-header">
            <span className="admin-metric-title">Low Stock SKUs (&le; 5)</span>
            <div className="admin-metric-icon-wrap amber">
              <AlertTriangle size={20} />
            </div>
          </div>
          <div className="admin-metric-value">{summary?.lowStockCount ?? 0}</div>
          <div className="admin-metric-footer">
            <span>{summary?.outOfStockCount ?? 0} Out of Stock</span>
          </div>
        </div>
      </div>

      {/* Tabs & SKU Table */}
      <div className="admin-table-container">
        <div className="admin-table-toolbar">
          <div className="admin-tabs" style={{ margin: 0, border: 'none' }}>
            <button
              onClick={() => setTab('ALL')}
              className={`admin-tab-btn ${tab === 'ALL' ? 'active' : ''}`}
            >
              All SKUs ({products.length})
            </button>
            <button
              onClick={() => setTab('LOW')}
              className={`admin-tab-btn ${tab === 'LOW' ? 'active' : ''}`}
            >
              Low Stock Warnings ({products.filter((p) => p.availableStock <= 5 && p.availableStock > 0).length})
            </button>
            <button
              onClick={() => setTab('OUT')}
              className={`admin-tab-btn ${tab === 'OUT' ? 'active' : ''}`}
            >
              Out of Stock ({products.filter((p) => p.availableStock === 0).length})
            </button>
          </div>

          <div className="admin-table-search">
            <Search size={16} color="#64748B" />
            <input
              type="text"
              placeholder="Search SKU by garment name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="admin-input"
              style={{ height: '36px' }}
            />
          </div>
        </div>

        <div className="admin-table-responsive">
          <table className="admin-table">
            <thead>
              <tr>
                <th>SKU Identifier</th>
                <th>Garment Name</th>
                <th>Category</th>
                <th>Unit Cost Price</th>
                <th>Unit Retail Price</th>
                <th>Units on Hand</th>
                <th>Total Line Value</th>
                <th>Stock Status</th>
                <th>Warehouse Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan="9" style={{ textAlign: 'center', padding: '3rem 1rem', color: '#64748B' }}>
                    No SKUs found matching this filter.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  let stockCls = 'admin-badge-success';
                  if (p.availableStock <= 5 && p.availableStock > 0) stockCls = 'admin-badge-warning';
                  if (p.availableStock === 0) stockCls = 'admin-badge-danger';

                  const lineVal = (p.sellingPrice || 0) * (p.availableStock || 0);

                  return (
                    <tr key={p.id}>
                      <td style={{ fontWeight: 700, color: '#0F172A' }}>VAS-00{p.id}</td>
                      <td style={{ fontWeight: 600 }}>{p.name}</td>
                      <td>
                        <span className="admin-badge admin-badge-neutral">{p.category}</span>
                      </td>
                      <td>{formatPrice(p.costPrice || p.sellingPrice * 0.55)}</td>
                      <td style={{ fontWeight: 700 }}>{formatPrice(p.sellingPrice)}</td>
                      <td>
                        <span style={{ fontSize: '1rem', fontWeight: 800, color: '#0F172A' }}>
                          {p.availableStock}
                        </span>
                      </td>
                      <td style={{ fontWeight: 700, color: '#0F172A' }}>{formatPrice(lineVal)}</td>
                      <td>
                        <span className={`admin-badge ${stockCls}`}>
                          {p.availableStock > 5
                            ? 'HEALTHY'
                            : p.availableStock > 0
                            ? 'LOW STOCK'
                            : 'OUT OF STOCK'}
                        </span>
                      </td>
                      <td>
                        <button
                          onClick={() => handleOpenAdjust(p)}
                          className="admin-btn admin-btn-primary admin-btn-sm"
                        >
                          Adjust Units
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

      {/* Movement Audit Trail Table */}
      <div className="admin-table-container">
        <div className="admin-table-toolbar">
          <div>
            <h3 className="admin-table-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <History size={18} color="#0F172A" /> Warehouse Stock Movement Audit Log
            </h3>
            <span style={{ fontSize: '0.78rem', color: '#64748B' }}>
              Historical traceability of adjustments, deliveries, and inventory write-offs
            </span>
          </div>
        </div>

        <div className="admin-table-responsive">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Garment</th>
                <th>Action Type</th>
                <th>Adjustment Quantity</th>
                <th>New Inventory Balance</th>
                <th>Audit Reason / Invoice Ref</th>
              </tr>
            </thead>
            <tbody>
              {movements.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '2rem', color: '#64748B' }}>
                    No recorded movements yet.
                  </td>
                </tr>
              ) : (
                movements.slice(0, 8).map((m, idx) => (
                  <tr key={idx}>
                    <td style={{ fontSize: '0.78rem', color: '#64748B' }}>
                      {m.timestamp ? new Date(m.timestamp).toLocaleString() : 'Just now'}
                    </td>
                    <td style={{ fontWeight: 600 }}>{m.productName || `Product #${m.productId}`}</td>
                    <td>
                      <span
                        className={`admin-badge ${
                          m.action === 'RESTOCK'
                            ? 'admin-badge-success'
                            : m.action === 'WRITE_OFF'
                            ? 'admin-badge-danger'
                            : 'admin-badge-blue'
                        }`}
                      >
                        {m.action}
                      </span>
                    </td>
                    <td
                      style={{
                        fontWeight: 700,
                        color: m.quantityChanged > 0 ? '#16A34A' : '#DC2626',
                      }}
                    >
                      {m.quantityChanged > 0 ? `+${m.quantityChanged}` : m.quantityChanged}
                    </td>
                    <td style={{ fontWeight: 800 }}>{m.newStock}</td>
                    <td style={{ color: '#0F172A' }}>{m.reason || 'Inventory balance adjustment'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Stock Adjustment Modal */}
      {adjustModalOpen && selectedProduct && (
        <div className="admin-modal-overlay" onClick={() => setAdjustModalOpen(false)}>
          <div className="admin-modal-card" style={{ maxWidth: '480px' }} onClick={(e) => e.stopPropagation()}>
            <div className="admin-drawer-header">
              <h3 className="admin-drawer-title">Adjust Inventory Units</h3>
              <button onClick={() => setAdjustModalOpen(false)} className="admin-btn admin-btn-ghost admin-btn-icon">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAdjustSubmit}>
              <div className="admin-drawer-body">
                <div>
                  <h4 style={{ margin: '0 0 0.25rem 0', fontSize: '1rem', color: '#0F172A' }}>
                    {selectedProduct.name}
                  </h4>
                  <span style={{ fontSize: '0.8rem', color: '#64748B' }}>
                    Current Available Stock: <strong>{selectedProduct.availableStock} units</strong>
                  </span>
                </div>

                <div className="admin-form-group">
                  <label className="admin-label">
                    Quantity to Add or Deduct <span className="required">*</span>
                  </label>
                  <input
                    type="number"
                    className="admin-input"
                    value={adjustQty}
                    onChange={(e) => setAdjustQty(e.target.value)}
                    placeholder="e.g. 20 (or -5 for write-off)"
                    required
                  />
                  <span style={{ fontSize: '0.75rem', color: '#64748B' }}>
                    Positive number to restock, negative number to write off.
                  </span>
                </div>

                <div className="admin-form-group">
                  <label className="admin-label">
                    Audit Reason <span className="required">*</span>
                  </label>
                  <select
                    className="admin-select"
                    value={adjustReason}
                    onChange={(e) => setAdjustReason(e.target.value)}
                    required
                  >
                    <option value="Restock shipment from atelier">Restock shipment from atelier</option>
                    <option value="Physical inventory count reconciliation">Physical inventory count reconciliation</option>
                    <option value="Damaged garments write-off">Damaged garments write-off</option>
                    <option value="Customer return restocked">Customer return restocked</option>
                    <option value="VIP stylist loan reservation">VIP stylist loan reservation</option>
                  </select>
                </div>
              </div>

              <div className="admin-drawer-footer">
                <button
                  type="button"
                  onClick={() => setAdjustModalOpen(false)}
                  className="admin-btn admin-btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="admin-btn admin-btn-primary"
                >
                  {submitting ? 'Updating...' : 'Commit Adjustment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
