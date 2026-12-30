export const COLOR_HEX_FALLBACK = {
  black: '#111827',
  obsidian: '#111827',
  matte: '#18181B',
  charcoal: '#1F2937',
  midnight: '#111827',
  navy: '#1E293B',
  slate: '#475569',
  mineral: '#64748B',
  white: '#F9FAFB',
  snow: '#F9FAFB',
  chalk: '#F9FAFB',
  ecru: '#EFECE6',
  ivory: '#FAF8F5',
  cream: '#F5F0E6',
  beige: '#D6C7B2',
  sand: '#C9B99F',
  camel: '#C19A6B',
  khaki: '#BDB76B',
  olive: '#556B2F',
  sage: '#84A98C',
  green: '#166534',
  emerald: '#047857',
  teal: '#0F766E',
  blue: '#1D4ED8',
  sky: '#38BDF8',
  indigo: '#312E81',
  denim: '#3B5998',
  red: '#B91C1C',
  crimson: '#991B1B',
  burgundy: '#6B1D2F',
  maroon: '#581C1C',
  pink: '#DB2777',
  rose: '#E11D48',
  gold: '#B45309',
  mustard: '#CA8A04',
  brown: '#78350F',
  amber: '#92400E',
  tan: '#B47B48',
  grey: '#6B7280',
  gray: '#6B7280',
  silver: '#CBD5E1',
};

export function resolveFallbackColorHex(colorName) {
  if (!colorName) return '#111827';
  const normalized = colorName.toLowerCase();
  for (const [key, hex] of Object.entries(COLOR_HEX_FALLBACK)) {
    if (normalized.includes(key)) return hex;
  }
  return '#334155';
}

export function parseHexColor(hex) {
  const clean = (hex || '#111827').replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0');
  const num = parseInt(full.slice(0, 6), 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const saturation = max === 0 ? 0 : (max - min) / max;
  return { r, g, b, luminance, saturation };
}

export function describeColorTone(colorName, hex) {
  if (!colorName) return 'Standard atelier finish';
  const lower = colorName.toLowerCase();
  const { luminance, saturation } = parseHexColor(hex);
  if (lower.includes('heather')) {
    return 'Soft marled heather grey tonal texture';
  }
  if (lower.includes('mineral') || lower.includes('slate')) {
    return 'Muted low-sheen mineral slate-grey matte finish';
  }
  if (lower.includes('matte')) {
    return luminance < 0.2 ? 'Low-sheen deep carbon matte finish' : 'Muted low-sheen matte finish';
  }
  if (lower.includes('metallic') || lower.includes('steel') || lower.includes('silver') || lower.includes('gold')) {
    return 'Brushed metallic surface finish';
  }
  if (lower.includes('leather')) {
    return 'Supple dyed grain finish';
  }
  if (lower.includes('grey') || lower.includes('gray') || lower.includes('charcoal')) {
    return luminance < 0.26 ? 'Deep charcoal grey tonal finish' : 'Neutral stone-grey tonal finish';
  }
  if (lower.includes('white') || lower.includes('ivory') || lower.includes('chalk') || lower.includes('snow') || lower.includes('cream') || lower.includes('ecru')) {
    return 'Crisp off-white atelier tone';
  }
  if (saturation < 0.15) {
    if (luminance < 0.18) return 'Deep obsidian charcoal tone';
    if (luminance < 0.58) return 'Neutral stone-grey tonal finish';
    return 'Crisp bright off-white atelier tone';
  }
  return `Curated ${colorName} colourway`;
}

export function describeSizeSpecification(size, product) {
  if (!size) return '';
  const trimmed = String(size).trim();
  const upper = trimmed.toUpperCase();
  const lowerName = `${product?.name || ''} ${product?.description || ''}`.toLowerCase();

  const garmentSizeMap = {
    XS: 'XS (Chest 82–86 cm · Waist 62–66 cm)',
    S: 'S (Chest 86–90 cm · Waist 66–70 cm)',
    M: 'M (Chest 90–94 cm · Waist 70–74 cm)',
    L: 'L (Chest 94–98 cm · Waist 74–78 cm)',
    XL: 'XL (Chest 98–104 cm · Waist 78–84 cm)',
    XXL: 'XXL (Chest 104–110 cm · Waist 84–90 cm)',
  };

  if (garmentSizeMap[upper]) return garmentSizeMap[upper];
  if (/^\d{2}$/.test(trimmed)) return `Waist ${trimmed}" (Tailored proportioned fit)`;
  if (upper === 'FREE SIZE' || upper === 'ONE SIZE') {
    return lowerName.includes('bag') || lowerName.includes('backpack')
      ? 'Free Size (Universal proportioned carry capacity)'
      : 'Free Size (Adaptive tailored one-size fit)';
  }
  return `Selected Fit / Edition: ${trimmed}`;
}

export function buildVariantDescriptionDetails({
  product,
  activeVariant,
  selectedColor,
  selectedSize,
  activeColorHex,
  effectiveStock,
}) {
  const baseDescription = activeVariant?.variantDescription || product?.description || '';
  const colorLabel = selectedColor || activeVariant?.color || '';
  const sizeLabel = selectedSize || activeVariant?.size || '';
  const colorTone = describeColorTone(colorLabel, activeColorHex);
  const sizeSpec = describeSizeSpecification(sizeLabel, product);

  let editionNote = '';
  if (colorLabel && sizeLabel) {
    editionNote = `Viewing the ${colorLabel} edition (${colorTone}) in ${sizeSpec}.`;
  } else if (colorLabel) {
    editionNote = `Viewing the ${colorLabel} edition (${colorTone}).`;
  } else if (sizeLabel) {
    editionNote = `Configured in ${sizeSpec}.`;
  }

  const combinedText = `${product?.name || ''} ${product?.description || ''} ${product?.categoryName || product?.category?.name || ''}`.toLowerCase();
  let compositionText =
    'Crafted with VASTRA Atelier traceability standards. Hand wash in cold water or dry clean only; press on low reverse heat.';

  if (
    combinedText.includes('backpack') ||
    combinedText.includes('bag') ||
    combinedText.includes('polyurethane') ||
    combinedText.includes('belt') ||
    combinedText.includes('wallet')
  ) {
    compositionText =
      'Engineered with durable weather-resistant exterior and reinforced hardware trims. Wipe gently with a soft damp microfiber cloth; avoid machine washing, bleach, or direct high heat.';
  } else if (combinedText.includes('watch') || combinedText.includes('sunglass') || combinedText.includes('bracelet')) {
    compositionText =
      'Precision-finished hardware with protective optical or metallic coatings. Clean with a lint-free dry jewelry cloth and store away from prolonged moisture or abrasive chemicals.';
  } else if (combinedText.includes('shoe') || combinedText.includes('sneaker') || combinedText.includes('boot') || combinedText.includes('heel')) {
    compositionText =
      'Multi-layer cushioned footbed and sculpted outsole construction. Brush away surface dust gently, spot clean with mild neutral soap, and air-dry away from direct sunlight.';
  }

  const stockNote =
    effectiveStock === 0
      ? 'Currently out of stock for this combination.'
      : effectiveStock <= 5
      ? `Only ${effectiveStock} units left in this variant.`
      : `${effectiveStock} units ready for dispatch.`;

  return {
    baseDescription,
    colorLabel,
    sizeLabel,
    colorTone,
    sizeSpec,
    editionNote,
    stockNote,
    compositionText,
    sku: activeVariant?.sku || '',
  };
}

/**
 * Computes photorealistic CSS lighting/tone calibration when a variant shares the
 * base photo URL instead of supplying its own per-color image URL in the database.
 */
export function computeVariantImageTreatment(selectedColor, activeColorHex, isDefaultColor, hasOwnVariantImage) {
  if (hasOwnVariantImage || !selectedColor) {
    return {
      filter: 'none',
      overlayBackground: 'transparent',
      overlayBlendMode: 'normal',
      borderTint: 'transparent',
    };
  }

  const { r, g, b, luminance, saturation } = parseHexColor(activeColorHex);
  const borderTint = `rgba(${r}, ${g}, ${b}, 0.55)`;

  if (isDefaultColor) {
    return {
      filter: 'none',
      overlayBackground: 'transparent',
      overlayBlendMode: 'normal',
      borderTint,
    };
  }

  const lowerName = (selectedColor || '').toLowerCase();
  const isNeutralGreyOrWhite =
    saturation < 0.30 ||
    lowerName.includes('grey') ||
    lowerName.includes('gray') ||
    lowerName.includes('slate') ||
    lowerName.includes('silver') ||
    lowerName.includes('white') ||
    lowerName.includes('ivory') ||
    lowerName.includes('black');

  // Gentle studio calibration tailored to luminance & saturation without distorting skin/details
  if (luminance < 0.22 && isNeutralGreyOrWhite) {
    // Deep matte black / obsidian / dark charcoal shift
    return {
      filter: 'brightness(0.84) contrast(1.14) saturate(0.85)',
      overlayBackground: `linear-gradient(135deg, rgba(${r}, ${g}, ${b}, 0.16), rgba(0, 0, 0, 0.08))`,
      overlayBlendMode: 'multiply',
      borderTint,
    };
  }

  if (luminance >= 0.22 && isNeutralGreyOrWhite) {
    // Cool mineral grey / stone / slate / ivory light shift
    const bright = luminance > 0.72 ? 1.12 : 1.14;
    return {
      filter: `brightness(${bright}) contrast(0.92) saturate(0.74)`,
      overlayBackground: `linear-gradient(135deg, rgba(${r}, ${g}, ${b}, 0.22), rgba(255, 255, 255, 0.08))`,
      overlayBlendMode: 'soft-light',
      borderTint,
    };
  }

  // Chromatic colourway subtle ambient studio tint
  return {
    filter: luminance < 0.4 ? 'brightness(0.94) contrast(1.06) saturate(1.05)' : 'brightness(1.05) saturate(1.04)',
    overlayBackground: `radial-gradient(circle at 75% 25%, rgba(${r}, ${g}, ${b}, 0.20), rgba(${r}, ${g}, ${b}, 0.06))`,
    overlayBlendMode: 'soft-light',
    borderTint,
  };
}
