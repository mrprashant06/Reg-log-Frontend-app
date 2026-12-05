import React, { useState, useEffect } from 'react';
import AdminLayout from './AdminLayout';
import { useAuth } from '../../context/AuthContext';
import {
  getAdminCollections,
  createAdminCollection,
  deleteAdminCollection,
} from '../../services/api';
import {
  Sparkles,
  Plus,
  RefreshCw,
  Trash2,
  Calendar,
  Layers,
  Image as ImageIcon,
  X,
  ExternalLink,
} from 'lucide-react';

export default function AdminCollections() {
  const { authToken } = useAuth();
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    name: '',
    season: 'Current Season',
    description: '',
    bannerUrl: '',
    itemCount: 0,
    status: 'ACTIVE',
    featured: false,
  });

  const loadCollections = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await getAdminCollections(authToken);
      setCollections(data || []);
    } catch (err) {
      setError(err.message || 'Failed to load collections');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCollections();
  }, [authToken]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name) return;
    try {
      setSubmitting(true);
      await createAdminCollection(form, authToken);
      setModalOpen(false);
      loadCollections();
    } catch (err) {
      alert('Failed to create collection: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this collection campaign?')) return;
    try {
      await deleteAdminCollection(id, authToken);
      loadCollections();
    } catch (err) {
      alert('Failed to delete collection: ' + err.message);
    }
  };

  return (
    <AdminLayout title="Fashion Collections" section="Catalog & Stock">
      <div className="admin-page-header">
        <div className="admin-page-header-text">
          <h2>Seasonal Lookbooks & Marketing Campaigns</h2>
          <p>Curate editorial fashion collections, hero banners, and seasonal drops for VASTRA.</p>
        </div>
        <div className="admin-page-header-actions">
          <button onClick={loadCollections} className="admin-btn admin-btn-secondary admin-btn-sm">
            <RefreshCw size={14} className={loading ? 'admin-spin' : ''} />
            <span>Refresh</span>
          </button>
          <button onClick={() => setModalOpen(true)} className="admin-btn admin-btn-primary admin-btn-sm">
            <Plus size={14} />
            <span>Create Collection</span>
          </button>
        </div>
      </div>

      {error && (
        <div style={{ padding: '1rem', backgroundColor: '#FEE2E2', color: '#DC2626', borderRadius: '8px', marginBottom: '1.5rem' }}>
          {error}
        </div>
      )}

      {/* Collections Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
          gap: '1.5rem',
          marginBottom: '2rem',
        }}
      >
        {collections.map((col) => (
          <div key={col.id} className="admin-card">
            {/* Banner Preview */}
            <div
              style={{
                height: '180px',
                position: 'relative',
                overflow: 'hidden',
                backgroundColor: '#1E293B',
              }}
            >
              {col.bannerUrl ? (
                <img
                  src={col.bannerUrl}
                  alt={col.name}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  onError={(e) => { e.target.style.display = 'none'; }}
                />
              ) : (
                <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94A3B8' }}>
                  <Layers size={40} />
                </div>
              )}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'linear-gradient(to top, rgba(15, 23, 42, 0.8) 0%, transparent 70%)',
                }}
              />
              <div style={{ position: 'absolute', top: '12px', right: '12px' }}>
                <span
                  className={`admin-badge ${
                    col.status === 'ACTIVE'
                      ? 'admin-badge-success'
                      : col.status === 'SCHEDULED'
                      ? 'admin-badge-blue'
                      : 'admin-badge-neutral'
                  }`}
                >
                  {col.status}
                </span>
              </div>
              <div style={{ position: 'absolute', bottom: '12px', left: '16px' }}>
                <span style={{ fontSize: '0.72rem', color: '#93C5FD', fontWeight: 700, letterSpacing: '0.05em' }}>
                  {col.season}
                </span>
                <h3 style={{ margin: 0, color: '#FFFFFF', fontSize: '1.2rem', fontWeight: 800 }}>
                  {col.name}
                </h3>
              </div>
            </div>

            {/* Details */}
            <div className="admin-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <p style={{ fontSize: '0.85rem', color: '#64748B', margin: 0, lineHeight: 1.4 }}>
                {col.description}
              </p>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingTop: '0.75rem',
                  borderTop: '1px solid #E2E8F0',
                  marginTop: 'auto',
                }}
              >
                <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#0F172A' }}>
                  {col.itemCount ?? 0} Garments{col.totalUnits !== undefined ? ` • ${col.totalUnits.toLocaleString()} units` : ''}
                </span>
                {col.deletable !== false ? (
                  <button
                    onClick={() => handleDelete(col.id)}
                    className="admin-btn admin-btn-ghost admin-btn-sm"
                    style={{ color: '#DC2626' }}
                  >
                    <Trash2 size={14} /> Remove
                  </button>
                ) : (
                  <span style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 600 }}>Catalog Synced</span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Modal */}
      {modalOpen && (
        <div className="admin-modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="admin-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="admin-drawer-header">
              <h3 className="admin-drawer-title">Create Fashion Campaign Collection</h3>
              <button onClick={() => setModalOpen(false)} className="admin-btn admin-btn-ghost admin-btn-icon">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="admin-drawer-body">
                <div className="admin-form-group">
                  <label className="admin-label">
                    Collection Name <span className="required">*</span>
                  </label>
                  <input
                    type="text"
                    className="admin-input"
                    placeholder="e.g. Atelier Wool & Cashmere Drop"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>

                <div className="admin-form-row">
                  <div className="admin-form-group">
                    <label className="admin-label">Season / Era</label>
                    <input
                      type="text"
                      className="admin-input"
                      value={form.season}
                      onChange={(e) => setForm({ ...form, season: e.target.value })}
                    />
                  </div>
                  <div className="admin-form-group">
                    <label className="admin-label">Campaign Status</label>
                    <select
                      className="admin-select"
                      value={form.status}
                      onChange={(e) => setForm({ ...form, status: e.target.value })}
                    >
                      <option value="ACTIVE">ACTIVE</option>
                      <option value="SCHEDULED">SCHEDULED</option>
                      <option value="ARCHIVED">ARCHIVED</option>
                    </select>
                  </div>
                </div>

                <div className="admin-form-group">
                  <label className="admin-label">Hero Banner Image URL</label>
                  <input
                    type="url"
                    className="admin-input"
                    value={form.bannerUrl}
                    onChange={(e) => setForm({ ...form, bannerUrl: e.target.value })}
                  />
                </div>

                <div className="admin-form-group">
                  <label className="admin-label">Editorial Description</label>
                  <textarea
                    rows={3}
                    className="admin-textarea"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Architectural lines, pure wool weaves, and bespoke silhouettes..."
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
                  {submitting ? 'Creating...' : 'Publish Collection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
