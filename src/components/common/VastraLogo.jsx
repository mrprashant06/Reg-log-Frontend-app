import React from 'react';

/**
 * VASTRA ATELIER Luxury Brand Wordmark.
 * - 'header' / 'compact' / 'footer' / 'standalone': serif/sans editorial wordmark for chrome & Maison sections.
 * - 'campaign': bespoke wide-tracked geometric architectural signature for the main hero campaign frame.
 */
export default function VastraLogo({
  variant = 'header', // 'header' | 'compact' | 'footer' | 'standalone' | 'campaign'
  tone = 'auto', // 'auto' | 'light' | 'dark'
  align = 'center', // 'center' | 'left'
  showTagline = false,
  className = '',
}) {
  if (variant === 'campaign') {
    const fg = tone === 'dark' ? '#111111' : '#F5F2ED';
    const accent = '#B8A58A';
    return (
      <div
        className={`vastra-campaign-lockup ${align === 'left' ? 'vastra-campaign-lockup--left' : ''} ${className}`.trim()}
        aria-label="VASTRA Atelier"
      >
        <svg
          viewBox="0 0 520 124"
          className="vastra-campaign-wordmark-svg"
          role="img"
          aria-label="VASTRA Atelier"
        >
          {/* Wide geometric architectural V A S T R A */}
          <text
            x="260"
            y="54"
            textAnchor="middle"
            fill={fg}
            fontFamily="'Plus Jakarta Sans', 'Outfit', 'Inter', sans-serif"
            fontSize="50"
            fontWeight="300"
            letterSpacing="22"
          >
            VASTRA
          </text>
          {/* Left subtle hairline separator */}
          <line x1="68" y1="90" x2="178" y2="90" stroke={accent} strokeWidth="1" opacity="0.85" />
          {/* Refined Atelier subtitle */}
          <text
            x="260"
            y="95"
            textAnchor="middle"
            fill={fg}
            fontFamily="'Plus Jakarta Sans', 'Inter', sans-serif"
            fontSize="16"
            fontWeight="400"
            letterSpacing="7"
            opacity="0.92"
          >
            Atelier
          </text>
          {/* Right subtle hairline separator */}
          <line x1="342" y1="90" x2="452" y2="90" stroke={accent} strokeWidth="1" opacity="0.85" />
        </svg>
      </div>
    );
  }

  const isLeft = align === 'left' || variant === 'footer';
  const primaryColor =
    tone === 'light' ? '#FFFFFF' : tone === 'dark' ? '#111111' : 'var(--aura-text, #111111)';
  const subColor =
    tone === 'light'
      ? 'rgba(245, 242, 237, 0.88)'
      : tone === 'dark'
      ? '#4A4A4A'
      : 'var(--aura-text-muted, #8A8A8A)';

  return (
    <span
      className={`vastra-wordmark vastra-wordmark--${variant} ${isLeft ? 'vastra-wordmark--left' : ''} ${className}`.trim()}
      style={{
        color: primaryColor,
        '--vastra-wordmark-sub': subColor,
      }}
    >
      <span className="vastra-wordmark-main">VASTRA</span>
      <span className="vastra-wordmark-subrow" aria-hidden="false">
        <span className="vastra-wordmark-rule" />
        <span className="vastra-wordmark-sub">ATELIER</span>
        <span className="vastra-wordmark-rule" />
      </span>
      {showTagline && <span className="vastra-wordmark-tagline">ELEVATE YOUR STYLE</span>}
    </span>
  );
}
