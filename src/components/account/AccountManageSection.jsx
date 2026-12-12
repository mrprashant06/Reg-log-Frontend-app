import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  MapPin,
  Plus,
  Edit2,
  Trash2,
  CreditCard,
  ShieldCheck,
  Bell,
  Check,
  CheckCheck,
  AlertCircle,
  X,
} from 'lucide-react';
import AddressFormSection from '../common/AddressFormSection';
import {
  extractTenDigitIndianMobile,
  formatIndianMobileWithCode,
  isValidIndianMobile10,
  isValidIndianPincode6,
  sanitizePincode6,
  displayIndianMobile,
} from '../../utils/addressHelpers';
import {
  getAddresses,
  addAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
  getPaymentPreferencesOverview,
  updatePreferredPaymentMethod,
  addSavedPaymentPreference,
  setDefaultSavedPaymentPreference,
  deleteSavedPaymentPreference,
  getAccountNotifications,
  markAccountNotificationRead,
  markAllAccountNotificationsRead,
} from '../../services/api';
import { formatINR, formatAccountDateTime } from './accountUtils';

const NOTIF_CATEGORIES = [
  { id: 'ALL', label: 'All Updates' },
  { id: 'ORDER_CONFIRMATION', label: 'Order Confirmation' },
  { id: 'PAYMENT_CONFIRMATION', label: 'Payment Confirmation' },
  { id: 'ORDER_SHIPPED', label: 'Order Shipped' },
  { id: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
  { id: 'ORDER_DELIVERED', label: 'Order Delivered' },
  { id: 'ORDER_CANCELLATION', label: 'Order Cancellation' },
  { id: 'REFUND_UPDATE', label: 'Refund Updates' },
  { id: 'PROMOTIONAL_OFFER', label: 'Promotional Offers' },
  { id: 'ACCOUNT_SECURITY', label: 'Account Security' },
];

export default function AccountManageSection({
  mode = 'addresses', // 'addresses' | 'payments' | 'notifications'
  profile,
  authToken,
  onAddressesCountChange,
  onNotificationsUnreadChange,
  onProfileRefreshed,
}) {
  // Addresses state
  const [addresses, setAddresses] = useState([]);
  const [loadingAddr, setLoadingAddr] = useState(false);
  const [showAddrModal, setShowAddrModal] = useState(false);
  const [editingAddrId, setEditingAddrId] = useState(null);
  const [addrSaving, setAddrSaving] = useState(false);
  const [addrError, setAddrError] = useState('');
  const [addrForm, setAddrForm] = useState({
    fullName: profile?.fullName || '',
    mobileNumber: extractTenDigitIndianMobile(profile?.phone || profile?.phoneNumber || ''),
    streetAddress: '',
    apartmentSuite: '',
    buildingName: '',
    landmark: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
    addressType: 'HOME',
    isDefault: false,
    latitude: null,
    longitude: null,
  });

  // Payment state
  const [payData, setPayData] = useState({
    preferredMethod: profile?.preferredPaymentMethod || 'PAYU',
    supportedMethods: [],
    savedPreferences: [],
    recentTransactions: [],
  });
  const [payForm, setPayForm] = useState({
    methodType: 'PAYU_UPI',
    label: '',
    maskedReference: '',
    isDefault: true,
  });

  // Notifications state
  const [notifData, setNotifData] = useState({ notifications: [], unreadCount: 0 });
  const [notifCategory, setNotifCategory] = useState('ALL');
  const [loadingNotifs, setLoadingNotifs] = useState(false);

  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const loadAddresses = useCallback(async () => {
    if (!authToken) return;
    try {
      setLoadingAddr(true);
      const list = await getAddresses(authToken);
      const arr = Array.isArray(list) ? list : [];
      setAddresses(arr);
      onAddressesCountChange?.(arr.length);
    } catch {
      setAddresses([]);
    } finally {
      setLoadingAddr(false);
    }
  }, [authToken, onAddressesCountChange]);

  const loadPayments = useCallback(async () => {
    if (!authToken) return;
    try {
      const data = await getPaymentPreferencesOverview(authToken);
      setPayData({
        preferredMethod: data?.preferredMethod || 'PAYU',
        supportedMethods: data?.supportedMethods || [],
        savedPreferences: data?.savedPreferences || [],
        recentTransactions: data?.recentTransactions || [],
      });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Unable to load payment overview.' });
    }
  }, [authToken]);

  const loadNotifications = useCallback(async () => {
    if (!authToken) return;
    try {
      setLoadingNotifs(true);
      const data = await getAccountNotifications(notifCategory, authToken);
      const count = data?.unreadCount ?? 0;
      setNotifData({
        notifications: data?.notifications || [],
        unreadCount: count,
      });
      onNotificationsUnreadChange?.(count);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Unable to load notifications.' });
    } finally {
      setLoadingNotifs(false);
    }
  }, [authToken, notifCategory, onNotificationsUnreadChange]);

  useEffect(() => {
    setFeedback({ type: '', text: '' });
    if (mode === 'addresses') loadAddresses();
    if (mode === 'payments') loadPayments();
    if (mode === 'notifications') loadNotifications();
  }, [mode, loadAddresses, loadPayments, loadNotifications]);

  // ------------------------------------------------------------------
  // 1. MANAGE ADDRESSES (with OpenStreetMap LocationMapPicker via AddressFormSection)
  // ------------------------------------------------------------------
  if (mode === 'addresses') {
    const openNewAddr = () => {
      setEditingAddrId(null);
      setAddrError('');
      setAddrForm({
        fullName: profile?.fullName || '',
        mobileNumber: extractTenDigitIndianMobile(profile?.phone || profile?.phoneNumber || ''),
        streetAddress: '',
        apartmentSuite: '',
        buildingName: '',
        landmark: '',
        city: '',
        state: '',
        postalCode: '',
        country: 'India',
        addressType: 'HOME',
        isDefault: addresses.length === 0,
        latitude: null,
        longitude: null,
      });
      setShowAddrModal(true);
    };

    const openEditAddr = (addr) => {
      setEditingAddrId(addr.id);
      setAddrError('');
      setAddrForm({
        fullName: addr.fullName || '',
        mobileNumber: extractTenDigitIndianMobile(addr.mobileNumber || ''),
        streetAddress: addr.streetAddress || '',
        apartmentSuite: addr.apartmentSuite || '',
        buildingName: addr.buildingName || '',
        landmark: addr.landmark || '',
        city: addr.city || '',
        state: addr.state || '',
        postalCode: addr.postalCode || '',
        country: addr.country || 'India',
        addressType: addr.addressType || 'HOME',
        isDefault: Boolean(addr.isDefault),
        latitude: addr.latitude ?? null,
        longitude: addr.longitude ?? null,
      });
      setShowAddrModal(true);
    };

    const handleSaveAddr = async (e) => {
      e.preventDefault();
      if (!addrForm.fullName.trim()) return setAddrError('Full name is required.');
      if (!isValidIndianMobile10(addrForm.mobileNumber)) return setAddrError('Enter a valid 10-digit Indian mobile number.');
      if (!addrForm.streetAddress.trim()) return setAddrError('Street address / area is required.');
      if (!addrForm.city.trim() || !addrForm.state.trim()) return setAddrError('City and State are required.');
      if (!isValidIndianPincode6(addrForm.postalCode)) return setAddrError('Enter a valid 6-digit Indian PIN code.');

      try {
        setAddrSaving(true);
        setAddrError('');
        const payload = {
          ...addrForm,
          fullName: addrForm.fullName.trim(),
          mobileNumber: formatIndianMobileWithCode(addrForm.mobileNumber),
          streetAddress: addrForm.streetAddress.trim(),
          postalCode: sanitizePincode6(addrForm.postalCode),
          country: addrForm.country?.trim() || 'India',
        };
        if (editingAddrId) {
          await updateAddress(editingAddrId, payload, authToken);
          setFeedback({ type: 'success', text: 'Address updated.' });
        } else {
          await addAddress(payload, authToken);
          setFeedback({ type: 'success', text: 'New delivery address added.' });
        }
        setShowAddrModal(false);
        await loadAddresses();
      } catch (err) {
        setAddrError(err.message || 'Could not save address.');
      } finally {
        setAddrSaving(false);
      }
    };

    return (
      <div className="vastra-acc-panel">
        <div className="vastra-acc-panel-header">
          <div>
            <span className="vastra-acc-eyebrow">DELIVERY BOOK &amp; LIVE MAP PIN</span>
            <h2 className="vastra-acc-panel-heading">Manage Addresses ({addresses.length})</h2>
          </div>
          <button type="button" onClick={openNewAddr} className="vastra-acc-btn-primary">
            <Plus size={14} /> Add New Address
          </button>
        </div>

        {feedback.text && (
          <div className={`vastra-acc-alert ${feedback.type === 'error' ? 'error' : 'success'}`}>
            {feedback.type === 'error' ? <AlertCircle size={16} /> : <Check size={16} />}
            {feedback.text}
          </div>
        )}

        {loadingAddr ? (
          <p style={{ fontSize: '0.84rem', color: 'var(--aura-text-muted)' }}>Loading saved addresses...</p>
        ) : addresses.length === 0 ? (
          <div className="vastra-acc-subcard" style={{ textAlign: 'center', padding: '3rem 1.5rem' }}>
            <MapPin size={36} strokeWidth={1.25} style={{ opacity: 0.45, marginBottom: '0.75rem' }} />
            <h3 style={{ margin: '0 0 0.4rem 0', fontSize: '1.05rem' }}>No Saved Addresses Yet</h3>
            <p style={{ margin: '0 0 1.25rem 0', fontSize: '0.82rem', color: 'var(--aura-text-muted)' }}>
              Add an address or pin your current GPS location on the interactive map for one-tap checkout.
            </p>
            <button type="button" onClick={openNewAddr} className="vastra-acc-btn-primary">
              Add Address Using Current Location
            </button>
          </div>
        ) : (
          <div className="vastra-acc-grid-2">
            {addresses.map((addr) => (
              <div
                key={addr.id}
                className="vastra-acc-subcard"
                style={{
                  border: addr.isDefault ? '2px solid #111111' : '1px solid var(--aura-border)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.55rem' }}>
                    <span style={{ fontSize: '0.68rem', letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--aura-text-muted)', fontWeight: 700 }}>
                      {addr.addressType || 'HOME'}
                    </span>
                    {addr.isDefault && (
                      <span className="vastra-acc-status-pill" style={{ backgroundColor: '#111111', color: '#FFFFFF' }}>
                        Default
                      </span>
                    )}
                  </div>
                  <strong style={{ display: 'block', fontSize: '0.96rem', marginBottom: '0.35rem' }}>{addr.fullName}</strong>
                  <p style={{ margin: 0, fontSize: '0.81rem', lineHeight: 1.55, color: 'var(--aura-text-muted)' }}>
                    {addr.apartmentSuite ? `${addr.apartmentSuite}, ` : ''}
                    {addr.buildingName ? `${addr.buildingName}, ` : ''}
                    {addr.streetAddress}
                    {addr.landmark ? ` (Near ${addr.landmark})` : ''}
                    <br />
                    {addr.city}, {addr.state} - {addr.postalCode}, {addr.country || 'India'}
                  </p>
                  <div style={{ fontSize: '0.8rem', fontWeight: 600, marginTop: '0.5rem' }}>
                    Tel: {displayIndianMobile(addr.mobileNumber)}
                  </div>
                  {addr.latitude != null && addr.longitude != null && (
                    <span
                      className="vastra-acc-status-pill"
                      style={{ marginTop: '0.5rem', backgroundColor: '#ECFDF5', color: '#065F46', borderColor: '#A7F3D0' }}
                    >
                      <MapPin size={11} /> GPS Pinned ({Number(addr.latitude).toFixed(4)}, {Number(addr.longitude).toFixed(4)})
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--aura-border)', paddingTop: '0.8rem', marginTop: '1rem' }}>
                  {!addr.isDefault ? (
                    <button
                      type="button"
                      onClick={async () => {
                        await setDefaultAddress(addr.id, authToken);
                        await loadAddresses();
                      }}
                      className="vastra-acc-btn-outline"
                      style={{ minHeight: '38px' }}
                    >
                      Set Default
                    </button>
                  ) : (
                    <span style={{ fontSize: '0.74rem', color: '#065F46', fontWeight: 600 }}>Primary Delivery Address</span>
                  )}

                  <div style={{ display: 'flex', gap: '0.45rem' }}>
                    <button
                      type="button"
                      onClick={() => openEditAddr(addr)}
                      aria-label="Edit address"
                      className="vastra-acc-btn-outline"
                      style={{ minHeight: '38px', padding: '0.4rem 0.65rem' }}
                    >
                      <Edit2 size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteAddress(addr.id, authToken);
                        await loadAddresses();
                      }}
                      aria-label="Delete address"
                      className="vastra-acc-btn-outline"
                      style={{ minHeight: '38px', padding: '0.4rem 0.65rem', color: '#9E2A2B', borderColor: '#9E2A2B' }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {showAddrModal && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={editingAddrId ? 'Edit Address' : 'Add New Address'}
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(0,0,0,0.55)',
              zIndex: 2100,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1rem',
            }}
            onClick={() => setShowAddrModal(false)}
          >
            <div
              className="vastra-acc-panel vastra-address-modal"
              style={{ maxWidth: '640px', width: '100%', maxHeight: '92dvh', overflowY: 'auto' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h3 style={{ margin: 0, fontSize: '1rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  {editingAddrId ? 'Edit Delivery Address' : 'Add New Delivery Address'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddrModal(false)}
                  aria-label="Close address form"
                  className="vastra-acc-btn-outline"
                  style={{ minHeight: '40px', padding: '0.4rem 0.6rem' }}
                >
                  <X size={18} />
                </button>
              </div>
              <AddressFormSection
                idPrefix="acc-addr"
                form={addrForm}
                onUpdateFields={(patch) => setAddrForm((prev) => ({ ...prev, ...patch }))}
                onSubmit={handleSaveAddr}
                onCancel={() => setShowAddrModal(false)}
                submitting={addrSaving}
                errorMsg={addrError}
                submitLabel="SAVE ADDRESS"
                cancelLabel="CANCEL"
                authToken={authToken}
              />
            </div>
          </div>
        )}
      </div>
    );
  }

  // ------------------------------------------------------------------
  // 2. SAVED PAYMENT METHODS & PREFERENCES
  // ------------------------------------------------------------------
  if (mode === 'payments') {
    const handleAddPref = async (e) => {
      e.preventDefault();
      try {
        setFeedback({ type: '', text: '' });
        await addSavedPaymentPreference(payForm, authToken);
        setPayForm({ methodType: 'PAYU_UPI', label: '', maskedReference: '', isDefault: false });
        setFeedback({ type: 'success', text: 'Saved payment preference updated.' });
        await loadPayments();
        await onProfileRefreshed?.();
      } catch (err) {
        setFeedback({ type: 'error', text: err.message || 'Unable to add payment preference.' });
      }
    };

    const handleSelectDefaultGateway = async (code) => {
      try {
        await updatePreferredPaymentMethod(code, authToken);
        setFeedback({ type: 'success', text: `Preferred checkout payment updated to ${code}.` });
        await loadPayments();
        await onProfileRefreshed?.();
      } catch (err) {
        setFeedback({ type: 'error', text: err.message || 'Unable to set preferred method.' });
      }
    };

    return (
      <div className="vastra-acc-panel">
        <div className="vastra-acc-panel-header">
          <div>
            <span className="vastra-acc-eyebrow">PCI-SAFE CHECKOUT PREFERENCES</span>
            <h2 className="vastra-acc-panel-heading">Saved Payment Methods</h2>
          </div>
          <span className="vastra-acc-status-pill" style={{ backgroundColor: '#ECFDF5', color: '#065F46', borderColor: '#A7F3D0' }}>
            <ShieldCheck size={12} /> PayU Hosted &amp; COD
          </span>
        </div>

        <div className="vastra-acc-subcard" style={{ marginBottom: '1.5rem' }}>
          <strong style={{ display: 'block', fontSize: '0.84rem', marginBottom: '0.25rem' }}>
            Security Commitment
          </strong>
          <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--aura-text-muted)', lineHeight: 1.5 }}>
            VASTRA Atelier never stores raw debit/credit card numbers, CVVs, or PayU merchant secrets in our database.
            Online card &amp; UPI credentials are processed solely inside PayU Test Mode Hosted Checkout.
          </p>
        </div>

        {feedback.text && (
          <div className={`vastra-acc-alert ${feedback.type === 'error' ? 'error' : 'success'}`}>
            {feedback.type === 'error' ? <AlertCircle size={16} /> : <Check size={16} />}
            {feedback.text}
          </div>
        )}

        {/* Supported Gateways & Preferred Option */}
        <h3 style={{ fontSize: '0.92rem', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 0.85rem 0' }}>
          Supported Payment Modes
        </h3>
        <div className="vastra-acc-grid-2" style={{ marginBottom: '1.75rem' }}>
          {payData.supportedMethods.map((m) => {
            const isPreferred = payData.preferredMethod === m.code;
            return (
              <div key={m.code} className="vastra-acc-subcard" style={{ border: isPreferred ? '2px solid #111111' : '1px solid var(--aura-border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                  <strong style={{ fontSize: '0.92rem' }}>{m.name}</strong>
                  {isPreferred && (
                    <span className="vastra-acc-status-pill" style={{ backgroundColor: '#111111', color: '#FFFFFF' }}>
                      Preferred
                    </span>
                  )}
                </div>
                <p style={{ margin: '0 0 0.45rem 0', fontSize: '0.8rem' }}>{m.subtitle}</p>
                <p style={{ margin: '0 0 0.85rem 0', fontSize: '0.74rem', color: 'var(--aura-text-muted)' }}>{m.tokenizedNote}</p>
                {!isPreferred && (
                  <button
                    type="button"
                    onClick={() => handleSelectDefaultGateway(m.code)}
                    className="vastra-acc-btn-outline"
                  >
                    Set as Preferred Checkout Mode
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Saved Tokenized / Alias Preferences */}
        <div className="vastra-acc-grid-2" style={{ marginBottom: '1.75rem' }}>
          <div className="vastra-acc-subcard">
            <h3 style={{ margin: '0 0 0.9rem 0', fontSize: '0.92rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Saved Preferences ({payData.savedPreferences.length})
            </h3>
            {payData.savedPreferences.length === 0 ? (
              <p style={{ fontSize: '0.8rem', color: 'var(--aura-text-muted)', margin: 0 }}>
                Save a non-sensitive UPI handle alias, preferred NetBanking bank name, or COD preference for reference.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {payData.savedPreferences.map((pref) => (
                  <div
                    key={pref.id}
                    style={{
                      backgroundColor: 'var(--aura-bg)',
                      border: '1px solid var(--aura-border)',
                      padding: '0.8rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.75rem',
                    }}
                  >
                    <div>
                      <strong style={{ fontSize: '0.86rem', display: 'block' }}>
                        {pref.label} {pref.isDefault ? '· Default' : ''}
                      </strong>
                      <span style={{ fontSize: '0.74rem', color: 'var(--aura-text-muted)' }}>
                        {pref.methodType} · {pref.maskedReference}
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      {!pref.isDefault && (
                        <button
                          type="button"
                          onClick={async () => {
                            await setDefaultSavedPaymentPreference(pref.id, authToken);
                            await loadPayments();
                          }}
                          className="vastra-acc-btn-outline"
                          style={{ minHeight: '36px', padding: '0.3rem 0.6rem', fontSize: '0.68rem' }}
                        >
                          Default
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteSavedPaymentPreference(pref.id, authToken);
                          await loadPayments();
                        }}
                        className="vastra-acc-btn-outline"
                        style={{ minHeight: '36px', padding: '0.3rem 0.6rem', color: '#9E2A2B', borderColor: '#9E2A2B' }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <form onSubmit={handleAddPref} className="vastra-acc-subcard" style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
            <h3 style={{ margin: 0, fontSize: '0.92rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Add Payment Preference
            </h3>
            <div>
              <label className="vastra-acc-field-label">Preference Mode</label>
              <select
                className="vastra-acc-select"
                value={payForm.methodType}
                onChange={(e) => setPayForm((p) => ({ ...p, methodType: e.target.value }))}
              >
                <option value="PAYU_UPI">PayU UPI Handle</option>
                <option value="PAYU_NETBANKING">PayU NetBanking Bank Label</option>
                <option value="PAYU_ONLINE">PayU Hosted Checkout</option>
                <option value="COD">Cash on Delivery</option>
              </select>
            </div>
            <div>
              <label className="vastra-acc-field-label">Display Label *</label>
              <input
                type="text"
                required
                className="vastra-acc-input"
                placeholder="e.g. Personal Google Pay UPI"
                value={payForm.label}
                onChange={(e) => setPayForm((p) => ({ ...p, label: e.target.value }))}
              />
            </div>
            <div>
              <label className="vastra-acc-field-label">UPI VPA / Bank Alias (No Card Numbers)</label>
              <input
                type="text"
                className="vastra-acc-input"
                placeholder="e.g. aarav@okaxis or HDFC Retail"
                value={payForm.maskedReference}
                onChange={(e) => setPayForm((p) => ({ ...p, maskedReference: e.target.value }))}
              />
            </div>
            <button type="submit" className="vastra-acc-btn-primary">
              <CreditCard size={14} /> Save Preference
            </button>
          </form>
        </div>

        {/* Recent Verified Payment Activity */}
        {payData.recentTransactions.length > 0 && (
          <div>
            <h3 style={{ fontSize: '0.92rem', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 0.75rem 0' }}>
              Recent Payment History
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              {payData.recentTransactions.map((tx) => (
                <div key={tx.id} className="vastra-acc-subcard" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', padding: '0.9rem 1.1rem' }}>
                  <div>
                    <strong style={{ fontSize: '0.86rem' }}>Order #{tx.orderNumber || tx.id}</strong>
                    <div style={{ fontSize: '0.74rem', color: 'var(--aura-text-muted)' }}>
                      {tx.provider} ({tx.method}) · Ref: {tx.transactionRef} · {formatAccountDateTime(tx.createdAt)}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <strong style={{ fontSize: '0.9rem', display: 'block' }}>{formatINR(tx.amount)}</strong>
                    <span style={{ fontSize: '0.7rem', color: '#065F46', fontWeight: 700 }}>{tx.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ------------------------------------------------------------------
  // 3. NOTIFICATIONS CENTRE
  // ------------------------------------------------------------------
  const handleMarkOne = async (id) => {
    try {
      await markAccountNotificationRead(id, authToken);
      await loadNotifications();
    } catch {
      // Ignore silent failure
    }
  };

  const handleMarkAll = async () => {
    try {
      await markAllAccountNotificationsRead(authToken);
      await loadNotifications();
      setFeedback({ type: 'success', text: 'All notifications marked as read.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Unable to mark all read.' });
    }
  };

  return (
    <div className="vastra-acc-panel">
      <div className="vastra-acc-panel-header">
        <div>
          <span className="vastra-acc-eyebrow">ATELIER DISPATCHES &amp; ALERTS</span>
          <h2 className="vastra-acc-panel-heading">
            Notifications {notifData.unreadCount > 0 ? `(${notifData.unreadCount} Unread)` : ''}
          </h2>
        </div>
        {notifData.unreadCount > 0 && (
          <button type="button" onClick={handleMarkAll} className="vastra-acc-btn-outline">
            <CheckCheck size={14} /> Mark All Read
          </button>
        )}
      </div>

      <div className="vastra-acc-filter-row" style={{ marginBottom: '1.5rem' }}>
        {NOTIF_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setNotifCategory(cat.id)}
            className={`vastra-acc-chip ${notifCategory === cat.id ? 'active' : ''}`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {feedback.text && (
        <div className={`vastra-acc-alert ${feedback.type === 'error' ? 'error' : 'success'}`}>
          <Check size={16} /> {feedback.text}
        </div>
      )}

      {loadingNotifs ? (
        <p style={{ fontSize: '0.84rem', color: 'var(--aura-text-muted)' }}>Loading notification feed...</p>
      ) : notifData.notifications.length === 0 ? (
        <div className="vastra-acc-subcard" style={{ textAlign: 'center', padding: '2.5rem 1.5rem' }}>
          <Bell size={34} strokeWidth={1.25} style={{ opacity: 0.4, marginBottom: '0.6rem' }} />
          <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--aura-text-muted)' }}>
            No notifications found in this category yet.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
          {notifData.notifications.map((n) => (
            <div
              key={n.id}
              className="vastra-acc-subcard"
              style={{
                borderLeft: n.isRead ? '1px solid var(--aura-border)' : '4px solid #111111',
                opacity: n.isRead ? 0.85 : 1,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: '1rem',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ flex: 1, minWidth: '220px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '0.3rem' }}>
                  {!n.isRead && (
                    <span className="vastra-acc-status-pill" style={{ backgroundColor: '#111111', color: '#FFFFFF' }}>
                      Unread
                    </span>
                  )}
                  <span className="vastra-acc-status-pill" style={{ backgroundColor: 'var(--aura-bg)', borderColor: 'var(--aura-border)', color: 'var(--aura-text-muted)' }}>
                    {String(n.category || '').replaceAll('_', ' ')}
                  </span>
                  <span style={{ fontSize: '0.7rem', color: 'var(--aura-text-muted)' }}>
                    {n.channel} · {formatAccountDateTime(n.createdAt)}
                  </span>
                </div>
                <strong style={{ display: 'block', fontSize: '0.92rem' }}>{n.title}</strong>
                <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.8rem', color: 'var(--aura-text-muted)', lineHeight: 1.5 }}>
                  {n.message}
                </p>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {n.actionUrl && n.actionUrl.startsWith('/orders/') && (
                  <Link to={n.actionUrl} className="vastra-acc-btn-outline" style={{ minHeight: '38px' }}>
                    View Order
                  </Link>
                )}
                {!n.isRead && (
                  <button
                    type="button"
                    onClick={() => handleMarkOne(n.id)}
                    className="vastra-acc-btn-primary"
                    style={{ minHeight: '38px', padding: '0.45rem 0.9rem' }}
                  >
                    Mark Read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
