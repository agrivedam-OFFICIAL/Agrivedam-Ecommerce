import { getCookie, deleteCookie } from './cookieHelper';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export async function fetchAPI(endpoint, options = {}) {
  let token = options.token || null;
  if (!token && typeof window !== 'undefined') {
    if (options.headers && options.headers.Authorization) {
      // Authorization header is already provided explicitly
    } else if (
      window.location.pathname.startsWith('/admin') ||
      endpoint.startsWith('/admin') ||
      endpoint.startsWith('/sales') ||
      (endpoint.startsWith('/auth/users') && !endpoint.includes('/me')) ||
      (options.method && ['POST', 'PUT', 'DELETE', 'PATCH'].includes(options.method.toUpperCase()) &&
        (endpoint.startsWith('/products') ||
         endpoint.startsWith('/categories') ||
         endpoint.startsWith('/coupons') ||
         endpoint.startsWith('/navbar') ||
         endpoint.startsWith('/hero') ||
         endpoint.startsWith('/about') ||
         endpoint.startsWith('/policies') ||
         endpoint.startsWith('/only-for-you') ||
         endpoint.startsWith('/offers') ||
         endpoint.startsWith('/feedback')))
    ) {
      // In Admin dashboard or admin mutation endpoints, strictly use the admin token
      token = getCookie('agrivedam_admin_token') || (() => {
        try { return localStorage.getItem('agrivedam_admin_token'); } catch (e) { return null; }
      })();
    } else {
      token = getCookie('agrivedam_token') || (() => {
        try { return localStorage.getItem('agrivedam_token'); } catch (e) { return null; }
      })();
    }
  }
  
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeoutMs = options.timeout || 30000;
  const timeoutId = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

  const config = {
    ...options,
    headers,
    signal: options.signal || (controller ? controller.signal : undefined),
  };

  try {
    const res = await fetch(`${API_BASE}${endpoint}`, config);
    if (timeoutId) clearTimeout(timeoutId);

    // Auto-logout admin when session expires (401 Unauthorized strictly on admin routes)
    if (res.status === 401 && typeof window !== 'undefined') {
      const isAdminContext = (
        (window.location.pathname.startsWith('/admin') && window.location.pathname !== '/admin/login') &&
        (endpoint.startsWith('/admin') || endpoint.startsWith('/sales') || endpoint.startsWith('/auth/admin'))
      );
      if (isAdminContext) {
        deleteCookie('agrivedam_admin_token');
        try {
          localStorage.removeItem('agrivedam_admin_token');
          localStorage.removeItem('agrivedam_admin_user');
        } catch (e) {}
        window.dispatchEvent(new CustomEvent('agrivedam_admin_session_expired', {
          detail: { message: 'Your admin session has expired. Please sign in again.' }
        }));
      } else if (!window.location.pathname.startsWith('/admin') && token) {
        deleteCookie('agrivedam_token');
        try {
          localStorage.removeItem('agrivedam_token');
          localStorage.removeItem('agrivedam_user');
        } catch (e) {}
        window.dispatchEvent(new CustomEvent('agrivedam_customer_session_expired', {
          detail: { message: 'Your session has expired. Please sign in again.' }
        }));
      }
    }

    const data = await res.json();

    // Secondary check: unauthorized message in response payload on admin/customer context
    if (data && data.success === false && typeof data.message === 'string' && typeof window !== 'undefined') {
      const msg = data.message.toLowerCase();
      if (msg.includes('token failed') || msg.includes('jwt expired')) {
        const isAdminContext = (
          (window.location.pathname.startsWith('/admin') && window.location.pathname !== '/admin/login') &&
          (endpoint.startsWith('/admin') || endpoint.startsWith('/sales') || endpoint.startsWith('/auth/admin'))
        );
        if (isAdminContext) {
          deleteCookie('agrivedam_admin_token');
          try {
            localStorage.removeItem('agrivedam_admin_token');
            localStorage.removeItem('agrivedam_admin_user');
          } catch (e) {}
          window.dispatchEvent(new CustomEvent('agrivedam_admin_session_expired', {
            detail: { message: 'Your admin session has expired. Please sign in again.' }
          }));
        } else if (!window.location.pathname.startsWith('/admin') && token) {
          deleteCookie('agrivedam_token');
          try {
            localStorage.removeItem('agrivedam_token');
            localStorage.removeItem('agrivedam_user');
          } catch (e) {}
          window.dispatchEvent(new CustomEvent('agrivedam_customer_session_expired', {
            detail: { message: 'Your session has expired. Please sign in again.' }
          }));
        }
      }
    }

    return data;
  } catch (error) {
    if (timeoutId) clearTimeout(timeoutId);
    if (error.name === 'AbortError' || error.message?.toLowerCase().includes('abort')) {
      console.warn(`Request timed out on ${endpoint}`);
      return { success: false, message: 'Server response took too long. Please check your internet or try again.' };
    }
    console.warn(`API Error on ${endpoint}:`, error.message);
    return { success: false, message: error.message || 'Network request failed' };
  }
}

export const api = {
  // Auth
  login: (credentials) => fetchAPI('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  adminLogin: (credentials) => fetchAPI('/auth/admin-login', { method: 'POST', body: JSON.stringify(credentials) }),
  register: (userData) => fetchAPI('/auth/register', { method: 'POST', body: JSON.stringify(userData) }),
  sendLoginOtp: async (data) => {
    let res = await fetchAPI('/auth/send-login-otp', { method: 'POST', body: JSON.stringify(data) });
    if (!res.success && res.message && (res.message.includes('Route not found') || res.message.includes('404'))) {
      res = await fetchAPI('/auth/login', { method: 'POST', body: JSON.stringify({ ...data, action: 'send-otp' }) });
    }
    return res;
  },
  verifyLoginOtp: async (data) => {
    let res = await fetchAPI('/auth/verify-login-otp', { method: 'POST', body: JSON.stringify(data) });
    if (!res.success && res.message && (res.message.includes('Route not found') || res.message.includes('404'))) {
      res = await fetchAPI('/auth/login', { method: 'POST', body: JSON.stringify({ ...data, action: 'verify-otp' }) });
    }
    return res;
  },
  sendRegisterOtp: (data) => fetchAPI('/auth/send-register-otp', { method: 'POST', body: JSON.stringify(data) }),
  registerWithOtp: (data) => fetchAPI('/auth/register-with-otp', { method: 'POST', body: JSON.stringify(data) }),
  applyWallet: (amount) => fetchAPI('/auth/wallet/apply', { method: 'POST', body: JSON.stringify({ amount }) }),
  cancelOrderWithRefund: (orderId, data) => fetchAPI(`/auth/orders/${orderId}/cancel-refund`, { method: 'POST', body: JSON.stringify(data) }),
  getPaymentHistory: () => fetchAPI('/auth/payment-history'),
  sendDeleteOtp: () => fetchAPI('/auth/send-delete-otp', { method: 'POST' }),
  confirmDeleteAccount: (otp) => fetchAPI('/auth/confirm-delete-account', { method: 'POST', body: JSON.stringify({ otp }) }),
  adminRegister: (adminData) => fetchAPI('/auth/admin-register', { method: 'POST', body: JSON.stringify(adminData) }),
  getAdminStatus: () => fetchAPI('/auth/admin-status'),
  forgotPassword: (email) => fetchAPI('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
  verifyOtpLogin: (payload) => fetchAPI('/auth/verify-otp-login', { method: 'POST', body: JSON.stringify(payload) }),
  resetPassword: (payload) => fetchAPI('/auth/reset-password', { method: 'POST', body: JSON.stringify(payload) }),
  getMe: (customToken) => fetchAPI('/auth/me', customToken ? { token: customToken, headers: { Authorization: `Bearer ${customToken}` } } : {}),
  updateProfile: (data) => fetchAPI('/auth/profile', { method: 'PUT', body: JSON.stringify(data) }),
  getUsers: () => fetchAPI('/auth/users'),
  toggleBlockUser: (id) => fetchAPI(`/auth/users/${id}/toggle-block`, { method: 'PUT' }),
  deleteUser: (id) => fetchAPI(`/auth/users/${id}`, { method: 'DELETE' }),
  getCart: () => fetchAPI('/auth/cart'),
  updateCart: (cart) => fetchAPI('/auth/cart', { method: 'PUT', body: JSON.stringify({ cart }) }),
  getWishlist: () => fetchAPI('/auth/wishlist'),
  updateWishlist: (wishlist) => fetchAPI('/auth/wishlist', { method: 'PUT', body: JSON.stringify({ wishlist }) }),
  updateAppliedCoupon: (coupon) => fetchAPI('/auth/coupon', { method: 'PUT', body: JSON.stringify({ coupon }) }),

  // Products
  getProducts: (params = '') => fetchAPI(`/products${params}`),
  getProduct: (id) => fetchAPI(`/products/${id}`),
  createProduct: (data) => fetchAPI('/products', { method: 'POST', body: JSON.stringify(data) }),
  updateProduct: (id, data) => fetchAPI(`/products/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteProduct: (id) => fetchAPI(`/products/${id}`, { method: 'DELETE' }),

  // Categories
  getCategories: () => fetchAPI('/categories'),
  createCategory: (data) => fetchAPI('/categories', { method: 'POST', body: JSON.stringify(data) }),
  updateCategory: (id, data) => fetchAPI(`/categories/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteCategory: (id) => fetchAPI(`/categories/${id}`, { method: 'DELETE' }),

  // Navbar sections
  getNavbarSections: () => fetchAPI('/navbar'),
  createNavbarSection: (data) => fetchAPI('/navbar', { method: 'POST', body: JSON.stringify(data) }),
  updateNavbarSection: (id, data) => fetchAPI(`/navbar/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteNavbarSection: (id) => fetchAPI(`/navbar/${id}`, { method: 'DELETE' }),

  // Orders & Tracking + Razorpay Standard Checkout
  getOrders: () => fetchAPI('/orders'),
  trackOrder: (orderNumber) => fetchAPI(`/orders/track/${orderNumber}`),
  createOrder: (orderData) => fetchAPI('/orders', { method: 'POST', body: JSON.stringify(orderData) }),
  createRazorpayOrder: (data) => fetchAPI('/orders/razorpay/create-order', { method: 'POST', body: JSON.stringify(data) }),
  verifyRazorpayPayment: (data) => fetchAPI('/orders/razorpay/verify-payment', { method: 'POST', body: JSON.stringify(data) }),
  updateOrderTracking: (id, updateInfo) => fetchAPI(`/orders/${id}/tracking`, { method: 'PUT', body: JSON.stringify(updateInfo) }),
  deleteOrder: (id) => fetchAPI(`/orders/${id}`, { method: 'DELETE' }),

  // Admin Stats & Dashboard Overview
  getAdminStats: () => fetchAPI('/admin/stats'),
  getDashboardOverview: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') query.append(k, String(v));
    });
    const qs = query.toString();
    return fetchAPI(`/admin/dashboard-overview${qs ? `?${qs}` : ''}`);
  },
  markAlertRead: (alertKey, category = '') =>
    fetchAPI(`/admin/alerts/${encodeURIComponent(alertKey)}/read`, {
      method: 'PUT',
      body: JSON.stringify({ category })
    }),
  resolveAlert: (alertKey, category = '') =>
    fetchAPI(`/admin/alerts/${encodeURIComponent(alertKey)}/resolve`, {
      method: 'PUT',
      body: JSON.stringify({ category })
    }),
  logDashboardExport: (data) =>
    fetchAPI('/admin/dashboard-export-log', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  getAdminActivityLogs: (params = {}) => {
    const query = new URLSearchParams();
    if (params.actionType && params.actionType !== 'all') query.append('actionType', params.actionType);
    if (params.limit) query.append('limit', String(params.limit));
    const qs = query.toString();
    return fetchAPI(`/admin/activity-logs${qs ? `?${qs}` : ''}`);
  },
  getDeliverySettings: () => fetchAPI('/admin/delivery-settings'),
  updateDeliverySettings: (data) => fetchAPI('/admin/delivery-settings', { method: 'PUT', body: JSON.stringify(data) }),

  // Hero Slider
  getHeroSlides: () => fetchAPI('/hero'),
  updateHeroSlide: (slideNumber, data) => fetchAPI(`/hero/${slideNumber}`, { method: 'PUT', body: JSON.stringify(data) }),

  // About Content
  getAboutContent: () => fetchAPI('/about'),
  updateAboutContent: (data) => fetchAPI('/about', { method: 'PUT', body: JSON.stringify(data) }),

  // Policy Documents (Privacy, Terms, Shipping)
  getPolicies: () => fetchAPI('/policies'),
  updatePolicies: (data) => fetchAPI('/policies', { method: 'PUT', body: JSON.stringify(data) }),

  // Only For You Section (Admin Controlled)
  getOnlyForYou: () => fetchAPI('/only-for-you'),
  createOnlyForYou: (data) => fetchAPI('/only-for-you', { method: 'POST', body: JSON.stringify(data) }),
  updateOnlyForYou: (id, data) => fetchAPI(`/only-for-you/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteOnlyForYou: (id) => fetchAPI(`/only-for-you/${id}`, { method: 'DELETE' }),

  // File / Media Upload (Photos and Videos)
  uploadFile: async (file) => {
    let token = null;
    if (typeof window !== 'undefined') {
      token = getCookie('agrivedam_admin_token') || getCookie('agrivedam_token');
    }
    let formData;
    if (typeof FormData !== 'undefined' && file instanceof FormData) {
      formData = file;
    } else {
      formData = new FormData();
      formData.append('file', file);
    }
    try {
      const res = await fetch(`${API_BASE}/upload`, {
        method: 'POST',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: formData
      });
      return await res.json();
    } catch (err) {
      console.error('File upload error:', err);
      return { success: false, message: err.message || 'Upload failed' };
    }
  },

  // Delivery Settings (Free delivery minimum & standard delivery charge)
  getDeliverySettings: () => fetchAPI('/admin/delivery-settings'),
  updateDeliverySettings: (data) => fetchAPI('/admin/delivery-settings', { method: 'PUT', body: JSON.stringify(data) }),

  // Special Offers & Top Strip
  getOfferSettings: () => fetchAPI('/offers'),
  updateOfferSettings: (data) => fetchAPI('/offers', { method: 'PUT', body: JSON.stringify(data) }),

  // Discount Coupons
  getCoupons: () => fetchAPI('/coupons'),
  getMyCoupons: (email) => fetchAPI(`/coupons/my-coupons${email ? `?email=${encodeURIComponent(email)}` : ''}`),
  applyCoupon: (data) => fetchAPI('/coupons/apply', { method: 'POST', body: JSON.stringify(data) }),
  createCoupon: (data) => fetchAPI('/coupons', { method: 'POST', body: JSON.stringify(data) }),
  updateCoupon: (id, data) => fetchAPI(`/coupons/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteCoupon: (id) => fetchAPI(`/coupons/${id}`, { method: 'DELETE' }),

  // Customer Feedback & Reviews
  getHomeReviews: () => fetchAPI('/feedback/home'),
  getProductReviews: (idOrSlug) => fetchAPI(`/feedback/product/${encodeURIComponent(idOrSlug)}`),
  getFeedback: () => fetchAPI('/feedback'),
  submitFeedback: (data) => fetchAPI('/feedback', { method: 'POST', body: JSON.stringify(data) }),
  createVideoFeedback: (data) => fetchAPI('/feedback/video', { method: 'POST', body: JSON.stringify(data) }),
  updateFeedback: (id, data) => fetchAPI(`/feedback/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteFeedback: (id) => fetchAPI(`/feedback/${id}`, { method: 'DELETE' }),

  // Sales & Accounts Management
  getSalesReport: (params = '') => fetchAPI(`/sales/report${params}`),
  getAccountTransactions: () => fetchAPI('/sales/transactions'),
  createAccountTransaction: (data) => fetchAPI('/sales/transactions', { method: 'POST', body: JSON.stringify(data) }),
  deleteAccountTransaction: (id) => fetchAPI(`/sales/transactions/${id}`, { method: 'DELETE' }),

  // Blog Management
  getBlogs: (all = false) => fetchAPI(`/blogs${all ? '?all=true' : ''}`),
  getBlog: (id) => fetchAPI(`/blogs/${id}`),
  createBlog: (data) => fetchAPI('/blogs', { method: 'POST', body: JSON.stringify(data) }),
  updateBlog: (id, data) => fetchAPI(`/blogs/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteBlog: (id) => fetchAPI(`/blogs/${id}`, { method: 'DELETE' })
};
