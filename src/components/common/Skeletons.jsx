import React from 'react';

export function ProductCardSkeleton() {
  return (
    <div className="aura-product-card" style={{ cursor: 'default' }}>
      {/* Image box skeleton (2 / 3 ratio) */}
      <div
        className="aura-skeleton-shimmer"
        style={{
          width: '100%',
          aspectRatio: '2 / 3',
          marginBottom: '0.75rem',
        }}
      />

      {/* Info skeleton lines */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', padding: '0 2px' }}>
        {/* Brand placeholder */}
        <div
          className="aura-skeleton-shimmer"
          style={{ width: '35%', height: '10px', borderRadius: '2px' }}
        />
        {/* Title placeholder */}
        <div
          className="aura-skeleton-shimmer"
          style={{ width: '80%', height: '14px', borderRadius: '2px' }}
        />
        {/* Price placeholder */}
        <div style={{ display: 'flex', gap: '8px', marginTop: '2px' }}>
          <div
            className="aura-skeleton-shimmer"
            style={{ width: '45px', height: '14px', borderRadius: '2px' }}
          />
          <div
            className="aura-skeleton-shimmer"
            style={{ width: '35px', height: '14px', borderRadius: '2px' }}
          />
        </div>
        {/* Color dots placeholder */}
        <div style={{ display: 'flex', gap: '5px', marginTop: '4px' }}>
          <div
            className="aura-skeleton-shimmer"
            style={{ width: '10px', height: '10px', borderRadius: '50%' }}
          />
          <div
            className="aura-skeleton-shimmer"
            style={{ width: '10px', height: '10px', borderRadius: '50%' }}
          />
          <div
            className="aura-skeleton-shimmer"
            style={{ width: '10px', height: '10px', borderRadius: '50%' }}
          />
        </div>
      </div>
    </div>
  );
}

export function ProductGridSkeleton({ count = 8, columns = 4 }) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
        gap: '2.5rem 1.5rem',
        width: '100%',
      }}
      className="aura-product-grid-responsive"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <ProductCardSkeleton key={idx} />
      ))}
    </div>
  );
}

export function CategoryCardSkeleton() {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}
    >
      <div
        className="aura-skeleton-shimmer"
        style={{
          width: '100%',
          aspectRatio: '3 / 4',
          borderRadius: '2px',
        }}
      />
      <div
        className="aura-skeleton-shimmer"
        style={{ width: '60%', height: '16px', margin: '0 auto' }}
      />
      <div
        className="aura-skeleton-shimmer"
        style={{ width: '40%', height: '12px', margin: '0 auto' }}
      />
    </div>
  );
}

export function ProductDetailSkeleton() {
  return (
    <div style={{ maxWidth: '1400px', margin: '2rem auto', padding: '0 2rem' }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '4rem' }}>
        {/* Left: Gallery Skeleton */}
        <div style={{ display: 'flex', gap: '1.5rem' }}>
          {/* Thumbnails */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', width: '90px' }}>
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="aura-skeleton-shimmer"
                style={{ width: '90px', aspectRatio: '2 / 3', borderRadius: '2px' }}
              />
            ))}
          </div>
          {/* Main Stage Image */}
          <div
            className="aura-skeleton-shimmer"
            style={{ flex: 1, aspectRatio: '2 / 3', borderRadius: '2px' }}
          />
        </div>

        {/* Right: Info Skeleton */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', paddingTop: '1rem' }}>
          <div className="aura-skeleton-shimmer" style={{ width: '25%', height: '12px' }} />
          <div className="aura-skeleton-shimmer" style={{ width: '85%', height: '28px' }} />
          <div className="aura-skeleton-shimmer" style={{ width: '30%', height: '24px' }} />

          <div style={{ borderTop: '1px solid #E5E7EB', paddingTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="aura-skeleton-shimmer" style={{ width: '20%', height: '14px' }} />
            <div style={{ display: 'flex', gap: '10px' }}>
              {Array.from({ length: 5 }).map((_, idx) => (
                <div key={idx} className="aura-skeleton-shimmer" style={{ width: '48px', height: '42px' }} />
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
            <div className="aura-skeleton-shimmer" style={{ flex: 1, height: '50px' }} />
            <div className="aura-skeleton-shimmer" style={{ width: '50px', height: '50px' }} />
          </div>

          <div style={{ borderTop: '1px solid #E5E7EB', paddingTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="aura-skeleton-shimmer" style={{ width: '100%', height: '40px' }} />
            <div className="aura-skeleton-shimmer" style={{ width: '100%', height: '40px' }} />
          </div>
        </div>
      </div>
    </div>
  );
}

export function CartItemSkeleton() {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '1.5rem',
        padding: '1.5rem 0',
        borderBottom: '1px solid #F1F1F1',
      }}
    >
      <div className="aura-skeleton-shimmer" style={{ width: '90px', aspectRatio: '2 / 3', flexShrink: 0 }} />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div className="aura-skeleton-shimmer" style={{ width: '60%', height: '16px' }} />
        <div className="aura-skeleton-shimmer" style={{ width: '30%', height: '12px' }} />
        <div className="aura-skeleton-shimmer" style={{ width: '25%', height: '16px' }} />
      </div>
      <div className="aura-skeleton-shimmer" style={{ width: '80px', height: '36px' }} />
      <div className="aura-skeleton-shimmer" style={{ width: '60px', height: '20px' }} />
    </div>
  );
}

export function OrderCardSkeleton() {
  return (
    <div
      style={{
        border: '1px solid #EBEBEB',
        padding: '1.5rem',
        marginBottom: '1.5rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <div className="aura-skeleton-shimmer" style={{ width: '160px', height: '16px' }} />
        <div className="aura-skeleton-shimmer" style={{ width: '80px', height: '20px' }} />
      </div>
      <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
        <div className="aura-skeleton-shimmer" style={{ width: '70px', aspectRatio: '2 / 3' }} />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div className="aura-skeleton-shimmer" style={{ width: '50%', height: '16px' }} />
          <div className="aura-skeleton-shimmer" style={{ width: '30%', height: '14px' }} />
        </div>
      </div>
    </div>
  );
}
