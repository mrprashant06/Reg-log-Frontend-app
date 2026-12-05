import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import CustomerHeader from '../components/CustomerHeader';
import OrderSuccessModal from '../components/OrderSuccessModal';
import PageTransition from '../components/common/PageTransition';
import LazyImage from '../components/common/LazyImage';
import {
  getAddresses,
  addAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
  validateCheckout,
  placeOrder,
  initiatePayuPayment,
  verifyPayuPayment,
  processCodPayment,
} from '../services/api';
import { navigateToPayuGateway } from '../utils/paymentHelpers';
import {
  IndianMobileInput,
  PincodeLocationFields,
} from '../components/common/AddressLocationInputs';
import {
  extractTenDigitIndianMobile,
  formatIndianMobileWithCode,
  isValidIndianMobile10,
  isValidIndianPincode6,
  sanitizePincode6,
  displayIndianMobile,
} from '../utils/addressHelpers';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import {
  Check,
  CheckCircle2,
  Plus,
  CreditCard,
  Banknote,
  ShieldCheck,
  AlertCircle,
  X,
  Edit2,
  Trash2,
  MapPin,
  ChevronDown,
  ChevronUp,
  Lock,
  ArrowRight,
  Package,
  RotateCcw,
} from 'lucide-react';

export default function Checkout() {
  const navigate = useNavigate();
  const { user, authToken, isAuthenticated } = useAuth();
  const { cart, refreshCart } = useCart();

  // Multi-step progressive accordion: 1 = LOGIN, 2 = ADDRESS, 3 = ORDER_SUMMARY, 4 = PAYMENT
  const [activeStep, setActiveStep] = useState(2);

  // Address State
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState(null);

  // Address Form State
  const initialAddressForm = {
    fullName: user?.fullName || '',
    mobileNumber: extractTenDigitIndianMobile(user?.phone || user?.phoneNumber || ''),
    streetAddress: '',
    apartmentSuite: '',
    landmark: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
    addressType: 'HOME',
    isDefault: false,
  };
  const [addressForm, setAddressForm] = useState(initialAddressForm);

  // Payment & Delivery State
  const [paymentMethod, setPaymentMethod] = useState('PAYU'); // 'PAYU' | 'COD'
  const [notes, setNotes] = useState('');

  // UI / Processing State
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successOrder, setSuccessOrder] = useState(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: '/checkout' } });
      return;
    }

    async function loadCheckoutData() {
      try {
        setLoading(true);
        setErrorMsg('');

        await validateCheckout(authToken);
        const addrList = await getAddresses(authToken);
        setAddresses(addrList || []);

        if (addrList && addrList.length > 0) {
          const defaultAddr = addrList.find((a) => a.isDefault || a.default) || addrList[0];
          setSelectedAddressId(defaultAddr.id);
        } else {
          // If no address, open the address form immediately
          setShowAddForm(true);
        }
      } catch (err) {
        setErrorMsg(err.message || 'Checkout verification failed');
      } finally {
        setLoading(false);
      }
    }

    loadCheckoutData();
  }, [isAuthenticated, authToken, navigate]);

  // Selected Address Object
  const selectedAddress = addresses.find((a) => a.id === selectedAddressId) || null;

  // Save new address or update existing address
  const handleSaveAddress = async (e) => {
    e.preventDefault();
    if (!e.nativeEvent?.submitter && document.activeElement?.id?.endsWith('-pincode')) {
      return;
    }
    if (e.currentTarget?.reportValidity && !e.currentTarget.reportValidity()) {
      return;
    }
    if (!addressForm.fullName.trim() || !addressForm.streetAddress.trim() || !addressForm.city.trim() || !addressForm.state.trim()) {
      setErrorMsg('Please complete all required address fields.');
      return;
    }
    if (!isValidIndianMobile10(addressForm.mobileNumber)) {
      setErrorMsg('Please enter a valid 10-digit Indian mobile number after +91.');
      return;
    }
    if (!isValidIndianPincode6(addressForm.postalCode)) {
      setErrorMsg('Please enter a valid 6-digit Indian pincode.');
      return;
    }

    const payload = {
      ...addressForm,
      fullName: addressForm.fullName.trim(),
      mobileNumber: formatIndianMobileWithCode(addressForm.mobileNumber),
      streetAddress: addressForm.streetAddress.trim(),
      apartmentSuite: addressForm.apartmentSuite.trim(),
      landmark: addressForm.landmark ? addressForm.landmark.trim() : '',
      city: addressForm.city.trim(),
      state: addressForm.state.trim(),
      postalCode: sanitizePincode6(addressForm.postalCode),
    };

    try {
      setSubmitting(true);
      setErrorMsg('');

      if (editingAddressId) {
        // Update existing address
        const updated = await updateAddress(editingAddressId, payload, authToken);
        setAddresses((prev) =>
          prev.map((a) => (a.id === editingAddressId ? updated : a))
        );
        setSelectedAddressId(updated.id);
        setEditingAddressId(null);
      } else {
        // Add new address
        const saved = await addAddress(payload, authToken);
        if (addressForm.isDefault) {
          // If marked default, update others
          setAddresses((prev) => [
            saved,
            ...prev.map((a) => ({ ...a, isDefault: false, default: false })),
          ]);
        } else {
          setAddresses((prev) => [...prev, saved]);
        }
        setSelectedAddressId(saved.id);
        setShowAddForm(false);
      }

      setAddressForm(initialAddressForm);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save address');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartEdit = (addr, e) => {
    e.stopPropagation();
    setEditingAddressId(addr.id);
    setShowAddForm(false);
    setAddressForm({
      fullName: addr.fullName || '',
      mobileNumber: extractTenDigitIndianMobile(addr.mobileNumber || ''),
      streetAddress: addr.streetAddress || '',
      apartmentSuite: addr.apartmentSuite || '',
      landmark: addr.landmark || '',
      city: addr.city || '',
      state: addr.state || '',
      postalCode: sanitizePincode6(addr.postalCode || ''),
      country: addr.country || 'India',
      addressType: addr.addressType || 'HOME',
      isDefault: Boolean(addr.isDefault || addr.default),
    });
  };

  const handleDeleteAddress = async (id, e) => {
    e.stopPropagation();
    try {
      setSubmitting(true);
      await deleteAddress(id, authToken);
      const remaining = addresses.filter((a) => a.id !== id);
      setAddresses(remaining);
      setDeleteConfirmId(null);

      if (selectedAddressId === id) {
        if (remaining.length > 0) {
          setSelectedAddressId(remaining[0].id);
        } else {
          setSelectedAddressId(null);
          setShowAddForm(true);
        }
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to delete address');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSetDefault = async (id, e) => {
    e.stopPropagation();
    try {
      await setDefaultAddress(id, authToken);
      setAddresses((prev) =>
        prev.map((a) => ({
          ...a,
          isDefault: a.id === id,
          default: a.id === id,
        }))
      );
    } catch (err) {
      setErrorMsg(err.message || 'Failed to set default address');
    }
  };

  // Deliver Here action button
  const handleDeliverHere = () => {
    if (!selectedAddressId) {
      setErrorMsg('Please choose a delivery address.');
      return;
    }
    setErrorMsg('');
    setActiveStep(3); // Advance to Order Summary
  };

  // Continue from Order Summary to Payment
  const handleContinueToPayment = () => {
    if (!cart?.items || cart.items.length === 0) {
      setErrorMsg('Your shopping bag is empty.');
      return;
    }
    setErrorMsg('');
    setActiveStep(4); // Advance to Payment Options
  };

  // Place Order / Payment Authorization
  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      setErrorMsg('Please select a valid delivery address');
      setActiveStep(2);
      return;
    }

    try {
      setSubmitting(true);
      setErrorMsg('');

      // 1. Create order on Spring Boot backend
      const order = await placeOrder(
        {
          addressId: selectedAddressId,
          shippingAddressId: selectedAddressId,
          paymentMethod: paymentMethod === 'COD' ? 'COD' : 'PAYU',
          notes: notes,
        },
        authToken
      );

      // 2. Handle Payment
      if (paymentMethod === 'COD') {
        const confirmed = await processCodPayment(order.id, authToken);
        await refreshCart();
        setSuccessOrder(confirmed || order);
      } else {
        // Online Payment flow (PayU Interactive Test Gateway / Live Hosted Checkout)
        const payuData = await initiatePayuPayment(order.id, authToken);
        navigateToPayuGateway(navigate, payuData, '/checkout');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Order processing encountered an error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSimulatedVerification = async (orderId, txnid) => {
    try {
      const confirmed = await verifyPayuPayment(
        {
          orderId,
          txnid: txnid || 'TXN_SIM_' + Date.now(),
          status: 'success',
          mihpayid: 'payu_sim_' + Math.random().toString(36).substring(7),
          mode: 'UPI',
          bankRefNum: 'sim_ref_' + Date.now(),
        },
        authToken
      );
      await refreshCart();
      setSuccessOrder(confirmed);
    } catch (err) {
      setErrorMsg(err.message || 'Payment simulation failed');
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

  if (loading) {
    return (
      <div style={{ backgroundColor: '#FFFFFF', minHeight: '100vh', color: '#111111' }}>
        <CustomerHeader />
        <div style={{ textAlign: 'center', padding: '10rem 2rem', fontSize: '0.85rem', color: '#707070', letterSpacing: '0.08em' }}>
          VERIFYING SECURE CHECKOUT DETAILS...
        </div>
      </div>
    );
  }

  const items = cart?.items || [];
  const subtotal = cart?.subtotal || 0;
  const deliveryCharge = subtotal >= 999 || subtotal === 0 ? 0 : 99;
  const totalAmount = subtotal + deliveryCharge;

  // Calculate MRP and discount savings
  const totalMrp = items.reduce((acc, item) => {
    const orig = item.originalPrice && Number(item.originalPrice) > Number(item.sellingPrice)
      ? Number(item.originalPrice)
      : Number(item.sellingPrice || item.price || 0);
    return acc + orig * item.quantity;
  }, 0);
  const totalDiscount = Math.max(0, totalMrp - subtotal);
  const totalSavings = totalDiscount + (deliveryCharge === 0 && subtotal >= 999 ? 99 : 0);

  return (
    <PageTransition>
      <div style={{ backgroundColor: '#F9F9F9', minHeight: '100vh', color: '#111111' }}>
        <CustomerHeader />

      <main style={{ maxWidth: '1360px', margin: '2rem auto 6rem auto', padding: '0 1.5rem' }}>
        {/* Header Breadcrumb */}
        <div style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <span style={{ fontSize: '0.68rem', letterSpacing: '0.12em', color: '#707070', textTransform: 'uppercase' }}>
              VASTRA SECURE CHECKOUT
            </span>
            <h1 style={{ fontSize: '1.4rem', fontWeight: 400, letterSpacing: '0.05em', margin: '0.2rem 0 0 0', textTransform: 'uppercase' }}>
              ORDER COMPLETION
            </h1>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.75rem', color: '#707070' }}>
            <ShieldCheck size={16} />
            <span>256-Bit SSL Encrypted Vault</span>
          </div>
        </div>

        {errorMsg && (
          <div
            style={{
              padding: '0.85rem 1.25rem',
              backgroundColor: '#FDE8E8',
              borderLeft: '4px solid #C62828',
              color: '#C62828',
              fontSize: '0.82rem',
              marginBottom: '1.5rem',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
            }}
          >
            <AlertCircle size={16} />
            <span>{errorMsg}</span>
          </div>
        )}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1.7fr) minmax(340px, 1fr)',
            gap: '2rem',
            alignItems: 'start',
          }}
        >
          {/* ========================================================= */}
          {/* LEFT COLUMN: FLIPKART-STYLE 4-STEP PROGRESSIVE ACCORDION */}
          {/* ========================================================= */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

            {/* ---------------- STEP 1: LOGIN / ACCOUNT ---------------- */}
            <div
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #E5E5E5',
                padding: '1.25rem 1.5rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <span
                  style={{
                    width: '24px',
                    height: '24px',
                    borderRadius: '50%',
                    backgroundColor: '#111111',
                    color: '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.72rem',
                    fontWeight: 600,
                  }}
                >
                  <Check size={14} />
                </span>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#707070' }}>
                      1. LOGIN
                    </span>
                    <CheckCircle2 size={14} color="#287D46" />
                  </div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 500, marginTop: '2px' }}>
                    {user?.fullName || 'Registered Customer'}{' '}
                    <span style={{ color: '#707070', fontWeight: 400, marginLeft: '6px' }}>
                      ({user?.email || user?.phone || 'Verified'})
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate('/login', { state: { from: '/checkout' } })}
                style={{
                  background: 'none',
                  border: '1px solid #E5E5E5',
                  padding: '6px 14px',
                  fontSize: '0.72rem',
                  letterSpacing: '0.05em',
                  cursor: 'pointer',
                  textTransform: 'uppercase',
                  fontWeight: 600,
                }}
              >
                CHANGE
              </button>
            </div>

            {/* ---------------- STEP 2: DELIVERY ADDRESS ---------------- */}
            <div
              style={{
                backgroundColor: '#FFFFFF',
                border: activeStep === 2 ? '1px solid #111111' : '1px solid #E5E5E5',
                transition: 'all 0.2s ease',
              }}
            >
              {/* Step Header */}
              <div
                style={{
                  padding: '1.25rem 1.5rem',
                  backgroundColor: activeStep === 2 ? '#111111' : '#FFFFFF',
                  color: activeStep === 2 ? '#FFFFFF' : '#111111',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <span
                    style={{
                      width: '24px',
                      height: '24px',
                      borderRadius: '50%',
                      backgroundColor: activeStep === 2 ? '#FFFFFF' : (activeStep > 2 ? '#111111' : '#E5E5E5'),
                      color: activeStep === 2 ? '#111111' : '#FFFFFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                    }}
                  >
                    {activeStep > 2 ? <Check size={14} /> : '2'}
                  </span>
                  <span style={{ fontSize: '0.85rem', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                    DELIVERY ADDRESS
                  </span>
                </div>

                {activeStep > 2 && selectedAddress && (
                  <button
                    type="button"
                    onClick={() => setActiveStep(2)}
                    style={{
                      background: 'none',
                      border: '1px solid #111111',
                      padding: '4px 12px',
                      fontSize: '0.7rem',
                      letterSpacing: '0.05em',
                      cursor: 'pointer',
                      textTransform: 'uppercase',
                      fontWeight: 600,
                    }}
                  >
                    CHANGE
                  </button>
                )}
              </div>

              {/* Step Content: Active view */}
              {activeStep === 2 && (
                <div style={{ padding: '1.5rem' }}>
                  {addresses.length === 0 && !showAddForm && (
                    <div style={{ textAlign: 'center', padding: '2rem', backgroundColor: '#F9F9F9', marginBottom: '1.5rem' }}>
                      <MapPin size={32} strokeWidth={1} style={{ opacity: 0.3, marginBottom: '0.5rem' }} />
                      <p style={{ fontSize: '0.82rem', color: '#707070', margin: '0 0 1rem 0' }}>
                        No delivery address found in your account.
                      </p>
                      <button
                        type="button"
                        onClick={() => setShowAddForm(true)}
                        className="aura-btn aura-btn-primary"
                        style={{ padding: '0.6rem 1.5rem', fontSize: '0.75rem' }}
                      >
                        + ADD NEW ADDRESS
                      </button>
                    </div>
                  )}

                  {/* List of Saved Addresses */}
                  {addresses.map((addr) => {
                    const isSelected = selectedAddressId === addr.id;
                    const isEditing = editingAddressId === addr.id;

                    if (isEditing) {
                      // Inline Edit Form for this address
                      return (
                        <div
                          key={addr.id}
                          style={{
                            padding: '1.5rem',
                            border: '1px solid #111111',
                            backgroundColor: '#FAFAFA',
                            marginBottom: '1rem',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                            <span style={{ fontSize: '0.8rem', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                              EDIT ADDRESS
                            </span>
                            <button
                              type="button"
                              onClick={() => setEditingAddressId(null)}
                              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#707070' }}
                            >
                              <X size={18} />
                            </button>
                          </div>
                          <form noValidate onSubmit={handleSaveAddress} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', alignItems: 'end' }}>
                              <input
                                type="text"
                                required
                                placeholder="FULL NAME *"
                                value={addressForm.fullName}
                                onChange={(e) => setAddressForm({ ...addressForm, fullName: e.target.value })}
                                style={{ padding: '0.65rem', fontSize: '0.8rem', border: '1px solid #D1D5DB', outline: 'none' }}
                              />
                              <IndianMobileInput
                                id="checkout-edit-mobile"
                                value={addressForm.mobileNumber}
                                onChange={(val) => setAddressForm({ ...addressForm, mobileNumber: val })}
                                showLabel={false}
                                compact={true}
                              />
                            </div>

                            <input
                              type="text"
                              required
                              placeholder="FLAT, HOUSE NO., BUILDING, APARTMENT *"
                              value={addressForm.apartmentSuite}
                              onChange={(e) => setAddressForm({ ...addressForm, apartmentSuite: e.target.value })}
                              style={{ padding: '0.65rem', fontSize: '0.8rem', border: '1px solid #D1D5DB', outline: 'none' }}
                            />

                            <input
                              type="text"
                              required
                              placeholder="AREA, STREET, SECTOR, VILLAGE *"
                              value={addressForm.streetAddress}
                              onChange={(e) => setAddressForm({ ...addressForm, streetAddress: e.target.value })}
                              style={{ padding: '0.65rem', fontSize: '0.8rem', border: '1px solid #D1D5DB', outline: 'none' }}
                            />

                            <input
                              type="text"
                              placeholder="LANDMARK (OPTIONAL, E.G. NEAR METRO STATION)"
                              value={addressForm.landmark}
                              onChange={(e) => setAddressForm({ ...addressForm, landmark: e.target.value })}
                              style={{ padding: '0.65rem', fontSize: '0.8rem', border: '1px solid #D1D5DB', outline: 'none' }}
                            />

                            <PincodeLocationFields
                              postalCode={addressForm.postalCode}
                              city={addressForm.city}
                              state={addressForm.state}
                              authToken={authToken}
                              showLabels={false}
                              compact={true}
                              idPrefix="checkout-edit"
                              onChangeFields={(fields) => setAddressForm((prev) => ({ ...prev, ...fields }))}
                            />

                            <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', marginTop: '0.5rem' }}>
                              <span style={{ fontSize: '0.75rem', color: '#707070', textTransform: 'uppercase' }}>TYPE:</span>
                              {['HOME', 'WORK', 'OTHER'].map((type) => (
                                <label key={type} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', cursor: 'pointer' }}>
                                  <input
                                    type="radio"
                                    name="editAddressType"
                                    checked={addressForm.addressType === type}
                                    onChange={() => setAddressForm({ ...addressForm, addressType: type })}
                                  />
                                  <span>{type}</span>
                                </label>
                              ))}
                            </div>

                            <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                              <button
                                type="submit"
                                disabled={submitting}
                                className="aura-btn aura-btn-primary"
                                style={{ padding: '0.65rem 1.5rem', fontSize: '0.75rem' }}
                              >
                                {submitting ? 'SAVING...' : 'SAVE & UPDATE ADDRESS'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingAddressId(null)}
                                className="aura-btn aura-btn-secondary"
                                style={{ padding: '0.65rem 1.25rem', fontSize: '0.75rem' }}
                              >
                                CANCEL
                              </button>
                            </div>
                          </form>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={addr.id}
                        onClick={() => setSelectedAddressId(addr.id)}
                        style={{
                          padding: '1.25rem',
                          border: isSelected ? '2px solid #111111' : '1px solid #E5E5E5',
                          backgroundColor: isSelected ? '#FFFFFF' : '#FAFAFA',
                          marginBottom: '0.85rem',
                          cursor: 'pointer',
                          position: 'relative',
                          transition: 'border-color 0.2s ease',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                          <input
                            type="radio"
                            name="deliveryAddressGroup"
                            checked={isSelected}
                            onChange={() => setSelectedAddressId(addr.id)}
                            style={{ marginTop: '4px', cursor: 'pointer', accentColor: '#111111' }}
                          />

                          <div style={{ flex: 1 }}>
                            {/* Name, Phone, and Badges */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '4px' }}>
                              <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>
                                {addr.fullName}
                              </span>
                              <span
                                style={{
                                  fontSize: '0.65rem',
                                  padding: '2px 8px',
                                  backgroundColor: '#111111',
                                  color: '#FFFFFF',
                                  letterSpacing: '0.08em',
                                  textTransform: 'uppercase',
                                  fontWeight: 600,
                                }}
                              >
                                {addr.addressType || 'HOME'}
                              </span>
                              {(addr.isDefault || addr.default) && (
                                <span
                                  style={{
                                    fontSize: '0.65rem',
                                    padding: '2px 8px',
                                    backgroundColor: '#EFF6FF',
                                    color: '#2563EB',
                                    border: '1px solid #BFDBFE',
                                    letterSpacing: '0.08em',
                                    textTransform: 'uppercase',
                                    fontWeight: 600,
                                  }}
                                >
                                  DEFAULT
                                </span>
                              )}
                              <span style={{ fontSize: '0.82rem', fontWeight: 500, color: '#111111', marginLeft: 'auto' }}>
                                {displayIndianMobile(addr.mobileNumber)}
                              </span>
                            </div>

                            {/* Street & Landmark */}
                            <p style={{ fontSize: '0.8rem', color: '#555555', lineHeight: 1.5, margin: '4px 0 0 0' }}>
                              {addr.apartmentSuite ? `${addr.apartmentSuite}, ` : ''}
                              {addr.streetAddress}
                              {addr.landmark ? `, Landmark: ${addr.landmark}` : ''}
                            </p>
                            <p style={{ fontSize: '0.8rem', color: '#555555', margin: '2px 0 0 0' }}>
                              {addr.city}, {addr.state} - <strong style={{ color: '#111111' }}>{addr.postalCode}</strong>
                            </p>

                            {/* Actions row if selected */}
                            {isSelected && (
                              <div style={{ marginTop: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                                <button
                                  type="button"
                                  onClick={handleDeliverHere}
                                  className="aura-btn aura-btn-primary"
                                  style={{
                                    padding: '0.65rem 1.8rem',
                                    fontSize: '0.75rem',
                                    letterSpacing: '0.08em',
                                  }}
                                >
                                  DELIVER HERE &rarr;
                                </button>

                                <button
                                  type="button"
                                  onClick={(e) => handleStartEdit(addr, e)}
                                  style={{
                                    background: 'none',
                                    border: 'none',
                                    cursor: 'pointer',
                                    fontSize: '0.72rem',
                                    fontWeight: 600,
                                    color: '#111111',
                                    letterSpacing: '0.05em',
                                    textTransform: 'uppercase',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                  }}
                                >
                                  <Edit2 size={12} /> EDIT
                                </button>

                                {deleteConfirmId === addr.id ? (
                                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                    <span style={{ fontSize: '0.72rem', color: '#C62828' }}>Confirm delete?</span>
                                    <button
                                      type="button"
                                      onClick={(e) => handleDeleteAddress(addr.id, e)}
                                      style={{
                                        background: '#C62828',
                                        color: '#FFFFFF',
                                        border: 'none',
                                        padding: '2px 8px',
                                        fontSize: '0.68rem',
                                        cursor: 'pointer',
                                      }}
                                    >
                                      YES
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setDeleteConfirmId(null);
                                      }}
                                      style={{
                                        background: 'none',
                                        border: '1px solid #CCC',
                                        padding: '2px 8px',
                                        fontSize: '0.68rem',
                                        cursor: 'pointer',
                                      }}
                                    >
                                      NO
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setDeleteConfirmId(addr.id);
                                    }}
                                    style={{
                                      background: 'none',
                                      border: 'none',
                                      cursor: 'pointer',
                                      fontSize: '0.72rem',
                                      fontWeight: 600,
                                      color: '#707070',
                                      letterSpacing: '0.05em',
                                      textTransform: 'uppercase',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '4px',
                                    }}
                                  >
                                    <Trash2 size={12} /> DELETE
                                  </button>
                                )}

                                {!addr.isDefault && !addr.default && (
                                  <button
                                    type="button"
                                    onClick={(e) => handleSetDefault(addr.id, e)}
                                    style={{
                                      background: 'none',
                                      border: 'none',
                                      cursor: 'pointer',
                                      fontSize: '0.72rem',
                                      color: '#707070',
                                      letterSpacing: '0.05em',
                                      textTransform: 'uppercase',
                                    }}
                                  >
                                    SET AS DEFAULT
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* Add New Address Button / Collapsible Form */}
                  {!showAddForm ? (
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddForm(true);
                        setEditingAddressId(null);
                        setAddressForm(initialAddressForm);
                      }}
                      style={{
                        width: '100%',
                        padding: '1rem',
                        border: '1px dashed #111111',
                        backgroundColor: '#FFFFFF',
                        cursor: 'pointer',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        letterSpacing: '0.08em',
                        textTransform: 'uppercase',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        marginTop: '1rem',
                      }}
                    >
                      <Plus size={16} /> ADD A NEW DELIVERY ADDRESS
                    </button>
                  ) : (
                    <div
                      style={{
                        padding: '1.5rem',
                        border: '1px solid #111111',
                        backgroundColor: '#FFFFFF',
                        marginTop: '1rem',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                        <span style={{ fontSize: '0.85rem', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                          ADD A NEW DELIVERY ADDRESS
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowAddForm(false)}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#707070' }}
                        >
                          <X size={18} />
                        </button>
                      </div>

                      <form noValidate onSubmit={handleSaveAddress} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                          <div>
                            <label style={{ fontSize: '0.68rem', letterSpacing: '0.08em', color: '#707070', display: 'block', marginBottom: '4px', textTransform: 'uppercase' }}>
                              Full Name *
                            </label>
                            <input
                              type="text"
                              required
                              placeholder="e.g. Prashant Choudhary"
                              value={addressForm.fullName}
                              onChange={(e) => setAddressForm({ ...addressForm, fullName: e.target.value })}
                              style={{ width: '100%', padding: '0.75rem', fontSize: '0.8rem', border: '1px solid #D1D5DB', outline: 'none' }}
                            />
                          </div>

                          <IndianMobileInput
                            id="checkout-new-mobile"
                            value={addressForm.mobileNumber}
                            onChange={(val) => setAddressForm({ ...addressForm, mobileNumber: val })}
                            showLabel={true}
                          />
                        </div>

                        <div>
                          <label style={{ fontSize: '0.68rem', letterSpacing: '0.08em', color: '#707070', display: 'block', marginBottom: '4px', textTransform: 'uppercase' }}>
                            Flat, House No., Building, Company, Apartment *
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. Flat 402, Highline Residences"
                            value={addressForm.apartmentSuite}
                            onChange={(e) => setAddressForm({ ...addressForm, apartmentSuite: e.target.value })}
                            style={{ width: '100%', padding: '0.75rem', fontSize: '0.8rem', border: '1px solid #D1D5DB', outline: 'none' }}
                          />
                        </div>

                        <div>
                          <label style={{ fontSize: '0.68rem', letterSpacing: '0.08em', color: '#707070', display: 'block', marginBottom: '4px', textTransform: 'uppercase' }}>
                            Area, Street, Sector, Village *
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. MG Road, Indiranagar"
                            value={addressForm.streetAddress}
                            onChange={(e) => setAddressForm({ ...addressForm, streetAddress: e.target.value })}
                            style={{ width: '100%', padding: '0.75rem', fontSize: '0.8rem', border: '1px solid #D1D5DB', outline: 'none' }}
                          />
                        </div>

                        <div>
                          <label style={{ fontSize: '0.68rem', letterSpacing: '0.08em', color: '#707070', display: 'block', marginBottom: '4px', textTransform: 'uppercase' }}>
                            Landmark (Optional)
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. Near Indiranagar Metro Station or Behind Cafe Coffee Day"
                            value={addressForm.landmark}
                            onChange={(e) => setAddressForm({ ...addressForm, landmark: e.target.value })}
                            style={{ width: '100%', padding: '0.75rem', fontSize: '0.8rem', border: '1px solid #D1D5DB', outline: 'none' }}
                          />
                        </div>

                        <PincodeLocationFields
                          postalCode={addressForm.postalCode}
                          city={addressForm.city}
                          state={addressForm.state}
                          authToken={authToken}
                          showLabels={true}
                          idPrefix="checkout-new"
                          onChangeFields={(fields) => setAddressForm((prev) => ({ ...prev, ...fields }))}
                        />

                        {/* Address Type Selection */}
                        <div style={{ marginTop: '0.5rem' }}>
                          <span style={{ fontSize: '0.68rem', letterSpacing: '0.08em', color: '#707070', display: 'block', marginBottom: '6px', textTransform: 'uppercase' }}>
                            Address Type
                          </span>
                          <div style={{ display: 'flex', gap: '2rem' }}>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', cursor: 'pointer' }}>
                              <input
                                type="radio"
                                name="newAddressType"
                                checked={addressForm.addressType === 'HOME'}
                                onChange={() => setAddressForm({ ...addressForm, addressType: 'HOME' })}
                              />
                              <span>Home (All day delivery)</span>
                            </label>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', cursor: 'pointer' }}>
                              <input
                                type="radio"
                                name="newAddressType"
                                checked={addressForm.addressType === 'WORK'}
                                onChange={() => setAddressForm({ ...addressForm, addressType: 'WORK' })}
                              />
                              <span>Work (Delivery between 10 AM - 5 PM)</span>
                            </label>
                          </div>
                        </div>

                        {/* Set as default checkbox */}
                        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', cursor: 'pointer', marginTop: '0.5rem' }}>
                          <input
                            type="checkbox"
                            checked={addressForm.isDefault}
                            onChange={(e) => setAddressForm({ ...addressForm, isDefault: e.target.checked })}
                          />
                          <span>Make this my default delivery address</span>
                        </label>

                        {/* Form Action Buttons */}
                        <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                          <button
                            type="submit"
                            disabled={submitting}
                            className="aura-btn aura-btn-primary"
                            style={{ padding: '0.75rem 2rem', fontSize: '0.75rem' }}
                          >
                            {submitting ? 'SAVING...' : 'SAVE AND DELIVER HERE'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowAddForm(false)}
                            className="aura-btn aura-btn-secondary"
                            style={{ padding: '0.75rem 1.5rem', fontSize: '0.75rem' }}
                          >
                            CANCEL
                          </button>
                        </div>
                      </form>
                    </div>
                  )}
                </div>
              )}

              {/* Step Content: Collapsed view */}
              {activeStep > 2 && selectedAddress && (
                <div style={{ padding: '1rem 1.5rem', backgroundColor: '#FFFFFF', borderTop: '1px solid #F0F0F0' }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{selectedAddress.fullName}</span>
                    <span style={{ fontSize: '0.65rem', padding: '1px 6px', backgroundColor: '#111111', color: '#FFFFFF', textTransform: 'uppercase' }}>
                      {selectedAddress.addressType || 'HOME'}
                    </span>
                    <span style={{ fontSize: '0.8rem', color: '#707070' }}>Tel: {displayIndianMobile(selectedAddress.mobileNumber)}</span>
                  </div>
                  <p style={{ fontSize: '0.78rem', color: '#666666', margin: '4px 0 0 0' }}>
                    {selectedAddress.apartmentSuite ? `${selectedAddress.apartmentSuite}, ` : ''}
                    {selectedAddress.streetAddress}
                    {selectedAddress.landmark ? `, Landmark: ${selectedAddress.landmark}` : ''}, {selectedAddress.city}, {selectedAddress.state} - {selectedAddress.postalCode}
                  </p>
                </div>
              )}
            </div>

            {/* ---------------- STEP 3: ORDER SUMMARY ---------------- */}
            <div
              style={{
                backgroundColor: '#FFFFFF',
                border: activeStep === 3 ? '1px solid #111111' : '1px solid #E5E5E5',
                transition: 'all 0.2s ease',
              }}
            >
              {/* Step Header */}
              <div
                style={{
                  padding: '1.25rem 1.5rem',
                  backgroundColor: activeStep === 3 ? '#111111' : '#FFFFFF',
                  color: activeStep === 3 ? '#FFFFFF' : '#111111',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <span
                    style={{
                      width: '24px',
                      height: '24px',
                      borderRadius: '50%',
                      backgroundColor: activeStep === 3 ? '#FFFFFF' : (activeStep > 3 ? '#111111' : '#E5E5E5'),
                      color: activeStep === 3 ? '#111111' : '#FFFFFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                    }}
                  >
                    {activeStep > 3 ? <Check size={14} /> : '3'}
                  </span>
                  <span style={{ fontSize: '0.85rem', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                    ORDER SUMMARY ({cart?.totalItems || 0} ITEMS)
                  </span>
                </div>

                {activeStep > 3 && (
                  <button
                    type="button"
                    onClick={() => setActiveStep(3)}
                    style={{
                      background: 'none',
                      border: '1px solid #111111',
                      padding: '4px 12px',
                      fontSize: '0.7rem',
                      letterSpacing: '0.05em',
                      cursor: 'pointer',
                      textTransform: 'uppercase',
                      fontWeight: 600,
                    }}
                  >
                    CHANGE
                  </button>
                )}
              </div>

              {/* Step Content: Active view */}
              {activeStep === 3 && (
                <div style={{ padding: '1.5rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                    {items.map((item) => (
                      <div
                        key={item.id}
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '70px 1fr auto',
                          gap: '1.25rem',
                          alignItems: 'center',
                          paddingBottom: '1.25rem',
                          borderBottom: '1px solid #F0F0F0',
                        }}
                      >
                        <LazyImage
                          src={item.productImageUrl || 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=800&auto=format&fit=crop'}
                          alt={item.productName}
                          aspectRatio="3 / 4"
                          style={{ width: '70px', height: '90px', flexShrink: 0 }}
                        />
                        <div>
                          <span style={{ fontSize: '0.65rem', color: '#707070', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                            {item.productBrand || 'VASTRA'}
                          </span>
                          <h4 style={{ fontSize: '0.85rem', fontWeight: 500, margin: '2px 0 4px 0' }}>
                            {item.productName}
                          </h4>
                          <div style={{ fontSize: '0.75rem', color: '#707070', display: 'flex', gap: '1rem' }}>
                            <span>Size: <strong>{item.selectedSize || 'M'}</strong></span>
                            <span>Color: <strong>{item.selectedColor || 'Standard'}</strong></span>
                            <span>Qty: <strong>{item.quantity}</strong></span>
                          </div>
                          <div style={{ marginTop: '4px', fontSize: '0.72rem', color: '#287D46' }}>
                            Standard courier delivery in 2-4 business days
                          </div>
                        </div>

                        <div style={{ textAlign: 'right' }}>
                          <span style={{ fontSize: '0.95rem', fontWeight: 600 }}>
                            {formatPrice(item.subtotal || item.totalPrice || ((item.sellingPrice || item.price || 0) * item.quantity))}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Confirmation email note */}
                  <div
                    style={{
                      margin: '1.5rem 0',
                      padding: '0.85rem',
                      backgroundColor: '#F9F9F9',
                      fontSize: '0.78rem',
                      color: '#555555',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <CheckCircle2 size={16} color="#287D46" />
                    <span>
                      Order confirmation email and tracking link will be sent to <strong>{user?.email}</strong>.
                    </span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Link
                      to="/cart"
                      style={{
                        fontSize: '0.75rem',
                        color: '#707070',
                        textDecoration: 'underline',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                      }}
                    >
                      &larr; MODIFY CART ITEMS
                    </Link>

                    <button
                      type="button"
                      onClick={handleContinueToPayment}
                      className="aura-btn aura-btn-primary"
                      style={{ padding: '0.75rem 2.5rem', fontSize: '0.78rem', letterSpacing: '0.08em' }}
                    >
                      CONTINUE TO PAYMENT &rarr;
                    </button>
                  </div>
                </div>
              )}

              {/* Step Content: Collapsed view */}
              {activeStep > 3 && (
                <div style={{ padding: '1rem 1.5rem', backgroundColor: '#FFFFFF', borderTop: '1px solid #F0F0F0' }}>
                  <span style={{ fontSize: '0.8rem', color: '#707070' }}>
                    {cart?.totalItems || 0} Garments | Subtotal {formatPrice(subtotal)}
                  </span>
                </div>
              )}
            </div>

            {/* ---------------- STEP 4: PAYMENT OPTIONS ---------------- */}
            <div
              style={{
                backgroundColor: '#FFFFFF',
                border: activeStep === 4 ? '1px solid #111111' : '1px solid #E5E5E5',
                transition: 'all 0.2s ease',
              }}
            >
              {/* Step Header */}
              <div
                style={{
                  padding: '1.25rem 1.5rem',
                  backgroundColor: activeStep === 4 ? '#111111' : '#FFFFFF',
                  color: activeStep === 4 ? '#FFFFFF' : '#111111',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '1rem',
                }}
              >
                <span
                  style={{
                    width: '24px',
                    height: '24px',
                    borderRadius: '50%',
                    backgroundColor: activeStep === 4 ? '#FFFFFF' : '#E5E5E5',
                    color: activeStep === 4 ? '#111111' : '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                  }}
                >
                  4
                </span>
                <span style={{ fontSize: '0.85rem', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                  PAYMENT OPTIONS
                </span>
              </div>

              {/* Step Content: Active view */}
              {activeStep === 4 && (
                <div style={{ padding: '1.5rem' }}>
                  {/* Payment Selection Cards */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}>

                    {/* Option 1: PayU Online Payment */}
                    <div
                      onClick={() => setPaymentMethod('PAYU')}
                      style={{
                        padding: '1.25rem',
                        border: paymentMethod === 'PAYU' ? '2px solid #111111' : '1px solid #E5E5E5',
                        backgroundColor: paymentMethod === 'PAYU' ? '#FFFFFF' : '#FAFAFA',
                        cursor: 'pointer',
                        transition: 'border-color 0.2s ease',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                        <input
                          type="radio"
                          name="checkoutPaymentMethod"
                          checked={paymentMethod === 'PAYU'}
                          onChange={() => setPaymentMethod('PAYU')}
                          style={{ marginTop: '3px', cursor: 'pointer', accentColor: '#111111' }}
                        />
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <CreditCard size={18} strokeWidth={1.5} />
                              <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>
                                PayU Secure (Cards, UPI, Netbanking, Wallets)
                              </span>
                            </div>
                            <span
                              style={{
                                fontSize: '0.65rem',
                                padding: '2px 8px',
                                backgroundColor: '#DEF7EC',
                                color: '#03543F',
                                fontWeight: 600,
                                textTransform: 'uppercase',
                              }}
                            >
                              RECOMMENDED
                            </span>
                          </div>

                          <p style={{ fontSize: '0.78rem', color: '#707070', margin: '4px 0 0 0' }}>
                            Instant confirmation. Supports Google Pay, PhonePe, Paytm, BHIM UPI, Visa, MasterCard, RuPay & Net Banking via PayU Gateway.
                          </p>

                          {paymentMethod === 'PAYU' && (
                            <div style={{ marginTop: '1.25rem' }}>
                              <div
                                style={{
                                  marginBottom: '0.9rem',
                                  padding: '0.65rem 0.85rem',
                                  backgroundColor: '#F8FAFC',
                                  border: '1px solid #E2E8F0',
                                  fontSize: '0.73rem',
                                  color: '#475569',
                                  lineHeight: 1.5,
                                }}
                              >
                                <strong style={{ color: '#0F172A', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                                  PayU Sandbox Test Mode:
                                </strong>{' '}
                                Opens VASTRA Express Test Checkout with 1-click UPI (<code style={{ color: '#0F172A' }}>anything@payu</code>), pre-filled Test Card (<code style={{ color: '#0F172A' }}>4012001037141112</code>), COD switch, and easy Return Back.
                              </div>
                              <button
                                type="button"
                                onClick={handlePlaceOrder}
                                disabled={submitting}
                                className="aura-btn aura-btn-primary"
                                style={{ padding: '0.85rem 2.5rem', fontSize: '0.8rem', letterSpacing: '0.08em' }}
                              >
                                {submitting ? 'CONNECTING TO PAYU...' : `PROCEED TO PAYU (${formatPrice(totalAmount)})`}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Option 2: Cash on Delivery */}
                    <div
                      onClick={() => setPaymentMethod('COD')}
                      style={{
                        padding: '1.25rem',
                        border: paymentMethod === 'COD' ? '2px solid #111111' : '1px solid #E5E5E5',
                        backgroundColor: paymentMethod === 'COD' ? '#FFFFFF' : '#FAFAFA',
                        cursor: 'pointer',
                        transition: 'border-color 0.2s ease',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                        <input
                          type="radio"
                          name="checkoutPaymentMethod"
                          checked={paymentMethod === 'COD'}
                          onChange={() => setPaymentMethod('COD')}
                          style={{ marginTop: '3px', cursor: 'pointer', accentColor: '#111111' }}
                        />
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <Banknote size={18} strokeWidth={1.5} />
                            <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>
                              Cash on Delivery (COD)
                            </span>
                          </div>
                          <p style={{ fontSize: '0.78rem', color: '#707070', margin: '4px 0 0 0' }}>
                            Pay with cash when the courier delivers your garments at your doorstep.
                          </p>

                          {paymentMethod === 'COD' && (
                            <div style={{ marginTop: '1.25rem' }}>
                              <button
                                type="button"
                                onClick={handlePlaceOrder}
                                disabled={submitting}
                                className="aura-btn aura-btn-primary"
                                style={{ padding: '0.85rem 2.5rem', fontSize: '0.8rem', letterSpacing: '0.08em' }}
                              >
                                {submitting ? 'CONFIRMING ORDER...' : `CONFIRM ORDER (COD)`}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Delivery Instructions */}
                  <div style={{ marginTop: '1rem', borderTop: '1px solid #F0F0F0', paddingTop: '1rem' }}>
                    <label style={{ fontSize: '0.72rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: '#707070', display: 'block', marginBottom: '0.4rem' }}>
                      Delivery Instructions (Optional)
                    </label>
                    <textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="e.g. Please leave with security guard if unavailable, or ring flat buzzer."
                      rows={2}
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        fontSize: '0.8rem',
                        border: '1px solid #E5E5E5',
                        outline: 'none',
                        resize: 'none',
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ========================================================= */}
          {/* RIGHT COLUMN: FLIPKART-STYLE STICKY PRICE DETAILS CARD    */}
          {/* ========================================================= */}
          <div
            style={{
              position: 'sticky',
              top: '90px',
              backgroundColor: '#FFFFFF',
              border: '1px solid #E5E5E5',
              boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
            }}
          >
            {/* Price Details Header */}
            <div
              style={{
                padding: '1rem 1.5rem',
                borderBottom: '1px solid #E5E5E5',
                fontSize: '0.78rem',
                fontWeight: 600,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: '#707070',
              }}
            >
              PRICE DETAILS
            </div>

            {/* Calculations Breakdown */}
            <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem', fontSize: '0.82rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#555555' }}>Price ({cart?.totalItems || 0} items)</span>
                <span>{formatPrice(totalMrp)}</span>
              </div>

              {totalDiscount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#555555' }}>Discount on MRP</span>
                  <span style={{ color: '#287D46', fontWeight: 500 }}>
                    − {formatPrice(totalDiscount)}
                  </span>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#555555' }}>Delivery Charges</span>
                <span>
                  {deliveryCharge === 0 ? (
                    <span>
                      <span style={{ textDecoration: 'line-through', color: '#707070', marginRight: '6px' }}>₹99</span>
                      <strong style={{ color: '#287D46' }}>FREE</strong>
                    </span>
                  ) : (
                    <span>{formatPrice(deliveryCharge)}</span>
                  )}
                </span>
              </div>

              {/* Total Payable Amount */}
              <div
                style={{
                  borderTop: '1px dashed #E5E5E5',
                  paddingTop: '1rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                }}
              >
                <span style={{ fontSize: '0.92rem', fontWeight: 600, textTransform: 'uppercase' }}>
                  Total Payable
                </span>
                <span style={{ fontSize: '1.3rem', fontWeight: 600 }}>
                  {formatPrice(totalAmount)}
                </span>
              </div>

              {/* Savings Banner */}
              {totalSavings > 0 && (
                <div
                  style={{
                    backgroundColor: '#F0FDF4',
                    border: '1px solid #DCFCE7',
                    padding: '0.75rem',
                    color: '#166534',
                    fontSize: '0.78rem',
                    fontWeight: 500,
                    textAlign: 'center',
                  }}
                >
                  You will save {formatPrice(totalSavings)} on this order
                </div>
              )}
            </div>

            {/* Safe & Secure Footer */}
            <div
              style={{
                padding: '1rem 1.5rem',
                backgroundColor: '#FAFAFA',
                borderTop: '1px solid #E5E5E5',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                fontSize: '0.72rem',
                color: '#707070',
              }}
            >
              <ShieldCheck size={20} color="#707070" />
              <span>
                Safe and Secure Payments. Easy 14-day returns. 100% Authentic VASTRA Garments.
              </span>
            </div>
          </div>
        </div>
      </main>

      {/* Confetti Celebration Modal with Exact 5-Second Countdown Auto-Redirect */}
      {successOrder && (
        <OrderSuccessModal
          order={successOrder}
          onClose={() => navigate('/orders')}
        />
      )}
    </div>
    </PageTransition>
  );
}
