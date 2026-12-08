"use client";

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import AdminSidebar from '../../components/AdminSidebar';
import {
  Lock,
  Mail,
  User,
  ShieldCheck,
  KeyRound,
  ArrowRight,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Phone
} from 'lucide-react';

export default function AdminLayout({ children }) {
  const router = useRouter();
  const {
    user,
    adminUser,
    isAdmin,
    loading,
    adminExists,
    checkingAdmin,
    checkAdminStatus,
    adminLogin,
    adminRegister,
    forgotPassword,
    verifyOtpLogin,
    resetPassword
  } = useAuth();

  // Auth View States: 'login' | 'register' | 'forgot' | 'otp' | 'manager-reset'
  const [authView, setAuthView] = useState('login');
  const [showPassword, setShowPassword] = useState(false);

  // Form Fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [generatedOtpHint, setGeneratedOtpHint] = useState('');
  const [bootstrapOtp, setBootstrapOtp] = useState('');
  const [bootstrapOtpSent, setBootstrapOtpSent] = useState('');
  const [managerResetToken, setManagerResetToken] = useState('');
  const [managerResetNewPassword, setManagerResetNewPassword] = useState('');
  const [mfaRequired, setMfaRequired] = useState(false);
  const [totpCode, setTotpCode] = useState('');
  const [inviteToken, setInviteToken] = useState('');
  const [inviteNewPassword, setInviteNewPassword] = useState('');

  // UI state
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    checkAdminStatus();
    const timer = setTimeout(() => {
      setTimedOut(true);
    }, 400);
    return () => clearTimeout(timer);
  }, []);

  // If no admin exists in DB yet, default to first-time setup registration view
  useEffect(() => {
    if (!checkingAdmin) {
      if (!adminExists) {
        setAuthView('register');
      } else {
        setAuthView('login');
      }
    }
  }, [adminExists, checkingAdmin]);

  // When admin logs out (adminUser becomes null), automatically reset view to 'login'
  useEffect(() => {
    if (!adminUser && !(user && ['admin', 'head', 'manager'].includes(user?.role))) {
      if (adminExists) {
        setAuthView('login');
      }
    }
  }, [adminUser, user, adminExists]);

  // Strictly enforce that Admin Dashboard is NEVER affected by dark theme (Light theme only)
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.remove('dark');
    }

    return () => {
      try {
        const savedTheme = localStorage.getItem('agrivedam_theme');
        if (savedTheme === 'dark') {
          document.documentElement.classList.add('dark');
        }
      } catch (e) {}
    };
  }, []);

  // When admin session expires, automatically switch to login view and show friendly notice
  useEffect(() => {
    const handleExpired = (e) => {
      setAuthView('login');
      setErrorMsg(e?.detail?.message || 'Your admin session has expired. Please sign in again.');
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('agrivedam_admin_session_expired', handleExpired);
      return () => window.removeEventListener('agrivedam_admin_session_expired', handleExpired);
    }
  }, []);

  useEffect(() => {
    if (authView === 'otp') {
      setOtp('');
    }
  }, [authView]);

  useEffect(() => {
    if (!errorMsg) return;
    const timer = setTimeout(() => setErrorMsg(''), 5000);
    return () => clearTimeout(timer);
  }, [errorMsg]);

  useEffect(() => {
    if (!successMsg) return;
    const timer = setTimeout(() => setSuccessMsg(''), 5000);
    return () => clearTimeout(timer);
  }, [successMsg]);

  // Handle Admin Login (with optional TOTP MFA step)
  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setSubmitting(true);

    try {
      const res = await adminLogin(email, password, mfaRequired ? totpCode : '');
      if (!res.success) {
        if (res.requiresMfa) {
          setMfaRequired(true);
          setSuccessMsg(res.message || 'Enter your 6-digit MFA code to finish signing in.');
        } else {
          setErrorMsg(res.message || 'Invalid admin credentials');
        }
      } else {
        setMfaRequired(false);
        setTotpCode('');
      }
    } catch (err) {
      setErrorMsg('Login failed. Please check server connection.');
    } finally {
      setSubmitting(false);
    }
  };

  // Handle Staff Activation via Expiring Invitation Token
  const handleAcceptInvite = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    if (!inviteNewPassword || inviteNewPassword.length < 6) {
      setErrorMsg('Private password must be at least 6 characters long.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.acceptStaffInvitation({
        email,
        token: inviteToken.trim(),
        newPassword: inviteNewPassword,
      });
      if (res && res.success) {
        setSuccessMsg(res.message || 'Account activated! Please sign in now.');
        setInviteToken('');
        setInviteNewPassword('');
        setAuthView('login');
      } else {
        setErrorMsg(res?.message || 'Invitation activation failed.');
      }
    } catch (err) {
      setErrorMsg('Could not activate invitation.');
    } finally {
      setSubmitting(false);
    }
  };

  // Handle Send Bootstrap Official Company Email OTP (Only when no Head exists)
  const handleSendBootstrapOtp = async () => {
    setErrorMsg('');
    setSuccessMsg('');
    setSubmitting(true);
    try {
      const res = await api.requestBootstrapHeadOtp({ name });
      if (res && res.success) {
        setBootstrapOtpSent(res.maskedEmail || 'registered official email');
        setSuccessMsg(res.message || 'Verification OTP sent to official company email.');
      } else {
        setErrorMsg(res?.message || 'Failed to issue official email OTP.');
      }
    } catch (err) {
      setErrorMsg('Failed to request official OTP.');
    } finally {
      setSubmitting(false);
    }
  };

  // Handle First-Time Head Setup (Only accessible when no Head exists + Official Email OTP verified)
  const handleAdminRegister = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (password.length < 6) {
      setErrorMsg('Admin password must be at least 6 characters long.');
      return;
    }
    if (!bootstrapOtp || String(bootstrapOtp).trim().length !== 6) {
      setErrorMsg('Please request and enter the 6-digit Official Company Email OTP.');
      return;
    }

    setSubmitting(true);

    try {
      const res = await adminRegister({ name, email, password, otp: String(bootstrapOtp).trim() });
      if (!res.success) {
        setErrorMsg(res.message || 'Admin setup failed');
      } else {
        setSuccessMsg('Head Administrator verified & created successfully!');
      }
    } catch (err) {
      setErrorMsg('Registration failed. Please check connection.');
    } finally {
      setSubmitting(false);
    }
  };

  // Handle Manager Reset with Head-Approved Single-Use Expiring Token
  const handleCompleteManagerReset = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    if (!managerResetNewPassword || managerResetNewPassword.length < 6) {
      setErrorMsg('New password must be at least 6 characters long.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.completeManagerReset({
        email,
        token: managerResetToken.trim(),
        newPassword: managerResetNewPassword,
      });
      if (res && res.success) {
        setSuccessMsg(res.message || 'Password updated! Please sign in now.');
        setManagerResetToken('');
        setManagerResetNewPassword('');
        setAuthView('login');
      } else {
        setErrorMsg(res?.message || 'Reset failed. Check approval token & expiry.');
      }
    } catch (err) {
      setErrorMsg('Failed to complete password reset.');
    } finally {
      setSubmitting(false);
    }
  };

  // Handle Request OTP for Forgot Password
  const handleSendOtp = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setSubmitting(true);
    setOtp('');

    try {
      const res = await forgotPassword(email);
      if (res.success) {
        setSuccessMsg(res.message || 'Verification OTP sent to your Gmail inbox.');
        setOtp('');
        setAuthView('otp');
      } else {
        setErrorMsg(res.message || 'Email not found');
      }
    } catch (err) {
      setErrorMsg('Could not send OTP. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // Handle Verify OTP and Direct Login (User can change password from profile anytime)
  const handleVerifyOtpLogin = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const cleanOtp = String(otp || '').replace(/\D/g, '').trim();
    if (cleanOtp.length !== 6) {
      setErrorMsg('Please enter the 6-digit numeric OTP sent to your Gmail inbox.');
      return;
    }

    setSubmitting(true);

    try {
      const res = await verifyOtpLogin({ email, otp: cleanOtp });
      if (res.success) {
        setSuccessMsg('OTP verified successfully! Welcome back.');
        setPassword('');
        setOtp('');
        setAuthView('login');
        router.push('/admin/profile');
      } else {
        setErrorMsg(res.message || 'Invalid or expired OTP. Please check your Gmail.');
      }
    } catch (err) {
      setErrorMsg('OTP verification failed. Please check your connection.');
    } finally {
      setSubmitting(false);
    }
  };

  if ((loading || checkingAdmin) && !timedOut) {
    return (
      <div className="min-h-screen bg-[#fcfbf9] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-12 h-12 rounded-2xl bg-white p-2 shadow-md border border-agri-cream-dark mb-3 animate-pulse">
          <Image src="/logo.png" alt="Logo" width={48} height={48} className="object-contain" />
        </div>
        <p className="font-serif text-sm font-bold text-agri-green">Verifying Admin Dashboard...</p>
      </div>
    );
  }

  // If admin exists in DB and user is authenticated as Admin/Head/Manager, render Admin Layout with Sidebar
  if (adminExists && (adminUser || (user && ['admin', 'head', 'manager'].includes(String(user.role || '').toLowerCase())))) {
    return (
      <div data-admin-root="true" className="min-h-screen bg-[#fcfbf9] flex flex-col lg:flex-row antialiased">
        <AdminSidebar />
        <div className="flex-1 flex flex-col min-w-0 overflow-x-hidden lg:overflow-y-auto lg:max-h-screen">
          {children}
        </div>
      </div>
    );
  }

  // Otherwise, render dedicated Admin Dashboard Gate
  return (
    <div data-admin-root="true" className="min-h-screen bg-[#f7f4ee] flex flex-col items-center justify-center p-4 antialiased">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-agri-cream-dark overflow-hidden animate-fade-in">
        
        {/* Top Brand Banner: Clean White / Warm Cream Theme */}
        <div className="bg-gradient-to-b from-[#faf7f2] to-white p-6 sm:p-8 text-center relative border-b border-[#dfcbba]">
          <div className="w-16 h-16 mx-auto mb-3 flex items-center justify-center p-2 rounded-2xl bg-[#f5efe6] border border-[#dfcbba] shadow-2xs">
            <Image src="/logo.png" alt="Agrivedam Logo" width={52} height={52} className="object-contain" priority />
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-agri-gold/25 border border-agri-gold/40 text-[10px] font-bold text-[#01422e] tracking-widest uppercase mb-1">
            <span>Admin Dashboard</span>
          </div>
          <h2 className="font-serif text-2xl font-bold tracking-tight text-[#01422e]">AGRIVEDAM DASHBOARD</h2>
          <p className="text-[11px] text-gray-500 font-medium mt-0.5">
            Sole Administrative Authority & Store Management
          </p>
        </div>

        <div className="p-6 sm:p-8">
          
          {/* Theme-Styled Error Box */}
          {errorMsg && (
            <div className="mb-4 flex justify-center">
              <div className="px-4 py-2.5 rounded-2xl bg-[#eedccd]/60 border border-red-300 text-red-800 text-xs font-semibold inline-flex items-center gap-2 w-fit max-w-full">
                <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
                <span>{errorMsg}</span>
              </div>
            </div>
          )}

          {/* Theme-Styled Success Box */}
          {successMsg && (
            <div className="mb-4 flex justify-center">
              <div className="px-4 py-2.5 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold inline-flex items-center gap-2 w-fit max-w-full">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>{successMsg}</span>
              </div>
            </div>
          )}

          {/* VIEW 1: FIRST-TIME ADMIN SETUP (Visible ONLY when no admin exists in DB) */}
          {!adminExists && authView === 'register' && (
            <div>
              <div className="mb-5 bg-amber-50 p-3.5 rounded-2xl border border-amber-200 text-xs">
                <span className="font-bold text-amber-900 block flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-agri-gold-dark" />
                  Initial First-Time Admin Registration
                </span>
                <p className="text-amber-800 text-[11px] mt-1 leading-relaxed">
                  No Admin is currently registered in the database. Please complete this initial registration. Once created, this signup form will be permanently locked and hidden, allowing only Admin login!
                </p>
              </div>

              <form onSubmit={handleAdminRegister} className="space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Admin Full Name</label>
                  <div className="relative">
                    <User className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Master Administrator"
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-agri-green/30 font-medium"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Official Email Address</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@agrivedam.com"
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-agri-green/30 font-medium"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Master Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="w-full pl-9 pr-10 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-agri-green/30"
                      required
                      minLength={6}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-[11px] text-gray-500 mt-1">Minimum 6 characters (digits, letters, or symbols).</p>
                </div>

                {/* Official Company Email OTP Verification */}
                <div className="p-3 rounded-2xl bg-[#faf7f2] border border-[#dfcbba] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#01422e] text-[11px]">
                      Official Company Email OTP Verification
                    </span>
                    <button
                      type="button"
                      onClick={handleSendBootstrapOtp}
                      disabled={submitting}
                      className="px-2.5 py-1 rounded-lg bg-[#01422e] text-white text-[10px] font-bold hover:bg-agri-green-light cursor-pointer disabled:opacity-50"
                    >
                      {bootstrapOtpSent ? 'Resend OTP' : 'Send Official OTP'}
                    </button>
                  </div>
                  {bootstrapOtpSent && (
                    <p className="text-[10px] text-emerald-700 font-semibold">
                      OTP issued to {bootstrapOtpSent}
                    </p>
                  )}
                  <input
                    type="text"
                    value={bootstrapOtp}
                    onChange={(e) => setBootstrapOtp(e.target.value)}
                    placeholder="Enter 6-digit Official Company OTP"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 font-mono text-center tracking-widest font-bold"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 bg-agri-green hover:bg-agri-green-light text-white font-bold text-xs sm:text-sm rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Setting up Master Head...' : 'Verify & Activate Head Account'}
                  <ArrowRight className="w-4 h-4 text-agri-gold" />
                </button>
              </form>
            </div>
          )}

          {/* VIEW 2: NORMAL ADMIN LOGIN (Only login allowed once admin exists) */}
          {(adminExists || authView === 'login') && authView === 'login' && (
            <div>
              <div className="mb-4 text-center">
                <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 uppercase tracking-wider">
                  Admin Dashboard Active
                </span>
                <p className="text-xs text-gray-500 mt-2">
                  Enter your administrative credentials to manage store operations
                </p>
              </div>

              <form onSubmit={handleLogin} className="space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Admin Email Address</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@agrivedam.com"
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-agri-green/30 font-medium"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Admin Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-9 pr-10 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-agri-green/30"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {mfaRequired && (
                  <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-1.5">
                    <label className="block font-bold text-[#01422e] text-[11px]">Authenticator App TOTP MFA Code *</label>
                    <input
                      type="text"
                      value={totpCode}
                      onChange={(e) => setTotpCode(e.target.value)}
                      placeholder="6-digit MFA code"
                      maxLength={6}
                      className="w-full px-3 py-2 rounded-xl border border-emerald-300 font-mono text-center tracking-widest font-bold bg-white"
                      required
                    />
                  </div>
                )}

                {/* Forgot Password / Manager Reset Token / Activate Invitation links */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg('');
                      setSuccessMsg('');
                      setAuthView('manager-reset');
                    }}
                    className="text-[11px] text-amber-700 font-bold hover:underline cursor-pointer"
                  >
                    Manager Reset Token?
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg('');
                      setSuccessMsg('');
                      setAuthView('accept-invite');
                    }}
                    className="text-[11px] text-[#01422e] font-bold hover:underline cursor-pointer"
                  >
                    Activate Invite?
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg('');
                      setSuccessMsg('');
                      setAuthView('forgot');
                    }}
                    className="text-xs text-agri-green font-bold hover:underline cursor-pointer"
                  >
                    Forgot Password? (Head OTP)
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 bg-agri-green hover:bg-agri-green-light text-white font-bold text-xs sm:text-sm rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Verifying...' : 'Sign In to Admin Dashboard'}
                  <ArrowRight className="w-4 h-4 text-agri-gold" />
                </button>
              </form>
            </div>
          )}

          {/* VIEW 3: FORGOT PASSWORD (STEP 1: ENTER EMAIL TO SEND OTP) */}
          {authView === 'forgot' && (
            <div>
              <div className="mb-4 text-center">
                <div className="w-10 h-10 rounded-full bg-agri-cream mx-auto flex items-center justify-center text-agri-green mb-2">
                  <KeyRound className="w-5 h-5" />
                </div>
                <h3 className="font-serif font-bold text-base text-agri-green">Forgot Admin Password</h3>
                <p className="text-xs text-gray-500 mt-1">
                  Enter your registered admin email to receive a 6-digit OTP
                </p>
              </div>

              <form onSubmit={handleSendOtp} className="space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Registered Email</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@agrivedam.com"
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-300 font-medium"
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 bg-agri-green hover:bg-agri-green-light text-white font-bold rounded-xl shadow transition"
                >
                  {submitting ? 'Sending OTP...' : 'Send Verification OTP'}
                </button>

                <div className="text-center pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg('');
                      setSuccessMsg('');
                      setAuthView('login');
                    }}
                    className="text-xs text-gray-500 hover:text-agri-green font-semibold"
                  >
                    Back to Login
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* VIEW 4: VERIFY OTP AND SIGN IN (STEP 2) */}
          {authView === 'otp' && (
            <div>
              <div className="mb-4 text-center">
                <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 mx-auto flex items-center justify-center mb-2">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h3 className="font-serif font-bold text-base text-agri-green">Enter 6-Digit OTP</h3>
                <p className="text-xs text-gray-500 mt-1">
                  OTP sent to <strong>{email}</strong>
                </p>
              </div>

              <form onSubmit={handleVerifyOtpLogin} className="space-y-4 text-xs" autoComplete="off">
                {/* Fake inputs to prevent browser autofill capturing OTP input */}
                <input type="text" style={{ display: 'none' }} tabIndex={-1} autoComplete="username" />
                <input type="password" style={{ display: 'none' }} tabIndex={-1} autoComplete="current-password" />

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Enter 6-Digit OTP</label>
                  <div className="relative">
                    <input
                      type="text"
                      name="agri_otp_code"
                      id="agri_admin_otp_input"
                      autoComplete="off"
                      data-lpignore="true"
                      autoFocus
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      onFocus={() => {
                        if (otp && !/^\d+$/.test(otp)) {
                          setOtp('');
                        }
                      }}
                      placeholder="e.g. 123456"
                      className="w-full pl-4 pr-14 py-2.5 rounded-xl border border-gray-300 font-mono text-center tracking-widest text-lg font-bold bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-agri-green/30"
                      required
                    />
                    {otp && (
                      <button
                        type="button"
                        onClick={() => setOtp('')}
                        className="absolute right-3 top-2.5 text-xs text-gray-400 hover:text-gray-600 font-sans font-semibold cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-gray-500 mt-1.5 text-center">
                    Please check your Gmail inbox (and Spam folder) for the 6-digit verification code.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 bg-agri-green hover:bg-agri-green-light text-white font-bold rounded-xl shadow transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Verifying & Signing In...' : 'Verify OTP & Sign In'}
                </button>

                <div className="text-center pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg('');
                      setSuccessMsg('');
                      setAuthView('login');
                    }}
                    className="text-xs text-gray-500 hover:text-agri-green font-semibold"
                  >
                    Back to Login
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* VIEW 5: MANAGER HEAD-APPROVED PASSWORD RESET */}
          {authView === 'manager-reset' && (
            <div>
              <div className="mb-4 text-center">
                <div className="w-10 h-10 rounded-full bg-amber-50 text-amber-700 mx-auto flex items-center justify-center mb-2">
                  <KeyRound className="w-5 h-5" />
                </div>
                <h3 className="font-serif font-bold text-base text-agri-green">Manager Approved Reset</h3>
                <p className="text-xs text-gray-500 mt-1">
                  Enter the single-use approval token authorized by your Head Administrator
                </p>
              </div>

              <form onSubmit={handleCompleteManagerReset} className="space-y-3.5 text-xs">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Manager Email Address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="manager@agrivedam.com"
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-300 font-medium"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Head-Approved Reset Token</label>
                  <input
                    type="text"
                    value={managerResetToken}
                    onChange={(e) => setManagerResetToken(e.target.value)}
                    placeholder="Paste single-use approval token"
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-300 font-mono text-[11px]"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">New Password</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={managerResetNewPassword}
                      onChange={(e) => setManagerResetNewPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      minLength={6}
                      className="w-full px-3 py-2.5 pr-10 rounded-xl border border-gray-300"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      title={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 bg-agri-green hover:bg-agri-green-light text-white font-bold rounded-xl shadow transition cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Updating Password...' : 'Set New Manager Password'}
                </button>
                <div className="text-center pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg('');
                      setSuccessMsg('');
                      setAuthView('login');
                    }}
                    className="text-xs text-gray-500 hover:text-agri-green font-semibold"
                  >
                    Back to Login
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* VIEW 6: ACCEPT STAFF INVITATION & SET PRIVATE PASSWORD */}
          {authView === 'accept-invite' && (
            <div>
              <div className="mb-4 text-center">
                <div className="w-10 h-10 rounded-full bg-emerald-50 text-[#01422e] mx-auto flex items-center justify-center mb-2">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h3 className="font-serif font-bold text-base text-agri-green">Activate Staff Invitation</h3>
                <p className="text-xs text-gray-500 mt-1">
                  Enter your expiring invitation token to set your private password
                </p>
              </div>

              <form onSubmit={handleAcceptInvite} className="space-y-3.5 text-xs">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Invited Email Address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@agrivedam.com"
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-300 font-medium"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Invitation Token</label>
                  <input
                    type="text"
                    value={inviteToken}
                    onChange={(e) => setInviteToken(e.target.value)}
                    placeholder="Paste invitation token"
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-300 font-mono text-[11px]"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Set Private Password</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={inviteNewPassword}
                      onChange={(e) => setInviteNewPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      minLength={6}
                      className="w-full px-3 py-2.5 pr-10 rounded-xl border border-gray-300"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      title={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 bg-agri-green hover:bg-agri-green-light text-white font-bold rounded-xl shadow transition cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Activating...' : 'Set Password & Activate Account'}
                </button>
                <div className="text-center pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg('');
                      setSuccessMsg('');
                      setAuthView('login');
                    }}
                    className="text-xs text-gray-500 hover:text-agri-green font-semibold"
                  >
                    Back to Login
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Footer Back to Store */}
          <div className="mt-6 pt-4 border-t border-gray-100 text-center">
            <Link href="/" className="text-xs text-agri-green/80 hover:text-agri-green font-semibold hover:underline">
              ← Return to Agrivedam Customer Storefront
            </Link>
          </div>

        </div>
      </div>
    </div>
  );
}
