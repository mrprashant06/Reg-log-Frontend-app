import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import CustomerHeader from '../components/CustomerHeader';
import ProductCard from '../components/ProductCard';
import LazyImage from '../components/common/LazyImage';
import ScrollReveal from '../components/common/ScrollReveal';
import PageTransition from '../components/common/PageTransition';
import { ProductDetailSkeleton } from '../components/common/Skeletons';
import { getProductById, getProductRecommendations } from '../services/api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';
import {
  resolveFallbackColorHex,
  buildVariantDescriptionDetails,
  computeVariantImageTreatment,
} from '../utils/variantHelpers';
import { Heart, ShoppingBag, Check, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, Ruler, X, Zap, Plus, Minus } from 'lucide-react';

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { isAuthenticated, authToken } = useAuth();
  const { isInWishlist, toggleWishlist } = useWishlist();

  const [product, setProduct] = useState(null);
  const [selectedImage, setSelectedImage] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [relatedProducts, setRelatedProducts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [addingToCart, setAddingToCart] = useState(false);
  const [buyingNow, setBuyingNow] = useState(false);
  const [addedSuccess, setAddedSuccess] = useState(false);
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [blinkPulse, setBlinkPulse] = useState(0);
  const [activeBlink, setActiveBlink] = useState('');
  const blinkTimerRef = useRef(null);
  const [activeMobileSlide, setActiveMobileSlide] = useState(0);
  const mobileTrackRef = useRef(null);

  // Accordion states
  const [openAccordion, setOpenAccordion] = useState('materials');

  const isWishlisted = isInWishlist(product?.id);

  const variants = useMemo(() => product?.variants || [], [product]);

  const colorOptions = useMemo(() => {
    const names = product?.availableColors?.length
      ? product.availableColors
      : [...new Set(variants.map((v) => v.color).filter(Boolean))];
    return names.map((color) => {
      const match = variants.find((v) => v.color === color && v.colorHex);
      return {
        color,
        hex: match?.colorHex || resolveFallbackColorHex(color),
      };
    });
  }, [product, variants]);

  const sizeOptions = useMemo(() => {
    if (product?.availableSizes?.length) return product.availableSizes;
    const fromVariants = [...new Set(variants.map((v) => v.size).filter(Boolean))];
    return fromVariants.length > 0 ? fromVariants : ['XS', 'S', 'M', 'L', 'XL'];
  }, [product, variants]);

  const activeVariant = useMemo(() => {
    if (!variants.length) return null;
    return (
      variants.find((v) => v.color === selectedColor && v.size === selectedSize) ||
      variants.find((v) => v.color === selectedColor) ||
      variants.find((v) => v.size === selectedSize) ||
      variants[0]
    );
  }, [variants, selectedColor, selectedSize]);

  const activeColorHex = useMemo(() => {
    const opt = colorOptions.find((c) => c.color === selectedColor);
    return activeVariant?.colorHex || opt?.hex || resolveFallbackColorHex(selectedColor);
  }, [colorOptions, activeVariant, selectedColor]);

  const effectiveSellingPrice = useMemo(() => {
    if (!product) return 0;
    return Number(product.sellingPrice || 0) + Number(activeVariant?.additionalPrice || 0);
  }, [product, activeVariant]);

  const effectiveOriginalPrice = useMemo(() => {
    if (!product?.originalPrice) return null;
    return Number(product.originalPrice) + Number(activeVariant?.additionalPrice || 0);
  }, [product, activeVariant]);

  const effectiveStock = useMemo(() => {
    if (activeVariant && activeVariant.stockQuantity !== undefined && activeVariant.stockQuantity !== null) {
      return activeVariant.stockQuantity;
    }
    return product?.availableStock ?? 0;
  }, [activeVariant, product]);

  const allImages = useMemo(() => {
    const raw = product?.images?.map(i => i.imageUrl) || product?.imageUrls || (product?.imageUrl ? [product.imageUrl] : []);
    const activeUrl = activeVariant?.imageUrl || selectedImage;
    if (!activeUrl) return raw;
    if (activeVariant?.imageUrl && !raw.includes(activeVariant.imageUrl)) {
      return [activeVariant.imageUrl, ...raw];
    }
    if (!raw.includes(activeUrl)) return raw;
    return [activeUrl, ...raw.filter((u) => u !== activeUrl)];
  }, [product, activeVariant, selectedImage]);

  const defaultColor = useMemo(() => {
    return colorOptions[0]?.color || variants[0]?.color || '';
  }, [colorOptions, variants]);

  const imageTreatment = useMemo(() => {
    const hasOwnVariantImage = Boolean(activeVariant?.imageUrl);
    const isDefaultColor = !defaultColor || selectedColor === defaultColor;
    return computeVariantImageTreatment(selectedColor, activeColorHex, isDefaultColor, hasOwnVariantImage);
  }, [selectedColor, activeColorHex, defaultColor, activeVariant]);

  const variantDetails = useMemo(() => {
    return buildVariantDescriptionDetails({
      product,
      activeVariant,
      selectedColor,
      selectedSize,
      activeColorHex,
      effectiveStock,
    });
  }, [product, activeVariant, selectedColor, selectedSize, activeColorHex, effectiveStock]);

  const triggerVariantBlink = (source) => {
    if (blinkTimerRef.current) clearTimeout(blinkTimerRef.current);
    setActiveBlink('');
    requestAnimationFrame(() => {
      setBlinkPulse((prev) => prev + 1);
      setActiveBlink(source);
      blinkTimerRef.current = setTimeout(() => setActiveBlink(''), 620);
    });
  };

  useEffect(() => {
    return () => {
      if (blinkTimerRef.current) clearTimeout(blinkTimerRef.current);
    };
  }, []);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        setError('');
        const data = await getProductById(id, authToken);
        setProduct(data);

        const preferredVariant = data.variants?.find((v) => v.stockQuantity > 0) || data.variants?.[0];
        const imgs = data.images?.map(i => i.imageUrl) || data.imageUrls || [];
        if (preferredVariant?.imageUrl) {
          setSelectedImage(preferredVariant.imageUrl);
        } else if (imgs.length > 0) {
          setSelectedImage(imgs[0]);
        }

        const initialSize = preferredVariant?.size || data.availableSizes?.[0] || '';
        const initialColor = preferredVariant?.color || data.availableColors?.[0] || '';
        setSelectedSize(initialSize);
        setSelectedColor(initialColor);
        setQuantity(1);

        const related = await getProductRecommendations(id, 4);
        setRelatedProducts(related || []);
      } catch (err) {
        console.error('Failed to load product details:', err);
        setError(err.message || 'Product not found');
      } finally {
        setLoading(false);
      }
    }
    loadData();
    window.scrollTo(0, 0);
  }, [id, authToken]);

  const applyVariantSelection = (nextColor, nextSize, source) => {
    let resolvedColor = nextColor;
    let resolvedSize = nextSize;
    let nextVariant = variants.find((v) => v.color === resolvedColor && v.size === resolvedSize && v.stockQuantity > 0);

    if (!nextVariant && variants.length > 0) {
      if (source === 'color') {
        const match = variants.find((v) => v.color === resolvedColor && v.stockQuantity > 0) || variants.find((v) => v.color === resolvedColor);
        if (match?.size) resolvedSize = match.size;
        nextVariant = match;
      } else {
        const match = variants.find((v) => v.size === resolvedSize && v.stockQuantity > 0) || variants.find((v) => v.size === resolvedSize);
        if (match?.color) resolvedColor = match.color;
        nextVariant = match;
      }
    }

    setSelectedColor(resolvedColor);
    setSelectedSize(resolvedSize);

    const nextStock = nextVariant?.stockQuantity ?? product?.availableStock ?? 99;
    if (nextStock > 0 && quantity > nextStock) {
      setQuantity(nextStock);
    }

    const imgs = product?.images?.map(i => i.imageUrl) || product?.imageUrls || [];
    if (nextVariant?.imageUrl) {
      setSelectedImage(nextVariant.imageUrl);
    } else if (source === 'color' && imgs.length > 1) {
      const colorIdx = colorOptions.findIndex((c) => c.color === resolvedColor);
      if (colorIdx >= 0) {
        setSelectedImage(imgs[colorIdx % imgs.length]);
      }
    } else if (imgs.length > 0 && !nextVariant?.imageUrl) {
      setSelectedImage(imgs[0]);
    }

    triggerVariantBlink(source);
  };

  const handleSelectColor = (color) => {
    if (color === selectedColor) {
      triggerVariantBlink('color');
      return;
    }
    applyVariantSelection(color, selectedSize, 'color');
  };

  const handleSelectSize = (size) => {
    if (size === selectedSize) {
      triggerVariantBlink('size');
      return;
    }
    applyVariantSelection(selectedColor, size, 'size');
  };

  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: window.location.pathname } });
      return;
    }

    try {
      setAddingToCart(true);
      await addToCart({
        productId: product.id,
        variantId: activeVariant?.id,
        selectedSize: selectedSize || (product.availableSizes?.[0] || 'M'),
        selectedColor: selectedColor || (product.availableColors?.[0] || 'Standard'),
        quantity: quantity,
      });
      setAddedSuccess(true);
      setTimeout(() => setAddedSuccess(false), 3500);
    } catch (err) {
      console.error('Failed to add to cart:', err);
    } finally {
      setAddingToCart(false);
    }
  };

  const handleBuyNow = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: '/checkout' } });
      return;
    }

    try {
      setBuyingNow(true);
      await addToCart({
        productId: product.id,
        variantId: activeVariant?.id,
        selectedSize: selectedSize || (product.availableSizes?.[0] || 'M'),
        selectedColor: selectedColor || (product.availableColors?.[0] || 'Standard'),
        quantity: quantity,
      });
      navigate('/checkout');
    } catch (err) {
      console.error('Failed to buy now:', err);
    } finally {
      setBuyingNow(false);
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
      <PageTransition>
        <div style={{ backgroundColor: '#FFFFFF', minHeight: '100vh', color: '#111111' }}>
          <CustomerHeader />
          <ProductDetailSkeleton />
        </div>
      </PageTransition>
    );
  }

  if (error || !product) {
    return (
      <div style={{ backgroundColor: '#FFFFFF', minHeight: '100vh', color: '#111111' }}>
        <CustomerHeader />
        <div style={{ textAlign: 'center', padding: '8rem 2rem' }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 300, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
            GARMENT NOT FOUND
          </h2>
          <Link to="/products" className="aura-btn aura-btn-primary" style={{ marginTop: '2rem' }}>
            BACK TO COLLECTION
          </Link>
        </div>
      </div>
    );
  }

  return (
    <PageTransition>
      <div style={{ backgroundColor: '#FFFFFF', minHeight: '100vh', color: '#111111' }}>
        <CustomerHeader />

      <main className="vastra-pdp-main" style={{ maxWidth: '1600px', margin: '0 auto', padding: '2rem' }}>
        {/* Breadcrumb */}
        <div style={{ marginBottom: '2rem', fontSize: '0.75rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: '#707070' }}>
          <Link to="/" style={{ color: 'inherit', textDecoration: 'none' }}>HOME</Link>
          <span style={{ margin: '0 8px' }}>/</span>
          {product.gender === 'MEN' ? (
            <Link to="/men" style={{ color: 'inherit', textDecoration: 'none' }}>MEN</Link>
          ) : product.gender === 'WOMEN' ? (
            <Link to="/women" style={{ color: 'inherit', textDecoration: 'none' }}>WOMEN</Link>
          ) : (
            <Link to="/products" style={{ color: 'inherit', textDecoration: 'none' }}>COLLECTION</Link>
          )}
          {product.category?.name && (
            <>
              <span style={{ margin: '0 8px' }}>/</span>
              <Link
                to={product.gender === 'MEN' ? `/men?categorySlug=${product.category.slug}` : product.gender === 'WOMEN' ? `/women?categorySlug=${product.category.slug}` : `/products?categorySlug=${product.category.slug}`}
                style={{ color: 'inherit', textDecoration: 'none' }}
              >
                {product.category.name}
              </Link>
            </>
          )}
          <span style={{ margin: '0 8px' }}>/</span>
          <span style={{ color: '#111111' }}>{product.name}</span>
        </div>

        {/* 2-Column Editorial Layout */}
        <div className="vastra-pdp-layout">
          {/* Left Column: Mobile Swipeable Carousel + Desktop Stacked Editorial Gallery */}
          <div>
            {/* Mobile Swipe Carousel */}
            <div className="vastra-pdp-mobile-carousel">
              <div
                ref={mobileTrackRef}
                className="vastra-pdp-mobile-track"
                onScroll={(e) => {
                  const el = e.currentTarget;
                  if (el.clientWidth > 0) {
                    const idx = Math.round(el.scrollLeft / el.clientWidth);
                    setActiveMobileSlide(idx);
                  }
                }}
              >
                {allImages.map((imgUrl, idx) => (
                  <div
                    key={`mob-${idx}`}
                    className="vastra-pdp-mobile-slide"
                    style={{
                      position: 'relative',
                      outline: idx === 0 && imageTreatment.borderTint !== 'transparent' ? `2px solid ${imageTreatment.borderTint}` : 'none',
                      outlineOffset: '-2px',
                    }}
                  >
                    <img
                      src={imgUrl}
                      alt={`${product.name} ${selectedColor || ''} view ${idx + 1}`.trim()}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        display: 'block',
                        filter: imageTreatment.filter,
                        transition: 'filter 0.38s ease',
                      }}
                    />
                    {imageTreatment.overlayBackground !== 'transparent' && (
                      <div
                        aria-hidden="true"
                        style={{
                          position: 'absolute',
                          inset: 0,
                          background: imageTreatment.overlayBackground,
                          mixBlendMode: imageTreatment.overlayBlendMode,
                          pointerEvents: 'none',
                          transition: 'background 0.35s ease',
                        }}
                      />
                    )}
                    {idx === 0 && (selectedColor || selectedSize) && (
                      <div
                        style={{
                          position: 'absolute',
                          bottom: '12px',
                          left: '12px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '7px',
                          padding: '5px 10px',
                          backgroundColor: 'var(--aura-bg, #FFFFFF)',
                          border: '1px solid var(--aura-border, rgba(17, 17, 17, 0.16))',
                          fontSize: '0.68rem',
                          fontWeight: 600,
                          letterSpacing: '0.07em',
                          textTransform: 'uppercase',
                          color: 'var(--aura-text, #111111)',
                          pointerEvents: 'none',
                        }}
                      >
                        {selectedColor && (
                          <span
                            style={{
                              width: '9px',
                              height: '9px',
                              borderRadius: '50%',
                              backgroundColor: activeColorHex,
                              border: '1px solid rgba(0,0,0,0.2)',
                              flexShrink: 0,
                            }}
                          />
                        )}
                        <span>{[selectedColor, selectedSize ? `Size ${selectedSize}` : ''].filter(Boolean).join(' · ')}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {allImages.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous image"
                    onClick={() => {
                      const nextIdx = Math.max(0, activeMobileSlide - 1);
                      mobileTrackRef.current?.scrollTo({
                        left: nextIdx * (mobileTrackRef.current?.clientWidth || 0),
                        behavior: 'smooth',
                      });
                    }}
                    style={{
                      position: 'absolute',
                      left: '8px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      width: '40px',
                      height: '40px',
                      borderRadius: '50%',
                      background: 'rgba(255,255,255,0.88)',
                      border: '1px solid rgba(0,0,0,0.12)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                    }}
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <button
                    type="button"
                    aria-label="Next image"
                    onClick={() => {
                      const nextIdx = Math.min(allImages.length - 1, activeMobileSlide + 1);
                      mobileTrackRef.current?.scrollTo({
                        left: nextIdx * (mobileTrackRef.current?.clientWidth || 0),
                        behavior: 'smooth',
                      });
                    }}
                    style={{
                      position: 'absolute',
                      right: '8px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      width: '40px',
                      height: '40px',
                      borderRadius: '50%',
                      background: 'rgba(255,255,255,0.88)',
                      border: '1px solid rgba(0,0,0,0.12)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                    }}
                  >
                    <ChevronRight size={18} />
                  </button>
                  <div style={{ display: 'flex', justifyContent: 'center', gap: '6px', marginTop: '0.65rem' }}>
                    {allImages.map((_, idx) => (
                      <button
                        key={`dot-${idx}`}
                        type="button"
                        aria-label={`Slide ${idx + 1}`}
                        onClick={() => {
                          mobileTrackRef.current?.scrollTo({
                            left: idx * (mobileTrackRef.current?.clientWidth || 0),
                            behavior: 'smooth',
                          });
                        }}
                        style={{
                          width: idx === activeMobileSlide ? '18px' : '7px',
                          height: '7px',
                          borderRadius: '999px',
                          backgroundColor: idx === activeMobileSlide ? '#111111' : '#D1D5DB',
                          border: 'none',
                          padding: 0,
                          cursor: 'pointer',
                        }}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Desktop Stacked Editorial Image Gallery (Zara Style) */}
            <div className="vastra-pdp-desktop-gallery">
            {allImages.map((imgUrl, idx) => (
              <div
                key={idx}
                className={idx === 0 && activeBlink ? 'aura-gallery-blink' : ''}
                style={{
                  position: 'relative',
                  width: '100%',
                  backgroundColor: '#F7F7F7',
                  overflow: 'hidden',
                  border: idx === 0 && imageTreatment.borderTint !== 'transparent' ? `2px solid ${imageTreatment.borderTint}` : '1px solid #EEEEEE',
                  transition: 'border-color 0.35s ease',
                }}
              >
                <img
                  src={imgUrl}
                  alt={`${product.name} ${selectedColor || ''} angle ${idx + 1}`.trim()}
                  style={{
                    width: '100%',
                    height: 'auto',
                    display: 'block',
                    objectFit: 'cover',
                    filter: imageTreatment.filter,
                    transition: 'filter 0.38s ease',
                  }}
                  loading={idx === 0 ? 'eager' : 'lazy'}
                />
                {imageTreatment.overlayBackground !== 'transparent' && (
                  <div
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: imageTreatment.overlayBackground,
                      mixBlendMode: imageTreatment.overlayBlendMode,
                      pointerEvents: 'none',
                      transition: 'background 0.35s ease',
                    }}
                  />
                )}
                {idx === 0 && (selectedColor || selectedSize) && (
                  <div
                    key={blinkPulse}
                    className={blinkPulse > 0 ? 'aura-variant-blink' : ''}
                    style={{
                      position: 'absolute',
                      bottom: '14px',
                      left: '14px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '7px',
                      padding: '6px 12px',
                      backgroundColor: 'var(--aura-bg, #FFFFFF)',
                      border: '1px solid var(--aura-border, rgba(17, 17, 17, 0.16))',
                      fontSize: '0.7rem',
                      fontWeight: 500,
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                      color: 'var(--aura-text, #111111)',
                      pointerEvents: 'none',
                    }}
                  >
                    {selectedColor && (
                      <span
                        style={{
                          width: '9px',
                          height: '9px',
                          borderRadius: '50%',
                          backgroundColor: activeColorHex,
                          border: '1px solid rgba(0,0,0,0.2)',
                          flexShrink: 0,
                        }}
                      />
                    )}
                    <span>
                      {[selectedColor, selectedSize ? `Size ${selectedSize}` : ''].filter(Boolean).join(' · ')}
                    </span>
                  </div>
                )}
              </div>
            ))}
            </div>
          </div>

          {/* Right Column: Sticky Product Purchase Details */}
          <div className="vastra-pdp-sticky" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div>
              <span className="aura-product-brand" style={{ fontSize: '0.75rem', letterSpacing: '0.15em' }}>
                {product.brand || 'VASTRA'}
              </span>
              <h1 style={{ fontSize: '1.6rem', fontWeight: 400, letterSpacing: '0.04em', margin: '0.35rem 0 0.75rem 0' }}>
                {product.name}
              </h1>

              <div
                key={`price-${effectiveSellingPrice}`}
                className={`aura-product-prices ${effectiveSellingPrice !== product.sellingPrice ? 'aura-variant-blink' : ''}`}
                style={{ marginBottom: '1.25rem', borderRadius: '2px' }}
              >
                <span style={{ fontSize: '1.25rem', fontWeight: 500 }}>
                  {formatPrice(effectiveSellingPrice)}
                </span>
                {effectiveOriginalPrice && effectiveOriginalPrice > effectiveSellingPrice && (
                  <span style={{ fontSize: '1rem', color: '#999999', textDecoration: 'line-through' }}>
                    {formatPrice(effectiveOriginalPrice)}
                  </span>
                )}
                {product.discountPercentage > 0 && (
                  <span className="aura-product-price-discount" style={{ fontSize: '0.85rem' }}>
                    -{product.discountPercentage}% OFF
                  </span>
                )}
              </div>

              <div
                key={`desc-${selectedColor}-${selectedSize}`}
                data-testid="product-variant-description"
                className={blinkPulse > 0 ? 'aura-summary-blink' : ''}
                style={{
                  padding: '0.85rem 1rem',
                  backgroundColor: 'var(--aura-bg-subtle, #F5F2ED)',
                  border: '1px solid var(--aura-border, #E5E1DA)',
                  borderLeft: `3px solid ${activeColorHex}`,
                  transition: 'border-color 0.3s ease',
                }}
              >
                <p style={{ fontSize: '0.85rem', color: 'var(--aura-text-muted, #5A5A5A)', lineHeight: 1.7, margin: '0 0 0.55rem 0' }}>
                  {variantDetails.baseDescription}
                </p>
                {variantDetails.editionNote && (
                  <p
                    style={{
                      fontSize: '0.78rem',
                      color: 'var(--aura-text, #111111)',
                      lineHeight: 1.55,
                      margin: 0,
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '8px',
                    }}
                  >
                    <span
                      style={{
                        width: '10px',
                        height: '10px',
                        marginTop: '4px',
                        borderRadius: '50%',
                        backgroundColor: activeColorHex,
                        border: '1px solid rgba(0,0,0,0.22)',
                        display: 'inline-block',
                        flexShrink: 0,
                      }}
                    />
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <strong>{variantDetails.editionNote}</strong> {variantDetails.stockNote}
                    </span>
                  </p>
                )}
              </div>
            </div>

            {/* Color Swatches */}
            {colorOptions.length > 0 && (
              <div style={{ borderTop: '1px solid #E5E5E5', paddingTop: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '0.65rem' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <span>COLOUR:</span>
                    <span
                      style={{
                        width: '10px',
                        height: '10px',
                        borderRadius: '50%',
                        backgroundColor: activeColorHex,
                        border: '1px solid rgba(0,0,0,0.2)',
                        display: 'inline-block',
                      }}
                    />
                    <strong>{selectedColor}</strong>
                  </span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {colorOptions.map(({ color, hex }) => {
                    const isSelected = selectedColor === color;
                    return (
                      <button
                        key={color}
                        type="button"
                        onClick={() => handleSelectColor(color)}
                        className={isSelected && activeBlink ? 'aura-variant-blink' : ''}
                        aria-pressed={isSelected}
                        style={{
                          padding: '7px 14px',
                          border: isSelected ? '1px solid var(--aura-btn-bg, #111111)' : '1px solid var(--aura-border, #D4D4D4)',
                          backgroundColor: isSelected ? 'var(--aura-btn-bg, #111111)' : 'var(--aura-bg, #FFFFFF)',
                          color: isSelected ? 'var(--aura-btn-text, #FFFFFF)' : 'var(--aura-text, #111111)',
                          fontSize: '0.76rem',
                          letterSpacing: '0.04em',
                          cursor: 'pointer',
                          fontWeight: isSelected ? 600 : 400,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '8px',
                        }}
                      >
                        <span
                          style={{
                            width: '11px',
                            height: '11px',
                            borderRadius: '50%',
                            backgroundColor: hex,
                            border: isSelected ? '1.5px solid var(--aura-btn-text, #FFFFFF)' : '1px solid var(--aura-border-dark, rgba(0,0,0,0.22))',
                            flexShrink: 0,
                          }}
                        />
                        <span>{color}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Size Selector with Variant Stock */}
            <div style={{ borderTop: '1px solid #E5E5E5', paddingTop: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <span style={{ fontSize: '0.75rem', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                  SELECT SIZE{selectedSize ? `: ${selectedSize}` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => setShowSizeGuide(true)}
                  style={{
                    background: 'none',
                    border: 'none',
                    fontSize: '0.72rem',
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    color: '#707070',
                    textDecoration: 'underline',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <Ruler size={13} /> SIZE GUIDE
                </button>
              </div>

              <div className="aura-size-chips">
                {sizeOptions.map((size) => {
                  const matchingVariant = variants.length
                    ? variants.find((v) => v.size === size && v.color === selectedColor) || variants.find((v) => v.size === size)
                    : null;
                  const isOutOfStock = matchingVariant ? matchingVariant.stockQuantity <= 0 : false;
                  const isSelected = selectedSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      disabled={isOutOfStock}
                      aria-pressed={isSelected}
                      className={`aura-size-chip ${isSelected ? 'selected' : ''} ${isOutOfStock ? 'out-of-stock' : ''} ${isSelected && activeBlink ? 'aura-variant-blink' : ''}`}
                      onClick={() => handleSelectSize(size)}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>

              {/* Live Active Variant Selection Confirmation Bar */}
              <div
                key={`summary-${blinkPulse}`}
                className={blinkPulse > 0 ? 'aura-summary-blink' : ''}
                style={{
                  marginTop: '0.9rem',
                  padding: '0.65rem 0.85rem',
                  backgroundColor: 'var(--aura-bg-subtle, #F5F2ED)',
                  border: '1px solid var(--aura-border, #E5E1DA)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.5rem',
                  fontSize: '0.73rem',
                  letterSpacing: '0.05em',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--aura-text, #111111)', fontWeight: 500 }}>
                  <span
                    style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '50%',
                      backgroundColor: activeColorHex,
                      border: '1px solid rgba(0,0,0,0.2)',
                    }}
                  />
                  <span>
                    {selectedColor || 'Standard'} · Size {selectedSize || 'One Size'}
                  </span>
                </span>
                <span style={{ color: effectiveStock > 5 ? 'var(--aura-success, #166534)' : effectiveStock > 0 ? 'var(--aura-warning, #B45309)' : 'var(--aura-sale, #B91C1C)', fontWeight: 600 }}>
                  {effectiveStock === 0
                    ? 'OUT OF STOCK'
                    : effectiveStock <= 5
                      ? `ONLY ${effectiveStock} LEFT IN STOCK`
                      : `${effectiveStock} IN STOCK`}
                </span>
                {activeVariant?.sku && (
                  <span style={{ width: '100%', fontSize: '0.68rem', color: 'var(--aura-text-muted, #707070)', letterSpacing: '0.08em' }}>
                    SKU: {activeVariant.sku}
                  </span>
                )}
              </div>
            </div>

            {/* Quantity Selector */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid #E5E5E5', paddingTop: '1.25rem' }}>
              <span style={{ fontSize: '0.75rem', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                QUANTITY
              </span>
              <div style={{ display: 'inline-flex', alignItems: 'center', border: '1px solid #E5E5E5' }}>
                <button
                  type="button"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  style={{ background: 'none', border: 'none', minWidth: '44px', minHeight: '44px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                >
                  <Minus size={14} />
                </button>
                <span style={{ fontSize: '0.85rem', padding: '0 10px', minWidth: '30px', textAlign: 'center', fontWeight: 600 }}>
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity(Math.min(effectiveStock || 99, quantity + 1))}
                  style={{ background: 'none', border: 'none', minWidth: '44px', minHeight: '44px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>

            {/* Two Options: BUY NOW & ADD TO CART */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.5rem' }}>
              {/* Option 1: BUY NOW */}
              <button
                type="button"
                onClick={handleBuyNow}
                disabled={buyingNow || effectiveStock === 0}
                className="aura-btn aura-btn-primary aura-btn-full"
                style={{
                  padding: '1rem',
                  fontSize: '0.82rem',
                  letterSpacing: '0.12em',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                }}
              >
                <Zap size={16} fill="currentColor" />
                {buyingNow ? 'PROCEEDING TO CHECKOUT...' : effectiveStock === 0 ? 'OUT OF STOCK' : 'BUY NOW'}
              </button>

              {/* Option 2: ADD TO CART */}
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={addingToCart || effectiveStock === 0}
                className="aura-btn aura-btn-secondary aura-btn-full"
                style={{
                  padding: '0.95rem',
                  fontSize: '0.82rem',
                  letterSpacing: '0.12em',
                  fontWeight: 500,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  border: '1px solid var(--aura-border-dark, #111111)',
                  color: 'var(--aura-text, #111111)',
                  backgroundColor: 'var(--aura-bg, #FFFFFF)',
                }}
              >
                {addedSuccess ? <Check size={16} color="#287D46" /> : <ShoppingBag size={16} />}
                {addingToCart ? 'ADDING TO CART...' : addedSuccess ? 'ADDED TO CART' : 'ADD TO CART'}
              </button>

              {/* Wishlist Button */}
              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                className="aura-btn aura-btn-secondary aura-btn-full"
                style={{ padding: '0.75rem', fontSize: '0.75rem', borderColor: '#E5E5E5', color: '#707070' }}
              >
                <Heart
                  size={15}
                  strokeWidth={1.5}
                  fill={isWishlisted ? '#C62828' : 'none'}
                  color={isWishlisted ? '#C62828' : '#707070'}
                />
                {isWishlisted ? 'SAVED TO WISHLIST' : 'SAVE TO WISHLIST'}
              </button>
            </div>

            {/* Minimalist Accordions for Materials, Care, Shipping */}
            <div className="aura-accordion" style={{ marginTop: '1.5rem' }}>
              <div className="aura-accordion-item">
                <button
                  className="aura-accordion-trigger"
                  onClick={() => setOpenAccordion(openAccordion === 'materials' ? '' : 'materials')}
                >
                  <span>COMPOSITION & CARE</span>
                  {openAccordion === 'materials' ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>
                {openAccordion === 'materials' && (
                  <div className="aura-accordion-content">
                    {variantDetails.compositionText}
                  </div>
                )}
              </div>

              <div className="aura-accordion-item">
                <button
                  className="aura-accordion-trigger"
                  onClick={() => setOpenAccordion(openAccordion === 'shipping' ? '' : 'shipping')}
                >
                  <span>DELIVERY & FREE RETURNS</span>
                  {openAccordion === 'shipping' ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>
                {openAccordion === 'shipping' && (
                  <div className="aura-accordion-content">
                    Standard delivery: 2-4 business days. Free delivery on all orders above ₹999. Complimentary returns accepted within 30 days of purchase in original condition with tags intact.
                  </div>
                )}
              </div>

              <div className="aura-accordion-item">
                <button
                  className="aura-accordion-trigger"
                  onClick={() => setOpenAccordion(openAccordion === 'sustainability' ? '' : 'sustainability')}
                >
                  <span>ORIGIN & SUSTAINABILITY</span>
                  {openAccordion === 'sustainability' ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>
                {openAccordion === 'sustainability' && (
                  <div className="aura-accordion-content">
                    Produced under ethical workplace protocols with closed-loop dyeing technology to reduce water consumption by 65%. Packaging is 100% recycled biodegradable paperboard.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Complete The Look Section */}
        {relatedProducts.length > 0 && (
          <section style={{ marginTop: '8rem', borderTop: '1px solid #E5E5E5', paddingTop: '4rem' }}>
            <span className="aura-title-sub">YOU MAY ALSO LIKE</span>
            <h2 className="aura-title-section" style={{ margin: '0.25rem 0 2rem 0' }}>
              COMPLETE THE LOOK
            </h2>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
                gap: '2rem 1.5rem',
              }}
            >
              {relatedProducts.map((rel) => (
                <ProductCard key={rel.id} product={rel} />
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Size Guide Modal */}
      {showSizeGuide && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            backgroundColor: 'rgba(0,0,0,0.5)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 2000,
            padding: '1rem',
          }}
          onClick={() => setShowSizeGuide(false)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              maxWidth: '550px',
              width: '100%',
              padding: '2.5rem',
              boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 400, letterSpacing: '0.08em', textTransform: 'uppercase', margin: 0 }}>
                SIZE GUIDE (CM)
              </h3>
              <button
                onClick={() => setShowSizeGuide(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}
              >
                <X size={20} />
              </button>
            </div>

            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #111111' }}>
                  <th style={{ padding: '8px' }}>SIZE</th>
                  <th style={{ padding: '8px' }}>CHEST / BUST</th>
                  <th style={{ padding: '8px' }}>WAIST</th>
                  <th style={{ padding: '8px' }}>HIPS</th>
                </tr>
              </thead>
              <tbody>
                <tr style={{ borderBottom: '1px solid #E5E5E5' }}><td style={{ padding: '8px' }}>XS</td><td style={{ padding: '8px' }}>82 - 86</td><td style={{ padding: '8px' }}>62 - 66</td><td style={{ padding: '8px' }}>88 - 92</td></tr>
                <tr style={{ borderBottom: '1px solid #E5E5E5' }}><td style={{ padding: '8px' }}>S</td><td style={{ padding: '8px' }}>86 - 90</td><td style={{ padding: '8px' }}>66 - 70</td><td style={{ padding: '8px' }}>92 - 96</td></tr>
                <tr style={{ borderBottom: '1px solid #E5E5E5' }}><td style={{ padding: '8px' }}>M</td><td style={{ padding: '8px' }}>90 - 94</td><td style={{ padding: '8px' }}>70 - 74</td><td style={{ padding: '8px' }}>96 - 100</td></tr>
                <tr style={{ borderBottom: '1px solid #E5E5E5' }}><td style={{ padding: '8px' }}>L</td><td style={{ padding: '8px' }}>94 - 98</td><td style={{ padding: '8px' }}>74 - 78</td><td style={{ padding: '8px' }}>100 - 104</td></tr>
                <tr style={{ borderBottom: '1px solid #E5E5E5' }}><td style={{ padding: '8px' }}>XL</td><td style={{ padding: '8px' }}>98 - 104</td><td style={{ padding: '8px' }}>78 - 84</td><td style={{ padding: '8px' }}>104 - 110</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
    </PageTransition>
  );
}
