const BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
export const TOKEN_STORAGE_KEY = 'shopstack_jwt';

let unauthorizedHandler = null;

export function registerUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

export class ApiError extends Error {
  constructor(message, status, fieldErrors = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export function extractErrorMessage(data, status) {
  if (!data) {
    if (status === 403) return 'You are not allowed to perform this action.';
    if (status === 404) return 'Requested record was not found.';
    return `Request failed (${status})`;
  }
  if (typeof data.error === 'string') return data.error;
  if (data.error && typeof data.error === 'object') {
    const entries = Object.entries(data.error);
    if (entries.length > 0) {
      return entries.map(([k, v]) => `${k}: ${v}`).join(' · ');
    }
  }
  if (typeof data.message === 'string') return data.message;
  if (typeof data.Message === 'string') return data.Message;
  return `Request failed (${status})`;
}

async function request(path, options = {}) {
  const { method = 'GET', body, params, skipAuth = false } = options;
  const token = skipAuth ? null : localStorage.getItem(TOKEN_STORAGE_KEY);

  let url = `${BASE_URL}${path}`;
  if (params) {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        sp.set(k, String(v));
      }
    });
    const qs = sp.toString();
    if (qs) url += `?${qs}`;
  }

  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      'Unable to reach the backend server at http://localhost:8080. Make sure Spring Boot is running.',
      0
    );
  }

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json().catch(() => null) : null;

  if (!res.ok) {
    const msg = extractErrorMessage(data, res.status);
    const fieldErrors =
      data && data.error && typeof data.error === 'object' ? data.error : null;

    // Backend returns 403 "Token Expired Login Again" on ExpiredJwtException
    if (
      (res.status === 401 || (res.status === 403 && /token expired/i.test(msg))) &&
      !skipAuth &&
      unauthorizedHandler
    ) {
      unauthorizedHandler(msg);
    }

    throw new ApiError(msg, res.status, fieldErrors);
  }

  return data;
}

export const api = {
  // Auth
  login: (credentials) => request('/auth/login', { method: 'POST', body: credentials, skipAuth: true }),
  me: () => request('/auth/me'),
  updatePassword: (payload) => request('/auth/password', { method: 'PATCH', body: payload }),

  registerCustomer: (payload) =>
    request('/auth/customer/register', { method: 'POST', body: payload, skipAuth: true }),
  verifyCustomerOtp: (payload) =>
    request('/auth/customer/otp', { method: 'PATCH', body: payload, skipAuth: true }),
  resendCustomerOtp: (email) =>
    request(`/auth/customer/resend/${encodeURIComponent(email)}`, { method: 'PATCH', skipAuth: true }),

  registerMerchant: (payload) =>
    request('/auth/merchant/register', { method: 'POST', body: payload, skipAuth: true }),
  verifyMerchantOtp: (payload) =>
    request('/auth/merchant/otp', { method: 'PATCH', body: payload, skipAuth: true }),
  resendMerchantOtp: (email) =>
    request(`/auth/merchant/resend/${encodeURIComponent(email)}`, { method: 'PATCH', skipAuth: true }),

  // Customer (public products endpoint)
  getProducts: (params) => request('/customers/products', { params, skipAuth: true }),
  getCart: () => request('/customers/cart'),
  addToCart: (productId, size) =>
    request(`/customers/cart/product/${productId}`, { method: 'POST', params: { size } }),
  removeFromCart: (productId) =>
    request(`/customers/cart/product/${productId}`, { method: 'DELETE' }),
  buyFromCart: (address) =>
    request('/customers/cart/buy', { method: 'POST', params: { address } }),
  confirmPayment: (callbackUrl, razorpayPaymentId) =>
    request(callbackUrl, {
      method: 'POST',
      params: { razorpay_payment_id: razorpayPaymentId },
    }),
  getOrders: () => request('/customers/orders'),

  // Merchant
  getMerchantProducts: () => request('/merchants/products'),
  addMerchantProduct: (product) => request('/merchants/products', { method: 'POST', body: product }),
  updateMerchantProduct: (id, product) =>
    request(`/merchants/products/${id}`, { method: 'PUT', body: product }),
  deleteMerchantProduct: (id) => request(`/merchants/products/${id}`, { method: 'DELETE' }),
  importSampleProducts: () => request('/merchants/add-extras', { method: 'POST' }),

  // Admin
  getAdminMerchants: () => request('/admin/merchants'),
  getAdminCustomers: () => request('/admin/customers'),
  getAdminProducts: () => request('/admin/products'),
  approveProduct: (id) => request(`/admin/products/approve/${id}`, { method: 'PATCH' }),
  blockUser: (id) => request(`/admin/block/${id}`, { method: 'PATCH' }),
  unblockUser: (id) => request(`/admin/unblock/${id}`, { method: 'PATCH' }),
};
