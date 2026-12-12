import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Heart,
  Trash2,
  ShoppingBag,
  Star,
  Tag,
  Copy,
  Check,
  AlertCircle,
  Edit2,
} from 'lucide-react';
import { useWishlist } from '../../context/WishlistContext';
import {
  getAccountReviews,
  submitVerifiedReview,
  updateVerifiedReview,
  deleteVerifiedReview,
  getAccountCoupons,
} from '../../services/api';
import { formatINR, formatAccountDate } from './accountUtils';

export default function AccountShoppingExtrasSection({
  mode = 'wishlist', // 'wishlist' | 'reviews' | 'coupons'
  authToken,
}) {
  const { wishlist, wishlistCount, isLoading: wishlistLoading, removeItem, moveToBag } = useWishlist();
  const [selectedOptions, setSelectedOptions] = useState({});
  const [movingId, setMovingId] = useState(null);

  // Reviews state
  const [reviewsData, setReviewsData] = useState({ submitted: [], eligible: [] });
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [reviewDrafts, setReviewDrafts] = useState({});
  const [editingReviewId, setEditingReviewId] = useState(null);
  const [editDraft, setEditDraft] = useState({ rating: 5, comment: '' });

  // Coupons state
  const [couponsData, setCouponsData] = useState({ available: [], used: [], expired: [] });
  const [couponTab, setCouponTab] = useState('available');
  const [copiedCode, setCopiedCode] = useState('');

  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const loadReviews = useCallback(async () => {
    if (!authToken) return;
    try {
      setLoadingReviews(true);
      const data = await getAccountReviews(authToken);
      setReviewsData({
        submitted: data?.submitted || [],
        eligible: data?.eligible || [],
      });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Unable to load reviews.' });
    } finally {
      setLoadingReviews(false);
    }
  }, [authToken]);

  const loadCoupons = useCallback(async () => {
    if (!authToken) return;
    try {
      const data = await getAccountCoupons(authToken);
      setCouponsData({
        available: data?.available || [],
        used: data?.used || [],
        expired: data?.expired || [],
      });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Unable to load coupons.' });
    }
  }, [authToken]);

  useEffect(() => {
    setFeedback({ type: '', text: '' });
    if (mode === 'reviews') loadReviews();
    if (mode === 'coupons') loadCoupons();
  }, [mode, loadReviews, loadCoupons]);

  // ------------------------------------------------------------------
  // 1. WISHLIST VIEW
  // ------------------------------------------------------------------
  if (mode === 'wishlist') {
    const items = wishlist?.items || [];

    const handleMoveToBag = async (productId) => {
      const opts = selectedOptions[productId] || {};
      try {
        setMovingId(productId);
        await moveToBag(productId, opts.size || 'M', opts.color || 'Standard');
        setFeedback({ type: 'success', text: 'Garment moved to your shopping bag.' });
      } catch (err) {
        setFeedback({ type: 'error', text: err.message || 'Could not move item to bag.' });
      } finally {
        setMovingId(null);
      }
    };

    const handleRemove = async (productId) => {
      try {
        await removeItem(productId);
        setFeedback({ type: 'success', text: 'Item removed from wishlist.' });
      } catch (err) {
        setFeedback({ type: 'error', text: err.message || 'Could not remove item.' });
      }
    };

    return (
      <div className="vastra-acc-panel">
        <div className="vastra-acc-panel-header">
          <div>
            <span className="vastra-acc-eyebrow">CURATED PIECES</span>
            <h2 className="vastra-acc-panel-heading">My Wishlist ({wishlistCount})</h2>
          </div>
          <Link to="/products" className="vastra-acc-btn-outline">Explore Catalog</Link>
        </div>

        {feedback.text && (
          <div className={`vastra-acc-alert ${feedback.type === 'error' ? 'error' : 'success'}`}>
            {feedback.type === 'error' ? <AlertCircle size={16} /> : <Check size={16} />}
            {feedback.text}
          </div>
        )}

        {wishlistLoading ? (
          <p style={{ fontSize: '0.84rem', color: 'var(--aura-text-muted)' }}>Syncing saved wishlist...</p>
        ) : items.length === 0 ? (
          <div className="vastra-acc-subcard" style={{ textAlign: 'center', padding: '3rem 1.5rem' }}>
            <Heart size={36} strokeWidth={1.25} style={{ opacity: 0.4, marginBottom: '0.75rem' }} />
            <h3 style={{ margin: '0 0 0.4rem 0', fontSize: '1.05rem' }}>Your Wishlist Is Empty</h3>
            <p style={{ margin: '0 0 1.25rem 0', fontSize: '0.82rem', color: 'var(--aura-text-muted)' }}>
              Tap the heart icon on any VASTRA Atelier garment to curate your personal edit here.
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <Link to="/women" className="vastra-acc-btn-primary">Shop Woman</Link>
              <Link to="/men" className="vastra-acc-btn-outline">Shop Man</Link>
            </div>
          </div>
        ) : (
          <div className="vastra-acc-grid-2">
            {items.map((item) => {
              const p = item.product;
              if (!p) return null;
              const currentOpts = selectedOptions[p.id] || { size: 'M', color: 'Standard' };
              const availableSizes = Array.isArray(p.sizes) && p.sizes.length > 0 ? p.sizes : ['XS', 'S', 'M', 'L', 'XL'];
              const availableColors = Array.isArray(p.colors) && p.colors.length > 0 ? p.colors : ['Standard', 'Obsidian Black', 'Ivory'];

              return (
                <div key={item.id} className="vastra-acc-subcard" style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                  <Link to={`/products/${p.id}`} style={{ flexShrink: 0 }}>
                    <img
                      src={p.imageUrl || 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=300&auto=format&fit=crop'}
                      alt={p.name}
                      style={{ width: '92px', height: '122px', objectFit: 'cover', border: '1px solid var(--aura-border)' }}
                    />
                  </Link>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ fontSize: '0.66rem', letterSpacing: '0.12em', color: 'var(--aura-text-muted)', textTransform: 'uppercase' }}>
                      {p.brand || 'VASTRA'}
                    </span>
                    <Link
                      to={`/products/${p.id}`}
                      style={{ display: 'block', fontSize: '0.92rem', fontWeight: 600, color: 'var(--aura-text)', textDecoration: 'none', margin: '0.15rem 0' }}
                    >
                      {p.name}
                    </Link>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem', marginBottom: '0.65rem' }}>
                      <strong style={{ fontSize: '0.92rem' }}>{formatINR(p.sellingPrice)}</strong>
                      {p.originalPrice > p.sellingPrice && (
                        <span style={{ fontSize: '0.78rem', textDecoration: 'line-through', color: 'var(--aura-text-muted)' }}>
                          {formatINR(p.originalPrice)}
                        </span>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
                      <select
                        aria-label={`Select size for ${p.name}`}
                        className="vastra-acc-select"
                        value={currentOpts.size}
                        onChange={(e) =>
                          setSelectedOptions((prev) => ({
                            ...prev,
                            [p.id]: { ...currentOpts, size: e.target.value },
                          }))
                        }
                        style={{ flex: '1 1 85px', minHeight: '38px', padding: '0.35rem 0.5rem', fontSize: '0.76rem' }}
                      >
                        {availableSizes.map((sz) => (
                          <option key={sz} value={sz}>Size {sz}</option>
                        ))}
                      </select>

                      <select
                        aria-label={`Select colour for ${p.name}`}
                        className="vastra-acc-select"
                        value={currentOpts.color}
                        onChange={(e) =>
                          setSelectedOptions((prev) => ({
                            ...prev,
                            [p.id]: { ...currentOpts, color: e.target.value },
                          }))
                        }
                        style={{ flex: '1 1 110px', minHeight: '38px', padding: '0.35rem 0.5rem', fontSize: '0.76rem' }}
                      >
                        {availableColors.map((col) => (
                          <option key={col} value={col}>{col}</option>
                        ))}
                      </select>
                    </div>

                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        disabled={movingId === p.id}
                        onClick={() => handleMoveToBag(p.id)}
                        className="vastra-acc-btn-primary"
                        style={{ flex: 1, minHeight: '40px', padding: '0.5rem 0.75rem' }}
                      >
                        <ShoppingBag size={14} /> {movingId === p.id ? 'Moving...' : 'Move to Cart'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemove(p.id)}
                        aria-label={`Remove ${p.name} from wishlist`}
                        className="vastra-acc-btn-outline"
                        style={{ minHeight: '40px', padding: '0.5rem 0.7rem', color: '#9E2A2B', borderColor: '#9E2A2B' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // ------------------------------------------------------------------
  // 2. VERIFIED REVIEWS & RATINGS
  // ------------------------------------------------------------------
  if (mode === 'reviews') {
    const handleSubmitEligible = async (productId) => {
      const draft = reviewDrafts[productId] || { rating: 5, comment: '' };
      try {
        setFeedback({ type: '', text: '' });
        await submitVerifiedReview(
          { productId, rating: draft.rating || 5, comment: draft.comment || '' },
          authToken
        );
        setFeedback({ type: 'success', text: 'Thank you — your verified review is now published.' });
        await loadReviews();
      } catch (err) {
        setFeedback({ type: 'error', text: err.message || 'Unable to submit review.' });
      }
    };

    const handleSaveEdit = async (reviewId) => {
      try {
        await updateVerifiedReview(reviewId, editDraft, authToken);
        setEditingReviewId(null);
        setFeedback({ type: 'success', text: 'Your review was updated.' });
        await loadReviews();
      } catch (err) {
        setFeedback({ type: 'error', text: err.message || 'Unable to update review.' });
      }
    };

    const handleDeleteReview = async (reviewId) => {
      try {
        await deleteVerifiedReview(reviewId, authToken);
        setFeedback({ type: 'success', text: 'Review deleted.' });
        await loadReviews();
      } catch (err) {
        setFeedback({ type: 'error', text: err.message || 'Unable to delete review.' });
      }
    };

    return (
      <div className="vastra-acc-panel">
        <div className="vastra-acc-panel-header">
          <div>
            <span className="vastra-acc-eyebrow">VERIFIED CLIENT FEEDBACK</span>
            <h2 className="vastra-acc-panel-heading">My Reviews &amp; Ratings</h2>
          </div>
          <span className="vastra-acc-status-pill" style={{ backgroundColor: '#F5F2ED', color: '#111111', borderColor: '#B8A58A' }}>
            Verified Purchases Only
          </span>
        </div>

        {feedback.text && (
          <div className={`vastra-acc-alert ${feedback.type === 'error' ? 'error' : 'success'}`}>
            {feedback.type === 'error' ? <AlertCircle size={16} /> : <Check size={16} />}
            {feedback.text}
          </div>
        )}

        {loadingReviews ? (
          <p style={{ fontSize: '0.84rem', color: 'var(--aura-text-muted)' }}>Loading purchased items and reviews...</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            {/* Eligible to Review */}
            <div>
              <h3 style={{ fontSize: '0.95rem', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 1rem 0' }}>
                Ready for Your Review ({reviewsData.eligible.length})
              </h3>
              {reviewsData.eligible.length === 0 ? (
                <div className="vastra-acc-subcard" style={{ fontSize: '0.82rem', color: 'var(--aura-text-muted)' }}>
                  Only items from delivered orders that have not yet been reviewed appear here.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {reviewsData.eligible.map((item) => {
                    const draft = reviewDrafts[item.productId] || { rating: 5, comment: '' };
                    return (
                      <div key={item.productId} className="vastra-acc-subcard">
                        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '0.85rem' }}>
                          <img
                            src={item.productImageUrl || 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=200&auto=format&fit=crop'}
                            alt={item.productName}
                            style={{ width: '56px', height: '72px', objectFit: 'cover', border: '1px solid var(--aura-border)' }}
                          />
                          <div>
                            <strong style={{ display: 'block', fontSize: '0.9rem' }}>{item.productName}</strong>
                            <span style={{ fontSize: '0.75rem', color: 'var(--aura-text-muted)' }}>
                              Order #{item.orderNumber} · Delivered {formatAccountDate(item.deliveredAt)}
                            </span>
                          </div>
                        </div>

                        <div style={{ display: 'flex', gap: '6px', marginBottom: '0.75rem', alignItems: 'center' }}>
                          <span style={{ fontSize: '0.76rem', fontWeight: 600, marginRight: '6px' }}>Rating:</span>
                          {[1, 2, 3, 4, 5].map((starVal) => (
                            <button
                              key={starVal}
                              type="button"
                              aria-label={`Rate ${starVal} stars`}
                              onClick={() =>
                                setReviewDrafts((p) => ({
                                  ...p,
                                  [item.productId]: { ...draft, rating: starVal },
                                }))
                              }
                              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}
                            >
                              <Star
                                size={20}
                                color={starVal <= (draft.rating || 5) ? '#B8A58A' : '#CBD5E1'}
                                fill={starVal <= (draft.rating || 5) ? '#B8A58A' : 'none'}
                              />
                            </button>
                          ))}
                        </div>

                        <textarea
                          rows={2}
                          className="vastra-acc-textarea"
                          placeholder="Share fit, fabric quality, and finishing notes..."
                          value={draft.comment}
                          onChange={(e) =>
                            setReviewDrafts((p) => ({
                              ...p,
                              [item.productId]: { ...draft, comment: e.target.value },
                            }))
                          }
                        />
                        <button
                          type="button"
                          onClick={() => handleSubmitEligible(item.productId)}
                          className="vastra-acc-btn-primary"
                          style={{ marginTop: '0.75rem' }}
                        >
                          Submit Verified Review
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Previously Submitted Reviews */}
            <div>
              <h3 style={{ fontSize: '0.95rem', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 1rem 0' }}>
                Submitted Reviews ({reviewsData.submitted.length})
              </h3>
              {reviewsData.submitted.length === 0 ? (
                <div className="vastra-acc-subcard" style={{ fontSize: '0.82rem', color: 'var(--aura-text-muted)' }}>
                  You have not published any product reviews yet.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {reviewsData.submitted.map((rev) => {
                    const isEditing = editingReviewId === rev.id;
                    return (
                      <div key={rev.id} className="vastra-acc-subcard">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem' }}>
                          <div>
                            <Link to={`/products/${rev.productId}`} style={{ fontWeight: 600, fontSize: '0.94rem', color: 'var(--aura-text)', textDecoration: 'none' }}>
                              {rev.productName}
                            </Link>
                            <div style={{ display: 'flex', gap: '4px', alignItems: 'center', marginTop: '4px' }}>
                              {[1, 2, 3, 4, 5].map((s) => (
                                <Star
                                  key={s}
                                  size={14}
                                  color={s <= rev.rating ? '#B8A58A' : '#CBD5E1'}
                                  fill={s <= rev.rating ? '#B8A58A' : 'none'}
                                />
                              ))}
                              <span style={{ fontSize: '0.72rem', color: '#065F46', marginLeft: '8px', fontWeight: 600 }}>
                                Verified Purchase {rev.orderNumber ? `(${rev.orderNumber})` : ''}
                              </span>
                            </div>
                          </div>
                          <span style={{ fontSize: '0.74rem', color: 'var(--aura-text-muted)' }}>
                            {formatAccountDate(rev.createdAt)}
                          </span>
                        </div>

                        {isEditing ? (
                          <div style={{ marginTop: '0.85rem' }}>
                            <div style={{ display: 'flex', gap: '6px', marginBottom: '0.6rem' }}>
                              {[1, 2, 3, 4, 5].map((starVal) => (
                                <button
                                  key={starVal}
                                  type="button"
                                  onClick={() => setEditDraft((d) => ({ ...d, rating: starVal }))}
                                  style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '3px' }}
                                >
                                  <Star
                                    size={18}
                                    color={starVal <= editDraft.rating ? '#B8A58A' : '#CBD5E1'}
                                    fill={starVal <= editDraft.rating ? '#B8A58A' : 'none'}
                                  />
                                </button>
                              ))}
                            </div>
                            <textarea
                              rows={2}
                              className="vastra-acc-textarea"
                              value={editDraft.comment}
                              onChange={(e) => setEditDraft((d) => ({ ...d, comment: e.target.value }))}
                            />
                            <div style={{ display: 'flex', gap: '0.6rem', marginTop: '0.65rem' }}>
                              <button type="button" onClick={() => handleSaveEdit(rev.id)} className="vastra-acc-btn-primary">
                                Save Changes
                              </button>
                              <button type="button" onClick={() => setEditingReviewId(null)} className="vastra-acc-btn-outline">
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <p style={{ margin: '0.75rem 0', fontSize: '0.84rem', lineHeight: 1.55 }}>
                              {rev.comment || 'No written feedback.'}
                            </p>
                            <div style={{ display: 'flex', gap: '0.65rem' }}>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingReviewId(rev.id);
                                  setEditDraft({ rating: rev.rating, comment: rev.comment || '' });
                                }}
                                className="vastra-acc-btn-outline"
                                style={{ minHeight: '38px' }}
                              >
                                <Edit2 size={13} /> Edit Review
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteReview(rev.id)}
                                className="vastra-acc-btn-outline"
                                style={{ minHeight: '38px', color: '#9E2A2B', borderColor: '#9E2A2B' }}
                              >
                                <Trash2 size={13} /> Delete
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ------------------------------------------------------------------
  // 3. SAVED COUPONS & OFFERS
  // ------------------------------------------------------------------
  const activeList = couponsData[couponTab] || [];
  const handleCopyCoupon = (code) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(''), 2200);
  };

  return (
    <div className="vastra-acc-panel">
      <div className="vastra-acc-panel-header">
        <div>
          <span className="vastra-acc-eyebrow">ATELIER PRIVILEGES</span>
          <h2 className="vastra-acc-panel-heading">Saved Coupons &amp; Offers</h2>
        </div>
      </div>

      <div className="vastra-acc-filter-row" style={{ marginBottom: '1.5rem' }}>
        {[
          { id: 'available', label: `Available (${couponsData.available.length})` },
          { id: 'used', label: `Used (${couponsData.used.length})` },
          { id: 'expired', label: `Expired (${couponsData.expired.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setCouponTab(t.id)}
            className={`vastra-acc-chip ${couponTab === t.id ? 'active' : ''}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeList.length === 0 ? (
        <div className="vastra-acc-subcard" style={{ textAlign: 'center', padding: '2.5rem 1.5rem' }}>
          <Tag size={32} strokeWidth={1.25} style={{ opacity: 0.4, marginBottom: '0.6rem' }} />
          <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--aura-text-muted)' }}>
            No {couponTab} coupons currently found under your account.
          </p>
        </div>
      ) : (
        <div className="vastra-acc-grid-2">
          {activeList.map((c) => (
            <div key={c.id} className="vastra-acc-coupon-card">
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.45rem' }}>
                  <span style={{ fontFamily: 'monospace', fontSize: '1rem', fontWeight: 700, letterSpacing: '0.1em' }}>
                    {c.code}
                  </span>
                  <span
                    className="vastra-acc-status-pill"
                    style={{
                      backgroundColor: c.status === 'AVAILABLE' ? '#ECFDF5' : '#F3F4F6',
                      color: c.status === 'AVAILABLE' ? '#065F46' : '#6B7280',
                    }}
                  >
                    {c.status}
                  </span>
                </div>
                <strong style={{ display: 'block', fontSize: '0.92rem' }}>{c.title}</strong>
                <p style={{ margin: '0.3rem 0 0.65rem 0', fontSize: '0.79rem', color: 'var(--aura-text-muted)' }}>
                  {c.description}
                </p>
                <div style={{ fontSize: '0.74rem', color: 'var(--aura-text-muted)', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                  <span>Min. Order: {formatINR(c.minOrder)}</span>
                  <span>Applies to: {c.applicableCategories || 'All Categories'}</span>
                  {c.expiresAt && <span>Valid until: {formatAccountDate(c.expiresAt)}</span>}
                </div>
              </div>

              {c.status === 'AVAILABLE' && (
                <button
                  type="button"
                  onClick={() => handleCopyCoupon(c.code)}
                  className="vastra-acc-btn-primary"
                >
                  {copiedCode === c.code ? <><Check size={14} /> Copied {c.code}</> : <><Copy size={14} /> Copy Code</>}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
