import { useEffect, useRef, useState } from 'react';

const INTERACTIVE_SELECTOR = [
  'a',
  'button',
  '[role="button"]',
  'summary',
  'label[for]',
  'select',
  'input[type="checkbox"]',
  'input[type="radio"]',
  'input[type="submit"]',
  'input[type="button"]',
  '.aura-product-card',
  '.aura-size-chip',
  '[data-cursor="interactive"]',
].join(', ');

const TEXT_INPUT_SELECTOR = 'input:not([type="checkbox"]):not([type="radio"]):not([type="submit"]):not([type="button"]):not([type="range"]), textarea';

/**
 * Architectural dual-element editorial cursor:
 * - Inner solid dot tracks pointer coordinates immediately
 * - Outer hairline ring trails smoothly with frame-rate-independent exponential damping
 * Renders crisp black on light surfaces and white on dark surfaces via mix-blend-mode: difference.
 */
export default function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const dotRef = useRef(null);
  const ringRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;

    const finePointerMq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedMotionMq = window.matchMedia('(prefers-reduced-motion: reduce)');

    const evaluate = () => {
      setEnabled(finePointerMq.matches && !reducedMotionMq.matches);
    };

    evaluate();
    finePointerMq.addEventListener?.('change', evaluate);
    reducedMotionMq.addEventListener?.('change', evaluate);

    return () => {
      finePointerMq.removeEventListener?.('change', evaluate);
      reducedMotionMq.removeEventListener?.('change', evaluate);
    };
  }, []);

  useEffect(() => {
    const rootEl = document.documentElement;
    if (!enabled) {
      rootEl.classList.remove('vastra-custom-cursor-active');
      return;
    }

    rootEl.classList.add('vastra-custom-cursor-active');

    let visible = false;
    let pointerX = -100;
    let pointerY = -100;
    let ringX = -100;
    let ringY = -100;
    let dotScale = 1;
    let ringScale = 1;
    let isHovering = false;
    let isPressed = false;
    let isTextInput = false;
    let lastTime = performance.now();
    let rafId = 0;

    const updateElementStates = (target) => {
      if (!(target instanceof Element)) {
        isHovering = false;
        isTextInput = false;
        return;
      }
      isTextInput = Boolean(target.closest(TEXT_INPUT_SELECTOR));
      isHovering = !isTextInput && Boolean(target.closest(INTERACTIVE_SELECTOR));
    };

    const onPointerMove = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') {
        visible = false;
        rootEl.classList.remove('vastra-custom-cursor-active');
        return;
      }
      rootEl.classList.add('vastra-custom-cursor-active');

      const x = e.clientX;
      const y = e.clientY;
      if (!visible) {
        ringX = x;
        ringY = y;
      }
      pointerX = x;
      pointerY = y;
      visible = true;
      updateElementStates(e.target);
    };

    const onMouseMoveFallback = (e) => {
      if (visible && pointerX === e.clientX && pointerY === e.clientY) return;
      if (!visible) {
        ringX = e.clientX;
        ringY = e.clientY;
      }
      pointerX = e.clientX;
      pointerY = e.clientY;
      visible = true;
      updateElementStates(e.target);
    };

    const onPointerDown = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      isPressed = true;
    };

    const onPointerUp = () => {
      isPressed = false;
    };

    const onMouseLeave = () => {
      visible = false;
      isHovering = false;
      isPressed = false;
      isTextInput = false;
    };

    const animate = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      // Exponential smoothing gives ~0.14 trailing lag at 60fps regardless of display Hz
      const ringAlpha = 1 - Math.exp(-10.5 * dt);
      const scaleAlpha = 1 - Math.exp(-16 * dt);

      ringX += (pointerX - ringX) * ringAlpha;
      ringY += (pointerY - ringY) * ringAlpha;

      const targetRingScale = isPressed ? 0.82 : isTextInput ? 0.65 : isHovering ? 1.45 : 1;
      const targetDotScale = isPressed ? 1.35 : isTextInput ? 0.7 : isHovering ? 0.72 : 1;

      ringScale += (targetRingScale - ringScale) * scaleAlpha;
      dotScale += (targetDotScale - dotScale) * scaleAlpha;

      const dotEl = dotRef.current;
      const ringEl = ringRef.current;

      if (dotEl && ringEl) {
        const dotOpacity = !visible ? 0 : isTextInput ? 0.45 : 1;
        const ringOpacity = !visible ? 0 : isTextInput ? 0.35 : isHovering ? 0.9 : 0.95;

        dotEl.style.opacity = String(dotOpacity);
        dotEl.style.transform = `translate3d(${pointerX}px, ${pointerY}px, 0) translate(-50%, -50%) scale(${dotScale.toFixed(3)})`;

        ringEl.style.opacity = String(ringOpacity);
        ringEl.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%) scale(${ringScale.toFixed(3)})`;
      }

      rafId = requestAnimationFrame(animate);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('mousemove', onMouseMoveFallback, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);
    window.addEventListener('blur', onMouseLeave);

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      rootEl.classList.remove('vastra-custom-cursor-active');
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('mousemove', onMouseMoveFallback);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('mouseleave', onMouseLeave);
      window.removeEventListener('blur', onMouseLeave);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <>
      <div ref={ringRef} className="vastra-cursor-ring" data-testid="vastra-cursor-ring" aria-hidden="true" />
      <div ref={dotRef} className="vastra-cursor-dot" data-testid="vastra-cursor-dot" aria-hidden="true" />
    </>
  );
}
