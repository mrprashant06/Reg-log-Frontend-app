import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Search, Heart, ShoppingBag, User, X, Menu, Shield, ChevronRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import MegaMenu from './MegaMenu';
import ThemeToggle from './ThemeToggle';
import VastraLogo from './common/VastraLogo';

export default function CustomerHeader() {
  const { user, currentUser, isAuthenticated, logout, isAdmin } = useAuth();
  const { totalItems } = useCart();
  const { wishlistCount } = useWishlist();
  const navigate = useNavigate();
  const location = useLocation();

  const activeUser = user || currentUser;

  const [activeTab, setActiveTab] = useState(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Close drawers automatically on route change or Escape key
  useEffect(() => {
    setIsMobileMenuOpen(false);
    setActiveTab(null);
    setIsUserMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setIsMobileMenuOpen(false);
        setIsSearchOpen(false);
        setIsUserMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, []);

  // Micro-interaction badge animations
  const [cartBadgePop, setCartBadgePop] = useState(false);
  const [wishlistBadgePop, setWishlistBadgePop] = useState(false);
  const prevCartCount = useRef(totalItems);
  const prevWishlistCount = useRef(wishlistCount);
  const userMenuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (totalItems !== prevCartCount.current) {
      setCartBadgePop(true);
      const timer = setTimeout(() => setCartBadgePop(false), 400);
      prevCartCount.current = totalItems;
      return () => clearTimeout(timer);
    }
  }, [totalItems]);

  useEffect(() => {
    if (wishlistCount !== prevWishlistCount.current) {
      setWishlistBadgePop(true);
      const timer = setTimeout(() => setWishlistBadgePop(false), 400);
      prevWishlistCount.current = wishlistCount;
      return () => clearTimeout(timer);
    }
  }, [wishlistCount]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setIsSearchOpen(false);
      navigate(`/products?keyword=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
    }
  };

  return (
    <>
      <header className="aura-header">
        <div className="aura-header-container">
          {/* Mobile Menu Button */}
          <button
            type="button"
            className="aura-header-icon-btn vastra-mobile-menu-btn"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label={isMobileMenuOpen ? 'Close Navigation' : 'Open Navigation'}
            aria-expanded={isMobileMenuOpen}
          >
            {isMobileMenuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>

          {/* Left Navigation: Fashion Categories */}
          <nav className="aura-nav-left">
            <span
              className={`aura-nav-item ${activeTab === 'WOMAN' ? 'active' : ''}`}
              onMouseEnter={() => setActiveTab('WOMAN')}
              onClick={() => navigate('/women')}
            >
              WOMAN
            </span>
            <span
              className={`aura-nav-item ${activeTab === 'MAN' ? 'active' : ''}`}
              onMouseEnter={() => setActiveTab('MAN')}
              onClick={() => navigate('/men')}
            >
              MAN
            </span>
            <span
              className={`aura-nav-item ${activeTab === 'NEW COLLECTION' ? 'active' : ''}`}
              onMouseEnter={() => setActiveTab('NEW COLLECTION')}
              onClick={() => navigate('/products?sort=newest')}
            >
              NEW COLLECTION
            </span>
            <span
              className={`aura-nav-item sale ${activeTab === 'SALE' ? 'active' : ''}`}
              onMouseEnter={() => setActiveTab('SALE')}
              onClick={() => navigate('/products?onSale=true')}
            >
              SALE
            </span>
          </nav>

          {/* Center: Brand Wordmark */}
          <Link to="/" className="aura-brand-logo" onMouseEnter={() => setActiveTab(null)} aria-label="VASTRA Atelier Home">
            <VastraLogo variant="header" />
          </Link>

          {/* Right Navigation: Actions */}
          <div className="aura-nav-right" onMouseEnter={() => setActiveTab(null)}>
            {/* Search Trigger */}
            <button
              className="aura-header-icon-btn"
              onClick={() => setIsSearchOpen(true)}
              aria-label="Search Collection"
            >
              <Search size={19} strokeWidth={1.5} />
            </button>

            {/* Wishlist Link with Badge */}
            <Link to="/wishlist" className="aura-header-icon-btn" aria-label="Wishlist">
              <Heart size={19} strokeWidth={1.5} />
              {wishlistCount > 0 && (
                <span className={`aura-icon-badge ${wishlistBadgePop ? 'pop' : ''}`}>{wishlistCount}</span>
              )}
            </Link>

            {/* Shopping Bag Link with Badge */}
            <Link to="/cart" className="aura-header-icon-btn" aria-label="Shopping Bag">
              <ShoppingBag size={19} strokeWidth={1.5} />
              {totalItems > 0 && (
                <span className={`aura-icon-badge ${cartBadgePop ? 'pop' : ''}`}>{totalItems}</span>
              )}
            </Link>

            {/* Account Profile / Login */}
            <div ref={userMenuRef} style={{ position: 'relative' }}>
              <button
                className="aura-header-icon-btn"
                onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                aria-label="User Account"
              >
                <User size={19} strokeWidth={1.5} />
              </button>

              {isUserMenuOpen && (
                <div
                  style={{
                    position: 'absolute',
                    top: '100%',
                    right: 0,
                    width: '240px',
                    backgroundColor: 'var(--aura-bg)',
                    color: 'var(--aura-text)',
                    border: '1px solid var(--aura-border)',
                    boxShadow: '0 10px 30px rgba(0,0,0,0.18)',
                    padding: '1rem',
                    zIndex: 1100,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.75rem',
                  }}
                >
                  {isAuthenticated ? (
                    <>
                      <div style={{ borderBottom: '1px solid var(--aura-border)', paddingBottom: '0.5rem' }}>
                        <p style={{ margin: 0, fontSize: '0.8rem', fontWeight: 600, color: 'var(--aura-text)' }}>{activeUser?.fullName || 'Member'}</p>
                        <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--aura-text-muted)' }}>{activeUser?.email || activeUser?.phone}</p>
                      </div>

                      {isAdmin && (
                        <Link
                          to="/admin"
                          onClick={() => setIsUserMenuOpen(false)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            color: 'var(--aura-text)',
                            fontSize: '0.8rem',
                            fontWeight: 600,
                            textDecoration: 'none',
                            padding: '4px 0',
                          }}
                        >
                          <Shield size={16} /> Admin Portal
                        </Link>
                      )}

                      <Link
                        to="/account"
                        onClick={() => setIsUserMenuOpen(false)}
                        style={{ color: 'var(--aura-text)', fontSize: '0.8rem', textDecoration: 'none' }}
                      >
                        My Account
                      </Link>

                      <Link
                        to="/account/orders"
                        onClick={() => setIsUserMenuOpen(false)}
                        style={{ color: 'var(--aura-text)', fontSize: '0.8rem', textDecoration: 'none' }}
                      >
                        Orders & Tracking
                      </Link>

                      <Link
                        to="/account/wishlist"
                        onClick={() => setIsUserMenuOpen(false)}
                        style={{ color: 'var(--aura-text)', fontSize: '0.8rem', textDecoration: 'none' }}
                      >
                        Saved Wishlist ({wishlistCount})
                      </Link>

                      <div style={{ borderTop: '1px solid var(--aura-border)', paddingTop: '0.65rem' }}>
                        <span style={{ display: 'block', fontSize: '0.68rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--aura-text-muted)', marginBottom: '0.45rem' }}>
                          Appearance
                        </span>
                        <ThemeToggle />
                      </div>

                      <button
                        onClick={() => {
                          logout();
                          setIsUserMenuOpen(false);
                        }}
                        style={{
                          background: 'none',
                          border: 'none',
                          borderTop: '1px solid var(--aura-border)',
                          paddingTop: '0.75rem',
                          textAlign: 'left',
                          fontSize: '0.8rem',
                          color: 'var(--aura-sale)',
                          cursor: 'pointer',
                        }}
                      >
                        Log Out
                      </button>
                    </>
                  ) : (
                    <>
                      <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--aura-text-muted)' }}>
                        Sign in for personalized recommendations and order tracking.
                      </p>
                      <Link
                        to="/login"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="aura-btn aura-btn-primary aura-btn-full"
                        style={{ padding: '0.6rem 1rem', fontSize: '0.75rem' }}
                      >
                        LOG IN
                      </Link>
                      <Link
                        to="/signup"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="aura-btn aura-btn-secondary aura-btn-full"
                        style={{ padding: '0.6rem 1rem', fontSize: '0.75rem' }}
                      >
                        REGISTER
                      </Link>
                      <div style={{ borderTop: '1px solid var(--aura-border)', paddingTop: '0.65rem', marginTop: '0.15rem' }}>
                        <span style={{ display: 'block', fontSize: '0.68rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--aura-text-muted)', marginBottom: '0.45rem' }}>
                          Appearance
                        </span>
                        <ThemeToggle />
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* MegaMenu Drawer */}
        <MegaMenu activeTab={activeTab} onClose={() => setActiveTab(null)} />
      </header>

      {/* Mobile Slide-In Navigation Drawer */}
      {isMobileMenuOpen && (
        <div
          className="vastra-mobile-drawer-backdrop"
          onClick={() => setIsMobileMenuOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
        >
          <nav
            className="vastra-mobile-drawer"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="vastra-mobile-drawer-header">
              <VastraLogo variant="compact" align="left" />
              <button
                type="button"
                className="aura-header-icon-btn"
                onClick={() => setIsMobileMenuOpen(false)}
                aria-label="Close mobile menu"
                style={{ minWidth: '44px', minHeight: '44px' }}
              >
                <X size={20} />
              </button>
            </div>

            <div className="vastra-mobile-nav-list">
              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  setIsSearchOpen(true);
                }}
                className="vastra-mobile-nav-link"
                style={{ background: 'none', borderTop: 'none', borderLeft: 'none', borderRight: 'none', width: '100%', cursor: 'pointer', textAlign: 'left' }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                  <Search size={16} /> Search Catalog
                </span>
                <ChevronRight size={16} />
              </button>

              <Link to="/" className="vastra-mobile-nav-link">
                <span>Home</span>
                <ChevronRight size={16} />
              </Link>
              <Link to="/women" className="vastra-mobile-nav-link">
                <span>Women</span>
                <ChevronRight size={16} />
              </Link>
              <Link to="/men" className="vastra-mobile-nav-link">
                <span>Men</span>
                <ChevronRight size={16} />
              </Link>
              <Link to="/products?sort=newest" className="vastra-mobile-nav-link">
                <span>New Arrivals</span>
                <ChevronRight size={16} />
              </Link>
              <Link to="/categories" className="vastra-mobile-nav-link">
                <span>All Categories</span>
                <ChevronRight size={16} />
              </Link>
              <Link to="/products?onSale=true" className="vastra-mobile-nav-link sale">
                <span>Sale &amp; Special Prices</span>
                <ChevronRight size={16} />
              </Link>

              {isAuthenticated && (
                <>
                  <Link to="/account/orders" className="vastra-mobile-nav-link">
                    <span>My Orders &amp; Tracking</span>
                    <ChevronRight size={16} />
                  </Link>
                  <Link to="/account" className="vastra-mobile-nav-link">
                    <span>My Account &amp; Addresses</span>
                    <ChevronRight size={16} />
                  </Link>
                  <Link to="/account/wishlist" className="vastra-mobile-nav-link">
                    <span>Saved Wishlist ({wishlistCount})</span>
                    <ChevronRight size={16} />
                  </Link>
                </>
              )}

              <Link to="/cart" className="vastra-mobile-nav-link">
                <span>Shopping Bag ({totalItems})</span>
                <ChevronRight size={16} />
              </Link>

              {isAdmin && (
                <Link to="/admin" className="vastra-mobile-nav-link" style={{ fontWeight: 700 }}>
                  <span>Admin Portal</span>
                  <Shield size={16} />
                </Link>
              )}
            </div>

            <div className="vastra-mobile-drawer-footer">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '0.72rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--aura-text-muted)' }}>
                  Appearance
                </span>
                <ThemeToggle />
              </div>

              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setIsMobileMenuOpen(false);
                  }}
                  className="aura-btn aura-btn-secondary aura-btn-full"
                  style={{ minHeight: '44px', color: 'var(--aura-sale)', borderColor: 'var(--aura-border)' }}
                >
                  LOG OUT ({activeUser?.fullName?.split(' ')[0] || 'Member'})
                </button>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
                  <Link
                    to="/login"
                    className="aura-btn aura-btn-primary"
                    style={{ minHeight: '44px', fontSize: '0.74rem' }}
                  >
                    LOG IN
                  </Link>
                  <Link
                    to="/signup"
                    className="aura-btn aura-btn-secondary"
                    style={{ minHeight: '44px', fontSize: '0.74rem' }}
                  >
                    REGISTER
                  </Link>
                </div>
              )}
            </div>
          </nav>
        </div>
      )}

      {/* Zara Minimalist Full-Screen Search Overlay */}
      {isSearchOpen && (
        <div className="aura-search-overlay">
          <div style={{ display: 'flex', justifyContent: 'flex-end', maxWidth: '1200px', margin: '0 auto', width: '100%' }}>
            <button
              className="aura-search-close-btn"
              onClick={() => setIsSearchOpen(false)}
              aria-label="Close search"
            >
              <X size={28} strokeWidth={1.5} />
            </button>
          </div>

          <form onSubmit={handleSearchSubmit} className="aura-search-bar-wrap">
            <input
              type="text"
              autoFocus
              className="aura-search-input"
              placeholder="SEARCH GARMENTS, SILHOUETTES, FABRICS..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <button type="submit" className="aura-header-icon-btn">
              <Search size={24} strokeWidth={1.5} />
            </button>
          </form>

          <div style={{ maxWidth: '900px', margin: '2rem auto 0 auto', width: '100%' }}>
            <p style={{ fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--aura-text-muted)' }}>
              POPULAR SARTORIAL SEARCHES
            </p>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
              {['Tailored Blazer', 'Linen Shirt', 'Merino Knitwear', 'Pleated Trousers', 'Maxi Dress', 'Oversized Trench', 'Cashmere Overcoat'].map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => {
                    setIsSearchOpen(false);
                    navigate(`/products?keyword=${encodeURIComponent(term)}`);
                  }}
                  style={{
                    background: 'none',
                    border: '1px solid var(--aura-border)',
                    color: 'var(--aura-text)',
                    padding: '6px 14px',
                    fontSize: '0.75rem',
                    letterSpacing: '0.06em',
                    cursor: 'pointer',
                    textTransform: 'uppercase',
                  }}
                >
                  {term}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
