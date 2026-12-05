import React from 'react';
import { useScrollReveal } from '../../hooks/useScrollReveal';

export default function ScrollReveal({
  children,
  animation = 'fade-up',
  delay = 0,
  duration = 600,
  staggerIndex = 0,
  staggerDelay = 50,
  className = '',
  style = {},
  threshold = 0.1,
  as: Component = 'div',
  ...restProps
}) {
  const { ref, isRevealed } = useScrollReveal({ threshold });

  const totalDelay = delay + staggerIndex * staggerDelay;

  return (
    <Component
      ref={ref}
      className={`aura-reveal aura-reveal-${animation} ${isRevealed ? 'revealed' : ''} ${className}`}
      style={{
        transitionDuration: `${duration}ms`,
        transitionDelay: `${totalDelay}ms`,
        ...style,
      }}
      {...restProps}
    >
      {children}
    </Component>
  );
}
