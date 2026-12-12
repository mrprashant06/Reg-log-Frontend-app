/**
 * VASTRA Full-Stack API Service
 * Interacts with Spring Boot Backend (Java 21 + MySQL 8.0 + PayU Payment Gateway)
 */

export const API_ORIGIN = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
export const API_BASE = `${API_ORIGIN}/api`;
const AUTH_BASE = `${API_ORIGIN}/api/auth`;

function authHeaders(token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

// ==========================================
// 1. AUTHENTICATION & PROFILE APIS (PRESERVED)
// ==========================================

export async function sendOtp(identifier, purpose = 'REGISTRATION') {
  const response = await fetch(`${AUTH_BASE}/send-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier, purpose }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Failed to dispatch verification code');
  }
  return data;
}

export async function verifyOtp(identifier, otpCode, purpose = 'REGISTRATION') {
  const response = await fetch(`${AUTH_BASE}/verify-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier, otpCode, purpose }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Invalid or expired OTP code');
  }
  return data;
}

export async function registerUser({ fullName, identifier, authPreference, password, confirmPassword, otpCode }) {
  const response = await fetch(`${AUTH_BASE}/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName,
      identifier,
      authPreference,
      password: authPreference === 'PASSWORD' ? password : null,
      confirmPassword: authPreference === 'PASSWORD' ? confirmPassword : null,
      otpCode: authPreference === 'OTP' ? otpCode : null,
    }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Registration failed');
  }
  return data;
}

export async function loginUser({ identifier, authMode, password, otpCode }) {
  const response = await fetch(`${AUTH_BASE}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      identifier,
      authMode,
      password: authMode === 'PASSWORD' ? password : null,
      otpCode: authMode === 'OTP' ? otpCode : null,
    }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Authentication failed');
  }
  return data;
}

export async function forgotPassword(identifier) {
  const response = await fetch(`${AUTH_BASE}/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Failed to request password reset code');
  }
  return data;
}

export async function resetPasswordWithOtp({ identifier, otpCode, newPassword, confirmPassword }) {
  const response = await fetch(`${AUTH_BASE}/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier, otpCode, newPassword, confirmPassword }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Failed to reset password');
  }
  return data;
}

export async function changePassword({ currentPassword, newPassword, confirmPassword }, token) {
  const response = await fetch(`${AUTH_BASE}/change-password`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Failed to change password');
  }
  return data;
}

export async function getProfile(token) {
  const response = await fetch(`${AUTH_BASE}/me`, {
    method: 'GET',
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Unable to retrieve user session');
  }
  return data;
}

export async function logoutUser(token) {
  try {
    await fetch(`${AUTH_BASE}/logout`, {
      method: 'POST',
      headers: authHeaders(token),
    });
  } catch {
    // Ignore network drop on signout
  }
}

// ==========================================
// 2. CATEGORIES APIS
// ==========================================

export async function getCategories(gender = null) {
  const url = gender ? `${API_BASE}/categories?gender=${encodeURIComponent(gender)}` : `${API_BASE}/categories`;
  const response = await fetch(url);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Failed to load categories');
  }
  return data.data || [];
}

export async function getMenCategories() {
  const response = await fetch(`${API_BASE}/categories/men`);
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to load men categories');
  return data.data || [];
}

export async function getWomenCategories() {
  const response = await fetch(`${API_BASE}/categories/women`);
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to load women categories');
  return data.data || [];
}

export async function getCategoryById(id) {
  const response = await fetch(`${API_BASE}/categories/${id}`);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Failed to load category');
  }
  return data.data;
}

export async function getCategoryBySlug(slug) {
  const response = await fetch(`${API_BASE}/categories/slug/${slug}`);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Failed to load category');
  }
  return data.data;
}

// ==========================================
// 3. PRODUCTS & FILTER APIS
// ==========================================

export async function getProducts(params = {}, token = null) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      if (Array.isArray(val)) {
        val.forEach((item) => query.append(key, item));
      } else {
        query.append(key, val);
      }
    }
  });

  const response = await fetch(`${API_BASE}/products?${query.toString()}`, {
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Failed to fetch products');
  }
  return data.data;
}

export async function getProductById(id, token = null) {
  const response = await fetch(`${API_BASE}/products/${id}`, {
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Product not found');
  }
  return data.data;
}

export async function getProductBySlug(slug, token = null) {
  const response = await fetch(`${API_BASE}/products/slug/${slug}`, {
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Product not found');
  }
  return data.data;
}

export async function getFeaturedProducts() {
  const response = await fetch(`${API_BASE}/products/featured`);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Failed to load featured products');
  }
  return data.data || [];
}

export async function getTopRatedProducts() {
  const response = await fetch(`${API_BASE}/products/top-rated`);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Failed to load top rated products');
  }
  return data.data || [];
}

export async function getFilterOptions(query = '', categoryId = '') {
  const params = new URLSearchParams();
  if (query) params.append('query', query);
  if (categoryId) params.append('categoryId', categoryId);

  const response = await fetch(`${API_BASE}/products/filters?${params.toString()}`);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Failed to load filter options');
  }
  return data.data;
}

export async function getSearchSuggestions(query) {
  if (!query || query.trim().length < 2) return [];
  const response = await fetch(`${API_BASE}/search/suggestions?q=${encodeURIComponent(query)}`);
  const data = await response.json();
  return data.data || [];
}

// ==========================================
// 4. RECOMMENDATIONS APIS
// ==========================================

export async function getRecommendations(limit = 8, token = null) {
  const response = await fetch(`${API_BASE}/products/recommendations?limit=${limit}`, {
    headers: authHeaders(token),
  });
  const data = await response.json();
  return data.data || [];
}

export async function getProductRecommendations(productId, limit = 6, token = null) {
  const response = await fetch(`${API_BASE}/products/${productId}/recommendations?limit=${limit}`, {
    headers: authHeaders(token),
  });
  const data = await response.json();
  return data.data || [];
}

export async function getCartRecommendations(limit = 4, token = null) {
  const response = await fetch(`${API_BASE}/cart/recommendations?limit=${limit}`, {
    headers: authHeaders(token),
  });
  const data = await response.json();
  return data.data || [];
}

// ==========================================
// 5. SHOPPING CART APIS
// ==========================================

export async function getCart(token) {
  const response = await fetch(`${API_BASE}/cart`, {
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Failed to fetch cart');
  }
  return data.data;
}

export async function addToCart({ productId, variantId, selectedSize, selectedColor, quantity = 1 }, token) {
  const response = await fetch(`${API_BASE}/cart/items`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ productId, variantId, selectedSize, selectedColor, quantity }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Failed to add item to cart');
  }
  return data.data;
}

export async function updateCartItem(itemId, quantity, token) {
  const response = await fetch(`${API_BASE}/cart/items/${itemId}`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify({ quantity }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Failed to update cart item');
  }
  return data.data;
}

export async function removeCartItem(itemId, token) {
  const response = await fetch(`${API_BASE}/cart/items/${itemId}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Failed to remove item from cart');
  }
  return data.data;
}

export async function clearCart(token) {
  const response = await fetch(`${API_BASE}/cart`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Failed to clear cart');
  }
  return data;
}

// ==========================================
// 6. ADDRESS MANAGEMENT APIS
// ==========================================

export async function getAddresses(token) {
  const response = await fetch(`${API_BASE}/addresses`, {
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Failed to load addresses');
  }
  return data.data || [];
}

export async function lookupAddressPincode(pincode, token) {
  const response = await fetch(`${API_BASE}/addresses/pincode/${encodeURIComponent(pincode)}`, {
    headers: token ? authHeaders(token) : { 'Content-Type': 'application/json' },
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Unable to resolve location for this pincode');
  }
  return data.data;
}

export async function reverseGeocodeLocation(lat, lon, token = null) {
  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lon),
  });
  const response = await fetch(`${API_BASE}/addresses/geocode/reverse?${params.toString()}`, {
    headers: token ? authHeaders(token) : { 'Content-Type': 'application/json' },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || 'Reverse geocoding service is currently unavailable.');
  }
  return data.data;
}

export async function searchMapLocations(query, token = null) {
  const params = new URLSearchParams({ q: String(query || '').trim() });
  const response = await fetch(`${API_BASE}/addresses/geocode/search?${params.toString()}`, {
    headers: token ? authHeaders(token) : { 'Content-Type': 'application/json' },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || 'Location search is currently unavailable.');
  }
  return data.data || [];
}

export async function addAddress(addressData, token) {
  const response = await fetch(`${API_BASE}/addresses`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(addressData),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Failed to add address');
  }
  return data.data;
}

export async function updateAddress(id, addressData, token) {
  const response = await fetch(`${API_BASE}/addresses/${id}`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(addressData),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Failed to update address');
  }
  return data.data;
}

export async function deleteAddress(id, token) {
  const response = await fetch(`${API_BASE}/addresses/${id}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Failed to delete address');
  }
  return data;
}

export async function setDefaultAddress(id, token) {
  const response = await fetch(`${API_BASE}/addresses/${id}/default`, {
    method: 'PATCH',
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Failed to set default address');
  }
  return data;
}

// ==========================================
// 7. CHECKOUT & ORDER APIS
// ==========================================

export async function validateCheckout(addressId, token) {
  // Gracefully handle either validateCheckout(token) or validateCheckout(addressId, token)
  let actualToken = token;
  let actualAddressId = addressId;
  if (!token && typeof addressId === 'string') {
    actualToken = addressId;
    actualAddressId = null;
  }
  const params = actualAddressId ? `?addressId=${actualAddressId}` : '';
  const response = await fetch(`${API_BASE}/checkout/validate${params}`, {
    method: 'POST',
    headers: authHeaders(actualToken),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Checkout validation failed');
  }
  return data.data;
}

export async function placeOrder(orderData, token) {
  const addressId = orderData.addressId || orderData.shippingAddressId;
  const paymentMethod = orderData.paymentMethod || 'COD';
  const notes = orderData.notes || '';
  const response = await fetch(`${API_BASE}/checkout/place-order`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ addressId, paymentMethod, notes }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Failed to place order');
  }
  return data.data;
}

// ==========================================
// 8. PAYMENT APIS (PAYU & COD)
// ==========================================

export async function initiatePayuPayment(orderId, token) {
  const response = await fetch(`${API_BASE}/payments/payu/initiate?orderId=${orderId}`, {
    method: 'POST',
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Failed to initiate PayU payment');
  }
  return data.data;
}

export async function verifyPayuPayment(payload, token) {
  const response = await fetch(`${API_BASE}/payments/payu/verify`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'PayU payment verification failed');
  }
  return data.data;
}

export async function getPaymentStatus(orderId, token) {
  const response = await fetch(`${API_BASE}/payments/order/${orderId}/status`, {
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Failed to fetch payment status');
  }
  return data.data;
}

export async function processCodPayment(orderId, token) {
  const response = await fetch(`${API_BASE}/payments/cod?orderId=${orderId}`, {
    method: 'POST',
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Failed to confirm Cash on Delivery');
  }
  return data.data;
}

// ==========================================
// 9. MY ORDERS APIS
// ==========================================

export async function getOrders(params = {}, token) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (Array.isArray(val)) {
      val.forEach((v) => {
        if (v !== undefined && v !== null && v !== '') {
          query.append(key, v);
        }
      });
    } else if (val !== undefined && val !== null && val !== '') {
      query.append(key, val);
    }
  });

  const response = await fetch(`${API_BASE}/orders?${query.toString()}`, {
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Failed to retrieve orders');
  }
  return data.data;
}

export async function getOrderById(orderId, token) {
  const response = await fetch(`${API_BASE}/orders/${orderId}`, {
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Order not found');
  }
  return data.data;
}

export async function cancelOrder(orderId, reason = 'Cancelled by customer', token) {
  const response = await fetch(`${API_BASE}/orders/${orderId}/cancel`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify({ reason: reason || 'Cancelled by customer' }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Failed to cancel order');
  }
  return data.data;
}

export async function returnOrder(orderId, reason = 'Return requested', token) {
  const response = await fetch(`${API_BASE}/orders/${orderId}/return`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ reason: reason || 'Return requested' }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Failed to submit return request');
  }
  return data.data;
}

export async function exchangeOrder(orderId, reason = 'Exchange requested', token) {
  const response = await fetch(`${API_BASE}/orders/${orderId}/exchange`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ reason: reason || 'Exchange requested' }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Failed to submit exchange request');
  }
  return data.data;
}

export async function downloadOrderInvoice(orderId, orderNumber, token) {
  const response = await fetch(`${API_BASE}/orders/${orderId}/invoice`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    throw new Error('Unable to generate invoice for this order');
  }
  const html = await response.text();
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `VASTRA-Invoice-${orderNumber || orderId}.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

// Customer order deletion and item removal intentionally disabled; only cancellation is permitted.

// ==========================================
// 10. WISHLIST APIS
// ==========================================

export async function getWishlist(token) {
  const response = await fetch(`${API_BASE}/wishlist`, {
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to fetch wishlist');
  return data.data;
}

export async function addToWishlist(productId, token) {
  const response = await fetch(`${API_BASE}/wishlist/${productId}`, {
    method: 'POST',
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to add to wishlist');
  return data.data;
}

export async function removeFromWishlist(productId, token) {
  const response = await fetch(`${API_BASE}/wishlist/${productId}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to remove from wishlist');
  return data.data;
}

export async function moveWishlistToCart(productId, size = 'M', color = 'Standard', token) {
  const response = await fetch(`${API_BASE}/wishlist/${productId}/move-to-cart?size=${encodeURIComponent(size)}&color=${encodeURIComponent(color)}`, {
    method: 'POST',
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to move item to bag');
  return data.data;
}

export async function checkWishlist(productId, token) {
  if (!token) return false;
  try {
    const response = await fetch(`${API_BASE}/wishlist/check/${productId}`, {
      headers: authHeaders(token),
    });
    const data = await response.json();
    return data?.data?.inWishlist || false;
  } catch {
    return false;
  }
}

// ==========================================
// 11. ADMIN APIS (PROFIT, REVENUE, INVENTORY)
// ==========================================

export async function getAdminAnalytics(token, range = '30d') {
  const response = await fetch(`${API_BASE}/v1/admin/analytics/overview?range=${encodeURIComponent(range)}`, {
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to load analytics');
  return data.data;
}

export async function getAdminSalesTrend(range = '30d', token) {
  const response = await fetch(`${API_BASE}/v1/admin/analytics/sales-trend?range=${encodeURIComponent(range)}`, {
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to load sales trend');
  return data.data;
}

export async function getAdminOrders(params = {}, token) {
  const query = new URLSearchParams(params).toString();
  const response = await fetch(`${API_BASE}/v1/admin/orders?${query}`, {
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to load admin orders');
  return data.data;
}

export async function updateAdminOrderStatus(orderId, status, token) {
  const response = await fetch(`${API_BASE}/v1/admin/orders/${orderId}/status?status=${status}`, {
    method: 'PATCH',
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to update order status');
  return data.data;
}

export async function adminDeleteOrder(orderId, token) {
  const response = await fetch(`${API_BASE}/v1/admin/orders/${orderId}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to delete order');
  return data.data;
}

export async function getAdminProductDetail(id, token) {
  const response = await fetch(`${API_BASE}/v1/admin/products/detail/${id}`, {
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to fetch product details');
  return data.data;
}

export async function createAdminProduct(payload, token) {
  const response = await fetch(`${API_BASE}/v1/admin/products`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to create product');
  return data.data;
}

export async function updateAdminProduct(id, payload, token) {
  const response = await fetch(`${API_BASE}/v1/admin/products/${id}`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to update product');
  return data.data;
}

export async function deleteAdminProduct(id, token) {
  const response = await fetch(`${API_BASE}/v1/admin/products/${id}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to delete product');
  return data.data;
}

export async function toggleAdminProductStatus(id, token) {
  const response = await fetch(`${API_BASE}/v1/admin/products/${id}/status`, {
    method: 'PATCH',
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to update status');
  return data.data;
}

export async function updateAdminStock(id, stock, token) {
  const response = await fetch(`${API_BASE}/v1/admin/products/${id}/stock?stock=${stock}`, {
    method: 'PATCH',
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to update stock');
  return data.data;
}

export async function getAdminInventorySummary(token) {
  const response = await fetch(`${API_BASE}/v1/admin/inventory/summary`, {
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to load inventory summary');
  return data.data;
}

export async function adjustAdminStock(payload, token) {
  const response = await fetch(`${API_BASE}/v1/admin/inventory/adjust`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to adjust stock');
  return data.data;
}

export async function getAdminStockMovements(token) {
  const response = await fetch(`${API_BASE}/v1/admin/inventory/movements`, {
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to load stock movements');
  return data.data;
}

export async function getAdminSalesAnalytics(range = '30d', token) {
  const response = await fetch(`${API_BASE}/v1/admin/analytics/sales?range=${range}`, {
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to load sales analytics');
  return data.data;
}

export async function getAdminProfitAnalytics(token) {
  const response = await fetch(`${API_BASE}/v1/admin/analytics/profit`, {
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to load profit analytics');
  return data.data;
}

export async function getAdminExpenses(token) {
  const response = await fetch(`${API_BASE}/v1/admin/expenses`, {
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to load expenses');
  return data.data;
}

export async function addAdminExpense(payload, token) {
  const response = await fetch(`${API_BASE}/v1/admin/expenses`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to record expense');
  return data.data;
}

export async function deleteAdminExpense(id, token) {
  const response = await fetch(`${API_BASE}/v1/admin/expenses/${id}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to delete expense');
  return data.data;
}

export async function getAdminCustomers(params = {}, token) {
  const query = new URLSearchParams(params).toString();
  const response = await fetch(`${API_BASE}/v1/admin/customers?${query}`, {
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to load customers');
  return data.data;
}

export async function getAdminCollections(token) {
  const response = await fetch(`${API_BASE}/v1/admin/collections`, {
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to load collections');
  return data.data;
}

export async function createAdminCollection(payload, token) {
  const response = await fetch(`${API_BASE}/v1/admin/collections`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to create collection');
  return data.data;
}

export async function deleteAdminCollection(id, token) {
  const response = await fetch(`${API_BASE}/v1/admin/collections/${id}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to delete collection');
  return data.data;
}

export async function getAdminPromotions(token) {
  const response = await fetch(`${API_BASE}/v1/admin/promotions`, {
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to load promotions');
  return data.data;
}

export async function createAdminPromotion(payload, token) {
  const response = await fetch(`${API_BASE}/v1/admin/promotions`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to create promotion');
  return data.data;
}

export async function toggleAdminPromotion(id, token) {
  const response = await fetch(`${API_BASE}/v1/admin/promotions/${id}/toggle`, {
    method: 'PATCH',
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to update promotion');
  return data.data;
}

export async function deleteAdminPromotion(id, token) {
  const response = await fetch(`${API_BASE}/v1/admin/promotions/${id}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to delete promotion');
  return data.data;
}

export async function getAdminPaymentSummary(token) {
  const response = await fetch(`${API_BASE}/v1/admin/payments/summary`, {
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to load payments summary');
  return data.data;
}

export async function getAdminMonthlyReports(token) {
  const response = await fetch(`${API_BASE}/v1/admin/reports/monthly`, {
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to load monthly reports');
  return data.data;
}

export async function getAdminSettings(token) {
  const response = await fetch(`${API_BASE}/v1/admin/settings`, {
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to load settings');
  return data.data;
}

export async function updateAdminSettings(payload, token) {
  const response = await fetch(`${API_BASE}/v1/admin/settings`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to save settings');
  return data.data;
}

export async function getUserNotificationProfile(token) {
  const response = await fetch(`${API_BASE}/v1/users/profile`, {
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to fetch user notification profile');
  return data.data;
}

export async function updateNotificationPreferences(payload, token) {
  const response = await fetch(`${API_BASE}/v1/users/notification-preferences`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to save notification preferences');
  return data.data;
}

export async function getAdminNotifications(params = {}, token) {
  const qs = new URLSearchParams();
  if (params.type && params.type !== 'ALL') qs.set('type', params.type);
  if (params.channel && params.channel !== 'ALL') qs.set('channel', params.channel);
  if (params.status && params.status !== 'ALL') qs.set('status', params.status);
  if (params.query && params.query.trim()) qs.set('query', params.query.trim());
  if (params.page !== undefined) qs.set('page', String(params.page));
  if (params.size !== undefined) qs.set('size', String(params.size));
  const queryString = qs.toString();

  const response = await fetch(`${API_BASE}/v1/admin/notifications${queryString ? `?${queryString}` : ''}`, {
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to load notification history');
  return data.data;
}

export async function retryAdminNotification(id, token) {
  const response = await fetch(`${API_BASE}/v1/admin/notifications/${id}/retry`, {
    method: 'POST',
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to retry notification');
  return data.data;
}

export async function getAdminNotificationConfigStatus(token) {
  const response = await fetch(`${API_BASE}/v1/admin/notifications/config-status`, {
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to check channel configuration');
  return data.data;
}

export async function retryAllFailedNotifications(token) {
  const response = await fetch(`${API_BASE}/v1/admin/notifications/retry-failed`, {
    method: 'POST',
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to retry failed notifications');
  return data.data;
}

export async function updateAdminRefundStatus(orderId, refundStatus, token) {
  const response = await fetch(
    `${API_BASE}/v1/admin/notifications/orders/${orderId}/refund-status?refundStatus=${encodeURIComponent(refundStatus)}`,
    {
      method: 'PATCH',
      headers: authHeaders(token),
    }
  );
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to update refund status');
  return data.data;
}

// ==========================================
// 7. VASTRA AI CONCIERGE CHATBOT
// ==========================================

export async function sendVastraChat({ message = '', action = null, history = [], sessionId = null, confirmed = false }, token = null) {
  const response = await fetch(`${API_BASE}/chat`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ message, action, history, sessionId, confirmed }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'VASTRA AI is temporarily unavailable');
  return data.data;
}

export async function getVastraChatHistory(sessionId = null, token = null) {
  const qs = sessionId ? `?sessionId=${encodeURIComponent(sessionId)}` : '';
  const response = await fetch(`${API_BASE}/chat/history${qs}`, {
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to load chat history');
  return data.data || [];
}

export async function clearVastraChatHistory(sessionId = null, token = null) {
  const qs = sessionId ? `?sessionId=${encodeURIComponent(sessionId)}` : '';
  const response = await fetch(`${API_BASE}/chat/history${qs}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to clear chat history');
  return data;
}

export async function getVastraChatStatus() {
  const response = await fetch(`${API_BASE}/chat/status`);
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to load AI status');
  return data.data;
}

// ==========================================
// 11. MY ACCOUNT DASHBOARD APIS
// ==========================================

export async function updateProfileDetails(payload, token) {
  const response = await fetch(`${API_BASE}/v1/users/profile`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to update profile');
  return data.data;
}

export async function sendContactChangeOtp({ type, newValue }, token) {
  const response = await fetch(`${API_BASE}/v1/account/contact-change/send-otp`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ type, newValue }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to dispatch OTP');
  return data.data;
}

export async function verifyContactChangeOtp({ type, newValue, otpCode }, token) {
  const response = await fetch(`${API_BASE}/v1/account/contact-change/verify`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ type, newValue, otpCode }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Invalid verification code');
  return data.data;
}

export async function updateSecuritySettings(payload, token) {
  const response = await fetch(`${API_BASE}/v1/account/security-settings`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to update security preferences');
  return data.data;
}

export async function updatePrivacySettings(payload, token) {
  const response = await fetch(`${API_BASE}/v1/account/privacy`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to update privacy settings');
  return data.data;
}

export async function getAccountSessions(token) {
  const response = await fetch(`${API_BASE}/v1/account/sessions`, {
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to load sessions');
  return data.data || [];
}

export async function revokeAccountSession(sessionId, token) {
  const response = await fetch(`${API_BASE}/v1/account/sessions/${sessionId}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to revoke session');
  return data;
}

export async function logoutOtherAccountSessions(token) {
  const response = await fetch(`${API_BASE}/v1/account/sessions/logout-others`, {
    method: 'POST',
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to log out other sessions');
  return data.data;
}

export async function getAccountReviews(token) {
  const response = await fetch(`${API_BASE}/v1/account/reviews`, {
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to load reviews');
  return data.data;
}

export async function submitVerifiedReview({ productId, rating, comment }, token) {
  const response = await fetch(`${API_BASE}/v1/account/reviews`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ productId, rating, comment }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to submit review');
  return data.data;
}

export async function updateVerifiedReview(reviewId, { rating, comment }, token) {
  const response = await fetch(`${API_BASE}/v1/account/reviews/${reviewId}`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify({ rating, comment }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to update review');
  return data.data;
}

export async function deleteVerifiedReview(reviewId, token) {
  const response = await fetch(`${API_BASE}/v1/account/reviews/${reviewId}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to delete review');
  return data;
}

export async function getAccountCoupons(token) {
  const response = await fetch(`${API_BASE}/v1/account/coupons`, {
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to load coupons');
  return data.data;
}

export async function getAccountNotifications(category = 'ALL', token) {
  const qs = category && category !== 'ALL' ? `?category=${encodeURIComponent(category)}` : '';
  const response = await fetch(`${API_BASE}/v1/account/notifications${qs}`, {
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to load notifications');
  return data.data;
}

export async function markAccountNotificationRead(id, token) {
  const response = await fetch(`${API_BASE}/v1/account/notifications/${id}/read`, {
    method: 'PATCH',
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to mark notification read');
  return data.data;
}

export async function markAllAccountNotificationsRead(token) {
  const response = await fetch(`${API_BASE}/v1/account/notifications/read-all`, {
    method: 'PATCH',
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to mark all notifications read');
  return data.data;
}

export async function getPaymentPreferencesOverview(token) {
  const response = await fetch(`${API_BASE}/v1/account/payment-preferences`, {
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to load payment preferences');
  return data.data;
}

export async function updatePreferredPaymentMethod(preferredPaymentMethod, token) {
  const response = await fetch(`${API_BASE}/v1/account/payment-preferences/preferred-method`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify({ preferredPaymentMethod }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to update preferred payment method');
  return data.data;
}

export async function addSavedPaymentPreference(payload, token) {
  const response = await fetch(`${API_BASE}/v1/account/payment-preferences`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to add payment preference');
  return data.data;
}

export async function setDefaultSavedPaymentPreference(id, token) {
  const response = await fetch(`${API_BASE}/v1/account/payment-preferences/${id}/default`, {
    method: 'PATCH',
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to set default payment preference');
  return data;
}

export async function deleteSavedPaymentPreference(id, token) {
  const response = await fetch(`${API_BASE}/v1/account/payment-preferences/${id}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to remove payment preference');
  return data;
}

export async function getAccountSupportWorkspace(token) {
  const response = await fetch(`${API_BASE}/v1/account/support`, {
    headers: authHeaders(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to load support hub');
  return data.data;
}

export async function createSupportTicket(payload, token) {
  const response = await fetch(`${API_BASE}/v1/account/support/tickets`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to submit support ticket');
  return data.data;
}
