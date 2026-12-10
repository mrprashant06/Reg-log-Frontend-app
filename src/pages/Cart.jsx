import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import CustomerHeader from '../components/CustomerHeader';
import PageTransition from '../components/common/PageTransition';
import LazyImage from '../components/common/LazyImage';
import { CartItemSkeleton } from '../components/common/Skeletons';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';
import {
  ShoppingBag,
  Trash2,
  Heart,
  Plus,
  Minus,
  ArrowRight,
  ShieldCheck,
  Check,
  AlertCircle,
  X,
} from 'lucide-react';

export default function Cart() {
  const { cart, isCartLoading, updateQuantity, removeItem, clearCart, refreshCart } = useCart();
  const { isAuthenticated } = useAuth();
  const { toggleWishlist } = useWishlist();
  const navigate = useNavigate();

  const [promoCode, setPromoCode] = useState('');
  const [promoApplied, setPromoApplied] = useState(false);
  const [promoDiscountPct, setPromoDiscountPct] = useState(0.1);
  const [promoError, setPromoError] = useState('');
  const [deletingId, setDeletingId] = useState(null);
  const [stockNotice, setStockNotice] = useState('');

  // Item removal confirmation modal
  const [confirmModalItem, setConfirmModalItem] = useState(null);

  useEffect(() => {
    if (isAuthenticated) {
      refreshCart();
    }
  }, [isAuthenticated, refreshCart]);

  const handlePlus = async (item) => {
    const maxStock = item.availableStock !== undefined ? item.availableStock : 25;
    if (item.quantity >= maxStock) {
      setStockNotice(`Only ${maxStock} items available in stock for this garment.`);
      setTimeout(() => setStockNotice(''), 3500);
      return;
    }
    try {
      setStockNotice('');
      await updateQuantity(item.id, item.quantity + 1);
    } catch (err) {
      setStockNotice(err.message || 'Cannot increase quantity');
      setTimeout(() => setStockNotice(''), 3500);
    }
  };

  const handleMinus = async (item) => {
    if (item.quantity <= 1) {
      // Prompt confirmation before removing
      setConfirmModalItem(item);
    } else {
      try {
        setStockNotice('');
        await updateQuantity(item.id, item.quantity - 1);
      } catch (err) {
        setStockNotice(err.message || 'Cannot decrease quantity');
        setTimeout(() => setStockNotice(''), 3500);
      }
    }
  };

  const handleConfirmRemove = async () => {
    if (!confirmModalItem) return;
    try {
      setDeletingId(confirmModalItem.id);
      await removeItem(confirmModalItem.id);
      setConfirmModalItem(null);
    } catch (err) {
      console.error('Failed to remove item:', err);
    } finally {
      setDeletingId(null);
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

  const handleSaveToWishlist = async (productId) => {
    try {
      await toggleWishlist(productId);
    } catch (err) {
      console.error('Wishlist error:', err);
    }
  };

  const handleApplyPromo = (e) => {
    e.preventDefault();
    const code = promoCode.trim().toUpperCase();
    if (code === 'VASTRA10' || code === 'AURA10') {
      setPromoApplied(true);
      setPromoDiscountPct(0.1);
      setPromoError('');
    } else if (code === 'SARTORIAL20') {
      setPromoApplied(true);
      setPromoDiscountPct(0.2);
      setPromoError('');
    } else if (code === 'WELCOME500') {
      setPromoApplied(true);
      setPromoDiscountPct(0.15);
      setPromoError('');
    } else {
      setPromoError('INVALID PROMO CODE. TRY "VASTRA10" FOR 10% OFF');
    }
  };

  const items = cart?.items || [];
  const subtotal = cart?.subtotal || 0;
  const deliveryCharge = subtotal >= 999 || subtotal === 0 ? 0 : 99;
  const promoDiscount = promoApplied ? subtotal * promoDiscountPct : 0;
  const finalTotal = Math.max(0, subtotal - promoDiscount + deliveryCharge);
  const freeShippingThreshold = 999;
  const amountToFreeShipping = Math.max(0, freeShippingThreshold - subtotal);
  const progressPercent = Math.min(100, (subtotal / freeShippingThreshold) * 100);

  // Total original MRP calculation
  const totalMrp = items.reduce((acc, item) => {
    const orig = item.originalPrice && Number(item.originalPrice) > Number(item.sellingPrice)
      ? Number(item.originalPrice)
      : Number(item.sellingPrice || 0);
    return acc + orig * item.quantity;
  }, 0);

  const productDiscount = Math.max(0, totalMrp - subtotal);
  const totalSavings = productDiscount + promoDiscount + (subtotal >= 999 ? 99 : 0);

  if (!isAuthenticated) {
    return (
      <div style={{ backgroundColor: '#FFFFFF', minHeight: '100vh', color: '#111111' }}>
        <CustomerHeader />
        <div style={{ maxWidth: '550px', margin: '6rem auto', textAlign: 'center', padding: '2rem' }}>
          <ShoppingBag size={48} strokeWidth={1} style={{ marginBottom: '1.5rem', opacity: 0.3 }} />
          <h2 style={{ fontSize: '1.5rem', fontWeight: 300, letterSpacing: '0.08em', textTransform: 'uppercase', margin: '0 0 1rem 0' }}>
            YOUR SHOPPING BAG IS WAITING
          </h2>
          <p style={{ fontSize: '0.85rem', color: '#707070', lineHeight: 1.6, marginBottom: '2.5rem' }}>
            Sign in to access your saved garments, sync across devices, and complete your purchase.
          </p>
          <Link to="/login" state={{ from: '/cart' }} className="aura-btn aura-btn-primary" style={{ padding: '0.85rem 3rem' }}>
            SIGN IN
          </Link>
        </div>
      </div>
    );
  }

  return (
    <PageTransition>
      <div style={{ backgroundColor: '#FFFFFF', minHeight: '100vh', color: '#111111' }}>
        <CustomerHeader />

      <main className="vastra-cart-main" style={{ maxWidth: '1400px', margin: '3rem auto 6rem auto', padding: '0 2rem' }}>
        {/* Header */}
        <div style={{ borderBottom: '1px solid #E5E5E5', paddingBottom: '1.5rem', marginBottom: '2.5rem' }}>
          <span className="aura-title-sub">SHOPPING BAG</span>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginTop: '0.25rem' }}>
            <h1 className="aura-title-section" style={{ margin: 0 }}>
              YOUR BAG ({cart?.totalItems || 0})
            </h1>
            <Link to="/products" className="aura-link-editorial">
              CONTINUE SHOPPING &rarr;
            </Link>
          </div>
        </div>

        {/* Stock Notice Toast */}
        {stockNotice && (
          <div
            style={{
              padding: '0.85rem 1.25rem',
              backgroundColor: '#FEF3C7',
              borderLeft: '4px solid #F59E0B',
              color: '#92400E',
              fontSize: '0.85rem',
              fontWeight: 500,
              marginBottom: '1.5rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <AlertCircle size={16} />
            <span>{stockNotice}</span>
          </div>
        )}

        {items.length === 0 ? (
          /* Empty Bag State */
          <div style={{ textAlign: 'center', padding: '6rem 2rem' }}>
            <ShoppingBag size={48} strokeWidth={1} style={{ marginBottom: '1.5rem', opacity: 0.3 }} />
            <h2 style={{ fontSize: '1.5rem', fontWeight: 300, letterSpacing: '0.08em', textTransform: 'uppercase', margin: '0 0 1rem 0' }}>
              YOUR SHOPPING BAG IS EMPTY
            </h2>
            <p style={{ fontSize: '0.85rem', color: '#707070', maxWidth: '400px', margin: '0 auto 2.5rem auto', lineHeight: 1.6 }}>
              Browse our new seasonal editorial collection and select items to add to your bag.
            </p>
            <Link to="/products" className="aura-btn aura-btn-primary" style={{ padding: '0.85rem 2.5rem' }}>
              EXPLORE COLLECTION
            </Link>
          </div>
        ) : (
          /* Bag Layout: 2 Columns (Items List + Flipkart-Style Price Details) */
          <div className="vastra-cart-grid">
            {/* Left: Bag Items List */}
            <div>
              {/* Free Delivery Threshold Bar */}
              <div
                style={{
                  backgroundColor: '#F7F7F7',
                  padding: '1.25rem',
                  marginBottom: '2rem',
                  border: '1px solid #E5E5E5',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: '0.5rem' }}>
                  <span>
                    {amountToFreeShipping === 0
                      ? 'CONGRATULATIONS! YOU HAVE UNLOCKED FREE STANDARD SHIPPING'
                      : `ADD ${formatPrice(amountToFreeShipping)} MORE FOR FREE SHIPPING`}
                  </span>
                  <span>{progressPercent.toFixed(0)}%</span>
                </div>
                <div style={{ width: '100%', height: '4px', backgroundColor: '#E5E5E5' }}>
                  <div
                    style={{
                      width: `${progressPercent}%`,
                      height: '100%',
                      backgroundColor: '#111111',
                      transition: 'width 0.4s ease',
                    }}
                  />
                </div>
              </div>

              {/* Items List */}
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {items.map((item) => {
                  const maxStock = item.availableStock !== undefined ? item.availableStock : 25;
                  const isMaxReached = item.quantity >= maxStock;

                  return (
                    <div
                      key={item.id}
                      className="vastra-cart-item-row"
                    >
                      {/* Item Image */}
                      <div style={{ aspectRatio: '2 / 3', backgroundColor: '#F7F7F7', overflow: 'hidden' }}>
                        <Link to={`/products/${item.productId}`} style={{ display: 'block', width: '100%', height: '100%' }}>
                          <LazyImage
                            src={item.productImageUrl || 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=800&auto=format&fit=crop'}
                            alt={item.productName}
                            aspectRatio="2 / 3"
                            sizes="90px"
                          />
                        </Link>
                      </div>

                      {/* Item Info */}
                      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                        <div>
                          <span className="aura-product-brand">{item.productBrand || 'VASTRA'}</span>
                          <Link
                            to={`/products/${item.productId}`}
                            style={{
                              fontSize: '0.95rem',
                              fontWeight: 600,
                              color: '#111111',
                              textDecoration: 'none',
                              display: 'block',
                              margin: '2px 0 6px 0',
                            }}
                          >
                            {item.productName}
                          </Link>
                          <div style={{ fontSize: '0.75rem', color: '#707070', display: 'flex', gap: '1rem', marginBottom: '6px' }}>
                            <span>SIZE: {item.selectedSize || 'M'}</span>
                            <span>COLOUR: {item.selectedColor || 'Standard'}</span>
                          </div>

                          {/* Stock Status Badge */}
                          <div style={{ margin: '4px 0 8px 0' }}>
                            {maxStock <= 0 ? (
                              <span style={{ fontSize: '0.72rem', color: '#DC2626', fontWeight: 700 }}>
                                Out of stock
                              </span>
                            ) : maxStock <= 3 ? (
                              <span style={{ fontSize: '0.72rem', color: '#D97706', fontWeight: 700 }}>
                                Only {maxStock} left in stock - order soon
                              </span>
                            ) : (
                              <span style={{ fontSize: '0.72rem', color: '#16A34A', fontWeight: 600 }}>
                                In Stock
                              </span>
                            )}
                          </div>

                          {/* Unit / Item Price with MRP Discount */}
                          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', margin: '4px 0 8px 0' }}>
                            <span style={{ fontSize: '1rem', fontWeight: 700, color: '#111111' }}>
                              {formatPrice(item.sellingPrice || item.price || item.unitPrice)}
                            </span>
                            {item.originalPrice && Number(item.originalPrice) > Number(item.sellingPrice || item.price || item.unitPrice || 0) && (
                              <>
                                <span style={{ fontSize: '0.8rem', color: '#888888', textDecoration: 'line-through' }}>
                                  {formatPrice(item.originalPrice)}
                                </span>
                                <span style={{ fontSize: '0.72rem', color: '#16A34A', fontWeight: 700 }}>
                                  {item.discountPercentage || Math.round(((Number(item.originalPrice) - Number(item.sellingPrice || item.price || item.unitPrice)) / Number(item.originalPrice)) * 100)}% OFF
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        {/* Item Actions (Quantity Stepper + Save + Remove) */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', marginTop: '1rem', flexWrap: 'wrap' }}>
                          {/* Flipkart-Style Quantity Stepper */}
                          <div
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              border: '1px solid #E5E5E5',
                              backgroundColor: '#FFFFFF',
                            }}
                          >
                            <button
                              type="button"
                              onClick={() => handleMinus(item)}
                              disabled={isCartLoading || deletingId === item.id}
                              style={{
                                background: 'none',
                                border: 'none',
                                minWidth: '40px',
                                minHeight: '40px',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                padding: '6px 10px',
                                cursor: 'pointer',
                                color: '#111111',
                              }}
                              title={item.quantity <= 1 ? 'Remove item' : 'Decrease quantity'}
                            >
                              <Minus size={14} />
                            </button>
                            <span
                              style={{
                                fontSize: '0.85rem',
                                fontWeight: 700,
                                padding: '0 8px',
                                minWidth: '30px',
                                textAlign: 'center',
                                borderLeft: '1px solid #F0F0F0',
                                borderRight: '1px solid #F0F0F0',
                              }}
                            >
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => handlePlus(item)}
                              disabled={isCartLoading || isMaxReached || deletingId === item.id}
                              style={{
                                background: 'none',
                                border: 'none',
                                minWidth: '40px',
                                minHeight: '40px',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                padding: '6px 10px',
                                cursor: isMaxReached ? 'not-allowed' : 'pointer',
                                opacity: isMaxReached ? 0.3 : 1,
                                color: '#111111',
                              }}
                              title={isMaxReached ? `Max available stock reached (${maxStock})` : 'Increase quantity'}
                            >
                              <Plus size={14} />
                            </button>
                          </div>

                          {/* Save to Wishlist */}
                          <button
                            type="button"
                            onClick={() => handleSaveToWishlist(item.productId)}
                            style={{
                              background: 'none',
                              border: 'none',
                              fontSize: '0.72rem',
                              letterSpacing: '0.06em',
                              textTransform: 'uppercase',
                              color: '#707070',
                              textDecoration: 'underline',
                              cursor: 'pointer',
                            }}
                          >
                            SAVE FOR LATER
                          </button>

                          {/* Remove Button */}
                          <button
                            type="button"
                            onClick={() => setConfirmModalItem(item)}
                            disabled={isCartLoading || deletingId === item.id}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: deletingId === item.id ? '#DC2626' : '#707070',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              padding: '4px 6px',
                              fontSize: '0.72rem',
                              letterSpacing: '0.05em',
                              textTransform: 'uppercase',
                              transition: 'color 0.2s ease',
                            }}
                            onMouseEnter={(e) => (e.currentTarget.style.color = '#DC2626')}
                            onMouseLeave={(e) => (e.currentTarget.style.color = '#707070')}
                          >
                            <Trash2 size={14} strokeWidth={1.5} />
                            <span>REMOVE</span>
                          </button>
                        </div>
                      </div>

                      {/* Item Subtotal */}
                      <div className="vastra-cart-item-price-col" style={{ textAlign: 'right' }}>
                        <span style={{ fontSize: '1.05rem', fontWeight: 700, color: '#111111', display: 'block' }}>
                          {formatPrice(item.subtotal || ((item.sellingPrice || item.price || item.unitPrice || 0) * item.quantity))}
                        </span>
                        {item.quantity > 1 && (
                          <span style={{ fontSize: '0.72rem', color: '#707070', marginTop: '2px', display: 'block' }}>
                            ({formatPrice(item.sellingPrice || item.price || item.unitPrice)} × {item.quantity})
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right: Flipkart-Style Price Details Card */}
            <div
              className="vastra-checkout-summary-card"
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #E5E5E5',
                padding: '1.5rem',
                boxShadow: '0 2px 4px rgba(0,0,0,0.02)',
              }}
            >
              <h3 style={{ fontSize: '0.85rem', letterSpacing: '0.12em', textTransform: 'uppercase', margin: '0 0 1.5rem 0', color: '#707070', borderBottom: '1px solid #E5E5E5', paddingBottom: '0.75rem' }}>
                PRICE DETAILS
              </h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', fontSize: '0.85rem', borderBottom: '1px solid #E5E5E5', paddingBottom: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#111111' }}>Price ({cart?.totalItems || 0} items)</span>
                  <span>{formatPrice(totalMrp)}</span>
                </div>

                {productDiscount > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#16A34A' }}>
                    <span>Discount on MRP</span>
                    <span style={{ fontWeight: 600 }}>-{formatPrice(productDiscount)}</span>
                  </div>
                )}

                {promoApplied && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#16A34A' }}>
                    <span>Coupon Savings ({Math.round(promoDiscountPct * 100)}%)</span>
                    <span style={{ fontWeight: 600 }}>-{formatPrice(promoDiscount)}</span>
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#111111' }}>Delivery Charges</span>
                  <span>
                    {deliveryCharge === 0 ? (
                      <span style={{ color: '#16A34A', fontWeight: 600 }}>FREE</span>
                    ) : (
                      formatPrice(deliveryCharge)
                    )}
                  </span>
                </div>
              </div>

              {/* Promo Code Input */}
              <form onSubmit={handleApplyPromo} style={{ margin: '1.25rem 0' }}>
                <div style={{ display: 'flex' }}>
                  <input
                    type="text"
                    placeholder="PROMO CODE (e.g. VASTRA10)"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value)}
                    style={{
                      flex: 1,
                      padding: '0.65rem 0.85rem',
                      fontSize: '0.72rem',
                      letterSpacing: '0.06em',
                      textTransform: 'uppercase',
                      border: '1px solid #E5E5E5',
                      borderRight: 'none',
                      outline: 'none',
                      backgroundColor: '#FFFFFF',
                    }}
                  />
                  <button
                    type="submit"
                    className="aura-btn aura-btn-secondary"
                    style={{ padding: '0.65rem 1rem', fontSize: '0.72rem' }}
                  >
                    APPLY
                  </button>
                </div>
                {promoError && (
                  <p style={{ fontSize: '0.7rem', color: '#DC2626', margin: '6px 0 0 0' }}>
                    {promoError}
                  </p>
                )}
                {promoApplied && (
                  <p style={{ fontSize: '0.7rem', color: '#16A34A', margin: '6px 0 0 0', fontWeight: 600 }}>
                    PROMO APPLIED SUCCESSFULLY (-{Math.round(promoDiscountPct * 100)}%)
                  </p>
                )}
              </form>

              {/* Total Payable */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderTop: '1px solid #E5E5E5', paddingTop: '1.25rem', marginBottom: '1rem' }}>
                <span style={{ fontSize: '0.95rem', fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                  TOTAL AMOUNT
                </span>
                <span style={{ fontSize: '1.45rem', fontWeight: 800 }}>
                  {formatPrice(finalTotal)}
                </span>
              </div>

              {/* Total Savings Banner */}
              {totalSavings > 0 && (
                <div
                  style={{
                    backgroundColor: '#DCFCE7',
                    border: '1px solid #BBF7D0',
                    color: '#15803D',
                    padding: '0.65rem 1rem',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    marginBottom: '1.5rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <Check size={16} />
                  <span>You will save {formatPrice(totalSavings)} on this order</span>
                </div>
              )}

              {/* Checkout Action Button */}
              <button
                onClick={() => navigate('/checkout')}
                className="aura-btn aura-btn-primary aura-btn-full"
                style={{ padding: '1.1rem', fontSize: '0.85rem', letterSpacing: '0.08em' }}
              >
                PLACE ORDER &rarr;
              </button>

              <div style={{ marginTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.72rem', color: '#707070' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <ShieldCheck size={14} /> Safe and Secure Payments. 100% Authentic Garments.
                </span>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Confirmation Modal for Removing Item */}
      {confirmModalItem && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem',
          }}
          onClick={() => setConfirmModalItem(null)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              padding: '2rem',
              maxWidth: '440px',
              width: '100%',
              boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase', margin: 0 }}>
                REMOVE FROM BAG?
              </h3>
              <button
                onClick={() => setConfirmModalItem(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>
            <p style={{ fontSize: '0.85rem', color: '#707070', lineHeight: 1.5, marginBottom: '2rem' }}>
              Are you sure you want to remove <strong>{confirmModalItem.productName}</strong> from your shopping bag?
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <button
                onClick={() => setConfirmModalItem(null)}
                className="aura-btn aura-btn-secondary"
                style={{ padding: '0.75rem' }}
              >
                CANCEL
              </button>
              <button
                onClick={handleConfirmRemove}
                className="aura-btn aura-btn-primary"
                style={{ padding: '0.75rem', backgroundColor: '#DC2626', borderColor: '#DC2626' }}
              >
                REMOVE
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
    </PageTransition>
  );
}
