import { getCookie, deleteCookie } from './cookieHelper';

export const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export async function fetchAPI(endpoint, options = {}) {
  let token = options.token || null;
  if (!token && typeof window !== 'undefined') {
    if (options.headers && options.headers.Authorization) {
      // Authorization header is already provided explicitly
    } else if (
      window.location.pathname.startsWith('/admin') ||
      endpoint.startsWith('/admin') ||
      endpoint.startsWith('/sales') ||
      endpoint.startsWith('/combo-offers/admin') ||
      (endpoint.startsWith('/subscribers') && options.method !== 'POST') ||
      endpoint.startsWith('/auth/manager-reset-request') ||
      (endpoint.startsWith('/auth/users') && !endpoint.includes('/me')) ||
      (options.method && ['POST', 'PUT', 'DELETE', 'PATCH'].includes(options.method.toUpperCase()) &&
        (endpoint.startsWith('/products') ||
         endpoint.startsWith('/categories') ||
         endpoint.startsWith('/coupons') ||
         (endpoint.startsWith('/combo-offers') && !endpoint.startsWith('/combo-offers/evaluate-cart')) ||
         endpoint.startsWith('/navbar') ||
         endpoint.startsWith('/hero') ||
         endpoint.startsWith('/about') ||
         endpoint.startsWith('/policies') ||
         endpoint.startsWith('/only-for-you') ||
         endpoint.startsWith('/offers') ||
         (endpoint.startsWith('/feedback') && !endpoint.startsWith('/feedback/my') && !(options.method.toUpperCase() === 'POST' && endpoint === '/feedback')) ||
         endpoint.startsWith('/blogs') ||
         (endpoint.startsWith('/documents') && !endpoint.startsWith('/documents/public')) ||
         (endpoint.startsWith('/returns') && (endpoint.includes('/chat/admin') || endpoint.includes('/decision') || endpoint.includes('/pickup') || endpoint.includes('/inspection') || endpoint.includes('/refund') || endpoint.includes('/replacement') || endpoint.includes('/policy') || endpoint.includes('/admin')))))
    ) {
      // In Admin dashboard or admin mutation endpoints, strictly use the admin token
      token = getCookie('agrivedam_admin_token') || (() => {
        try { return localStorage.getItem('agrivedam_admin_token'); } catch (e) { return null; }
      })();
    } else {
      token = getCookie('agrivedam_token') || (() => {
        try { return localStorage.getItem('agrivedam_token'); } catch (e) { return null; }
      })();
      if (
        !token &&
        (endpoint.startsWith('/feedback/product/') ||
         endpoint === '/feedback' ||
         endpoint.startsWith('/feedback/my'))
      ) {
        token = getCookie('agrivedam_admin_token') || (() => {
          try { return localStorage.getItem('agrivedam_admin_token'); } catch (e) { return null; }
        })();
      }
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

    const data = await res.json();

    // Auto-logout admin or customer strictly when our JWT session expires (never on upstream Razorpay gateway 401s)
    const isPaymentGatewayEndpoint =
      endpoint.includes('/razorpay') ||
      endpoint.includes('/create-order') ||
      endpoint.includes('/verify-payment');
    const isGatewayErrorMsg = String(data?.message || '').toLowerCase().includes('razorpay');

    if (res.status === 401 && typeof window !== 'undefined' && !isPaymentGatewayEndpoint && !isGatewayErrorMsg) {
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

    // Secondary check: unauthorized / session revoked / account inactive / access expired in response payload
    if (data && data.success === false && typeof window !== 'undefined') {
      const msg = String(data.message || '').toLowerCase();
      const code = String(data.code || '');
      const isRevokedPayload =
        ['SESSION_REVOKED', 'ACCOUNT_INACTIVE', 'ACCESS_EXPIRED'].includes(code) ||
        msg.includes('token failed') ||
        msg.includes('jwt expired') ||
        msg.includes('session was invalidated');

      if (isRevokedPayload) {
        const isAdminContext = (
          (window.location.pathname.startsWith('/admin') && window.location.pathname !== '/admin/login') &&
          (endpoint.startsWith('/admin') || endpoint.startsWith('/sales') || endpoint.startsWith('/auth'))
        );
        if (isAdminContext) {
          deleteCookie('agrivedam_admin_token');
          try {
            localStorage.removeItem('agrivedam_admin_token');
            localStorage.removeItem('agrivedam_admin_user');
          } catch (e) {}
          window.dispatchEvent(new CustomEvent('agrivedam_admin_session_expired', {
            detail: { message: data.message || 'Your admin session has expired. Please sign in again.' }
          }));
        } else if (!window.location.pathname.startsWith('/admin') && token) {
          deleteCookie('agrivedam_token');
          try {
            localStorage.removeItem('agrivedam_token');
            localStorage.removeItem('agrivedam_user');
          } catch (e) {}
          window.dispatchEvent(new CustomEvent('agrivedam_customer_session_expired', {
            detail: { message: data.message || 'Your session has expired. Please sign in again.' }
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
  sendOtp: (data) => fetchAPI('/auth/send-otp', { method: 'POST', body: JSON.stringify(data) }),
  resendOtp: (data) => fetchAPI('/auth/resend-otp', { method: 'POST', body: JSON.stringify(data) }),
  verifyOtp: (data) => fetchAPI('/auth/verify-otp', { method: 'POST', body: JSON.stringify(data) }),
  completeOtpProfile: (data) => fetchAPI('/auth/complete-profile', { method: 'POST', body: JSON.stringify(data) }),
  logoutSession: () => fetchAPI('/auth/logout', { method: 'POST' }),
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
  requestBootstrapHeadOtp: (data = {}) => fetchAPI('/auth/bootstrap-head-otp', { method: 'POST', body: JSON.stringify(data) }),
  acceptStaffInvitation: (data = {}) => fetchAPI('/auth/accept-invitation', { method: 'POST', body: JSON.stringify(data) }),
  requestManagerReset: (data = {}) => fetchAPI('/auth/manager-reset-request', { method: 'POST', body: JSON.stringify(data) }),
  completeManagerReset: (data = {}) => fetchAPI('/auth/manager-reset-complete', { method: 'POST', body: JSON.stringify(data) }),
  getAdminStatus: () => fetchAPI('/auth/admin-status'),
  forgotPassword: (emailOrPayload) =>
    fetchAPI('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify(
        typeof emailOrPayload === 'object' && emailOrPayload !== null
          ? emailOrPayload
          : { email: emailOrPayload }
      )
    }),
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
  getProduct: (id, params = '') => fetchAPI(`/products/${encodeURIComponent(id)}${params}`),
  checkProductSlug: (slug, excludeId = '') => {
    const qs = new URLSearchParams({ slug: slug || '' });
    if (excludeId) qs.append('excludeId', excludeId);
    return fetchAPI(`/products/check-slug?${qs.toString()}`);
  },
  getProductActivity: (id, limit = 50) => fetchAPI(`/products/${encodeURIComponent(id)}/activity?limit=${limit}`),
  createProduct: (data) => fetchAPI('/products', { method: 'POST', body: JSON.stringify(data) }),
  updateProduct: (id, data) => fetchAPI(`/products/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteProduct: (id) => fetchAPI(`/products/${id}`, { method: 'DELETE' }),

  // Categories
  getCategories: () => fetchAPI('/categories', { cache: 'no-store' }),
  updateAllCategoryCard: (data) => fetchAPI('/categories/all-card', { method: 'PUT', body: JSON.stringify(data) }),
  createCategory: (data) => fetchAPI('/categories', { method: 'POST', body: JSON.stringify(data) }),
  updateCategory: (id, data) => fetchAPI(`/categories/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteCategory: (id) => fetchAPI(`/categories/${id}`, { method: 'DELETE' }),

  // Navbar sections
  getNavbarSections: () => fetchAPI('/navbar'),
  createNavbarSection: (data) => fetchAPI('/navbar', { method: 'POST', body: JSON.stringify(data) }),
  updateNavbarSection: (id, data) => fetchAPI(`/navbar/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteNavbarSection: (id) => fetchAPI(`/navbar/${id}`, { method: 'DELETE' }),

  // Orders & Tracking + Razorpay Standard Checkout
  getOrders: () => fetchAPI('/orders', { cache: 'no-store' }),
  trackOrder: (orderNumber, params = {}) => {
    const q = new URLSearchParams();
    Object.entries(params || {}).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== '') q.append(k, String(v).trim());
    });
    const qs = q.toString();
    return fetchAPI(`/orders/track/${encodeURIComponent(orderNumber)}${qs ? `?${qs}` : ''}`);
  },
  createOrder: (orderData) => fetchAPI('/orders', { method: 'POST', body: JSON.stringify(orderData) }),
  createRazorpayOrder: (data) => fetchAPI('/orders/razorpay/create-order', { method: 'POST', body: JSON.stringify(data) }),
  verifyRazorpayPayment: (data) => fetchAPI('/orders/razorpay/verify-payment', { method: 'POST', body: JSON.stringify(data) }),
  updateOrderTracking: (id, updateInfo) => fetchAPI(`/orders/${id}/tracking`, { method: 'PUT', body: JSON.stringify(updateInfo) }),
  createOrderShipment: (id, data) => fetchAPI(`/orders/${encodeURIComponent(id)}/shipments`, { method: 'POST', body: JSON.stringify(data) }),
  updateOrderShipment: (id, shipmentId, data) => fetchAPI(`/orders/${encodeURIComponent(id)}/shipments/${encodeURIComponent(shipmentId)}`, { method: 'PUT', body: JSON.stringify(data) }),
  hideMyOrder: (id) => fetchAPI(`/orders/my/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  deleteOrder: (id) => fetchAPI(`/orders/${id}`, { method: 'DELETE' }),

  // WhatsApp Order Notifications (MSG91 Admin Alerts)
  getWhatsAppSettings: () => fetchAPI('/whatsapp/settings', { cache: 'no-store' }),
  updateWhatsAppSettings: (data) => fetchAPI('/whatsapp/settings', { method: 'PUT', body: JSON.stringify(data) }),
  getWhatsAppLogs: (params = {}) => {
    const query = new URLSearchParams();
    if (params.status && params.status !== 'all') query.append('status', params.status);
    if (params.orderNumber) query.append('orderNumber', params.orderNumber);
    if (params.limit) query.append('limit', String(params.limit));
    const qs = query.toString();
    return fetchAPI(`/whatsapp/logs${qs ? `?${qs}` : ''}`, { cache: 'no-store' });
  },
  sendTestWhatsApp: () => fetchAPI('/whatsapp/test', { method: 'POST' }),
  resendOrderWhatsApp: (orderId) => fetchAPI(`/whatsapp/resend/${encodeURIComponent(orderId)}`, { method: 'POST' }),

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
    if (params.module && params.module !== 'all') query.append('module', params.module);
    if (params.outcome && params.outcome !== 'all') query.append('outcome', params.outcome);
    if (params.actorId && params.actorId !== 'all') query.append('actorId', params.actorId);
    if (params.startDate) query.append('startDate', params.startDate);
    if (params.endDate) query.append('endDate', params.endDate);
    if (params.search) query.append('search', params.search);
    if (params.limit) query.append('limit', String(params.limit));
    const qs = query.toString();
    return fetchAPI(`/admin/activity-logs${qs ? `?${qs}` : ''}`);
  },
  attemptModifyActivityLog: (id = '0') => fetchAPI(`/admin/activity-logs/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  deleteAdminActivityLog: (id) => fetchAPI(`/admin/activity-logs/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  deleteAllAdminActivityLogs: () => fetchAPI('/admin/activity-logs', { method: 'DELETE' }),

  // Module 01: Admin Hierarchy, Custom Categories, Permission Matrix & Security Governance
  getAccessMatrixSchema: () => fetchAPI('/admin/access/matrix-schema'),
  getSecuritySettings: () => fetchAPI('/admin/access/security-settings'),
  updateSecuritySettings: (data) => fetchAPI('/admin/access/security-settings', { method: 'PUT', body: JSON.stringify(data) }),
  requestHeadCreationOtp: (data) => fetchAPI('/admin/access/heads/request-otp', { method: 'POST', body: JSON.stringify(data) }),
  createHeadAdmin: (data) => fetchAPI('/admin/access/heads', { method: 'POST', body: JSON.stringify(data) }),
  getStaffAccounts: () => fetchAPI('/admin/access/staff', { cache: 'no-store' }),
  previewEffectivePermissions: (data) => fetchAPI('/admin/access/preview-effective', { method: 'POST', body: JSON.stringify(data) }),
  createManagerAccount: (data) => fetchAPI('/admin/access/managers', { method: 'POST', body: JSON.stringify(data) }),
  updateManagerAccess: (id, data) => fetchAPI(`/admin/access/managers/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(data) }),
  updateStaffStatus: (id, data) => fetchAPI(`/admin/access/staff/${encodeURIComponent(id)}/status`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteStaffAccount: (id, reason = '') => fetchAPI(`/admin/access/staff/${encodeURIComponent(id)}`, { method: 'DELETE', body: JSON.stringify({ reason }) }),
  approveManagerPasswordReset: (id, data = {}) => fetchAPI(`/admin/access/managers/${encodeURIComponent(id)}/approve-reset`, { method: 'POST', body: JSON.stringify(data) }),
  getRoleCategories: (includeArchived = false) => fetchAPI(`/admin/access/categories${includeArchived ? '?includeArchived=true' : ''}`),
  createRoleCategory: (data) => fetchAPI('/admin/access/categories', { method: 'POST', body: JSON.stringify(data) }),
  updateRoleCategory: (id, data) => fetchAPI(`/admin/access/categories/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(data) }),
  getHeadNotifications: (limit = 80) => fetchAPI(`/admin/access/notifications?limit=${limit}`),
  markHeadNotificationRead: (id) => fetchAPI(`/admin/access/notifications/${encodeURIComponent(id)}/read`, { method: 'PUT' }),
  markAllHeadNotificationsRead: () => fetchAPI('/admin/access/notifications/read-all', { method: 'PUT' }),
  deleteHeadNotification: (id) => fetchAPI(`/admin/access/notifications/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  deleteAllHeadNotifications: () => fetchAPI('/admin/access/notifications', { method: 'DELETE' }),
  setupMfa: () => fetchAPI('/admin/access/mfa/setup', { method: 'POST' }),
  enableMfa: (totpCode) => fetchAPI('/admin/access/mfa/enable', { method: 'POST', body: JSON.stringify({ totpCode }) }),
  disableMfa: () => fetchAPI('/admin/access/mfa/disable', { method: 'POST' }),
  getDeliverySettings: () => fetchAPI('/admin/delivery-settings'),
  updateDeliverySettings: (data) => fetchAPI('/admin/delivery-settings', { method: 'PUT', body: JSON.stringify(data) }),

  // Hero Slider
  getHeroSlides: () => fetchAPI('/hero'),
  updateHeroSlide: (slideNumber, data) => fetchAPI(`/hero/${slideNumber}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteHeroSlide: (slideNumber) => fetchAPI(`/hero/${slideNumber}`, { method: 'DELETE' }),

  // About Content
  getAboutContent: (mode = '') => fetchAPI(`/about${mode ? `?mode=${encodeURIComponent(mode)}` : ''}`),
  updateAboutContent: (data) => fetchAPI('/about', { method: 'PUT', body: JSON.stringify(data) }),
  updateCorporateInfoPdf: (corporateInfoPdf) =>
    fetchAPI('/about/corporate-pdf', { method: 'PUT', body: JSON.stringify({ corporateInfoPdf }) }),

  // Policy Documents (Privacy, Terms, Shipping)
  getPolicies: () => fetchAPI('/policies'),
  updatePolicies: (data) => fetchAPI('/policies', { method: 'PUT', body: JSON.stringify(data) }),

  // Only For You Section (Admin Controlled)
  getOnlyForYou: () => fetchAPI('/only-for-you'),
  createOnlyForYou: (data) => fetchAPI('/only-for-you', { method: 'POST', body: JSON.stringify(data) }),
  updateOnlyForYou: (id, data) => fetchAPI(`/only-for-you/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteOnlyForYou: (id) => fetchAPI(`/only-for-you/${id}`, { method: 'DELETE' }),

  // File / Media Upload (Photos and Videos)
  uploadFile: async (file, extraFields = {}) => {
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
      if (extraFields && typeof extraFields === 'object') {
        Object.entries(extraFields).forEach(([k, v]) => {
          if (v !== undefined && v !== null) formData.append(k, v);
        });
      }
    }
    try {
      const res = await fetch(`${API_BASE}/upload`, {
        method: 'POST',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: formData
      });
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = await res.json();
        if (!res.ok && data && !data.message) {
          return { success: false, message: `Upload failed (HTTP ${res.status})` };
        }
        return data;
      }
      if (res.status === 413) {
        return {
          success: false,
          message: 'File is too large for the server upload limit (HTTP 413). Please try a smaller or compressed image.'
        };
      }
      if (res.status === 401) {
        return {
          success: false,
          message: 'Admin session expired. Please log in again before uploading.'
        };
      }
      return {
        success: false,
        message: `Upload failed (HTTP ${res.status}). Please retry.`
      };
    } catch (err) {
      console.error('File upload error:', err);
      return { success: false, message: err.message || 'Upload failed' };
    }
  },

  // Delivery Settings (Free delivery minimum & standard delivery charge)
  getDeliverySettings: () => fetchAPI('/admin/delivery-settings'),
  updateDeliverySettings: (data) => fetchAPI('/admin/delivery-settings', { method: 'PUT', body: JSON.stringify(data) }),

  // Special Offers & Top Strip
  getOfferSettings: () => fetchAPI('/offers', { cache: 'no-store' }),
  updateOfferSettings: (data) => fetchAPI('/offers', { method: 'PUT', body: JSON.stringify(data) }),

  // Discount Coupons
  getCoupons: () => fetchAPI('/coupons'),
  getMyCoupons: (email) => fetchAPI(`/coupons/my-coupons${email ? `?email=${encodeURIComponent(email)}` : ''}`, { cache: 'no-store' }),
  applyCoupon: (data) => fetchAPI('/coupons/apply', { method: 'POST', body: JSON.stringify(data) }),
  createCoupon: (data) => fetchAPI('/coupons', { method: 'POST', body: JSON.stringify(data) }),
  updateCoupon: (id, data) => fetchAPI(`/coupons/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteCoupon: (id) => fetchAPI(`/coupons/${id}`, { method: 'DELETE' }),

  // Discounts & Vedic Combo Offers
  getPublicComboOffers: () => fetchAPI('/combo-offers'),
  getAdminComboOffers: () => fetchAPI('/combo-offers/admin'),
  createComboOffer: (data) => fetchAPI('/combo-offers', { method: 'POST', body: JSON.stringify(data) }),
  updateComboOffer: (id, data) => fetchAPI(`/combo-offers/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteComboOffer: (id) => fetchAPI(`/combo-offers/${id}`, { method: 'DELETE' }),
  evaluateCartComboOffers: (items = []) => fetchAPI('/combo-offers/evaluate-cart', { method: 'POST', body: JSON.stringify({ items }) }),

  // Customer Feedback & Reviews
  getHomeReviews: () => fetchAPI('/feedback/home'),
  getProductReviews: (idOrSlug) => fetchAPI(`/feedback/product/${encodeURIComponent(idOrSlug)}`),
  getFeedback: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params || {}).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'all') query.append(k, String(v));
    });
    const qs = query.toString();
    return fetchAPI(`/feedback${qs ? `?${qs}` : ''}`);
  },
  submitFeedback: (data) => fetchAPI('/feedback', { method: 'POST', body: JSON.stringify(data) }),
  createVideoFeedback: (data) => fetchAPI('/feedback/video', { method: 'POST', body: JSON.stringify(data) }),
  updateFeedback: (id, data) => fetchAPI(`/feedback/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteFeedback: (id, target = 'all') => fetchAPI(`/feedback/${id}?target=${encodeURIComponent(target)}`, { method: 'DELETE' }),
  deleteMyFeedback: (id, target = 'all') => fetchAPI(`/feedback/my/${id}?target=${encodeURIComponent(target)}`, { method: 'DELETE' }),

  // Sales & Accounts Management
  getSalesReport: (params = '') => fetchAPI(`/sales/report${params}`),
  getSalesExportData: (params = '') => fetchAPI(`/sales/export${params}`),
  logSalesExport: (data) => fetchAPI('/sales/export-log', { method: 'POST', body: JSON.stringify(data) }),
  getAccountTransactions: () => fetchAPI('/sales/transactions'),
  createAccountTransaction: (data) => fetchAPI('/sales/transactions', { method: 'POST', body: JSON.stringify(data) }),
  deleteAccountTransaction: (id) => fetchAPI(`/sales/transactions/${id}`, { method: 'DELETE' }),

  // Blog Management & Homepage Blog Config
  getBlogLayout: (draft = false) => fetchAPI(`/blogs/layout${draft ? '?mode=draft' : ''}`, { cache: 'no-store' }),
  saveBlogLayoutDraft: (layout) => fetchAPI('/blogs/layout/draft', { method: 'PUT', body: JSON.stringify({ layout }) }),
  publishBlogLayout: (layout = null) => fetchAPI('/blogs/layout/publish', { method: 'POST', body: JSON.stringify(layout ? { layout } : {}) }),
  resetBlogLayoutDraft: () => fetchAPI('/blogs/layout/reset', { method: 'POST' }),
  getBlogPageConfig: () => fetchAPI('/blogs/page-config', { cache: 'no-store' }),
  updateBlogPageConfig: (data) => fetchAPI('/blogs/page-config', { method: 'PUT', body: JSON.stringify(data) }),
  getBlogHomepageConfig: () => fetchAPI('/blogs/homepage-config'),
  updateBlogHomepageConfig: (data) => fetchAPI('/blogs/homepage-config', { method: 'PUT', body: JSON.stringify(data) }),
  getBlogs: (all = false) => fetchAPI(`/blogs${all ? '?all=true' : ''}`),
  getBlog: (id) => fetchAPI(`/blogs/${encodeURIComponent(id)}`),
  createBlog: (data) => fetchAPI('/blogs', { method: 'POST', body: JSON.stringify(data) }),
  updateBlog: (id, data) => fetchAPI(`/blogs/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  reorderBlogs: (orderedIds) => fetchAPI('/blogs/reorder', { method: 'PUT', body: JSON.stringify({ orderedIds }) }),
  deleteBlog: (id) => fetchAPI(`/blogs/${id}`, { method: 'DELETE' }),

  // Module 04: Returns & Refund Management
  getReturnPolicy: () => fetchAPI('/returns/policy'),
  updateReturnPolicy: (data) => fetchAPI('/returns/policy', { method: 'PUT', body: JSON.stringify(data) }),
  getMyReturns: () => fetchAPI('/returns/my', { cache: 'no-store' }),
  submitReturnRequest: (data) => fetchAPI('/returns', { method: 'POST', body: JSON.stringify(data) }),
  addReturnEvidence: (id, data) => fetchAPI(`/returns/${encodeURIComponent(id)}/evidence`, { method: 'POST', body: JSON.stringify(data) }),
  getReturnById: (id) => fetchAPI(`/returns/${encodeURIComponent(id)}`, { cache: 'no-store' }),
  getAdminReturnsDashboard: (params = {}) => {
    const q = new URLSearchParams();
    Object.entries(params || {}).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') q.append(k, String(v));
    });
    const qs = q.toString();
    return fetchAPI(`/returns/admin${qs ? `?${qs}` : ''}`, { cache: 'no-store' });
  },
  createAdminReturnCase: (data) => fetchAPI('/returns/admin/create', { method: 'POST', body: JSON.stringify(data) }),
  decideReturn: (id, data) => fetchAPI(`/returns/${encodeURIComponent(id)}/decision`, { method: 'PUT', body: JSON.stringify(data) }),
  updateReturnPickup: (id, data) => fetchAPI(`/returns/${encodeURIComponent(id)}/pickup`, { method: 'PUT', body: JSON.stringify(data) }),
  inspectReturn: (id, data) => fetchAPI(`/returns/${encodeURIComponent(id)}/inspection`, { method: 'PUT', body: JSON.stringify(data) }),
  processReturnRefund: (id, data) => fetchAPI(`/returns/${encodeURIComponent(id)}/refund`, { method: 'POST', body: JSON.stringify(data) }),
  createReturnReplacement: (id) => fetchAPI(`/returns/${encodeURIComponent(id)}/replacement`, { method: 'POST' }),
  deleteReturnRequest: (id) => fetchAPI(`/returns/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  getMyRefundChats: () => fetchAPI('/returns/chat/my', { cache: 'no-store' }),
  sendMyRefundChatMessage: (orderId, data) => fetchAPI(`/returns/chat/${encodeURIComponent(orderId)}/message`, { method: 'POST', body: JSON.stringify(data) }),
  getAdminRefundChats: () => fetchAPI('/returns/chat/admin', { cache: 'no-store' }),
  sendAdminRefundChatMessage: (orderId, data) => fetchAPI(`/returns/chat/admin/${encodeURIComponent(orderId)}/message`, { method: 'POST', body: JSON.stringify(data) }),
  decideAdminRefundChat: (orderId, data) => fetchAPI(`/returns/chat/admin/${encodeURIComponent(orderId)}/decision`, { method: 'POST', body: JSON.stringify(data) }),

  // Module 05: Company Documents (Chunked PDF uploads & Public/Private Governance)
  getPublicCompanyDocuments: (params = {}) => {
    const q = new URLSearchParams();
    Object.entries(params || {}).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'all') q.append(k, String(v));
    });
    const qs = q.toString();
    return fetchAPI(`/documents/public${qs ? `?${qs}` : ''}`);
  },
  getAdminCompanyDocuments: (params = {}) => {
    const q = new URLSearchParams();
    Object.entries(params || {}).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'all') q.append(k, String(v));
    });
    const qs = q.toString();
    return fetchAPI(`/documents${qs ? `?${qs}` : ''}`);
  },
  updateCompanyDocument: (id, data) => fetchAPI(`/documents/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(data) }),
  reorderCompanyDocuments: (orderedIds) => fetchAPI('/documents/reorder', { method: 'PUT', body: JSON.stringify({ orderedIds }) }),
  deleteCompanyDocument: (id) => fetchAPI(`/documents/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  uploadCompanyDocumentChunked: async (file, metadata = {}, onProgress = null) => {
    let token = null;
    if (typeof window !== 'undefined') {
      token = getCookie('agrivedam_admin_token') || getCookie('agrivedam_token');
    }
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const initRes = await fetch(`${API_BASE}/documents/upload-init`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({ fileName: file.name, fileSize: file.size, mimeType: file.type || 'application/pdf' }),
    }).then((r) => r.json());
    if (!initRes.success || !initRes.uploadId) {
      return initRes;
    }

    const chunkSize = 2 * 1024 * 1024; // 2 MB per chunk
    const totalChunks = Math.max(1, Math.ceil(file.size / chunkSize));
    for (let i = 0; i < totalChunks; i++) {
      const start = i * chunkSize;
      const slice = file.slice(start, Math.min(file.size, start + chunkSize));
      const fd = new FormData();
      fd.append('uploadId', initRes.uploadId);
      fd.append('chunkIndex', String(i));
      fd.append('chunk', slice, file.name);
      const chunkRes = await fetch(`${API_BASE}/documents/upload-chunk`, {
        method: 'POST',
        headers,
        body: fd,
      }).then((r) => r.json());
      if (!chunkRes.success) {
        return chunkRes;
      }
      if (typeof onProgress === 'function') {
        onProgress(Math.round(((i + 1) / totalChunks) * 95));
      }
    }

    const completeRes = await fetch(`${API_BASE}/documents/upload-complete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({
        uploadId: initRes.uploadId,
        totalChunks,
        ...metadata,
      }),
    }).then((r) => r.json());
    if (typeof onProgress === 'function' && completeRes.success) {
      onProgress(100);
    }
    return completeRes;
  },
  subscribeNewsletter: (email) => fetchAPI('/subscribers', { method: 'POST', body: JSON.stringify({ email, source: 'footer_newsletter' }) }),
  getSubscribers: () => fetchAPI('/subscribers', { cache: 'no-store' }),
  deleteSubscriber: (id) => fetchAPI(`/subscribers/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};
