import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  TrendingUp,
  BarChart3,
  Package,
  Boxes,
  Sparkles,
  ShoppingBag,
  Users,
  CreditCard,
  Tag,
  Receipt,
  FileText,
  Settings,
  Store,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Menu,
  Search,
  Bell,
  X,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { API_BASE } from '../../services/api';
import '../../styles/admin-theme.css';

export default function AdminLayout({ children, title = 'Executive Overview', section = 'Executive' }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout, authToken } = useAuth();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDrawerOpen, setProfileDrawerOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Enterprise Navigation Structure
  const navSections = [
    {
      title: 'Executive',
      items: [
        { label: 'Executive Overview', path: '/admin', icon: LayoutDashboard },
        { label: 'Sales Analytics', path: '/admin/analytics/sales', icon: TrendingUp },
        { label: 'Profit & Financials', path: '/admin/analytics/profit', icon: BarChart3 },
      ],
    },
    {
      title: 'Catalog & Stock',
      items: [
        { label: 'Garments Catalog', path: '/admin/products', icon: Package },
        { label: 'Stock & Warehouse', path: '/admin/inventory', icon: Boxes },
        { label: 'Fashion Collections', path: '/admin/collections', icon: Sparkles },
      ],
    },
    {
      title: 'Fulfillment & CRM',
      items: [
        { label: 'Orders & Dispatch', path: '/admin/orders', icon: ShoppingBag, badge: 'Live' },
        { label: 'Notification History', path: '/admin/notifications', icon: Bell },
        { label: 'Customer Directory', path: '/admin/customers', icon: Users },
        { label: 'Payments & Gateway', path: '/admin/payments', icon: CreditCard },
      ],
    },
    {
      title: 'Enterprise Management',
      items: [
        { label: 'Promotions & Codes', path: '/admin/promotions', icon: Tag },
        { label: 'Operating Expenses', path: '/admin/expenses', icon: Receipt },
        { label: 'BI Reports & Export', path: '/admin/reports', icon: FileText },
        { label: 'Platform Settings', path: '/admin/settings', icon: Settings },
      ],
    },
  ];

  // Real-time operational alerts derived from database state (no static mock alerts)
  const [notifications, setNotifications] = useState([]);

  React.useEffect(() => {
    let cancelled = false;
    if (!authToken) return;
    (async () => {
      try {
        const headers = { Authorization: `Bearer ${authToken}` };
        const [invRes, ordRes, notifRes] = await Promise.all([
          fetch(`${API_BASE}/v1/admin/inventory/summary`, { headers }).then((r) => r.ok ? r.json() : null).catch(() => null),
          fetch(`${API_BASE}/v1/admin/orders?page=0&size=5`, { headers }).then((r) => r.ok ? r.json() : null).catch(() => null),
          fetch(`${API_BASE}/v1/admin/notifications?status=FAILED&size=5`, { headers }).then((r) => r.ok ? r.json() : null).catch(() => null),
        ]);
        if (cancelled) return;
        const alerts = [];
        const inv = invRes?.data;
        if (inv && (inv.lowStockCount > 0 || inv.outOfStockCount > 0)) {
          alerts.push({
            id: 'inv-alert',
            type: 'warning',
            title: 'Warehouse Stock Attention',
            time: 'Live DB',
            desc: `${inv.lowStockCount || 0} low-stock SKUs (≤ 5 units) and ${inv.outOfStockCount || 0} out-of-stock SKUs.`,
          });
        }
        const pendingPlaced = (ordRes?.data?.content || []).filter((o) => o.orderStatus === 'ORDER_PLACED');
        if (pendingPlaced.length > 0) {
          alerts.push({
            id: 'order-queue',
            type: 'info',
            title: 'Orders Awaiting Confirmation',
            time: 'Recent',
            desc: `${pendingPlaced.length} order(s) in queue, latest #${pendingPlaced[0].orderNumber}.`,
          });
        }
        const failedNotifs = notifRes?.data?.summary?.failedCount || 0;
        if (failedNotifs > 0) {
          alerts.push({
            id: 'notif-failed',
            type: 'warning',
            title: 'Notification Delivery Alerts',
            time: 'Outbox',
            desc: `${failedNotifs} customer notification(s) require inspection or retry in Notification History.`,
          });
        }
        setNotifications(alerts);
      } catch {
        // Leave empty on network failure
      }
    })();
    return () => { cancelled = true; };
  }, [authToken]);

  const handleGlobalSearch = (e) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      if (q.includes('order')) navigate('/admin/orders');
      else if (q.includes('stock') || q.includes('inventory')) navigate('/admin/inventory');
      else if (q.includes('cust') || q.includes('user')) navigate('/admin/customers');
      else if (q.includes('promo') || q.includes('coupon')) navigate('/admin/promotions');
      else navigate(`/admin/products?search=${encodeURIComponent(q)}`);
    }
  };

  return (
    <div className="admin-portal">
      {mobileMenuOpen && (
        <div
          className="admin-mobile-backdrop"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* ====================================================================
          SIDEBAR
          ==================================================================== */}
      <aside className={`admin-sidebar ${collapsed ? 'collapsed' : ''} ${mobileMenuOpen ? 'mobile-open' : ''}`}>
        <div className="admin-sidebar-header">
          <Link to="/admin" className="admin-brand">
            <div className="admin-brand-icon">V</div>
            {!collapsed && (
              <div className="admin-brand-text">
                <span className="admin-brand-name">VASTRA</span>
                <span className="admin-brand-tag">Atelier Retail</span>
              </div>
            )}
          </Link>
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="admin-sidebar-collapse-btn"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label="Toggle sidebar"
          >
            {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>

        <div className="admin-nav-scroll">
          {navSections.map((sec, idx) => (
            <div key={idx} className="admin-nav-section">
              <div className="admin-nav-section-title">{sec.title}</div>
              {sec.items.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`admin-nav-link ${isActive ? 'active' : ''}`}
                    title={collapsed ? item.label : undefined}
                  >
                    <Icon size={18} />
                    {!collapsed && <span>{item.label}</span>}
                    {!collapsed && item.badge && (
                      <span className="admin-nav-link-badge">{item.badge}</span>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </div>

        <div className="admin-sidebar-footer">
          <Link to="/" className="admin-nav-link" target="_blank" rel="noopener noreferrer">
            <Store size={18} />
            {!collapsed && (
              <>
                <span>Customer Storefront</span>
                <ExternalLink size={14} style={{ marginLeft: 'auto', opacity: 0.6 }} />
              </>
            )}
          </Link>
          <button
            onClick={logout}
            className="admin-nav-link"
            style={{
              background: 'none',
              border: 'none',
              width: '100%',
              textAlign: 'left',
              cursor: 'pointer',
              color: '#DC2626',
            }}
          >
            <LogOut size={18} />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* ====================================================================
          MAIN APP CANVAS
          ==================================================================== */}
      <div className="admin-main">
        {/* Topbar */}
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <button
                type="button"
                className="admin-mobile-menu-btn"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label="Toggle admin sidebar"
              >
                {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
              </button>
              <div>
                <div className="admin-breadcrumbs">
                  <span>VASTRA Enterprise</span>
                  <span>/</span>
                  <span>{section}</span>
                  <span>/</span>
                  <span style={{ color: '#0F172A', fontWeight: 600 }}>{title}</span>
                </div>
                <h1 className="admin-topbar-title">{title}</h1>
              </div>
            </div>
          </div>

          <div className="admin-topbar-center">
            <div className="admin-global-search">
              <Search size={16} className="admin-global-search-icon" />
              <input
                type="text"
                placeholder="Search garments, orders, customers, SKUs..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleGlobalSearch}
              />
              <span className="admin-search-kbd">↵ Enter</span>
            </div>
          </div>

          <div className="admin-topbar-actions">
            <button
              onClick={() => setNotificationsOpen(true)}
              className="admin-topbar-btn"
              title="System Alerts & Notifications"
              aria-label="View notifications"
            >
              <Bell size={18} />
              {notifications.length > 0 && <span className="admin-topbar-btn-dot" />}
            </button>

            <div
              className="admin-profile-pill"
              onClick={() => setProfileDrawerOpen(true)}
              role="button"
              tabIndex={0}
              title="View Admin Profile & Systems"
            >
              <div className="admin-avatar">
                {user?.fullName?.charAt(0) || 'A'}
              </div>
              <div className="admin-profile-meta">
                <span className="admin-profile-name">{user?.fullName || 'Store Administrator'}</span>
                <span className="admin-profile-role">ROLE_ADMIN</span>
              </div>
            </div>
          </div>
        </header>

        {/* Dynamic Page Container */}
        <main className="admin-container">{children}</main>
      </div>

      {/* ====================================================================
          NOTIFICATIONS DRAWER (SLIDE-OVER)
          ==================================================================== */}
      {notificationsOpen && (
        <div className="admin-drawer-overlay" onClick={() => setNotificationsOpen(false)}>
          <div className="admin-drawer-panel" onClick={(e) => e.stopPropagation()}>
            <div className="admin-drawer-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <Bell size={20} color="#0F172A" />
                <h3 className="admin-drawer-title">Notifications & System Alerts</h3>
              </div>
              <button
                onClick={() => setNotificationsOpen(false)}
                className="admin-btn admin-btn-ghost admin-btn-icon"
              >
                <X size={18} />
              </button>
            </div>

            <div className="admin-drawer-body">
              {notifications.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem 1rem', color: '#64748B' }}>
                  <CheckCircle2 size={40} color="#16A34A" style={{ margin: '0 auto 1rem auto' }} />
                  <p style={{ margin: 0, fontWeight: 600 }}>All operational systems normal</p>
                  <span style={{ fontSize: '0.8rem' }}>No pending alerts or low-stock warnings.</span>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      style={{
                        padding: '1rem',
                        borderRadius: '10px',
                        border: '1px solid #E2E8F0',
                        backgroundColor: '#FFFFFF',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.35rem',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0F172A' }}>
                          {n.title}
                        </span>
                        <span style={{ fontSize: '0.72rem', color: '#94A3B8' }}>{n.time}</span>
                      </div>
                      <p style={{ fontSize: '0.82rem', color: '#64748B', margin: 0 }}>{n.desc}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="admin-drawer-footer">
              <button
                onClick={() => setNotifications([])}
                className="admin-btn admin-btn-secondary admin-btn-sm"
              >
                Clear All Alerts
              </button>
              <button
                onClick={() => setNotificationsOpen(false)}
                className="admin-btn admin-btn-primary admin-btn-sm"
              >
                Close Drawer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          ADMIN PROFILE DRAWER (SLIDE-OVER)
          ==================================================================== */}
      {profileDrawerOpen && (
        <div className="admin-drawer-overlay" onClick={() => setProfileDrawerOpen(false)}>
          <div className="admin-drawer-panel" onClick={(e) => e.stopPropagation()}>
            <div className="admin-drawer-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <ShieldCheck size={20} color="#0F172A" />
                <h3 className="admin-drawer-title">Admin Account & Systems</h3>
              </div>
              <button
                onClick={() => setProfileDrawerOpen(false)}
                className="admin-btn admin-btn-ghost admin-btn-icon"
              >
                <X size={18} />
              </button>
            </div>

            <div className="admin-drawer-body">
              {/* Profile Card */}
              <div
                style={{
                  padding: '1.5rem',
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
                    width: '56px',
                    height: '56px',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #090D16 0%, #1E293B 100%)',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    boxShadow: '0 4px 12px rgba(15, 23, 42, 0.15)',
                    color: '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.4rem',
                    fontWeight: 800,
                  }}
                >
                  {user?.fullName?.charAt(0) || 'A'}
                </div>
                <div>
                  <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#0F172A' }}>
                    {user?.fullName || 'Store Administrator'}
                  </h4>
                  <p style={{ margin: '0.2rem 0', fontSize: '0.85rem', color: '#52525B', fontWeight: 600 }}>
                    {user?.email || 'admin@vastra.com'}
                  </p>
                  <span className="admin-badge admin-badge-blue">
                    <ShieldCheck size={12} />
                    FULL SUPERADMIN PRIVILEGES
                  </span>
                </div>
              </div>

              {/* Infrastructure Status */}
              <div>
                <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0F172A', marginBottom: '0.75rem' }}>
                  Enterprise Runtime Status
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.75rem',
                      border: '1px solid #E2E8F0',
                      borderRadius: '8px',
                    }}
                  >
                    <span style={{ fontSize: '0.85rem', color: '#0F172A', fontWeight: 500 }}>
                      Backend API Gateway
                    </span>
                    <span className="admin-badge admin-badge-success">
                      <span className="admin-badge-dot" /> Spring Boot 3.3.4 (PORT 8080)
                    </span>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.75rem',
                      border: '1px solid #E2E8F0',
                      borderRadius: '8px',
                    }}
                  >
                    <span style={{ fontSize: '0.85rem', color: '#0F172A', fontWeight: 500 }}>
                      Database Cluster
                    </span>
                    <span className="admin-badge admin-badge-success">
                      <span className="admin-badge-dot" /> MySQL 8.0 Connected
                    </span>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.75rem',
                      border: '1px solid #E2E8F0',
                      borderRadius: '8px',
                    }}
                  >
                    <span style={{ fontSize: '0.85rem', color: '#0F172A', fontWeight: 500 }}>
                      Payment Gateway
                    </span>
                    <span className="admin-badge admin-badge-blue">
                      <span className="admin-badge-dot" /> PayU Active (INR)
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick Actions */}
              <div>
                <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0F172A', marginBottom: '0.75rem' }}>
                  Quick Admin Navigation
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <Link
                    to="/admin/settings"
                    onClick={() => setProfileDrawerOpen(false)}
                    className="admin-btn admin-btn-secondary"
                    style={{ justifyContent: 'flex-start' }}
                  >
                    <Settings size={16} /> Configure Store Settings
                  </Link>
                  <Link
                    to="/admin/reports"
                    onClick={() => setProfileDrawerOpen(false)}
                    className="admin-btn admin-btn-secondary"
                    style={{ justifyContent: 'flex-start' }}
                  >
                    <FileText size={16} /> Consolidated Monthly Reports
                  </Link>
                </div>
              </div>
            </div>

            <div className="admin-drawer-footer">
              <button
                onClick={logout}
                className="admin-btn admin-btn-danger admin-btn-sm"
                style={{ width: '100%' }}
              >
                <LogOut size={16} /> Sign Out of Admin Portal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
