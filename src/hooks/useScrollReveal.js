import { useEffect, useRef, useState } from 'react';

/**
 * High-performance hook for scroll-triggered viewport reveal animations.
 * Uses native IntersectionObserver with single-trigger execution (unobserves on reveal).
 * Automatically respects prefers-reduced-motion.
 */
export function useScrollReveal({
  threshold = 0.1,
  rootMargin = '0px 0px -40px 0px',
  disabled = false,
} = {}) {
  const ref = useRef(null);
  const [isRevealed, setIsRevealed] = useState(false);

  useEffect(() => {
    // Check for reduced motion preference
    if (disabled || typeof window === 'undefined') {
      setIsRevealed(true);
      return;
    }

    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (prefersReducedMotion) {
      setIsRevealed(true);
      return;
    }

    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsRevealed(true);
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold,
        rootMargin,
      }
    );

    observer.observe(element);

    return () => {
      observer.disconnect();
    };
  }, [threshold, rootMargin, disabled]);

  return { ref, isRevealed };
}
