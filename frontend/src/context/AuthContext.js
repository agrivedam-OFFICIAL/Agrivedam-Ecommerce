"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../lib/api';
import { getCookie, setCookie, deleteCookie, clearAllAuthCookies } from '../lib/cookieHelper';

const AuthContext = createContext();

const ADMIN_ROLES = ['admin', 'head', 'manager'];
const HEAD_ROLES = ['admin', 'head'];
const isAdminRole = (role) => ADMIN_ROLES.includes(String(role || '').toLowerCase());
const isHeadRole = (role) => HEAD_ROLES.includes(String(role || '').toLowerCase());

const MODULE_ALIAS_MAP = {
  overview: 'dashboard',
  dashboard: 'dashboard',
  sales: 'sales',
  accounts: 'sales',
  accounting: 'sales',
  products: 'products',
  inventory: 'products',
  feedback: 'products',
  categories: 'products',
  orders: 'orders',
  shipping: 'orders',
  returns: 'returns',
  customers: 'customers',
  users: 'customers',
  media_farms: 'media_farms',
  hero: 'media_farms',
  about: 'media_farms',
  'only-for-you': 'media_farms',
  farms: 'media_farms',
  media: 'media_farms',
  content: 'content',
  blogs: 'content',
  documents: 'content',
  policies: 'content',
  coupons: 'content',
  offers: 'content',
  delivery: 'content',
  navbar: 'content',
  settings: 'settings',
  audit: 'settings',
  'activity-logs': 'settings',
};

function normalizeModuleKey(key) {
  const k = String(key || '').trim().toLowerCase();
  return MODULE_ALIAS_MAP[k] || k;
}

function isTokenExpired(token) {
  if (!token || typeof token !== 'string') return true;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return false;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    const parsed = JSON.parse(jsonPayload);
    if (!parsed || !parsed.exp) return false;
    return (parsed.exp * 1000) <= Date.now();
  } catch (e) {
    return false;
  }
}

export function AuthProvider({ children }) {
  // Customer User (Strictly for Main Website Store)
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);

  // Admin User (Strictly for Admin Dashboard)
  const [adminUser, setAdminUser] = useState(null);
  const [adminToken, setAdminToken] = useState(null);

  const [loading, setLoading] = useState(true);
  const [adminExists, setAdminExists] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMessage, setAuthModalMessage] = useState('');

  const checkAdminStatus = async () => {
    try {
      setCheckingAdmin(true);
      const res = await api.getAdminStatus();
      if (res && res.success) {
        const exists = Boolean(res.adminExists);
        setAdminExists(exists);
        if (!exists) {
          // If no admin exists in MongoDB, purge admin cookie and session
          deleteCookie('agrivedam_admin_token');
          setAdminToken(null);
          setAdminUser(null);
        }
      }
    } catch (e) {
      console.error('Error checking admin status:', e);
    } finally {
      setCheckingAdmin(false);
    }
  };

  useEffect(() => {
    // 1. Immediately restore existing session from localStorage/cookies to prevent logout on page refresh
    try {
      const savedUserStr = localStorage.getItem('agrivedam_user');
      const savedToken = localStorage.getItem('agrivedam_token') || getCookie('agrivedam_token');
      if (savedUserStr && savedToken) {
        const parsed = JSON.parse(savedUserStr);
        if (parsed && !isAdminRole(parsed.role)) {
          setUser(parsed);
          setToken(savedToken);
        }
      }

      const savedAdminStr = localStorage.getItem('agrivedam_admin_user');
      const savedAdminTok = localStorage.getItem('agrivedam_admin_token') || getCookie('agrivedam_admin_token');
      if (savedAdminStr && savedAdminTok) {
        const parsedAdmin = JSON.parse(savedAdminStr);
        if (parsedAdmin && isAdminRole(parsedAdmin.role)) {
          setAdminUser(parsedAdmin);
          setAdminToken(savedAdminTok);
        }
      }
    } catch (e) {}

    // 2. Validate session against MongoDB Database in the background
    const safetyTimer = setTimeout(() => {
      setCheckingAdmin(false);
      setLoading(false);
    }, 2000);

    async function initAuth() {
      try {
        const adminTok = getCookie('agrivedam_admin_token') || (typeof window !== 'undefined' ? localStorage.getItem('agrivedam_admin_token') : null);
        const userTok = getCookie('agrivedam_token') || (typeof window !== 'undefined' ? localStorage.getItem('agrivedam_token') : null);

        // Check if admin exists in DB
        const statusRes = await api.getAdminStatus();
        const exists = Boolean(statusRes && statusRes.success && statusRes.adminExists);
        setAdminExists(exists);

        if (!exists) {
          deleteCookie('agrivedam_admin_token');
          try {
            localStorage.removeItem('agrivedam_admin_token');
            localStorage.removeItem('agrivedam_admin_user');
          } catch (e) {}
          setAdminToken(null);
          setAdminUser(null);
        } else if (adminTok) {
          // Check client-side JWT expiration (24h token validity)
          const isExpired = isTokenExpired(adminTok);
          if (isExpired) {
            deleteCookie('agrivedam_admin_token');
            try {
              localStorage.removeItem('agrivedam_admin_token');
              localStorage.removeItem('agrivedam_admin_user');
            } catch (e) {}
            setAdminToken(null);
            setAdminUser(null);
          } else {
            // Token is still active within its 24-hour lifetime.
            // Verify and refresh Admin profile in MongoDB in background
            try {
              const meRes = await api.getMe(adminTok);
              if (meRes && meRes.success && meRes.user && isAdminRole(meRes.user.role)) {
                setAdminToken(adminTok);
                setAdminUser(meRes.user);
                try {
                  localStorage.setItem('agrivedam_admin_token', adminTok);
                  localStorage.setItem('agrivedam_admin_user', JSON.stringify(meRes.user));
                } catch (e) {}
              } else if (meRes && meRes.message && (meRes.message.includes('token failed') || meRes.message.includes('jwt expired'))) {
                deleteCookie('agrivedam_admin_token');
                try {
                  localStorage.removeItem('agrivedam_admin_token');
                  localStorage.removeItem('agrivedam_admin_user');
                } catch (e) {}
                setAdminToken(null);
                setAdminUser(null);
              }
            } catch (e) {
              // On transient network or server errors, keep admin session intact - do NOT log out!
              console.warn('Transient error refreshing admin session in initAuth:', e);
            }
          }
        }

        if (userTok) {
          if (isTokenExpired(userTok)) {
            deleteCookie('agrivedam_token');
            try {
              localStorage.removeItem('agrivedam_token');
              localStorage.removeItem('agrivedam_user');
            } catch (e) {}
            setToken(null);
            setUser(null);
          } else {
            // Validate Customer User in MongoDB with explicit user token
            try {
              const meRes = await api.getMe(userTok);
              if (meRes && meRes.success && meRes.user && !isAdminRole(meRes.user.role)) {
                if (meRes.user.isBlocked) {
                  deleteCookie('agrivedam_token');
                  try {
                    localStorage.removeItem('agrivedam_token');
                    localStorage.removeItem('agrivedam_user');
                  } catch (e) {}
                  setToken(null);
                  setUser(null);
                  setAuthModalMessage('Your account is temporary blocked');
                  setAuthModalOpen(true);
                } else {
                  setToken(userTok);
                  setUser(meRes.user);
                  try {
                    localStorage.setItem('agrivedam_token', userTok);
                    localStorage.setItem('agrivedam_user', JSON.stringify(meRes.user));
                  } catch (e) {}
                }
              } else if (
                meRes &&
                (meRes.message === 'User not found' ||
                 meRes.status === 401 ||
                 (meRes.message && (
                   meRes.message.toLowerCase().includes('token failed') ||
                   meRes.message.toLowerCase().includes('jwt expired') ||
                   meRes.message.toLowerCase().includes('not authorized')
                 )))
              ) {
                deleteCookie('agrivedam_token');
                try {
                  localStorage.removeItem('agrivedam_token');
                  localStorage.removeItem('agrivedam_user');
                } catch (e) {}
                setToken(null);
                setUser(null);
                setAuthModalMessage('');
              }
            } catch (e) {
              // Network failure or temporary delay - DO NOT log out customer
              console.warn('Session verification delayed, keeping cached login session');
            }
          }
        }
      } catch (err) {
        console.error('Auth initialization error:', err);
      } finally {
        clearTimeout(safetyTimer);
        setCheckingAdmin(false);
        setLoading(false);
      }
    }

    initAuth();

    return () => clearTimeout(safetyTimer);
  }, []);

  // Proactive block check for active customer sessions (logs out instantly if blocked by admin)
  useEffect(() => {
    if (!token || !user) return;

    const interval = setInterval(async () => {
      try {
        const meRes = await api.getMe(token);
        
        // 1. Account is explicitly BLOCKED by admin
        if (meRes && (meRes.isBlocked || meRes.user?.isBlocked || (meRes.message && String(meRes.message).toLowerCase().includes('blocked')))) {
          deleteCookie('agrivedam_token');
          try {
            localStorage.removeItem('agrivedam_token');
            localStorage.removeItem('agrivedam_user');
          } catch (e) {}
          setToken(null);
          setUser(null);
          setAuthModalMessage('Your account is temporary blocked');
          setAuthModalOpen(true);
          return;
        }

        // 2. Account was explicitly DELETED from database
        if (meRes && meRes.message === 'User not found') {
          deleteCookie('agrivedam_token');
          try {
            localStorage.removeItem('agrivedam_token');
            localStorage.removeItem('agrivedam_user');
          } catch (e) {}
          setToken(null);
          setUser(null);
          setAuthModalMessage('');
          setAuthModalOpen(false);
          return;
        }
      } catch (err) {
        if (err?.message?.toLowerCase().includes('blocked') || (err?.status === 403 && err?.isBlocked)) {
          deleteCookie('agrivedam_token');
          try {
            localStorage.removeItem('agrivedam_token');
            localStorage.removeItem('agrivedam_user');
          } catch (e) {}
          setToken(null);
          setUser(null);
          setAuthModalMessage('Your account is temporary blocked');
          setAuthModalOpen(true);
        }
        // If transient network issue, keep user logged in - do not log out
      }
    }, 15000);

    return () => clearInterval(interval);
  }, [token, user]);

  // Proactively auto-logout Admin when session expires (401 from any admin API)
  useEffect(() => {
    const handleAdminSessionExpired = () => {
      adminLogout();
    };
    const handleCustomerSessionExpired = (e) => {
      deleteCookie('agrivedam_token');
      try {
        localStorage.removeItem('agrivedam_token');
        localStorage.removeItem('agrivedam_user');
      } catch (err) {}
      setToken(null);
      setUser(null);
      setAuthModalMessage(e?.detail?.message || 'Your session has expired. Please sign in again.');
      setAuthModalOpen(true);
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('agrivedam_admin_session_expired', handleAdminSessionExpired);
      window.addEventListener('agrivedam_customer_session_expired', handleCustomerSessionExpired);
      return () => {
        window.removeEventListener('agrivedam_admin_session_expired', handleAdminSessionExpired);
        window.removeEventListener('agrivedam_customer_session_expired', handleCustomerSessionExpired);
      };
    }
  }, []);

  // Customer Login (Website Store - Strictly for regular customers)
  const login = async (email, password) => {
    const res = await api.login({ email, password });
    if (res && res.success && res.token) {
      const userData = res.user?._doc || res.user;
      if (isAdminRole(userData?.role)) {
        return {
          success: false,
          message: 'Invalid email or password. Please check your credentials and try again.'
        };
      }

      setCookie('agrivedam_token', res.token);
      try {
        localStorage.setItem('agrivedam_token', res.token);
        localStorage.setItem('agrivedam_user', JSON.stringify(userData));
      } catch (e) {}
      setToken(res.token);
      setUser(userData);
      setAuthModalOpen(false);
      return { success: true, user: userData };
    }
    return { success: false, message: res?.message || 'Invalid email or password' };
  };

  // Customer Register (Website Store)
  const register = async (userData) => {
    const res = await api.register(userData);
    if (res && res.success && res.token) {
      const userObj = res.user?._doc || res.user;
      setCookie('agrivedam_token', res.token);
      try {
        localStorage.setItem('agrivedam_token', res.token);
        localStorage.setItem('agrivedam_user', JSON.stringify(userObj));
      } catch (e) {}
      setToken(res.token);
      setUser(userObj);
      setAuthModalOpen(false);
      return { success: true, user: userObj };
    }
    return { success: false, message: res?.message || 'Registration failed' };
  };

  // Admin Dashboard Login (Strictly for Admin at /admin)
  const adminLogin = async (email, password, totpCode = '') => {
    const res = await api.adminLogin({ email, password, ...(totpCode ? { totpCode } : {}) });
    if (res && res.success && res.token) {
      const adminData = res.user?._doc || res.user;
      if (!isAdminRole(adminData?.role)) {
        return { success: false, message: 'Access Denied: This account does not possess Admin privileges.' };
      }
      setCookie('agrivedam_admin_token', res.token);
      try {
        localStorage.setItem('agrivedam_admin_token', res.token);
        localStorage.setItem('agrivedam_admin_user', JSON.stringify(adminData));
      } catch (e) {}
      setAdminToken(res.token);
      setAdminUser(adminData);
      return { success: true, user: adminData };
    }
    return {
      success: false,
      requiresMfa: Boolean(res?.requiresMfa),
      message: res?.message || 'Invalid admin credentials',
    };
  };

  // Admin Dashboard Register (First-time setup in MongoDB)
  const adminRegister = async (adminData) => {
    const res = await api.adminRegister(adminData);
    if (res && res.success && res.token) {
      setCookie('agrivedam_admin_token', res.token);
      try {
        localStorage.setItem('agrivedam_admin_token', res.token);
        localStorage.setItem('agrivedam_admin_user', JSON.stringify(res.user));
      } catch (e) {}
      setAdminToken(res.token);
      setAdminUser(res.user);
      setAdminExists(true);
      return { success: true, user: res.user };
    }
    return { success: false, message: res?.message || 'Admin Dashboard registration failed' };
  };

  const forgotPassword = async (emailOrPayload) => {
    return await api.forgotPassword(emailOrPayload);
  };

  const verifyOtpLogin = async ({ email, otp }) => {
    const res = await api.verifyOtpLogin({ email, otp });
    if (res && res.success && res.token && res.user) {
      const userData = res.user?._doc || res.user;
      if (isAdminRole(userData?.role)) {
        setCookie('agrivedam_admin_token', res.token);
        try {
          localStorage.setItem('agrivedam_admin_token', res.token);
          localStorage.setItem('agrivedam_admin_user', JSON.stringify(userData));
        } catch (e) {}
        setAdminToken(res.token);
        setAdminUser(userData);
      } else {
        setCookie('agrivedam_token', res.token);
        try {
          localStorage.setItem('agrivedam_token', res.token);
          localStorage.setItem('agrivedam_user', JSON.stringify(userData));
        } catch (e) {}
        setToken(res.token);
        setUser(userData);
      }
      return { success: true, user: userData, token: res.token, message: res.message };
    }
    return { success: false, message: res?.message || 'OTP verification failed' };
  };

  const resetPassword = async (payload) => {
    return await api.resetPassword(payload);
  };

  // Customer Logout (Website Store)
  const logout = () => {
    api.logoutSession().catch(() => {});
    deleteCookie('agrivedam_token');
    try {
      localStorage.removeItem('agrivedam_token');
      localStorage.removeItem('agrivedam_user');
    } catch (e) {}
    setToken(null);
    setUser(null);
    setAuthModalMessage('');
    setAuthModalOpen(false);
  };

  // Admin Logout (Admin Dashboard)
  const adminLogout = () => {
    deleteCookie('agrivedam_admin_token');
    try {
      localStorage.removeItem('agrivedam_admin_token');
      localStorage.removeItem('agrivedam_admin_user');
    } catch (e) {}
    setAdminToken(null);
    setAdminUser(null);
  };

  const openAuthModal = (reason = '') => {
    setAuthModalMessage(reason);
    setAuthModalOpen(true);
  };

  const requireAuth = (callback, reason = 'Please login first to continue!') => {
    if (!user) {
      setAuthModalMessage(reason);
      setAuthModalOpen(true);
      return false;
    }
    if (callback) callback();
    return true;
  };

  // Theme State ('light' | 'dark' | 'system')
  const [theme, setTheme] = useState('light');

  // Initialize and apply theme
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem('agrivedam_theme') || (user?.themePreference || 'light');
      applyTheme(savedTheme);
    } catch (e) {}
  }, [user]);

  const applyTheme = (newTheme) => {
    setTheme(newTheme);
    try {
      localStorage.setItem('agrivedam_theme', newTheme);
      // Strictly isolate dark theme to Customer Store only: NEVER apply to Admin side
      if (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')) {
        document.documentElement.classList.remove('dark');
        return;
      }
      const isDark = newTheme === 'dark' || (newTheme === 'system' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
      if (isDark) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    } catch (e) {}
  };

  const toggleTheme = async (selectedTheme) => {
    const nextTheme = selectedTheme || (theme === 'dark' ? 'light' : 'dark');
    applyTheme(nextTheme);
    if (user && user._id) {
      try {
        await api.updateProfile({ themePreference: nextTheme });
      } catch (e) {}
    }
  };

  // Unified Passwordless Mobile OTP Flow (2Factor.in AUTOGEN/VERIFY)
  const persistCustomerSession = (sessionToken, rawUser) => {
    const userData = rawUser?._doc || rawUser;
    setCookie('agrivedam_token', sessionToken);
    try {
      localStorage.setItem('agrivedam_token', sessionToken);
      localStorage.setItem('agrivedam_user', JSON.stringify(userData));
    } catch (e) {}
    setToken(sessionToken);
    setUser(userData);
    return userData;
  };

  const sendOtp = async (phone) => {
    return await api.sendOtp({ phone });
  };

  const resendOtp = async (phone) => {
    return await api.resendOtp({ phone });
  };

  const verifyOtp = async (phone, otp) => {
    const res = await api.verifyOtp({ phone, otp });
    if (res && res.success && !res.requiresProfile && res.token && res.user) {
      const userData = persistCustomerSession(res.token, res.user);
      return { ...res, user: userData };
    }
    return res || { success: false, message: 'OTP verification failed.' };
  };

  const completeOtpProfile = async ({ registrationToken, fullName, email }) => {
    const res = await api.completeOtpProfile({ registrationToken, fullName, email });
    if (res && res.success && res.token && res.user) {
      const userData = persistCustomerSession(res.token, res.user);
      return { ...res, user: userData };
    }
    return res || { success: false, message: 'Could not create account.' };
  };

  // OTP Login & Registration Methods (Legacy Email OTP & SMS OTP)
  const sendLoginOtp = async ({ identifier, type = 'email' }) => {
    return await api.sendLoginOtp({ identifier, type });
  };

  const verifyLoginOtp = async ({ identifier, otp, type = 'email' }) => {
    const res = await api.verifyLoginOtp({ identifier, otp, type });
    if (res && res.success && res.token && res.user) {
      const userData = res.user?._doc || res.user;
      setCookie('agrivedam_token', res.token);
      try {
        localStorage.setItem('agrivedam_token', res.token);
        localStorage.setItem('agrivedam_user', JSON.stringify(userData));
      } catch (e) {}
      setToken(res.token);
      setUser(userData);
      setAuthModalOpen(false);
      return { success: true, user: userData, token: res.token, message: res.message };
    }
    return { success: false, message: res?.message || 'OTP verification failed' };
  };

  const sendRegisterOtp = async (payload) => {
    return await api.sendRegisterOtp(payload);
  };

  const registerWithOtp = async (userData) => {
    const res = await api.registerWithOtp(userData);
    if (res && res.success && res.token && res.user) {
      const userObj = res.user?._doc || res.user;
      setCookie('agrivedam_token', res.token);
      try {
        localStorage.setItem('agrivedam_token', res.token);
        localStorage.setItem('agrivedam_user', JSON.stringify(userObj));
      } catch (e) {}
      setToken(res.token);
      setUser(userObj);
      setAuthModalOpen(false);
      return { success: true, user: userObj, message: res.message };
    }
    return { success: false, message: res?.message || 'Registration failed' };
  };

  // Customer Cancel Order & Refund Request
  const cancelOrderWithRefund = async (orderId, { reason, refundMethod }) => {
    const res = await api.cancelOrderWithRefund(orderId, { reason, refundMethod });
    if (res && res.success && refundMethod === 'wallet' && user) {
      // Refresh user to get updated wallet balance
      try {
        const meRes = await api.getMe(token);
        if (meRes && meRes.success && meRes.user) {
          setUser(meRes.user);
          localStorage.setItem('agrivedam_user', JSON.stringify(meRes.user));
        }
      } catch (e) {}
    }
    return res;
  };

  // Wallet and Account lifecycle
  const applyWallet = async (amount) => {
    return await api.applyWallet(amount);
  };

  const getPaymentHistory = async () => {
    return await api.getPaymentHistory();
  };

  const sendDeleteOtp = async () => {
    return await api.sendDeleteOtp();
  };

  const confirmDeleteAccount = async (otp) => {
    const res = await api.confirmDeleteAccount(otp);
    if (res && res.success) {
      logout();
    }
    return res;
  };

  // Update Customer Profile
  const updateUserProfile = async (profileData) => {
    const res = await api.updateProfile(profileData);
    if (res && res.success && res.user) {
      setUser(res.user);
      if (res.token) {
        setCookie('agrivedam_token', res.token);
        setToken(res.token);
      }
      return { success: true, user: res.user };
    }
    return { success: false, message: res?.message || 'Profile update failed' };
  };

  // Update Admin Profile
  const updateAdminProfile = async (profileData) => {
    const res = await api.updateProfile(profileData);
    if (res && res.success && res.user) {
      setAdminUser(res.user);
      if (res.token) {
        setCookie('agrivedam_admin_token', res.token);
        setAdminToken(res.token);
      }
      return { success: true, user: res.user };
    }
    return { success: false, message: res?.message || 'Admin profile update failed' };
  };

  return (
    <AuthContext.Provider
      value={{
        // Customer session (strictly for website)
        user: user && !isAdminRole(user.role) ? user : null,
        token,
        isAuthenticated: !!user && !isAdminRole(user.role),
        login,
        register,
        logout,
        requireAuth,
        updateUserProfile,
        sendOtp,
        resendOtp,
        verifyOtp,
        completeOtpProfile,
        sendLoginOtp,
        verifyLoginOtp,
        sendRegisterOtp,
        registerWithOtp,
        cancelOrderWithRefund,
        applyWallet,
        getPaymentHistory,
        sendDeleteOtp,
        confirmDeleteAccount,
        theme,
        toggleTheme,

        // Admin session (strictly for Admin Dashboard)
        adminUser,
        adminToken,
        isAdmin: !!adminUser || isAdminRole(user?.role),
        isHead: isHeadRole((adminUser || user)?.role),
        isManager: String((adminUser || user)?.role || '').toLowerCase() === 'manager',
        canAccessModule: (moduleKey) => {
          const actor = adminUser || user;
          if (!actor || !isAdminRole(actor.role)) return false;
          if (isHeadRole(actor.role)) return true;
          const norm = normalizeModuleKey(moduleKey);
          if (actor.effectivePermissions && actor.effectivePermissions[norm]) {
            return Boolean(actor.effectivePermissions[norm].view);
          }
          const mods = Array.isArray(actor.assignedModules) ? actor.assignedModules : [];
          return mods.map(normalizeModuleKey).includes(norm);
        },
        canPerformAction: (moduleKey, action = 'view') => {
          const actor = adminUser || user;
          if (!actor || !isAdminRole(actor.role)) return false;
          if (isHeadRole(actor.role)) return true;
          const norm = normalizeModuleKey(moduleKey);
          const normAct = String(action || 'view').toLowerCase();
          if (actor.effectivePermissions && actor.effectivePermissions[norm]) {
            return Boolean(actor.effectivePermissions[norm][normAct]);
          }
          return false;
        },
        adminLogin,
        adminRegister,
        adminLogout,
        updateAdminProfile,

        // Common states
        loading,
        adminExists,
        checkingAdmin,
        checkAdminStatus,
        forgotPassword,
        verifyOtpLogin,
        resetPassword,
        authModalOpen,
        setAuthModalOpen,
        authModalMessage,
        setAuthModalMessage,
        openAuthModal,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
