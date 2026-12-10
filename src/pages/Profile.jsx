import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import CustomerHeader from '../components/CustomerHeader';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';
import AddressFormSection from '../components/common/AddressFormSection';
import {
  extractTenDigitIndianMobile,
  formatIndianMobileWithCode,
  isValidIndianMobile10,
  isValidIndianPincode6,
  sanitizePincode6,
  displayIndianMobile,
} from '../utils/addressHelpers';
import {
  getAddresses,
  addAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
  changePassword,
  getOrders,
  getUserNotificationProfile,
  updateNotificationPreferences,
} from '../services/api';
import {
  User,
  MapPin,
  Plus,
  Trash2,
  Edit2,
  Key,
  LogOut,
  X,
  Check,
  Shield,
  Ruler,
  ShoppingBag,
  Heart,
  Sparkles,
  Scissors,
  CheckCircle2,
  Sliders,
  ChevronRight,
  Package,
  Bell,
  Mail,
  MessageCircle,
} from 'lucide-react';

export default function Profile() {
  const { user, currentUser, authToken, isAuthenticated, logout, updateUser } = useAuth();
  const { wishlistCount } = useWishlist();
  const navigate = useNavigate();

  const activeUser = user || currentUser;

  // Active Tab: 'passport', 'addresses', 'security', 'concierge'
  const [activeTab, setActiveTab] = useState('passport');

  // Addresses State
  const [addresses, setAddresses] = useState([]);
  const [loadingAddresses, setLoadingAddresses] = useState(true);

  // Wardrobe / Activity Counts
  const [wardrobeCount, setWardrobeCount] = useState(0);
  const [activeOrdersCount, setActiveOrdersCount] = useState(0);

  // Sizing & Fit Passport State (Persisted in localStorage)
  const [sizePassport, setSizePassport] = useState(() => {
    const saved = localStorage.getItem('vastra_size_passport');
    if (saved) {
      try { return JSON.parse(saved); } catch {}
    }
    return {
      topSize: 'M',
      bottomSize: '32',
      shoeSize: '42',
      fitPreference: 'Tailored Architectural Fit',
      favoriteFabrics: ['Pure Linen', 'Super 130s Merino Wool'],
      styleAesthetic: ['Minimalist Monochrome', 'Neutral Tailoring'],
      heightCm: '178',
      chestCm: '98',
      waistCm: '82',
    };
  });
  const [passportSavedMsg, setPassportSavedMsg] = useState(false);

  // Address modal/form
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [addressError, setAddressError] = useState('');
  const [addressSaving, setAddressSaving] = useState(false);
  const [addressForm, setAddressForm] = useState({
    fullName: activeUser?.fullName || '',
    mobileNumber: extractTenDigitIndianMobile(activeUser?.phone || activeUser?.phoneNumber || ''),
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

  // Edit Personal Profile Modal
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileForm, setProfileForm] = useState({
    fullName: activeUser?.fullName || '',
    phoneNumber: activeUser?.phone || activeUser?.phoneNumber || '',
  });

  // Change password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwLoading, setPwLoading] = useState(false);
  const [pwSuccess, setPwSuccess] = useState('');
  const [pwError, setPwError] = useState('');

  // Customer Notification Preferences (Transactional vs Marketing strictly separated)
  const [notifPrefs, setNotifPrefs] = useState({
    whatsappOrderUpdatesOptIn: activeUser?.whatsappOrderUpdatesOptIn ?? true,
    whatsappMarketingOptIn: activeUser?.whatsappMarketingOptIn ?? false,
  });
  const [notifContactInfo, setNotifContactInfo] = useState({
    email: activeUser?.email || '',
    phone: activeUser?.phone || activeUser?.phoneNumber || '',
  });
  const [notifSaving, setNotifSaving] = useState(false);
  const [notifFeedback, setNotifFeedback] = useState({ type: '', text: '' });

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: '/profile' } });
      return;
    }

    async function loadData() {
      try {
        setLoadingAddresses(true);
        const [addrs, ordersData, profileData] = await Promise.all([
          getAddresses(authToken).catch(() => []),
          getOrders({ size: 30 }, authToken).catch(() => ({ content: [] })),
          getUserNotificationProfile(authToken).catch(() => null),
        ]);
        if (profileData) {
          setNotifPrefs({
            whatsappOrderUpdatesOptIn: profileData.whatsappOrderUpdatesOptIn ?? true,
            whatsappMarketingOptIn: profileData.whatsappMarketingOptIn ?? false,
          });
          setNotifContactInfo({
            email: profileData.email || activeUser?.email || '',
            phone: profileData.phoneNumber || profileData.phone || activeUser?.phone || '',
          });
        }
        setAddresses(addrs || []);

        const ordersList = ordersData?.content || [];
        let itemsCount = 0;
        let activeCount = 0;
        ordersList.forEach((ord) => {
          if (ord.orderStatus !== 'CANCELLED') {
            itemsCount += ord.itemCount || (ord.items?.length || 1);
            if (['ORDER_PLACED', 'CONFIRMED', 'SHIPPED', 'PROCESSING'].includes(ord.orderStatus)) {
              activeCount++;
            }
          }
        });
        setWardrobeCount(itemsCount);
        setActiveOrdersCount(activeCount);
      } catch (err) {
        console.error('Failed to load profile data:', err);
      } finally {
        setLoadingAddresses(false);
      }
    }

    loadData();
  }, [isAuthenticated, authToken, navigate]);

  const handleSaveSizePassport = (e) => {
    e.preventDefault();
    localStorage.setItem('vastra_size_passport', JSON.stringify(sizePassport));
    setPassportSavedMsg(true);
    setTimeout(() => setPassportSavedMsg(false), 3500);
  };

  const handleToggleFabric = (fabric) => {
    setSizePassport((prev) => {
      const exists = prev.favoriteFabrics.includes(fabric);
      return {
        ...prev,
        favoriteFabrics: exists
          ? prev.favoriteFabrics.filter((f) => f !== fabric)
          : [...prev.favoriteFabrics, fabric],
      };
    });
  };

  const handleToggleAesthetic = (tag) => {
    setSizePassport((prev) => {
      const exists = prev.styleAesthetic.includes(tag);
      return {
        ...prev,
        styleAesthetic: exists
          ? prev.styleAesthetic.filter((t) => t !== tag)
          : [...prev.styleAesthetic, tag],
      };
    });
  };

  const handleOpenNewAddress = () => {
    setEditingAddressId(null);
    setAddressError('');
    setAddressForm({
      fullName: activeUser?.fullName || '',
      mobileNumber: extractTenDigitIndianMobile(activeUser?.phone || activeUser?.phoneNumber || ''),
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
    setShowAddressModal(true);
  };

  const handleEditAddress = (addr) => {
    setEditingAddressId(addr.id);
    setAddressError('');
    const rawType = String(addr.addressType || 'HOME').toUpperCase();
    setAddressForm({
      fullName: addr.fullName || '',
      mobileNumber: extractTenDigitIndianMobile(addr.mobileNumber || ''),
      streetAddress: addr.streetAddress || '',
      apartmentSuite: addr.apartmentSuite || '',
      buildingName: addr.buildingName || '',
      landmark: addr.landmark || '',
      city: addr.city || '',
      state: addr.state || '',
      postalCode: sanitizePincode6(addr.postalCode || ''),
      country: addr.country || 'India',
      addressType: rawType === 'OFFICE' ? 'WORK' : rawType,
      isDefault: Boolean(addr.isDefault || addr.default),
      latitude: addr.latitude ?? null,
      longitude: addr.longitude ?? null,
    });
    setShowAddressModal(true);
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    if (addressSaving) return;
    if (!e.nativeEvent?.submitter && document.activeElement?.id?.endsWith('-pincode')) {
      return;
    }
    if (!addressForm.fullName.trim()) {
      setAddressError('Please enter recipient full name.');
      return;
    }
    if (!isValidIndianMobile10(addressForm.mobileNumber)) {
      setAddressError('Please enter a valid 10-digit Indian mobile number after +91.');
      return;
    }
    if (!addressForm.apartmentSuite.trim()) {
      setAddressError('Please enter your House / Flat / Door number.');
      return;
    }
    if (!addressForm.streetAddress.trim() || !addressForm.city.trim() || !addressForm.state.trim()) {
      setAddressError('Please complete street/area, city, and state.');
      return;
    }
    if (!isValidIndianPincode6(addressForm.postalCode)) {
      setAddressError('Please enter a valid 6-digit Indian pincode.');
      return;
    }

    const normalizedType = ['HOME', 'WORK', 'OTHER'].includes(String(addressForm.addressType || '').toUpperCase())
      ? String(addressForm.addressType).toUpperCase()
      : 'HOME';

    const payload = {
      ...addressForm,
      fullName: addressForm.fullName.trim(),
      mobileNumber: formatIndianMobileWithCode(addressForm.mobileNumber),
      streetAddress: addressForm.streetAddress.trim(),
      apartmentSuite: addressForm.apartmentSuite.trim(),
      buildingName: addressForm.buildingName ? addressForm.buildingName.trim() : '',
      landmark: addressForm.landmark ? addressForm.landmark.trim() : '',
      city: addressForm.city.trim(),
      state: addressForm.state.trim(),
      postalCode: sanitizePincode6(addressForm.postalCode),
      country: addressForm.country ? addressForm.country.trim() : 'India',
      addressType: normalizedType,
      latitude:
        addressForm.latitude !== null && addressForm.latitude !== '' && !Number.isNaN(Number(addressForm.latitude))
          ? Number(addressForm.latitude)
          : null,
      longitude:
        addressForm.longitude !== null && addressForm.longitude !== '' && !Number.isNaN(Number(addressForm.longitude))
          ? Number(addressForm.longitude)
          : null,
    };

    try {
      setAddressSaving(true);
      setAddressError('');
      if (editingAddressId) {
        const updated = await updateAddress(editingAddressId, payload, authToken);
        setAddresses((prev) =>
          prev.map((a) => {
            if (a.id === editingAddressId) return updated;
            return payload.isDefault ? { ...a, isDefault: false, default: false } : a;
          })
        );
      } else {
        const created = await addAddress(payload, authToken);
        setAddresses((prev) => {
          const base = payload.isDefault ? prev.map((a) => ({ ...a, isDefault: false, default: false })) : prev;
          return [...base, created];
        });
      }
      setShowAddressModal(false);
    } catch (err) {
      setAddressError(err.message || 'Failed to save address');
    } finally {
      setAddressSaving(false);
    }
  };

  const handleDeleteAddress = async (id) => {
    if (!window.confirm('Delete this delivery destination?')) return;
    try {
      await deleteAddress(id, authToken);
      setAddresses((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      alert(err.message || 'Failed to delete address');
    }
  };

  const handleSetDefault = async (id) => {
    try {
      await setDefaultAddress(id, authToken);
      setAddresses((prev) =>
        prev.map((a) => ({
          ...a,
          isDefault: a.id === id,
        }))
      );
    } catch (err) {
      alert(err.message || 'Failed to set default address');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setPwError('New passwords do not match');
      return;
    }
    try {
      setPwLoading(true);
      setPwError('');
      setPwSuccess('');
      await changePassword({ currentPassword, newPassword, confirmPassword }, authToken);
      setPwSuccess('Password successfully updated.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setPwSuccess(''), 4000);
    } catch (err) {
      setPwError(err.message || 'Failed to update password');
    } finally {
      setPwLoading(false);
    }
  };

  // Generate unique member reference
  const memberCode = `VAS-${String(activeUser?.id || 1).padStart(4, '0')}-${(activeUser?.fullName || 'VIP').slice(0, 3).toUpperCase()}`;

  return (
    <div style={{ backgroundColor: '#FFFFFF', minHeight: '100vh', color: '#111111' }}>
      <CustomerHeader />

      <main className="vastra-profile-main" style={{ maxWidth: '1350px', margin: '3rem auto 7rem auto', padding: '0 2rem' }}>
        {/* 1. Distinctive VASTRA Atelier Privilege Card */}
        <div
          className="vastra-profile-card"
          style={{
            background: 'linear-gradient(135deg, #111111 0%, #1c1c1c 50%, #0a0a0a 100%)',
            color: '#FFFFFF',
            border: '1px solid #2b2b2b',
            padding: '2.5rem',
            marginBottom: '3rem',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {/* Subtle background monogram watermark */}
          <div
            style={{
              position: 'absolute',
              right: '-20px',
              bottom: '-40px',
              fontSize: '14rem',
              fontWeight: 800,
              fontFamily: 'serif',
              color: 'rgba(255, 255, 255, 0.025)',
              userSelect: 'none',
              pointerEvents: 'none',
              lineHeight: 1,
            }}
          >
            V
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              flexWrap: 'wrap',
              gap: '2rem',
              position: 'relative',
              zIndex: 2,
            }}
          >
            {/* Left: Member Identity */}
            <div style={{ display: 'flex', gap: '2rem', alignItems: 'center' }}>
              <div
                style={{
                  width: '84px',
                  height: '84px',
                  borderRadius: '50%',
                  border: '2px solid rgba(255, 255, 255, 0.2)',
                  backgroundColor: '#000000',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '2rem',
                  fontWeight: 300,
                  letterSpacing: '0.05em',
                  color: '#FFFFFF',
                  boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
                  flexShrink: 0,
                }}
              >
                {activeUser?.fullName ? activeUser.fullName.charAt(0).toUpperCase() : 'V'}
              </div>

              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
                  <span
                    style={{
                      fontSize: '0.65rem',
                      letterSpacing: '0.22em',
                      textTransform: 'uppercase',
                      padding: '3px 8px',
                      backgroundColor: 'rgba(255, 255, 255, 0.12)',
                      color: '#E5E5E5',
                      border: '1px solid rgba(255, 255, 255, 0.18)',
                    }}
                  >
                    BLACK EDITION MEMBER
                  </span>
                  <span style={{ fontSize: '0.72rem', color: '#888888', letterSpacing: '0.08em', fontFamily: 'monospace' }}>
                    {memberCode}
                  </span>
                </div>

                <h1 style={{ fontSize: '2rem', fontWeight: 300, letterSpacing: '0.04em', margin: '0.2rem 0' }}>
                  {activeUser?.fullName || 'Sartorial Member'}
                </h1>

                <p style={{ margin: 0, fontSize: '0.82rem', color: '#AAAAAA', letterSpacing: '0.02em' }}>
                  {activeUser?.email || activeUser?.phone}
                </p>
              </div>
            </div>

            {/* Right: Actions */}
            <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap' }}>
              <Link
                to="/orders"
                style={{
                  padding: '0.75rem 1.4rem',
                  fontSize: '0.72rem',
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  border: '1px solid rgba(255,255,255,0.3)',
                  color: '#FFFFFF',
                  textDecoration: 'none',
                  backgroundColor: 'transparent',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  transition: 'all 0.2s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.borderColor = '#FFFFFF')}
                onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.3)')}
              >
                <Package size={14} /> MY ORDERS
              </Link>

              <button
                type="button"
                onClick={logout}
                style={{
                  padding: '0.75rem 1.4rem',
                  fontSize: '0.72rem',
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  border: '1px solid rgba(239, 68, 68, 0.4)',
                  color: '#EF4444',
                  backgroundColor: 'transparent',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  transition: 'all 0.2s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.1)')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
              >
                <LogOut size={14} /> SIGN OUT
              </button>
            </div>
          </div>

          {/* Member Privileges Footer Strip */}
          <div
            style={{
              marginTop: '2.5rem',
              paddingTop: '1.5rem',
              borderTop: '1px solid rgba(255, 255, 255, 0.08)',
              display: 'flex',
              gap: '2.5rem',
              flexWrap: 'wrap',
              fontSize: '0.74rem',
              color: '#CCCCCC',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Scissors size={14} color="#D4AF37" />
              <span>Complimentary Bespoke Alterations</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Sparkles size={14} color="#D4AF37" />
              <span>Priority 24h Atelier Dispatch</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CheckCircle2 size={14} color="#D4AF37" />
              <span>30-Day In-House Return Privilege</span>
            </div>
          </div>
        </div>

        {/* 2. Interactive Wardrobe Metric Tiles */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '1.25rem',
            marginBottom: '3rem',
          }}
        >
          {/* Tile 1: Wardrobe Items */}
          <Link
            to="/orders"
            style={{
              padding: '1.5rem',
              backgroundColor: '#F7F7F7',
              border: '1px solid #E5E5E5',
              textDecoration: 'none',
              color: '#111111',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              transition: 'border-color 0.2s ease',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.72rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: '#707070' }}>
                WARDROBE GARMENTS
              </span>
              <ShoppingBag size={18} strokeWidth={1.5} color="#111111" />
            </div>
            <div style={{ marginTop: '1.25rem' }}>
              <span style={{ fontSize: '2rem', fontWeight: 300, display: 'block', lineHeight: 1 }}>
                {wardrobeCount}
              </span>
              <span style={{ fontSize: '0.72rem', color: '#707070', marginTop: '6px', display: 'block' }}>
                View complete garment history &rarr;
              </span>
            </div>
          </Link>

          {/* Tile 2: Saved Wishlist */}
          <Link
            to="/wishlist"
            style={{
              padding: '1.5rem',
              backgroundColor: '#F7F7F7',
              border: '1px solid #E5E5E5',
              textDecoration: 'none',
              color: '#111111',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.72rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: '#707070' }}>
                WISHLIST CURATION
              </span>
              <Heart size={18} strokeWidth={1.5} color="#C62828" fill="#C62828" />
            </div>
            <div style={{ marginTop: '1.25rem' }}>
              <span style={{ fontSize: '2rem', fontWeight: 300, display: 'block', lineHeight: 1 }}>
                {wishlistCount}
              </span>
              <span style={{ fontSize: '0.72rem', color: '#707070', marginTop: '6px', display: 'block' }}>
                Explore saved garments &rarr;
              </span>
            </div>
          </Link>

          {/* Tile 3: Active Dispatches */}
          <Link
            to="/orders"
            style={{
              padding: '1.5rem',
              backgroundColor: '#F7F7F7',
              border: '1px solid #E5E5E5',
              textDecoration: 'none',
              color: '#111111',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.72rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: '#707070' }}>
                ACTIVE DISPATCHES
              </span>
              <Package size={18} strokeWidth={1.5} color="#111111" />
            </div>
            <div style={{ marginTop: '1.25rem' }}>
              <span style={{ fontSize: '2rem', fontWeight: 300, display: 'block', lineHeight: 1 }}>
                {activeOrdersCount}
              </span>
              <span style={{ fontSize: '0.72rem', color: '#707070', marginTop: '6px', display: 'block' }}>
                {activeOrdersCount > 0 ? 'In transit / preparing' : 'No pending deliveries'}
              </span>
            </div>
          </Link>

          {/* Tile 4: Size Passport Status */}
          <div
            onClick={() => setActiveTab('passport')}
            style={{
              padding: '1.5rem',
              backgroundColor: '#111111',
              color: '#FFFFFF',
              border: '1px solid #111111',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              cursor: 'pointer',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.72rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: '#AAAAAA' }}>
                SIZE PASSPORT
              </span>
              <Ruler size={18} strokeWidth={1.5} color="#FFFFFF" />
            </div>
            <div style={{ marginTop: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '1.35rem', fontWeight: 400, letterSpacing: '0.04em' }}>
                  {sizePassport.topSize} / {sizePassport.bottomSize}
                </span>
                <span style={{ fontSize: '0.65rem', backgroundColor: '#287D46', color: '#FFFFFF', padding: '2px 6px', letterSpacing: '0.05em' }}>
                  ACTIVE
                </span>
              </div>
              <span style={{ fontSize: '0.72rem', color: '#AAAAAA', marginTop: '6px', display: 'block' }}>
                Click to edit fit & silhouette &rarr;
              </span>
            </div>
          </div>
        </div>

        {/* 3. Navigation Tabs for Sections */}
        <div
          style={{
            display: 'flex',
            gap: '1rem',
            borderBottom: '1px solid #E5E5E5',
            marginBottom: '3rem',
            overflowX: 'auto',
          }}
        >
          {[
            { id: 'passport', label: 'SARTORIAL SIZE PASSPORT', icon: Ruler },
            { id: 'addresses', label: `DELIVERY DESTINATIONS (${addresses.length})`, icon: MapPin },
            { id: 'notifications', label: 'NOTIFICATION PREFERENCES', icon: Bell },
            { id: 'security', label: 'CREDENTIALS & SECURITY', icon: Key },
            { id: 'concierge', label: 'ATELIER CARE & ALTERATIONS', icon: Scissors },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  background: 'none',
                  border: 'none',
                  borderBottom: isActive ? '2px solid #111111' : '2px solid transparent',
                  padding: '1rem 0.5rem',
                  fontSize: '0.76rem',
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  fontWeight: isActive ? 600 : 400,
                  color: isActive ? '#111111' : '#707070',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  whiteSpace: 'nowrap',
                  transition: 'all 0.2s ease',
                }}
              >
                <Icon size={15} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* ============================================================ */}
        {/* TAB 1: SARTORIAL SIZE PASSPORT (Unique Feature) */}
        {/* ============================================================ */}
        {activeTab === 'passport' && (
          <div className="vastra-profile-passport-grid">
            <div>
              <div style={{ marginBottom: '2rem' }}>
                <span className="aura-title-sub">PERSONAL MEASUREMENTS</span>
                <h2 style={{ fontSize: '1.4rem', fontWeight: 300, letterSpacing: '0.04em', textTransform: 'uppercase', margin: '0.25rem 0 0.5rem 0' }}>
                  YOUR SARTORIAL SIZE PASSPORT
                </h2>
                <p style={{ fontSize: '0.82rem', color: '#707070', lineHeight: 1.6, margin: 0 }}>
                  Save your precise tailoring measurements and silhouette preferences once. VASTRA will automatically recommend your ideal size across all luxury garments and suits.
                </p>
              </div>

              {passportSavedMsg && (
                <div style={{ padding: '0.85rem 1.25rem', backgroundColor: '#DEF7EC', color: '#03543F', fontSize: '0.8rem', marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Check size={16} /> Size passport updated! Sizing preferences saved to your VASTRA account.
                </div>
              )}

              <form onSubmit={handleSaveSizePassport} style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
                {/* 1. Tops & Blazers Size */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                    <label style={{ fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase', fontWeight: 600 }}>
                      TOPS, SHIRTS & TAILORED BLAZERS
                    </label>
                    <span style={{ fontSize: '0.75rem', color: '#707070' }}>Selected: <strong>{sizePassport.topSize}</strong></span>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {['XS', 'S', 'M', 'L', 'XL', 'XXL'].map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setSizePassport({ ...sizePassport, topSize: sz })}
                        style={{
                          minWidth: '55px',
                          padding: '10px 14px',
                          border: sizePassport.topSize === sz ? '2px solid #111111' : '1px solid #E5E5E5',
                          backgroundColor: sizePassport.topSize === sz ? '#111111' : '#FFFFFF',
                          color: sizePassport.topSize === sz ? '#FFFFFF' : '#111111',
                          fontSize: '0.8rem',
                          fontWeight: sizePassport.topSize === sz ? 600 : 400,
                          cursor: 'pointer',
                        }}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 2. Trousers / Bottoms Size */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                    <label style={{ fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase', fontWeight: 600 }}>
                      TROUSERS, CHINOS & BOTTOMS (WAIST INCHES)
                    </label>
                    <span style={{ fontSize: '0.75rem', color: '#707070' }}>Selected: <strong>{sizePassport.bottomSize} IN</strong></span>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {['28', '30', '32', '34', '36', '38', '40'].map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setSizePassport({ ...sizePassport, bottomSize: sz })}
                        style={{
                          minWidth: '55px',
                          padding: '10px 14px',
                          border: sizePassport.bottomSize === sz ? '2px solid #111111' : '1px solid #E5E5E5',
                          backgroundColor: sizePassport.bottomSize === sz ? '#111111' : '#FFFFFF',
                          color: sizePassport.bottomSize === sz ? '#FFFFFF' : '#111111',
                          fontSize: '0.8rem',
                          fontWeight: sizePassport.bottomSize === sz ? 600 : 400,
                          cursor: 'pointer',
                        }}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3. Footwear Size */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                    <label style={{ fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase', fontWeight: 600 }}>
                      FOOTWEAR (EU STANDARD)
                    </label>
                    <span style={{ fontSize: '0.75rem', color: '#707070' }}>Selected: <strong>EU {sizePassport.shoeSize}</strong></span>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {['39', '40', '41', '42', '43', '44', '45'].map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setSizePassport({ ...sizePassport, shoeSize: sz })}
                        style={{
                          minWidth: '55px',
                          padding: '10px 14px',
                          border: sizePassport.shoeSize === sz ? '2px solid #111111' : '1px solid #E5E5E5',
                          backgroundColor: sizePassport.shoeSize === sz ? '#111111' : '#FFFFFF',
                          color: sizePassport.shoeSize === sz ? '#FFFFFF' : '#111111',
                          fontSize: '0.8rem',
                          fontWeight: sizePassport.shoeSize === sz ? 600 : 400,
                          cursor: 'pointer',
                        }}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 4. Fit & Silhouette Preference */}
                <div>
                  <label style={{ fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase', fontWeight: 600, display: 'block', marginBottom: '0.75rem' }}>
                    PREFERRED GARMENT SILHOUETTE
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
                    {[
                      { name: 'Tailored Architectural Fit', desc: 'Precise shoulder lines, tapered waist, modern Italian cut.' },
                      { name: 'Relaxed Fluid Drape', desc: 'Unstructured shoulders, breathable linen, effortless ease.' },
                      { name: 'Oversized Contemporary', desc: 'Dropped shoulder seams, generous volume, avant-garde silhouette.' },
                    ].map((fit) => (
                      <div
                        key={fit.name}
                        onClick={() => setSizePassport({ ...sizePassport, fitPreference: fit.name })}
                        style={{
                          padding: '1.25rem',
                          border: sizePassport.fitPreference === fit.name ? '2px solid #111111' : '1px solid #E5E5E5',
                          backgroundColor: sizePassport.fitPreference === fit.name ? '#F7F7F7' : '#FFFFFF',
                          cursor: 'pointer',
                        }}
                      >
                        <strong style={{ fontSize: '0.85rem', display: 'block', marginBottom: '4px' }}>{fit.name}</strong>
                        <p style={{ fontSize: '0.74rem', color: '#707070', margin: 0, lineHeight: 1.4 }}>{fit.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 5. Natural Fabric Affinity */}
                <div>
                  <label style={{ fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase', fontWeight: 600, display: 'block', marginBottom: '0.75rem' }}>
                    PREFERRED TEXTILES & FABRICS (SELECT ALL THAT APPLY)
                  </label>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {[
                      'Pure Linen',
                      'Super 130s Merino Wool',
                      'Mulberry Silk',
                      'Organic Heavy Cotton',
                      'Grade-A Cashmere',
                      'Japanese Raw Denim',
                    ].map((fabric) => {
                      const isSelected = sizePassport.favoriteFabrics.includes(fabric);
                      return (
                        <button
                          key={fabric}
                          type="button"
                          onClick={() => handleToggleFabric(fabric)}
                          style={{
                            padding: '6px 14px',
                            border: isSelected ? '1px solid #111111' : '1px solid #E5E5E5',
                            backgroundColor: isSelected ? '#111111' : '#FFFFFF',
                            color: isSelected ? '#FFFFFF' : '#111111',
                            fontSize: '0.74rem',
                            letterSpacing: '0.04em',
                            cursor: 'pointer',
                          }}
                        >
                          {isSelected ? '✓ ' : '+ '}{fabric}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="submit"
                  className="aura-btn aura-btn-primary"
                  style={{ padding: '1rem 2.5rem', fontSize: '0.8rem', alignSelf: 'flex-start' }}
                >
                  SAVE SARTORIAL PASSPORT
                </button>
              </form>
            </div>

            {/* Right: Sizing Assistant Card & Atelier Alterations Info */}
            <div style={{ backgroundColor: '#F7F7F7', border: '1px solid #E5E5E5', padding: '2rem' }}>
              <span className="aura-title-sub">ATELIER ASSURANCE</span>
              <h3 style={{ fontSize: '1rem', letterSpacing: '0.08em', textTransform: 'uppercase', margin: '0.25rem 0 1rem 0' }}>
                PERFECT FIT COMMITMENT
              </h3>
              <p style={{ fontSize: '0.8rem', color: '#707070', lineHeight: 1.6, marginBottom: '1.5rem' }}>
                All VASTRA garments are constructed with 2-inch bespoke inlay allowances inside the seams, allowing custom tapering or letting out at any luxury atelier.
              </p>

              <div style={{ borderTop: '1px solid #E5E5E5', paddingTop: '1.25rem', marginBottom: '1.5rem' }}>
                <span style={{ fontSize: '0.72rem', letterSpacing: '0.1em', textTransform: 'uppercase', fontWeight: 600, display: 'block', marginBottom: '6px' }}>
                  YOUR ACTIVE SIZING SUMMARY:
                </span>
                <div style={{ fontSize: '0.8rem', color: '#111111', lineHeight: 1.7 }}>
                  <div>• Tops / Blazers: <strong>{sizePassport.topSize}</strong></div>
                  <div>• Bottoms: <strong>{sizePassport.bottomSize} In</strong></div>
                  <div>• Footwear: <strong>EU {sizePassport.shoeSize}</strong></div>
                  <div>• Silhouette: <strong>{sizePassport.fitPreference}</strong></div>
                </div>
              </div>

              <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E5E5E5', padding: '1.25rem' }}>
                <strong style={{ fontSize: '0.8rem', letterSpacing: '0.06em', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Scissors size={14} /> FREE BESPOKE ALTERATIONS
                </strong>
                <p style={{ fontSize: '0.74rem', color: '#707070', margin: '6px 0 0 0', lineHeight: 1.5 }}>
                  Need trousers hemmed or sleeves tapered? Complimentary adjustments are provided on all orders within 30 days.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 2: DELIVERY DESTINATIONS (Address Book) */}
        {/* ============================================================ */}
        {activeTab === 'addresses' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', borderBottom: '1px solid #E5E5E5', paddingBottom: '1rem' }}>
              <div>
                <span className="aura-title-sub">SHIPPING LOGISTICS</span>
                <h2 style={{ fontSize: '1.4rem', fontWeight: 300, letterSpacing: '0.04em', textTransform: 'uppercase', margin: '0.2rem 0 0 0' }}>
                  DELIVERY DESTINATIONS ({addresses.length})
                </h2>
              </div>
              <button
                onClick={handleOpenNewAddress}
                className="aura-btn aura-btn-primary"
                style={{ padding: '0.75rem 1.5rem', fontSize: '0.74rem' }}
              >
                <Plus size={14} /> ADD NEW DESTINATION
              </button>
            </div>

            {loadingAddresses ? (
              <div style={{ padding: '4rem', textAlign: 'center', color: '#707070', fontSize: '0.85rem' }}>
                LOADING ADDRESSES...
              </div>
            ) : addresses.length === 0 ? (
              <div style={{ padding: '4rem 2rem', backgroundColor: '#F7F7F7', textAlign: 'center', border: '1px solid #E5E5E5' }}>
                <MapPin size={40} strokeWidth={1} style={{ opacity: 0.3, marginBottom: '1rem' }} />
                <h3 style={{ fontSize: '1.1rem', fontWeight: 400, textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 0.5rem 0' }}>
                  NO SAVED DESTINATIONS
                </h3>
                <p style={{ fontSize: '0.82rem', color: '#707070', maxWidth: '400px', margin: '0 auto 1.5rem auto' }}>
                  Save your home, office, or atelier shipping address for express 1-click checkout on your next garment order.
                </p>
                <button onClick={handleOpenNewAddress} className="aura-btn aura-btn-primary" style={{ padding: '0.75rem 1.75rem', fontSize: '0.75rem' }}>
                  REGISTER ADDRESS
                </button>
              </div>
            ) : (
              <div className="vastra-profile-addr-grid">
                {addresses.map((addr) => (
                  <div
                    key={addr.id}
                    style={{
                      padding: '1.75rem',
                      border: addr.isDefault ? '2px solid #111111' : '1px solid #E5E5E5',
                      backgroundColor: '#FFFFFF',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      position: 'relative',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                        <span style={{ fontSize: '0.68rem', letterSpacing: '0.12em', textTransform: 'uppercase', color: '#707070' }}>
                          {addr.addressType || 'HOME'} DESTINATION
                        </span>
                        {addr.isDefault && (
                          <span style={{ fontSize: '0.65rem', backgroundColor: '#111111', color: '#FFFFFF', padding: '3px 8px', letterSpacing: '0.08em', fontWeight: 600 }}>
                            DEFAULT
                          </span>
                        )}
                      </div>

                      <h4 style={{ fontSize: '1rem', fontWeight: 500, margin: '0 0 0.5rem 0' }}>
                        {addr.fullName}
                      </h4>
                      <p style={{ fontSize: '0.82rem', color: '#707070', lineHeight: 1.6, margin: 0 }}>
                        {addr.apartmentSuite ? `${addr.apartmentSuite}, ` : ''}
                        {addr.buildingName ? `${addr.buildingName}, ` : ''}
                        {addr.streetAddress}
                        {addr.landmark ? ` (Near ${addr.landmark})` : ''}<br />
                        {addr.city}, {addr.state} - {addr.postalCode}<br />
                        {addr.country || 'India'}
                      </p>
                      {addr.latitude != null && addr.longitude != null && (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            marginTop: '0.45rem',
                            fontSize: '0.68rem',
                            color: '#065F46',
                            backgroundColor: '#ECFDF5',
                            border: '1px solid #A7F3D0',
                            padding: '2px 6px',
                            borderRadius: '2px',
                          }}
                        >
                          <MapPin size={11} /> GPS Pinned ({Number(addr.latitude).toFixed(4)}, {Number(addr.longitude).toFixed(4)})
                        </span>
                      )}
                      <span style={{ fontSize: '0.78rem', color: '#111111', display: 'block', marginTop: '0.75rem' }}>
                        Tel: {displayIndianMobile(addr.mobileNumber)}
                      </span>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #F0F0F0', paddingTop: '1rem', marginTop: '1.5rem' }}>
                      {!addr.isDefault ? (
                        <button
                          onClick={() => handleSetDefault(addr.id)}
                          style={{ background: 'none', border: 'none', fontSize: '0.72rem', color: '#111111', textDecoration: 'underline', cursor: 'pointer', padding: 0 }}
                        >
                          SET AS DEFAULT
                        </button>
                      ) : (
                        <span style={{ fontSize: '0.72rem', color: '#287D46', fontWeight: 600 }}>
                          ✓ Primary Shipping
                        </span>
                      )}

                      <div style={{ display: 'flex', gap: '0.75rem' }}>
                        <button
                          onClick={() => handleEditAddress(addr)}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#111111', padding: '4px' }}
                          title="Edit destination"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => handleDeleteAddress(addr.id)}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#C62828', padding: '4px' }}
                          title="Delete destination"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 3: CREDENTIALS & SECURITY */}
        {/* ============================================================ */}
        {activeTab === 'notifications' && (
          <div style={{ maxWidth: '760px', margin: '0 auto', backgroundColor: '#F7F7F7', border: '1px solid #E5E5E5', padding: '3rem' }}>
            <span className="aura-title-sub">COMMUNICATION CONSENT</span>
            <h2 style={{ fontSize: '1.4rem', fontWeight: 300, letterSpacing: '0.04em', textTransform: 'uppercase', margin: '0.25rem 0 0.75rem 0' }}>
              ORDER ALERTS & WHATSAPP PREFERENCES
            </h2>
            <p style={{ fontSize: '0.82rem', color: '#707070', lineHeight: 1.6, margin: '0 0 2rem 0' }}>
              Manage how VASTRA notifies you about order confirmations, PayU payment receipts, and cancellation/refund updates.
              Transactional alerts are kept strictly separate from promotional messages.
            </p>

            <div className="vastra-profile-notif-grid">
              <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E5E5E5', padding: '1rem 1.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.7rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: '#707070' }}>
                  <Mail size={13} /> REGISTERED EMAIL
                </div>
                <div style={{ fontSize: '0.9rem', fontWeight: 500, color: '#111111', marginTop: '0.35rem' }}>
                  {notifContactInfo.email || activeUser?.email || 'Not set'}
                </div>
              </div>
              <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E5E5E5', padding: '1rem 1.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.7rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: '#707070' }}>
                  <MessageCircle size={13} /> WHATSAPP MOBILE
                </div>
                <div style={{ fontSize: '0.9rem', fontWeight: 500, color: '#111111', marginTop: '0.35rem' }}>
                  {notifContactInfo.phone || activeUser?.phone || activeUser?.phoneNumber || 'Add mobile in profile or shipping address'}
                </div>
              </div>
            </div>

            {notifFeedback.text && (
              <div
                style={{
                  padding: '0.9rem 1rem',
                  marginBottom: '1.5rem',
                  fontSize: '0.82rem',
                  border: `1px solid ${notifFeedback.type === 'error' ? '#FECACA' : '#BBF7D0'}`,
                  backgroundColor: notifFeedback.type === 'error' ? '#FEF2F2' : '#F0FDF4',
                  color: notifFeedback.type === 'error' ? '#B91C1C' : '#166534',
                }}
              >
                {notifFeedback.text}
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '2rem' }}>
              <label
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: '1.5rem',
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E5E5E5',
                  padding: '1.35rem 1.5rem',
                  cursor: 'pointer',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: '#111111' }}>
                    Transactional Order Updates via WhatsApp
                  </div>
                  <p style={{ fontSize: '0.78rem', color: '#707070', margin: '0.35rem 0 0 0', lineHeight: 1.5 }}>
                    Receive instant WhatsApp notifications for order confirmations, COD/PayU verification, and order cancellations & refund status.
                  </p>
                </div>
                <input
                  type="checkbox"
                  aria-label="Transactional Order Updates via WhatsApp"
                  checked={!!notifPrefs.whatsappOrderUpdatesOptIn}
                  onChange={(e) => setNotifPrefs((prev) => ({ ...prev, whatsappOrderUpdatesOptIn: e.target.checked }))}
                  style={{ width: '18px', height: '18px', accentColor: '#111111', marginTop: '2px', flexShrink: 0 }}
                />
              </label>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: '1.5rem',
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E5E5E5',
                  padding: '1.35rem 1.5rem',
                  cursor: 'pointer',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: '#111111' }}>
                    Seasonal Lookbooks & Atelier Promotions (Optional Marketing)
                  </div>
                  <p style={{ fontSize: '0.78rem', color: '#707070', margin: '0.35rem 0 0 0', lineHeight: 1.5 }}>
                    Receive occasional WhatsApp invitations to private archive releases and seasonal lookbooks. Completely independent from order updates.
                  </p>
                </div>
                <input
                  type="checkbox"
                  aria-label="Optional WhatsApp Marketing Updates"
                  checked={!!notifPrefs.whatsappMarketingOptIn}
                  onChange={(e) => setNotifPrefs((prev) => ({ ...prev, whatsappMarketingOptIn: e.target.checked }))}
                  style={{ width: '18px', height: '18px', accentColor: '#111111', marginTop: '2px', flexShrink: 0 }}
                />
              </label>
            </div>

            <button
              type="button"
              disabled={notifSaving}
              onClick={async () => {
                try {
                  setNotifSaving(true);
                  setNotifFeedback({ type: '', text: '' });
                  const updatedProfile = await updateNotificationPreferences(notifPrefs, authToken);
                  if (updatedProfile) {
                    setNotifPrefs({
                      whatsappOrderUpdatesOptIn: updatedProfile.whatsappOrderUpdatesOptIn ?? true,
                      whatsappMarketingOptIn: updatedProfile.whatsappMarketingOptIn ?? false,
                    });
                    if (updateUser && activeUser) {
                      updateUser({
                        ...activeUser,
                        whatsappOrderUpdatesOptIn: updatedProfile.whatsappOrderUpdatesOptIn,
                        whatsappMarketingOptIn: updatedProfile.whatsappMarketingOptIn,
                      });
                    }
                  }
                  setNotifFeedback({ type: 'success', text: 'Your notification preferences have been saved.' });
                } catch (err) {
                  setNotifFeedback({ type: 'error', text: err.message || 'Unable to update preferences right now.' });
                } finally {
                  setNotifSaving(false);
                }
              }}
              className="aura-btn aura-btn-primary"
              style={{ padding: '0.9rem 2.25rem' }}
            >
              {notifSaving ? 'SAVING PREFERENCES...' : 'SAVE NOTIFICATION PREFERENCES'}
            </button>
          </div>
        )}

        {activeTab === 'security' && (
          <div style={{ maxWidth: '650px', margin: '0 auto', backgroundColor: '#F7F7F7', border: '1px solid #E5E5E5', padding: '3rem' }}>
            <span className="aura-title-sub">ACCOUNT PROTECTION</span>
            <h2 style={{ fontSize: '1.4rem', fontWeight: 300, letterSpacing: '0.04em', textTransform: 'uppercase', margin: '0.25rem 0 1rem 0' }}>
              UPDATE ACCESS CREDENTIALS
            </h2>
            <p style={{ fontSize: '0.82rem', color: '#707070', lineHeight: 1.6, marginBottom: '2rem' }}>
              Ensure your VASTRA account is secured with a modern alphanumeric passphrase containing at least 8 characters.
            </p>

            {pwSuccess && (
              <div style={{ padding: '0.85rem', backgroundColor: '#DEF7EC', color: '#03543F', fontSize: '0.8rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Check size={16} /> {pwSuccess}
              </div>
            )}

            {pwError && (
              <div style={{ padding: '0.85rem', backgroundColor: '#FDE8E8', color: '#C62828', fontSize: '0.8rem', marginBottom: '1.5rem' }}>
                {pwError}
              </div>
            )}

            <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div>
                <label style={{ fontSize: '0.72rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: '#707070', display: 'block', marginBottom: '6px' }}>
                  CURRENT PASSPHRASE
                </label>
                <input
                  type="password"
                  required
                  placeholder="ENTER CURRENT PASSWORD"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  style={{ width: '100%', padding: '0.85rem', fontSize: '0.8rem', border: '1px solid #E5E5E5', backgroundColor: '#FFFFFF', outline: 'none' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.72rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: '#707070', display: 'block', marginBottom: '6px' }}>
                  NEW PASSPHRASE
                </label>
                <input
                  type="password"
                  required
                  placeholder="MINIMUM 8 CHARACTERS"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  style={{ width: '100%', padding: '0.85rem', fontSize: '0.8rem', border: '1px solid #E5E5E5', backgroundColor: '#FFFFFF', outline: 'none' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.72rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: '#707070', display: 'block', marginBottom: '6px' }}>
                  CONFIRM NEW PASSPHRASE
                </label>
                <input
                  type="password"
                  required
                  placeholder="REPEAT NEW PASSWORD"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  style={{ width: '100%', padding: '0.85rem', fontSize: '0.8rem', border: '1px solid #E5E5E5', backgroundColor: '#FFFFFF', outline: 'none' }}
                />
              </div>

              <button
                type="submit"
                disabled={pwLoading}
                className="aura-btn aura-btn-primary aura-btn-full"
                style={{ padding: '1rem', fontSize: '0.8rem', marginTop: '0.5rem' }}
              >
                {pwLoading ? 'UPDATING CREDENTIALS...' : 'CONFIRM PASSWORD UPDATE'}
              </button>
            </form>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 4: ATELIER CARE & CONCIERGE */}
        {/* ============================================================ */}
        {activeTab === 'concierge' && (
          <div className="vastra-profile-concierge-grid">
            <div style={{ backgroundColor: '#F7F7F7', border: '1px solid #E5E5E5', padding: '2.5rem' }}>
              <span className="aura-title-sub">BESPOKE SERVICES</span>
              <h2 style={{ fontSize: '1.4rem', fontWeight: 300, letterSpacing: '0.04em', textTransform: 'uppercase', margin: '0.25rem 0 1rem 0' }}>
                ATELIER ALTERATIONS SERVICE
              </h2>
              <p style={{ fontSize: '0.82rem', color: '#707070', lineHeight: 1.7, marginBottom: '1.5rem' }}>
                Every garment is an investment. Our master tailors provide complimentary alterations on all VASTRA pieces to ensure your silhouette is immaculate.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', borderTop: '1px solid #E5E5E5', paddingTop: '1.5rem' }}>
                <div>
                  <strong style={{ fontSize: '0.82rem', letterSpacing: '0.04em', display: 'block' }}>1. Trouser Hemming & Inseam Adjustments</strong>
                  <span style={{ fontSize: '0.74rem', color: '#707070' }}>Complimentary within 30 days of delivery.</span>
                </div>
                <div>
                  <strong style={{ fontSize: '0.82rem', letterSpacing: '0.04em', display: 'block' }}>2. Blazer Sleeve & Waist Tapering</strong>
                  <span style={{ fontSize: '0.74rem', color: '#707070' }}>Bespoke fit adjustments with original horn button preserves.</span>
                </div>
                <div>
                  <strong style={{ fontSize: '0.82rem', letterSpacing: '0.04em', display: 'block' }}>3. Garment Restoration & Stitching</strong>
                  <span style={{ fontSize: '0.74rem', color: '#707070' }}>Button replacements and seam reinforcing for lifetime longevity.</span>
                </div>
              </div>
            </div>

            <div style={{ backgroundColor: '#111111', color: '#FFFFFF', border: '1px solid #111111', padding: '2.5rem' }}>
              <span style={{ fontSize: '0.7rem', letterSpacing: '0.2em', textTransform: 'uppercase', color: '#AAAAAA' }}>
                CLIENT SERVICES
              </span>
              <h2 style={{ fontSize: '1.4rem', fontWeight: 300, letterSpacing: '0.04em', textTransform: 'uppercase', margin: '0.25rem 0 1rem 0' }}>
                VASTRA CONCIERGE DESK
              </h2>
              <p style={{ fontSize: '0.82rem', color: '#AAAAAA', lineHeight: 1.7, marginBottom: '2rem' }}>
                Our fashion advisors and styling concierges are available 7 days a week to assist with styling combinations, sizing advice, and order tracking.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', fontSize: '0.82rem', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '1.5rem' }}>
                <div>
                  <span style={{ color: '#888888', display: 'block', fontSize: '0.7rem', textTransform: 'uppercase' }}>ATELIER EMAIL</span>
                  <span>concierge@vastra-atelier.com</span>
                </div>
                <div>
                  <span style={{ color: '#888888', display: 'block', fontSize: '0.7rem', textTransform: 'uppercase' }}>DIRECT STYLIST LINE</span>
                  <span>+91 (0) 80 4920 1800</span>
                </div>
                <div>
                  <span style={{ color: '#888888', display: 'block', fontSize: '0.7rem', textTransform: 'uppercase' }}>HOURS OF ATELIER SERVICE</span>
                  <span>Monday – Sunday, 09:00 – 21:00 IST</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Address Edit/Add Modal */}
      {showAddressModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingAddressId ? 'Edit Delivery Destination' : 'New Delivery Destination'}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 2000,
            padding: '1rem',
          }}
          onClick={() => setShowAddressModal(false)}
        >
          <div
            className="vastra-address-modal"
            style={{
              backgroundColor: '#FFFFFF',
              maxWidth: '640px',
              width: '100%',
              maxHeight: '92dvh',
              overflowY: 'auto',
              padding: '2rem',
              borderRadius: '4px',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1rem', letterSpacing: '0.08em', textTransform: 'uppercase', margin: 0 }}>
                {editingAddressId ? 'EDIT DESTINATION' : 'NEW DELIVERY DESTINATION'}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddressModal(false)}
                aria-label="Close address dialog"
                className="vastra-touch-btn"
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '8px', minWidth: '40px', minHeight: '40px' }}
              >
                <X size={20} />
              </button>
            </div>

            <AddressFormSection
              idPrefix="profile-addr"
              form={addressForm}
              onUpdateFields={(patch) => setAddressForm((prev) => ({ ...prev, ...patch }))}
              onSubmit={handleSaveAddress}
              onCancel={() => setShowAddressModal(false)}
              submitting={addressSaving}
              errorMsg={addressError}
              submitLabel="SAVE DESTINATION"
              cancelLabel="CANCEL"
              authToken={authToken}
            />
          </div>
        </div>
      )}
    </div>
  );
}
