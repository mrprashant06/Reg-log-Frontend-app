import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, Plus, Check, Zap, ShoppingBag } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';
import LazyImage from './common/LazyImage';

export default function ProductCard({ product, eager = false }) {
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { isAuthenticated } = useAuth();
  const { isInWishlist, toggleWishlist } = useWishlist();

  const [isHovered, setIsHovered] = useState(false);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [heartPulsing, setHeartPulsing] = useState(false);

  const isWishlisted = isInWishlist(product?.id);

  const handleCardClick = () => {
    navigate(`/products/${product.id}`);
  };

  const handleWishlistClick = async (e) => {
    e.stopPropagation();
    if (!isAuthenticated) {
      navigate('/login', { state: { from: window.location.pathname } });
      return;
    }
    setHeartPulsing(true);
    setTimeout(() => setHeartPulsing(false), 500);
    try {
      await toggleWishlist(product.id);
    } catch (err) {
      console.error('Wishlist error:', err);
    }
  };

  const handleQuickAddSize = async (e, size) => {
    e.stopPropagation();
    if (!isAuthenticated) {
      navigate('/login', { state: { from: window.location.pathname } });
      return;
    }

    try {
      setAdding(true);
      const defaultColor = product.availableColors && product.availableColors.length > 0 ? product.availableColors[0] : 'Standard';
      await addToCart({
        productId: product.id,
        selectedSize: size,
        selectedColor: defaultColor,
        quantity: 1,
      });
      setAdded(true);
      setTimeout(() => setAdded(false), 2000);
    } catch (err) {
      console.error('Failed to add to bag:', err);
    } finally {
      setAdding(false);
    }
  };

  const handleBuyNow = async (e) => {
    e.stopPropagation();
    if (!isAuthenticated) {
      navigate('/login', { state: { from: '/checkout' } });
      return;
    }

    try {
      setAdding(true);
      const defaultSize = product.availableSizes && product.availableSizes.length > 0 ? product.availableSizes[0] : 'M';
      const defaultColor = product.availableColors && product.availableColors.length > 0 ? product.availableColors[0] : 'Standard';
      await addToCart({
        productId: product.id,
        selectedSize: defaultSize,
        selectedColor: defaultColor,
        quantity: 1,
      });
      navigate('/checkout');
    } catch (err) {
      console.error('Failed to buy now:', err);
    } finally {
      setAdding(false);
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

  const fallbackImg = product?.gender === 'MEN'
    ? 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?q=80&w=800&auto=format&fit=crop'
    : 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=800&auto=format&fit=crop';
  const primaryImage = product.imageUrl || fallbackImg;
  const secondaryImage = product.secondaryImageUrl || primaryImage;

  return (
    <div
      className="aura-product-card"
      onClick={handleCardClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Editorial Image Container with Dual Image Hover */}
      <div className="aura-product-image-wrap">
        <img
          src={primaryImage}
          alt={product.name}
          className="aura-product-img-primary"
          loading={eager ? 'eager' : 'lazy'}
          onError={(e) => {
            if (e.currentTarget.src !== fallbackImg) {
              e.currentTarget.src = fallbackImg;
            }
          }}
        />
        {secondaryImage && secondaryImage !== primaryImage && (
          <img
            src={secondaryImage}
            alt={`${product.name} alternate view`}
            className="aura-product-img-secondary"
            loading="lazy"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        )}

        {/* Wishlist Button */}
        <button
          className={`aura-product-wishlist-btn ${isWishlisted ? 'active' : ''} ${heartPulsing ? 'aura-heart-pulse' : ''}`}
          onClick={handleWishlistClick}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
        >
          <Heart
            size={18}
            strokeWidth={1.5}
            fill={isWishlisted ? '#C62828' : 'none'}
            color={isWishlisted ? '#C62828' : '#111111'}
          />
        </button>

        {/* Badges */}
        <div className="aura-product-badges">
          {product.discountPercentage > 0 && (
            <span className="aura-product-badge sale">
              -{product.discountPercentage}%
            </span>
          )}
          {product.isFeatured && (
            <span className="aura-product-badge">
              NEW
            </span>
          )}
        </div>

        {/* Quick Add Actions Drawer on Card Hover */}
        <div className="aura-quick-add-drawer" style={{ display: 'flex', flexDirection: 'column', gap: '6px', padding: '8px 10px' }}>
          {added ? (
            <span style={{ fontSize: '0.72rem', fontWeight: 600, color: '#287D46', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', padding: '4px 0' }}>
              <Check size={14} /> ADDED TO CART
            </span>
          ) : (
            <>
              {/* Option 1: Quick BUY NOW */}
              <button
                type="button"
                className="aura-btn aura-btn-primary aura-btn-full"
                style={{
                  padding: '5px 8px',
                  fontSize: '0.68rem',
                  letterSpacing: '0.08em',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '4px',
                }}
                onClick={handleBuyNow}
                disabled={adding}
              >
                <Zap size={12} fill="#FFFFFF" /> BUY NOW
              </button>

              {/* Option 2: ADD TO CART */}
              {product.availableSizes && product.availableSizes.length > 0 ? (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', width: '100%' }}>
                  <span style={{ fontSize: '0.62rem', letterSpacing: '0.06em', textTransform: 'uppercase', color: '#707070' }}>
                    CART:
                  </span>
                  {product.availableSizes.slice(0, 4).map((size) => (
                    <button
                      key={size}
                      className="aura-quick-size-btn"
                      onClick={(e) => handleQuickAddSize(e, size)}
                      disabled={adding}
                      style={{ padding: '2px 6px', fontSize: '0.65rem' }}
                      title={`Add size ${size} to cart`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              ) : (
                <button
                  type="button"
                  className="aura-btn aura-btn-secondary aura-btn-full"
                  style={{
                    padding: '4px 8px',
                    fontSize: '0.68rem',
                    letterSpacing: '0.08em',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '4px',
                  }}
                  onClick={(e) => handleQuickAddSize(e, 'Standard')}
                  disabled={adding}
                >
                  <Plus size={12} /> ADD TO CART
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Product Information */}
      <div className="aura-product-info">
        <span className="aura-product-brand">{product.brand || 'VASTRA'}</span>
        <h3 className="aura-product-name" title={product.name}>
          {product.name}
        </h3>

        <div className="aura-product-prices">
          <span className="aura-product-price-current">
            {formatPrice(product.sellingPrice)}
          </span>
          {product.originalPrice && product.originalPrice > product.sellingPrice && (
            <span className="aura-product-price-original">
              {formatPrice(product.originalPrice)}
            </span>
          )}
          {product.discountPercentage > 0 && (
            <span className="aura-product-price-discount">
              -{product.discountPercentage}%
            </span>
          )}
        </div>

        {/* Color Indicators */}
        {product.availableColors && product.availableColors.length > 0 && (
          <div className="aura-product-colors">
            {product.availableColors.slice(0, 4).map((c, idx) => (
              <span
                key={idx}
                className="aura-color-dot"
                style={{
                  backgroundColor:
                    c.toLowerCase().includes('black') ? '#111111' :
                    c.toLowerCase().includes('white') ? '#FFFFFF' :
                    c.toLowerCase().includes('blue') ? '#1E3A8A' :
                    c.toLowerCase().includes('green') ? '#047857' :
                    c.toLowerCase().includes('red') ? '#B91C1C' :
                    c.toLowerCase().includes('beige') || c.toLowerCase().includes('cream') ? '#D7C4B7' :
                    '#9CA3AF'
                }}
                title={c}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
