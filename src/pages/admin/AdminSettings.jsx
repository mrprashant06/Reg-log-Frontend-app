import React, { useState, useEffect } from 'react';
import AdminLayout from './AdminLayout';
import { useAuth } from '../../context/AuthContext';
import { getAdminSettings, updateAdminSettings } from '../../services/api';
import {
  Settings,
  Save,
  RefreshCw,
  CheckCircle2,
  Building,
  DollarSign,
  Truck,
  ShieldCheck,
} from 'lucide-react';

export default function AdminSettings() {
  const { authToken } = useAuth();
  const [settings, setSettings] = useState({
    storeName: 'VASTRA ATELIER',
    legalEntity: 'VASTRA Atelier Commerce',
    gstin: '',
    supportEmail: 'concierge@vastra-atelier.com',
    currency: 'INR',
    currencySymbol: '₹',
    taxRatePercent: 12.0,
    freeShippingThreshold: 999.0,
    standardShippingFee: 99.0,
    returnWindowDays: 15,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [error, setError] = useState('');

  const loadSettings = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await getAdminSettings(authToken);
      if (data && Object.keys(data).length > 0) {
        setSettings((prev) => ({ ...prev, ...data }));
      }
    } catch (err) {
      setError(err.message || 'Failed to load enterprise settings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, [authToken]);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setSavedSuccess(false);
      await updateAdminSettings(settings, authToken);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err) {
      alert('Failed to save settings: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout title="Platform Settings & Governance" section="Enterprise Management">
      <div className="admin-page-header">
        <div className="admin-page-header-text">
          <h2>Enterprise Retail Configuration</h2>
          <p>Configure tax rates, legal business entity, shipping thresholds, and store policies.</p>
        </div>
        <div className="admin-page-header-actions">
          <button onClick={loadSettings} className="admin-btn admin-btn-secondary admin-btn-sm">
            <RefreshCw size={14} className={loading ? 'admin-spin' : ''} />
            <span>Reload</span>
          </button>
        </div>
      </div>

      {savedSuccess && (
        <div
          style={{
            padding: '1rem',
            backgroundColor: '#DCFCE7',
            border: '1px solid #BBF7D0',
            borderRadius: '8px',
            color: '#15803D',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            marginBottom: '1.5rem',
            fontWeight: 600,
          }}
        >
          <CheckCircle2 size={18} /> Enterprise settings updated successfully across Spring Boot services!
        </div>
      )}

      {error && (
        <div style={{ padding: '1rem', backgroundColor: '#FEE2E2', color: '#DC2626', borderRadius: '8px', marginBottom: '1.5rem' }}>
          {error}
        </div>
      )}

      <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        {/* Card 1: Legal & Identity */}
        <div className="admin-card">
          <div className="admin-card-header">
            <div>
              <h3 className="admin-card-title">
                <Building size={18} color="#0F172A" /> Brand Identity & Legal Entity
              </h3>
              <div className="admin-card-subtitle">Customer-facing brand name and statutory compliance details</div>
            </div>
          </div>
          <div className="admin-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div className="admin-form-row">
              <div className="admin-form-group">
                <label className="admin-label">Store Brand Name</label>
                <input
                  type="text"
                  className="admin-input"
                  value={settings.storeName}
                  onChange={(e) => setSettings({ ...settings, storeName: e.target.value })}
                />
              </div>

              <div className="admin-form-group">
                <label className="admin-label">Registered Corporate Legal Entity</label>
                <input
                  type="text"
                  className="admin-input"
                  value={settings.legalEntity}
                  onChange={(e) => setSettings({ ...settings, legalEntity: e.target.value })}
                />
              </div>
            </div>

            <div className="admin-form-row">
              <div className="admin-form-group">
                <label className="admin-label">GSTIN / Tax Identification</label>
                <input
                  type="text"
                  className="admin-input"
                  value={settings.gstin}
                  onChange={(e) => setSettings({ ...settings, gstin: e.target.value })}
                />
              </div>

              <div className="admin-form-group">
                <label className="admin-label">Customer Concierge Support Email</label>
                <input
                  type="email"
                  className="admin-input"
                  value={settings.supportEmail}
                  onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Card 2: Financial & Taxation */}
        <div className="admin-card">
          <div className="admin-card-header">
            <div>
              <h3 className="admin-card-title">
                <DollarSign size={18} color="#0F172A" /> Currency & Goods and Services Tax (GST)
              </h3>
              <div className="admin-card-subtitle">Applicable billing denomination and apparel tax slabs</div>
            </div>
          </div>
          <div className="admin-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div className="admin-form-row">
              <div className="admin-form-group">
                <label className="admin-label">Store Currency</label>
                <input
                  type="text"
                  className="admin-input"
                  value={settings.currency}
                  disabled
                  style={{ backgroundColor: '#F1F5F9' }}
                />
              </div>

              <div className="admin-form-group">
                <label className="admin-label">Garments Standard GST Tax (%)</label>
                <input
                  type="number"
                  step="0.1"
                  className="admin-input"
                  value={settings.taxRatePercent}
                  onChange={(e) =>
                    setSettings({ ...settings, taxRatePercent: parseFloat(e.target.value) })
                  }
                />
              </div>
            </div>
          </div>
        </div>

        {/* Card 3: Logistics & Delivery Thresholds */}
        <div className="admin-card">
          <div className="admin-card-header">
            <div>
              <h3 className="admin-card-title">
                <Truck size={18} color="#0F172A" /> Delivery Policies & Fulfillment Rules
              </h3>
              <div className="admin-card-subtitle">Complimentary delivery thresholds and return durations</div>
            </div>
          </div>
          <div className="admin-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div className="admin-form-row">
              <div className="admin-form-group">
                <label className="admin-label">Free Shipping Minimum Basket (₹)</label>
                <input
                  type="number"
                  className="admin-input"
                  value={settings.freeShippingThreshold}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      freeShippingThreshold: parseFloat(e.target.value),
                    })
                  }
                />
              </div>

              <div className="admin-form-group">
                <label className="admin-label">Standard Shipping Fee for Low Value Baskets (₹)</label>
                <input
                  type="number"
                  className="admin-input"
                  value={settings.standardShippingFee}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      standardShippingFee: parseFloat(e.target.value),
                    })
                  }
                />
              </div>

              <div className="admin-form-group">
                <label className="admin-label">Customer Return Window (Days)</label>
                <input
                  type="number"
                  className="admin-input"
                  value={settings.returnWindowDays}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      returnWindowDays: parseInt(e.target.value, 10),
                    })
                  }
                />
              </div>
            </div>
          </div>
        </div>

        {/* Submit Actions */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
          <button
            type="submit"
            disabled={saving}
            className="admin-btn admin-btn-primary"
            style={{ padding: '0.85rem 2rem', fontSize: '1rem' }}
          >
            <Save size={18} />
            <span>{saving ? 'Saving...' : 'Save Enterprise Settings'}</span>
          </button>
        </div>
      </form>
    </AdminLayout>
  );
}
