"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../lib/api';
import { getCookie, setCookie, deleteCookie, clearAllAuthCookies } from '../lib/cookieHelper';

const AuthContext = createContext();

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
    // 1. Wipe ANY leftover legacy keys from browser localStorage (Zero localStorage policy)
    try {
      localStorage.clear();
    } catch (e) {}

    // 2. Authenticate directly against MongoDB Database
    async function initAuth() {
      try {
        const adminTok = getCookie('agrivedam_admin_token');
        const userTok = getCookie('agrivedam_token');

        // Check if admin exists in DB
        const statusRes = await api.getAdminStatus();
        const exists = Boolean(statusRes && statusRes.success && statusRes.adminExists);
        setAdminExists(exists);

        if (!exists) {
          deleteCookie('agrivedam_admin_token');
          setAdminToken(null);
          setAdminUser(null);
        } else if (adminTok) {
          // Validate Admin in MongoDB
          try {
            const meRes = await api.getMe();
            if (meRes && meRes.success && meRes.user && meRes.user.role === 'admin') {
              setAdminToken(adminTok);
              setAdminUser(meRes.user);
            } else {
              deleteCookie('agrivedam_admin_token');
              setAdminToken(null);
              setAdminUser(null);
            }
          } catch (e) {
            deleteCookie('agrivedam_admin_token');
            setAdminToken(null);
            setAdminUser(null);
          }
        }

        if (userTok) {
          // Validate Customer User in MongoDB
          try {
            const meRes = await api.getMe();
            if (meRes && meRes.success && meRes.user && meRes.user.role !== 'admin') {
              setToken(userTok);
              setUser(meRes.user);
            } else {
              deleteCookie('agrivedam_token');
              setToken(null);
              setUser(null);
            }
          } catch (e) {
            deleteCookie('agrivedam_token');
            setToken(null);
            setUser(null);
          }
        }
      } catch (err) {
        console.error('Auth initialization error:', err);
      } finally {
        setCheckingAdmin(false);
        setLoading(false);
      }
    }

    initAuth();
  }, []);

  // Customer Login (Website Store - Strictly for regular customers)
  const login = async (email, password) => {
    const res = await api.login({ email, password });
    if (res && res.success && res.token) {
      const userData = res.user?._doc || res.user;
      if (userData?.role === 'admin') {
        return {
          success: false,
          message: 'Invalid email or password. Please check your credentials and try again.'
        };
      }

      setCookie('agrivedam_token', res.token);
      setToken(res.token);
      setUser(userData);
      setAuthModalOpen(false);
      return { success: true, user: userData };
    }
    return { success: false, message: res?.message || 'Invalid email or password' };
  };

  // Customer Register (Website Store - 100% In-Memory State & DB)
  const register = async (userData) => {
    const res = await api.register(userData);
    if (res && res.success && res.token) {
      const userObj = res.user?._doc || res.user;
      setCookie('agrivedam_token', res.token);
      setToken(res.token);
      setUser(userObj);
      setAuthModalOpen(false);
      return { success: true, user: userObj };
    }
    return { success: false, message: res?.message || 'Registration failed' };
  };

  // Admin Dashboard Login (Strictly for Admin at /admin)
  const adminLogin = async (email, password) => {
    const res = await api.adminLogin({ email, password });
    if (res && res.success && res.token) {
      const adminData = res.user?._doc || res.user;
      if (adminData?.role !== 'admin') {
        return { success: false, message: 'Access Denied: This account does not possess Admin privileges.' };
      }
      setCookie('agrivedam_admin_token', res.token);
      setAdminToken(res.token);
      setAdminUser(adminData);
      return { success: true, user: adminData };
    }
    return { success: false, message: res?.message || 'Invalid admin credentials' };
  };

  // Admin Dashboard Register (First-time setup in MongoDB)
  const adminRegister = async (adminData) => {
    const res = await api.adminRegister(adminData);
    if (res && res.success && res.token) {
      setCookie('agrivedam_admin_token', res.token);
      setAdminToken(res.token);
      setAdminUser(res.user);
      setAdminExists(true);
      return { success: true, user: res.user };
    }
    return { success: false, message: res?.message || 'Admin Dashboard registration failed' };
  };

  const forgotPassword = async (email) => {
    return await api.forgotPassword(email);
  };

  const verifyOtpLogin = async ({ email, otp }) => {
    const res = await api.verifyOtpLogin({ email, otp });
    if (res && res.success && res.token && res.user) {
      const userData = res.user?._doc || res.user;
      if (userData?.role === 'admin') {
        setCookie('agrivedam_admin_token', res.token);
        setAdminToken(res.token);
        setAdminUser(userData);
      } else {
        setCookie('agrivedam_token', res.token);
        setToken(res.token);
        setUser(userData);
      }
      try { localStorage.clear(); } catch (e) {}
      return { success: true, user: userData, token: res.token, message: res.message };
    }
    return { success: false, message: res?.message || 'OTP verification failed' };
  };

  const resetPassword = async (payload) => {
    return await api.resetPassword(payload);
  };

  // Customer Logout (Website Store)
  const logout = () => {
    deleteCookie('agrivedam_token');
    setToken(null);
    setUser(null);
    try { localStorage.clear(); } catch (e) {}
  };

  // Admin Logout (Admin Dashboard)
  const adminLogout = () => {
    deleteCookie('agrivedam_admin_token');
    setAdminToken(null);
    setAdminUser(null);
    try { localStorage.clear(); } catch (e) {}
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
        user: user && user.role !== 'admin' ? user : null,
        token,
        isAuthenticated: !!user && user.role !== 'admin',
        login,
        register,
        logout,
        requireAuth,
        updateUserProfile,

        // Admin session (strictly for Admin Dashboard)
        adminUser,
        adminToken,
        isAdmin: !!adminUser || user?.role === 'admin',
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
