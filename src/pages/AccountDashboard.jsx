import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  User,
  Edit3,
  Shield,
  Package,
  Heart,
  Star,
  Tag,
  MapPin,
  CreditCard,
  Bell,
  Lock,
  HelpCircle,
  MessageSquare,
  FileQuestion,
  LogOut,
  ChevronRight,
  ChevronDown,
  Menu,
} from 'lucide-react';
import CustomerHeader from '../components/CustomerHeader';
import PageTransition from '../components/common/PageTransition';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';
import {
  getUserNotificationProfile,
  getOrders,
  getAddresses,
  getAccountNotifications,
} from '../services/api';
import AccountProfileSection from '../components/account/AccountProfileSection';
import AccountSecurityPrivacySection from '../components/account/AccountSecurityPrivacySection';
import AccountOrdersSection from '../components/account/AccountOrdersSection';
import AccountShoppingExtrasSection from '../components/account/AccountShoppingExtrasSection';
import AccountManageSection from '../components/account/AccountManageSection';
import AccountSupportSection from '../components/account/AccountSupportSection';
import {
  ACCOUNT_NAV_GROUPS,
  VALID_ACCOUNT_SECTIONS,
  formatAccountDate,
} from '../components/account/accountUtils';

const SECTION_ICONS = {
  profile: User,
  'edit-profile': Edit3,
  security: Shield,
  orders: Package,
  wishlist: Heart,
  reviews: Star,
  coupons: Tag,
  addresses: MapPin,
  payments: CreditCard,
  notifications: Bell,
  privacy: Lock,
  support: HelpCircle,
  contact: MessageSquare,
  faq: FileQuestion,
};

const QUICK_MOBILE_SECTIONS = [
  { id: 'profile', label: 'Profile' },
  { id: 'orders', label: 'Orders' },
  { id: 'wishlist', label: 'Wishlist' },
  { id: 'addresses', label: 'Addresses' },
  { id: 'coupons', label: 'Coupons' },
  { id: 'notifications', label: 'Alerts' },
  { id: 'support', label: 'Support' },
];

export default function AccountDashboard() {
  const { section } = useParams();
  const navigate = useNavigate();
  const { user, currentUser, authToken, isAuthenticated, logout, refreshProfile } = useAuth();
  const { wishlistCount } = useWishlist();

  const resolvedSection = VALID_ACCOUNT_SECTIONS.includes(section) ? section : 'profile';
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [profile, setProfile] = useState(user || currentUser || null);
  const [orders, setOrders] = useState([]);
  const [addressesCount, setAddressesCount] = useState(0);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const loadSummary = useCallback(async (overrideToken = null) => {
    const token = overrideToken || authToken;
    if (!token) return;
    try {
      const [profileRes, ordersRes, addrRes, notifRes] = await Promise.all([
        getUserNotificationProfile(token).catch(() => null),
        getOrders({ size: 20, sortBy: 'newest' }, token).catch(() => ({ content: [] })),
        getAddresses(token).catch(() => []),
        getAccountNotifications('ALL', token).catch(() => ({ unreadCount: 0 })),
      ]);
      if (profileRes) {
        setProfile(profileRes);
      }
      const orderList = Array.isArray(ordersRes) ? ordersRes : ordersRes?.content || [];
      setOrders(orderList);
      setAddressesCount(Array.isArray(addrRes) ? addrRes.length : 0);
      setUnreadNotifications(notifRes?.unreadCount ?? 0);
    } catch {
      // Preserve loaded fallback user state
    }
  }, [authToken]);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/account/${resolvedSection}` } });
      return;
    }
    loadSummary();
  }, [isAuthenticated, navigate, resolvedSection, loadSummary]);

  const handleProfileRefreshed = async (newToken = null) => {
    await refreshProfile?.(newToken).catch(() => null);
    await loadSummary(newToken);
  };

  const navigateSection = (targetId) => {
    setMobileMenuOpen(false);
    if (targetId === 'profile') {
      navigate('/account');
    } else {
      navigate(`/account/${targetId}`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeUser = profile || user || currentUser || {};
  const customerName = activeUser.fullName || `${activeUser.firstName || ''} ${activeUser.lastName || ''}`.trim() || 'Valued Member';
  const activeSectionLabel =
    ACCOUNT_NAV_GROUPS.flatMap((g) => g.items).find((i) => i.id === resolvedSection)?.label || 'Profile Information';

  const getBadgeForItem = (id) => {
    if (id === 'orders' && orders.length > 0) return orders.length;
    if (id === 'wishlist' && wishlistCount > 0) return wishlistCount;
    if (id === 'addresses' && addressesCount > 0) return addressesCount;
    if (id === 'notifications' && unreadNotifications > 0) return unreadNotifications;
    return null;
  };

  const renderContent = () => {
    switch (resolvedSection) {
      case 'profile':
      case 'edit-profile':
        return (
          <AccountProfileSection
            mode={resolvedSection}
            profile={activeUser}
            authToken={authToken}
            onNavigateSection={navigateSection}
            onProfileRefreshed={handleProfileRefreshed}
          />
        );
      case 'security':
      case 'privacy':
        return (
          <AccountSecurityPrivacySection
            mode={resolvedSection}
            profile={activeUser}
            ordersCount={orders.length}
            addressesCount={addressesCount}
            authToken={authToken}
            onProfileRefreshed={handleProfileRefreshed}
            onLogout={logout}
            onNavigateSection={navigateSection}
          />
        );
      case 'orders':
        return <AccountOrdersSection authToken={authToken} onOrdersUpdated={() => loadSummary()} />;
      case 'wishlist':
      case 'reviews':
      case 'coupons':
        return <AccountShoppingExtrasSection mode={resolvedSection} authToken={authToken} />;
      case 'addresses':
      case 'payments':
      case 'notifications':
        return (
          <AccountManageSection
            mode={resolvedSection}
            profile={activeUser}
            authToken={authToken}
            onAddressesCountChange={setAddressesCount}
            onNotificationsUnreadChange={setUnreadNotifications}
            onProfileRefreshed={handleProfileRefreshed}
          />
        );
      case 'support':
      case 'contact':
      case 'faq':
        return (
          <AccountSupportSection
            mode={resolvedSection}
            orders={orders}
            authToken={authToken}
            onNavigateSection={navigateSection}
          />
        );
      default:
        return null;
    }
  };

  return (
    <PageTransition>
      <div className="vastra-acc-page">
        <CustomerHeader />

        <main className="vastra-acc-container">
          {/* Top Luxury Account Overview Banner */}
          <section className="vastra-acc-banner" aria-label="My Account Overview">
            <div className="vastra-acc-banner-top">
              <div className="vastra-acc-identity">
                <div className="vastra-acc-avatar">
                  {activeUser.profileImageUrl ? (
                    <img src={activeUser.profileImageUrl} alt={customerName} />
                  ) : (
                    customerName.charAt(0).toUpperCase()
                  )}
                </div>
                <div style={{ minWidth: 0 }}>
                  <span className="vastra-acc-eyebrow">MY ACCOUNT · VASTRA ATELIER</span>
                  <h1 className="vastra-acc-title">Welcome back, {customerName}</h1>
                  <div className="vastra-acc-meta">
                    {activeUser.email && <span>{activeUser.email}</span>}
                    {(activeUser.phone || activeUser.phoneNumber) && (
                      <span>{activeUser.phone || activeUser.phoneNumber}</span>
                    )}
                    {activeUser.createdAt && (
                      <span>Member since {formatAccountDate(activeUser.createdAt)}</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Overview Quick Tiles */}
              <div className="vastra-acc-quick-metrics">
                <button type="button" onClick={() => navigateSection('orders')} className="vastra-acc-metric-pill">
                  <span className="vastra-acc-metric-num">{orders.length}</span>
                  <span className="vastra-acc-metric-lbl">Orders</span>
                </button>
                <button type="button" onClick={() => navigateSection('wishlist')} className="vastra-acc-metric-pill">
                  <span className="vastra-acc-metric-num">{wishlistCount}</span>
                  <span className="vastra-acc-metric-lbl">Wishlist</span>
                </button>
                <button type="button" onClick={() => navigateSection('addresses')} className="vastra-acc-metric-pill">
                  <span className="vastra-acc-metric-num">{addressesCount}</span>
                  <span className="vastra-acc-metric-lbl">Addresses</span>
                </button>
                <button type="button" onClick={() => navigateSection('notifications')} className="vastra-acc-metric-pill">
                  <span className="vastra-acc-metric-num">{unreadNotifications}</span>
                  <span className="vastra-acc-metric-lbl">Unread Alerts</span>
                </button>
              </div>
            </div>
          </section>

          {/* Mobile & Tablet Account Navigation Hub */}
          <div className="vastra-acc-mobile-bar">
            <button
              type="button"
              className="vastra-acc-mobile-trigger"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <Menu size={16} /> {activeSectionLabel}
              </span>
              <ChevronDown
                size={16}
                style={{
                  transform: mobileMenuOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.2s ease',
                }}
              />
            </button>

            {mobileMenuOpen && (
              <div className="vastra-acc-mobile-accordion">
                {ACCOUNT_NAV_GROUPS.map((group) => (
                  <div key={group.title} className="vastra-acc-nav-group">
                    <span className="vastra-acc-nav-group-title">{group.title}</span>
                    {group.items.map((item) => {
                      const Icon = SECTION_ICONS[item.id] || User;
                      const badge = getBadgeForItem(item.id);
                      const isActive = resolvedSection === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => navigateSection(item.id)}
                          className={`vastra-acc-nav-btn ${isActive ? 'active' : ''}`}
                        >
                          <span className="vastra-acc-nav-btn-left">
                            <Icon size={15} />
                            <span>{item.label}</span>
                          </span>
                          {badge !== null ? (
                            <span className="vastra-acc-badge">{badge}</span>
                          ) : (
                            <ChevronRight size={14} style={{ opacity: 0.55 }} />
                          )}
                        </button>
                      );
                    })}
                  </div>
                ))}

                <button type="button" onClick={logout} className="vastra-acc-logout-btn">
                  <LogOut size={15} /> Logout
                </button>
              </div>
            )}

            <div className="vastra-acc-mobile-pills" aria-label="Quick Account Sections">
              {QUICK_MOBILE_SECTIONS.map((q) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => navigateSection(q.id)}
                  className={`vastra-acc-mobile-pill-btn ${resolvedSection === q.id ? 'active' : ''}`}
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>

          {/* Desktop 2-Column Account Shell */}
          <div className="vastra-acc-shell">
            <aside className="vastra-acc-sidebar" aria-label="Account Sections">
              {ACCOUNT_NAV_GROUPS.map((group) => (
                <div key={group.title} className="vastra-acc-nav-group">
                  <span className="vastra-acc-nav-group-title">{group.title}</span>
                  {group.items.map((item) => {
                    const Icon = SECTION_ICONS[item.id] || User;
                    const badge = getBadgeForItem(item.id);
                    const isActive = resolvedSection === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => navigateSection(item.id)}
                        className={`vastra-acc-nav-btn ${isActive ? 'active' : ''}`}
                      >
                        <span className="vastra-acc-nav-btn-left">
                          <Icon size={15} />
                          <span>{item.label}</span>
                        </span>
                        {badge !== null ? (
                          <span className="vastra-acc-badge">{badge}</span>
                        ) : (
                          <ChevronRight size={14} style={{ opacity: 0.45 }} />
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}

              <button type="button" onClick={logout} className="vastra-acc-logout-btn">
                <LogOut size={15} /> Logout
              </button>
            </aside>

            <section className="vastra-acc-content" aria-live="polite">
              {renderContent()}
            </section>
          </div>
        </main>
      </div>
    </PageTransition>
  );
}
