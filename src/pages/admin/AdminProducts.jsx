import React, { useState, useEffect } from 'react';
import AdminLayout from './AdminLayout';
import { useAuth } from '../../context/AuthContext';
import {
  API_BASE,
  createAdminProduct,
  updateAdminProduct,
  deleteAdminProduct,
  toggleAdminProductStatus,
  updateAdminStock,
} from '../../services/api';
import {
  Package,
  Search,
  Plus,
  RefreshCw,
  Edit2,
  Trash2,
  Eye,
  CheckCircle,
  X,
  AlertCircle,
  Filter,
  Layers,
  Image as ImageIcon,
  Star,
  ArrowUp,
  ArrowDown,
  AlertTriangle,
} from 'lucide-react';

export default function AdminProducts() {
  const { authToken } = useAuth();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [genderFilter, setGenderFilter] = useState('ALL');

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [imageWarning, setImageWarning] = useState('');

  // Form State
  const [form, setForm] = useState({
    name: '',
    brand: 'VASTRA',
    categoryId: 1,
    gender: 'UNISEX',
    sellingPrice: '',
    originalPrice: '',
    costPrice: '',
    availableStock: 25,
    description: '',
    isFeatured: false,
    images: [],
  });

  const fetchProducts = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await fetch(`${API_BASE}/v1/admin/products?size=500`, {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to load catalog');
      setProducts(data.data?.content || []);
    } catch (err) {
      setError(err.message || 'Error retrieving products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [authToken]);

  const openAddModal = () => {
    setEditingProduct(null);
    setForm({
      name: '',
      brand: 'VASTRA',
      categoryId: 1,
      gender: 'UNISEX',
      sellingPrice: '5990',
      originalPrice: '7990',
      costPrice: '2690',
      availableStock: 30,
      description: 'Hand-tailored contemporary garment from VASTRA Atelier with refined seams and breathable weave.',
      isFeatured: false,
      images: [],
    });
    setNewImageUrl('');
    setImageWarning('');
    setModalOpen(true);
  };

  const openEditModal = (p) => {
    setEditingProduct(p);
    const existingImages = p.images?.length > 0
      ? p.images.map((img) => (typeof img === 'string' ? img : img.imageUrl || img))
      : p.imageUrl ? [p.imageUrl] : [];

    setForm({
      name: p.name || '',
      brand: p.brand || 'VASTRA',
      categoryId: p.categoryId || (p.category?.id || 1),
      gender: p.gender || 'UNISEX',
      sellingPrice: p.sellingPrice || '',
      originalPrice: p.originalPrice || p.sellingPrice || '',
      costPrice: p.costPrice || '',
      availableStock: p.availableStock || 0,
      description: p.description || '',
      isFeatured: p.isFeatured || false,
      images: existingImages.filter(Boolean),
    });
    setNewImageUrl('');
    setImageWarning('');
    setModalOpen(true);
  };

  const checkDuplicatePrimary = (url) => {
    if (!url || !url.trim()) return null;
    const trimmed = url.trim();
    return products.find((p) => {
      if (editingProduct && p.id === editingProduct.id) return false;
      const primary = p.images?.[0] || p.imageUrl;
      const primaryUrl = typeof primary === 'string' ? primary : primary?.imageUrl;
      return primaryUrl && primaryUrl.trim() === trimmed;
    });
  };

  const handleSetPrimary = (index) => {
    if (index === 0) return;
    const selected = form.images[index];
    const remaining = form.images.filter((_, i) => i !== index);
    setForm({ ...form, images: [selected, ...remaining] });
  };

  const handleMoveImage = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= form.images.length) return;
    const updated = [...form.images];
    const temp = updated[index];
    updated[index] = updated[target];
    updated[target] = temp;
    setForm({ ...form, images: updated });
  };

  const handleDeleteImage = (index) => {
    const updated = form.images.filter((_, i) => i !== index);
    setForm({ ...form, images: updated });
  };

  const handleAddImage = () => {
    if (!newImageUrl.trim()) return;
    const trimmed = newImageUrl.trim();
    if (form.images.includes(trimmed)) {
      setImageWarning('This image is already included in this product gallery.');
      return;
    }
    const conflict = checkDuplicatePrimary(trimmed);
    if (conflict) {
      setImageWarning(`Warning: This image is already used as primary cover for "${conflict.name}" (SKU: VAS-00${conflict.id}). Using it here may cause duplicate covers.`);
    } else {
      setImageWarning('');
    }
    setForm({ ...form, images: [...form.images, trimmed] });
    setNewImageUrl('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.sellingPrice) {
      alert('Please fill in required fields: Garment Name and Selling Price.');
      return;
    }
    try {
      setSubmitting(true);
      const payload = {
        name: form.name,
        brand: form.brand || 'VASTRA',
        description: form.description,
        sellingPrice: parseFloat(form.sellingPrice),
        originalPrice: parseFloat(form.originalPrice || form.sellingPrice),
        costPrice: parseFloat(form.costPrice || form.sellingPrice * 0.55),
        availableStock: parseInt(form.availableStock, 10),
        gender: form.gender,
        isFeatured: form.isFeatured,
        images: form.images.filter((img) => img.trim() !== ''),
      };

      if (editingProduct) {
        await updateAdminProduct(editingProduct.id, payload, authToken);
      } else {
        await createAdminProduct(payload, authToken);
      }
      setModalOpen(false);
      fetchProducts();
    } catch (err) {
      alert('Failed to save product: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteAdminProduct(id, authToken);
      setDeleteConfirmId(null);
      fetchProducts();
    } catch (err) {
      alert('Failed to delete garment: ' + err.message);
    }
  };

  const handleToggleStatus = async (id) => {
    try {
      await toggleAdminProductStatus(id, authToken);
      fetchProducts();
    } catch (err) {
      alert('Failed to toggle status: ' + err.message);
    }
  };

  const handleUpdateStock = async (id, newStock) => {
    if (newStock < 0) return;
    try {
      await updateAdminStock(id, newStock, authToken);
      setProducts((prev) =>
        prev.map((p) =>
          p.id === id
            ? {
                ...p,
                availableStock: newStock,
                status: newStock > 10 ? 'IN_STOCK' : newStock > 0 ? 'LOW_STOCK' : 'OUT_OF_STOCK',
              }
            : p
        )
      );
    } catch (err) {
      alert('Could not update stock: ' + err.message);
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

  // Filter products by search, category, and gender
  const filtered = products.filter((p) => {
    const matchesSearch =
      p.name?.toLowerCase().includes(search.toLowerCase()) ||
      p.brand?.toLowerCase().includes(search.toLowerCase()) ||
      p.category?.toLowerCase().includes(search.toLowerCase());
    const matchesCat = categoryFilter === 'ALL' || p.category === categoryFilter;
    const matchesGender = genderFilter === 'ALL' || p.gender === genderFilter;
    return matchesSearch && matchesCat && matchesGender;
  });

  const categories = ['ALL', ...new Set(products.map((p) => p.category).filter(Boolean))];

  // Calculated preview margin
  const sellingNum = parseFloat(form.sellingPrice) || 0;
  const costNum = parseFloat(form.costPrice) || 0;
  const marginPreview =
    sellingNum > 0 ? (((sellingNum - costNum) / sellingNum) * 100).toFixed(1) : '45.0';

  return (
    <AdminLayout title="Garments Catalog" section="Catalog & Stock">
      <div className="admin-page-header">
        <div className="admin-page-header-text">
          <h2>Fashion Catalog & Garment Lifecycle</h2>
          <p>Manage product specifications, margins, retail pricing, and showroom availability.</p>
        </div>
        <div className="admin-page-header-actions">
          <button onClick={fetchProducts} className="admin-btn admin-btn-secondary admin-btn-sm">
            <RefreshCw size={14} className={loading ? 'admin-spin' : ''} />
            <span>Refresh</span>
          </button>
          <button onClick={openAddModal} className="admin-btn admin-btn-primary admin-btn-sm">
            <Plus size={14} />
            <span>Add New Garment</span>
          </button>
        </div>
      </div>

      {error && (
        <div style={{ padding: '1rem', backgroundColor: '#FEE2E2', color: '#DC2626', borderRadius: '8px', marginBottom: '1.5rem' }}>
          {error}
        </div>
      )}

      {/* Main Catalog Table */}
      <div className="admin-table-container">
        <div className="admin-table-toolbar">
          <div className="admin-table-search">
            <Search size={16} color="#64748B" />
            <input
              type="text"
              placeholder="Filter by name, brand, or SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="admin-input"
              style={{ height: '36px' }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            {/* Gender Filter Pills */}
            <div style={{ display: 'flex', border: '1px solid #CBD5E1', borderRadius: '6px', overflow: 'hidden' }}>
              {['ALL', 'MEN', 'WOMEN', 'UNISEX'].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGenderFilter(g)}
                  style={{
                    border: 'none',
                    padding: '6px 12px',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    backgroundColor: genderFilter === g ? '#0F172A' : '#FFFFFF',
                    color: genderFilter === g ? '#FFFFFF' : '#475569',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {g}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.8rem', color: '#64748B', fontWeight: 600 }}>Category:</span>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="admin-select"
                style={{ width: 'auto', height: '36px', padding: '0 1rem' }}
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="admin-table-responsive">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Garment / Specification</th>
                <th>Department</th>
                <th>Category</th>
                <th>Brand</th>
                <th>Selling Price</th>
                <th>Cost Price (COGS)</th>
                <th>Gross Margin</th>
                <th>Stock Level</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="10" style={{ textAlign: 'center', padding: '3rem 1rem', color: '#64748B' }}>
                    No garments found matching filter criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  let stockCls = 'admin-badge-success';
                  if (p.availableStock <= 5 && p.availableStock > 0) stockCls = 'admin-badge-warning';
                  if (p.availableStock === 0) stockCls = 'admin-badge-danger';

                  const rawThumb = p.images?.[0] || p.imageUrl;
                  const thumbUrl = typeof rawThumb === 'string' ? rawThumb : rawThumb?.imageUrl;
                  const galleryCount = p.images?.length || (p.imageUrl ? 1 : 0);

                  return (
                    <tr key={p.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          <div
                            style={{
                              width: '42px',
                              height: '52px',
                              borderRadius: '6px',
                              backgroundColor: '#F1F5F9',
                              overflow: 'hidden',
                              flexShrink: 0,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            {thumbUrl ? (
                              <img
                                src={thumbUrl}
                                alt={p.name}
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                onError={(e) => { e.target.style.display = 'none'; }}
                              />
                            ) : (
                              <ImageIcon size={20} color="#94A3B8" />
                            )}
                          </div>
                          <div>
                            <div style={{ fontWeight: 700, color: '#0F172A', fontSize: '0.88rem' }}>
                              {p.name}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.72rem', color: '#64748B' }}>
                              <span>SKU: VAS-00{p.id}</span>
                              {galleryCount > 1 && (
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', color: '#0F172A', fontWeight: 600 }}>
                                  <Layers size={11} /> {galleryCount} views
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span
                          className={`admin-badge ${
                            p.gender === 'MEN'
                              ? 'admin-badge-info'
                              : p.gender === 'WOMEN'
                              ? 'admin-badge-warning'
                              : 'admin-badge-neutral'
                          }`}
                        >
                          {p.gender || 'UNISEX'}
                        </span>
                      </td>
                      <td>
                        <span className="admin-badge admin-badge-neutral">{p.category}</span>
                      </td>
                      <td style={{ fontWeight: 600, color: '#0F172A' }}>{p.brand || 'VASTRA'}</td>
                      <td style={{ fontWeight: 700, color: '#0F172A' }}>
                        {formatPrice(p.sellingPrice)}
                      </td>
                      <td style={{ color: '#64748B' }}>
                        {p.costPrice ? formatPrice(p.costPrice) : '—'}
                      </td>
                      <td>
                        <span
                          style={{
                            fontWeight: 700,
                            color: parseFloat(p.marginPercent || 0) >= 40 ? '#16A34A' : '#64748B',
                          }}
                        >
                          {p.costPrice ? `${p.marginPercent ?? 0}%` : '—'}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <button
                            onClick={() => handleUpdateStock(p.id, Math.max(0, p.availableStock - 1))}
                            className="admin-btn admin-btn-secondary admin-btn-sm"
                            style={{ width: '24px', height: '24px', padding: 0 }}
                          >
                            -
                          </button>
                          <span style={{ fontWeight: 700, minWidth: '24px', textAlign: 'center' }}>
                            {p.availableStock}
                          </span>
                          <button
                            onClick={() => handleUpdateStock(p.id, p.availableStock + 1)}
                            className="admin-btn admin-btn-secondary admin-btn-sm"
                            style={{ width: '24px', height: '24px', padding: 0 }}
                          >
                            +
                          </button>
                        </div>
                      </td>
                      <td>
                        <span className={`admin-badge ${stockCls}`}>
                          {p.availableStock > 5
                            ? 'IN STOCK'
                            : p.availableStock > 0
                            ? 'LOW STOCK'
                            : 'OUT OF STOCK'}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <button
                            onClick={() => openEditModal(p)}
                            className="admin-btn admin-btn-ghost admin-btn-icon"
                            title="Edit specifications"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button
                            onClick={() => setDeleteConfirmId(p.id)}
                            className="admin-btn admin-btn-ghost admin-btn-icon"
                            style={{ color: '#DC2626' }}
                            title="Delete garment"
                          >
                            <Trash2 size={16} />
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

        <div className="admin-table-footer">
          <span>Showing {filtered.length} garments in active retail catalog</span>
          <span style={{ color: '#16A34A', fontWeight: 600 }}>Active MySQL Database Synced</span>
        </div>
      </div>

      {/* ====================================================================
          ADD / EDIT GARMENT MODAL
          ==================================================================== */}
      {modalOpen && (
        <div className="admin-modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="admin-modal-card wide" onClick={(e) => e.stopPropagation()}>
            <div className="admin-drawer-header">
              <h3 className="admin-drawer-title">
                {editingProduct ? `Edit Garment: ${editingProduct.name}` : 'Add New Garment to Catalog'}
              </h3>
              <button onClick={() => setModalOpen(false)} className="admin-btn admin-btn-ghost admin-btn-icon">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} style={{ overflowY: 'auto', flex: 1 }}>
              <div className="admin-drawer-body">
                {/* Basic Details */}
                <div className="admin-form-row">
                  <div className="admin-form-group" style={{ gridColumn: 'span 2' }}>
                    <label className="admin-label">
                      Garment Name <span className="required">*</span>
                    </label>
                    <input
                      type="text"
                      className="admin-input"
                      placeholder="e.g. Architectural Wool Overcoat"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      required
                    />
                  </div>

                  <div className="admin-form-group">
                    <label className="admin-label">Brand</label>
                    <input
                      type="text"
                      className="admin-input"
                      value={form.brand}
                      onChange={(e) => setForm({ ...form, brand: e.target.value })}
                    />
                  </div>
                </div>

                {/* Pricing & Margin Calculations */}
                <div className="admin-form-row">
                  <div className="admin-form-group">
                    <label className="admin-label">
                      Selling Price (₹) <span className="required">*</span>
                    </label>
                    <input
                      type="number"
                      className="admin-input"
                      placeholder="e.g. 5990"
                      value={form.sellingPrice}
                      onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })}
                      required
                    />
                  </div>

                  <div className="admin-form-group">
                    <label className="admin-label">Original Price (₹)</label>
                    <input
                      type="number"
                      className="admin-input"
                      placeholder="e.g. 7990"
                      value={form.originalPrice}
                      onChange={(e) => setForm({ ...form, originalPrice: e.target.value })}
                    />
                  </div>

                  <div className="admin-form-group">
                    <label className="admin-label">Cost Price / COGS (₹)</label>
                    <input
                      type="number"
                      className="admin-input"
                      placeholder="e.g. 2690"
                      value={form.costPrice}
                      onChange={(e) => setForm({ ...form, costPrice: e.target.value })}
                    />
                  </div>

                  <div className="admin-form-group">
                    <label className="admin-label">Gross Margin % (Est.)</label>
                    <div
                      style={{
                        height: '40px',
                        display: 'flex',
                        alignItems: 'center',
                        padding: '0 0.85rem',
                        backgroundColor: '#F1F5F9',
                        borderRadius: '8px',
                        fontWeight: 700,
                        color: parseFloat(marginPreview) >= 40 ? '#16A34A' : '#D97706',
                      }}
                    >
                      {marginPreview}%
                    </div>
                  </div>
                </div>

                {/* Stock & Gender */}
                <div className="admin-form-row">
                  <div className="admin-form-group">
                    <label className="admin-label">Available Inventory Quantity</label>
                    <input
                      type="number"
                      className="admin-input"
                      value={form.availableStock}
                      onChange={(e) => setForm({ ...form, availableStock: e.target.value })}
                    />
                  </div>

                  <div className="admin-form-group">
                    <label className="admin-label">Target Gender</label>
                    <select
                      className="admin-select"
                      value={form.gender}
                      onChange={(e) => setForm({ ...form, gender: e.target.value })}
                    >
                      <option value="UNISEX">UNISEX</option>
                      <option value="MEN">MEN</option>
                      <option value="WOMEN">WOMEN</option>
                    </select>
                  </div>
                </div>

                {/* Multi-Image Gallery Management */}
                <div className="admin-form-group" style={{ border: '1px solid #CBD5E1', borderRadius: '8px', padding: '1rem', backgroundColor: '#F8FAFC' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                    <label className="admin-label" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <ImageIcon size={16} color="#0F172A" />
                      <span>Product Imagery & Multi-Angle Gallery ({form.images?.length || 0})</span>
                    </label>
                    <span style={{ fontSize: '0.75rem', color: '#64748B' }}>Position 1 is the primary storefront cover</span>
                  </div>

                  {/* Duplicate Primary Warning Banner */}
                  {imageWarning && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '0.65rem 0.85rem', backgroundColor: '#FEF3C7', border: '1px solid #F59E0B', borderRadius: '6px', color: '#92400E', fontSize: '0.78rem', marginBottom: '0.75rem' }}>
                      <AlertTriangle size={16} color="#D97706" style={{ flexShrink: 0 }} />
                      <span>{imageWarning}</span>
                    </div>
                  )}

                  {/* Images List */}
                  {(!form.images || form.images.length === 0) ? (
                    <div style={{ padding: '1.25rem', textAlign: 'center', color: '#94A3B8', fontSize: '0.8rem', border: '1px dashed #CBD5E1', borderRadius: '6px', backgroundColor: '#FFFFFF', marginBottom: '0.75rem' }}>
                      No images added yet. Add an image URL below to create this garment's gallery.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '0.75rem' }}>
                      {form.images.map((imgUrl, idx) => {
                        const isPrimary = idx === 0;
                        const conflict = checkDuplicatePrimary(imgUrl);
                        return (
                          <div
                            key={idx}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.75rem',
                              padding: '0.5rem 0.75rem',
                              backgroundColor: isPrimary ? '#F8FAFC' : '#FFFFFF',
                              border: `1px solid ${isPrimary ? '#CBD5E1' : '#E2E8F0'}`,
                              borderRadius: '6px',
                            }}
                          >
                            {/* Thumbnail */}
                            <div style={{ width: '42px', height: '52px', borderRadius: '4px', overflow: 'hidden', flexShrink: 0, backgroundColor: '#F1F5F9' }}>
                              <img
                                src={imgUrl}
                                alt={`View ${idx + 1}`}
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                onError={(e) => { e.target.style.display = 'none'; }}
                              />
                            </div>

                            {/* Details */}
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '2px' }}>
                                <span style={{ fontSize: '0.68rem', fontWeight: 700, padding: '2px 6px', borderRadius: '4px', backgroundColor: isPrimary ? '#0F172A' : '#64748B', color: '#FFFFFF' }}>
                                  {isPrimary ? 'PRIMARY COVER' : `VIEW ${idx + 1}`}
                                </span>
                                {conflict && (
                                  <span style={{ fontSize: '0.65rem', fontWeight: 600, padding: '2px 6px', borderRadius: '4px', backgroundColor: '#FEE2E2', color: '#DC2626' }}>
                                    DUPLICATE COVER
                                  </span>
                                )}
                              </div>
                              <div style={{ fontSize: '0.72rem', color: '#64748B', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={imgUrl}>
                                {imgUrl}
                              </div>
                            </div>

                            {/* Controls */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
                              {!isPrimary && (
                                <button
                                  type="button"
                                  onClick={() => handleSetPrimary(idx)}
                                  className="admin-btn admin-btn-secondary admin-btn-sm"
                                  style={{ fontSize: '0.7rem', padding: '3px 8px', height: '26px' }}
                                  title="Set as storefront primary cover"
                                >
                                  <Star size={12} /> Primary
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleMoveImage(idx, -1)}
                                disabled={idx === 0}
                                className="admin-btn admin-btn-ghost admin-btn-icon"
                                style={{ width: '26px', height: '26px', opacity: idx === 0 ? 0.3 : 1 }}
                                title="Move up"
                              >
                                <ArrowUp size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveImage(idx, 1)}
                                disabled={idx === form.images.length - 1}
                                className="admin-btn admin-btn-ghost admin-btn-icon"
                                style={{ width: '26px', height: '26px', opacity: idx === form.images.length - 1 ? 0.3 : 1 }}
                                title="Move down"
                              >
                                <ArrowDown size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteImage(idx)}
                                className="admin-btn admin-btn-ghost admin-btn-icon"
                                style={{ width: '26px', height: '26px', color: '#DC2626' }}
                                title="Delete image"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Add New Image Input Row */}
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <input
                      type="url"
                      className="admin-input"
                      placeholder="Paste image URL (Unsplash, Wikimedia, CDN)..."
                      value={newImageUrl}
                      onChange={(e) => {
                        setNewImageUrl(e.target.value);
                        if (e.target.value.trim()) {
                          const conflict = checkDuplicatePrimary(e.target.value.trim());
                          if (conflict) {
                            setImageWarning(`Warning: URL is currently primary for "${conflict.name}" (ID: ${conflict.id}).`);
                          } else {
                            setImageWarning('');
                          }
                        } else {
                          setImageWarning('');
                        }
                      }}
                      style={{ height: '36px', fontSize: '0.8rem' }}
                    />
                    <button
                      type="button"
                      onClick={handleAddImage}
                      disabled={!newImageUrl.trim()}
                      className="admin-btn admin-btn-primary"
                      style={{ height: '36px', padding: '0 1rem', whiteSpace: 'nowrap', fontSize: '0.78rem' }}
                    >
                      <Plus size={14} /> Add Image
                    </button>
                  </div>
                </div>

                {/* Editorial Description */}
                <div className="admin-form-group">
                  <label className="admin-label">Editorial Description</label>
                  <textarea
                    rows={3}
                    className="admin-textarea"
                    placeholder="Crafted from premium fabrics with minimalist atelier detailing..."
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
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
                  {submitting ? 'Saving...' : editingProduct ? 'Update Garment' : 'Save Garment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ====================================================================
          DELETE CONFIRMATION MODAL
          ==================================================================== */}
      {deleteConfirmId && (
        <div className="admin-modal-overlay" onClick={() => setDeleteConfirmId(null)}>
          <div className="admin-modal-card" style={{ maxWidth: '440px' }} onClick={(e) => e.stopPropagation()}>
            <div className="admin-drawer-header">
              <h3 className="admin-drawer-title" style={{ color: '#DC2626' }}>
                Confirm Garment Deletion
              </h3>
              <button onClick={() => setDeleteConfirmId(null)} className="admin-btn admin-btn-ghost admin-btn-icon">
                <X size={18} />
              </button>
            </div>
            <div className="admin-drawer-body">
              <p style={{ margin: 0, fontSize: '0.9rem', color: '#0F172A' }}>
                Are you sure you want to permanently remove this garment from the database catalog? Active
                order histories referencing this product will be preserved.
              </p>
            </div>
            <div className="admin-drawer-footer">
              <button onClick={() => setDeleteConfirmId(null)} className="admin-btn admin-btn-secondary">
                Cancel
              </button>
              <button onClick={() => handleDelete(deleteConfirmId)} className="admin-btn admin-btn-danger">
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
