import React, { useState, useEffect, useRef } from 'react';

const FALLBACK_FASHION_IMG = 'https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?q=80&w=800&auto=format&fit=crop';

export default function LazyImage({
  src,
  alt = 'VASTRA Garment',
  aspectRatio = '2 / 3',
  className = '',
  imgClassName = '',
  style = {},
  imgStyle = {},
  eager = false,
  fallbackSrc = FALLBACK_FASHION_IMG,
  sizes,
  onLoad,
}) {
  const [isInView, setIsInView] = useState(eager);
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (eager) {
      setIsInView(true);
      return;
    }

    if (!containerRef.current) return;

    // Use IntersectionObserver to start loading slightly before entering viewport (250px threshold)
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsInView(true);
            observer.unobserve(entry.target);
          }
        });
      },
      {
        rootMargin: '250px 0px',
        threshold: 0.01,
      }
    );

    observer.observe(containerRef.current);

    return () => {
      observer.disconnect();
    };
  }, [eager]);

  const handleImageLoad = (e) => {
    setIsLoaded(true);
    if (onLoad) onLoad(e);
  };

  const handleImageError = () => {
    setHasError(true);
    setIsLoaded(true);
  };

  const currentSrc = hasError ? fallbackSrc : (src || fallbackSrc);

  return (
    <div
      ref={containerRef}
      className={`aura-lazy-img-container ${className}`}
      style={{
        aspectRatio: aspectRatio,
        ...style,
      }}
    >
      {/* Shimmer Placeholder while loading */}
      <div
        className={`aura-lazy-placeholder aura-skeleton-shimmer ${isLoaded ? 'hidden' : ''}`}
        aria-hidden="true"
      />

      {/* Render image when in view or eager */}
      {isInView && (
        <img
          src={currentSrc}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          fetchPriority={eager ? 'high' : 'auto'}
          sizes={sizes}
          decoding="async"
          onLoad={handleImageLoad}
          onError={handleImageError}
          className={`aura-lazy-img ${isLoaded ? 'loaded' : ''} ${imgClassName}`}
          style={{
            ...imgStyle,
          }}
        />
      )}
    </div>
  );
}
