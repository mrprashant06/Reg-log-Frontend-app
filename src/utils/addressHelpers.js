import { lookupAddressPincode } from '../services/api';

const METRO_PINCODE_PREFIXES = {
  '110': { city: 'New Delhi', state: 'Delhi' },
  '122': { city: 'Gurugram', state: 'Haryana' },
  '160': { city: 'Chandigarh', state: 'Chandigarh' },
  '201': { city: 'Noida', state: 'Uttar Pradesh' },
  '226': { city: 'Lucknow', state: 'Uttar Pradesh' },
  '302': { city: 'Jaipur', state: 'Rajasthan' },
  '380': { city: 'Ahmedabad', state: 'Gujarat' },
  '400': { city: 'Mumbai', state: 'Maharashtra' },
  '411': { city: 'Pune', state: 'Maharashtra' },
  '452': { city: 'Indore', state: 'Madhya Pradesh' },
  '462': { city: 'Bhopal', state: 'Madhya Pradesh' },
  '500': { city: 'Hyderabad', state: 'Telangana' },
  '560': { city: 'Bengaluru', state: 'Karnataka' },
  '600': { city: 'Chennai', state: 'Tamil Nadu' },
  '682': { city: 'Kochi', state: 'Kerala' },
  '700': { city: 'Kolkata', state: 'West Bengal' },
  '751': { city: 'Bhubaneswar', state: 'Odisha' },
  '800': { city: 'Patna', state: 'Bihar' },
};

/**
 * Strips any leading +91 / 91 / 0 country-code prefix and non-digits,
 * clamping strictly to a 10-digit Indian mobile number string.
 */
export function extractTenDigitIndianMobile(raw) {
  if (!raw) return '';
  let digits = String(raw).replace(/\D/g, '');
  if (digits.length > 10 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  return digits.slice(0, 10);
}

/**
 * Validates whether a mobile input resolves cleanly to 10 numeric digits.
 */
export function isValidIndianMobile10(raw) {
  return /^\d{10}$/.test(extractTenDigitIndianMobile(raw));
}

/**
 * Formats a 10-digit Indian mobile number into canonical +91XXXXXXXXXX format.
 */
export function formatIndianMobileWithCode(raw) {
  const digits = extractTenDigitIndianMobile(raw);
  if (digits.length !== 10) return '';
  return `+91${digits}`;
}

/**
 * Formats a saved phone number nicely for card display (+91 9876543210).
 */
export function displayIndianMobile(raw) {
  const digits = extractTenDigitIndianMobile(raw);
  if (digits.length === 10) return `+91 ${digits}`;
  return raw || '';
}

/**
 * Sanitizes PIN code input strictly to numeric digits, clamped to max 6 characters.
 */
export function sanitizePincode6(raw) {
  if (!raw) return '';
  return String(raw).replace(/\D/g, '').slice(0, 6);
}

/**
 * Validates strictly 6-digit Indian PIN codes (100000 - 999999).
 */
export function isValidIndianPincode6(raw) {
  return /^[1-9]\d{5}$/.test(sanitizePincode6(raw));
}

function normalizeIndiaPostCity(office) {
  if (!office) return '';
  const raw =
    office.District ||
    (office.Block && office.Block !== 'NA' ? office.Block : '') ||
    office.Division ||
    office.Name ||
    '';
  const trimmed = String(raw).trim();
  const lower = trimmed.toLowerCase();
  if (lower.includes('delhi')) return 'New Delhi';
  if (lower.startsWith('bengaluru') || lower.includes('bangalore')) return 'Bengaluru';
  if (lower.startsWith('mumbai')) return 'Mumbai';
  return trimmed.replace(/\s+(Urban|Rural|Suburban)$/i, '').trim();
}

/**
 * Auto-fetches City and State for a 6-digit Indian PIN code using the backend
 * India Post proxy first, with direct public India Post API and offline metro fallback.
 */
export async function resolvePincodeLocation(rawPincode, token) {
  const pincode = sanitizePincode6(rawPincode);
  if (!isValidIndianPincode6(pincode)) {
    throw new Error('Pincode must be a valid 6-digit Indian postal code');
  }

  let explicitNotFoundError = '';

  try {
    const res = await lookupAddressPincode(pincode, token);
    if (res && res.city && res.state) {
      return res;
    }
  } catch (err) {
    const msg = String(err?.message || '');
    if (/no location found/i.test(msg) || /valid 6-digit/i.test(msg)) {
      explicitNotFoundError = msg;
    }
  }

  try {
    const resp = await fetch(`https://api.postalpincode.in/pincode/${pincode}`);
    if (resp.ok) {
      const json = await resp.json();
      const firstEntry = Array.isArray(json) ? json[0] : null;
      if (firstEntry?.Status === 'Success' && Array.isArray(firstEntry.PostOffice) && firstEntry.PostOffice.length > 0) {
        const office = firstEntry.PostOffice[0];
        return {
          pincode,
          city: normalizeIndiaPostCity(office),
          state: String(office.State || '').trim(),
          district: String(office.District || '').trim(),
          area: String(office.Name || '').trim(),
          source: 'INDIAPOST_DIRECT',
        };
      }
      if (firstEntry?.Status === 'Error') {
        throw new Error(`No location found for pincode ${pincode}. Please check the 6-digit code.`);
      }
    }
  } catch (err) {
    if (String(err?.message || '').startsWith('No location found')) {
      throw err;
    }
  }

  if (explicitNotFoundError) {
    throw new Error(explicitNotFoundError);
  }

  const cached = METRO_PINCODE_PREFIXES[pincode.slice(0, 3)];
  if (cached) {
    return {
      pincode,
      city: cached.city,
      state: cached.state,
      district: cached.city,
      area: '',
      source: 'OFFLINE_CACHE',
    };
  }

  throw new Error(`Could not auto-fetch location for pincode ${pincode}. Please check or enter City & State.`);
}
