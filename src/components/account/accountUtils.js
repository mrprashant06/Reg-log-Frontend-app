export const ACCOUNT_NAV_GROUPS = [
  {
    title: 'MY ACCOUNT',
    items: [
      { id: 'profile', label: 'Profile Information' },
      { id: 'edit-profile', label: 'Edit Profile' },
      { id: 'security', label: 'Login & Security' },
    ],
  },
  {
    title: 'MY SHOPPING',
    items: [
      { id: 'orders', label: 'My Orders' },
      { id: 'wishlist', label: 'My Wishlist' },
      { id: 'reviews', label: 'My Reviews & Ratings' },
      { id: 'coupons', label: 'Saved Coupons' },
    ],
  },
  {
    title: 'ACCOUNT MANAGEMENT',
    items: [
      { id: 'addresses', label: 'Manage Addresses' },
      { id: 'payments', label: 'Saved Payment Methods' },
      { id: 'notifications', label: 'Notifications' },
      { id: 'privacy', label: 'Privacy & Security' },
    ],
  },
  {
    title: 'CUSTOMER SUPPORT',
    items: [
      { id: 'support', label: 'Help Centre' },
      { id: 'contact', label: 'Contact Us' },
      { id: 'faq', label: 'Frequently Asked Questions' },
    ],
  },
];

export const VALID_ACCOUNT_SECTIONS = ACCOUNT_NAV_GROUPS.flatMap((g) => g.items.map((i) => i.id));

export function formatINR(value) {
  const num = Number(value || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(num) ? num : 0);
}

export function formatAccountDate(isoOrDate) {
  if (!isoOrDate) return '—';
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return String(isoOrDate);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatAccountDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function openVastraAiWithPrompt(prompt = '') {
  window.dispatchEvent(new CustomEvent('vastra-open-ai', { detail: { prompt } }));
}

export function resizeImageFileToDataUri(file, maxSize = 200, quality = 0.82) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Please select a valid PNG, JPEG, or WebP image file.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = Math.min(maxSize / img.width, maxSize / img.height, 1);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        const dataUri = canvas.toDataURL('image/jpeg', quality);
        if (dataUri.length > 55000) {
          reject(new Error('Compressed image is still too large. Please pick a smaller portrait photo.'));
          return;
        }
        resolve(dataUri);
      };
      img.onerror = () => reject(new Error('Could not decode selected image.'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}
