"use client";

import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  X,
  Lock,
  Mail,
  User,
  Phone,
  ShieldAlert,
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import Image from 'next/image';

export default function AuthModal() {
  const { authModalOpen, setAuthModalOpen, authModalMessage, setAuthModalMessage, login, register, forgotPassword, verifyOtpLogin, resetPassword } = useAuth();
  
  // View: 'login' | 'register' | 'forgot' | 'otp'
  const [view, setView] = useState('login');
  const [showPassword, setShowPassword] = useState(false);

  // Form Fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [generatedOtpHint, setGeneratedOtpHint] = useState('');

  // UI state
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleClose = () => {
    setAuthModalOpen(false);
    if (setAuthModalMessage) setAuthModalMessage('');
    setError('');
    setSuccess('');
  };

  useEffect(() => {
    if (authModalOpen) {
      setError('');
      setSuccess('');
    }
  }, [authModalOpen]);

  useEffect(() => {
    if (view === 'otp') {
      setOtp('');
    }
    if (error) setError('');
    if (success) setSuccess('');
    if (authModalMessage && authModalMessage.toLowerCase().includes('blocked')) {
      if (setAuthModalMessage) setAuthModalMessage('');
    }
  }, [view]);

  if (!authModalOpen) return null;

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (setAuthModalMessage) setAuthModalMessage('');
    setLoading(true);

    try {
      const res = await login(email, password);
      if (!res.success) {
        setError(res.message || 'Invalid email or password.');
      }
    } catch (err) {
      setError('An error occurred during login. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    if (!name || !phone || !email || !password) {
      setError('Full Name, Mobile Number, Email, and Password are all required.');
      setLoading(false);
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      setLoading(false);
      return;
    }

    try {
      const res = await register({ name, phone, email, password });
      if (!res.success) {
        setError(res.message || 'Registration failed.');
      }
    } catch (err) {
      setError('An error occurred during registration. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    setOtp('');

    try {
      const res = await forgotPassword(email);
      if (res.success) {
        setSuccess(res.message || 'Verification OTP sent to your Gmail inbox.');
        setOtp('');
        setView('otp');
      } else {
        setError(res.message || 'No registered account found with this email.');
      }
    } catch (err) {
      setError('Failed to send verification OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleOtpReset = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const cleanOtp = String(otp || '').replace(/\D/g, '').trim();
    if (cleanOtp.length !== 6) {
      setError('Please enter the 6-digit numeric OTP sent to your Gmail inbox.');
      return;
    }

    setLoading(true);

    try {
      const res = await verifyOtpLogin({ email, otp: cleanOtp });
      if (res.success) {
        setSuccess('OTP verified successfully! Welcome back.');
        setPassword('');
        setOtp('');
        setAuthModalOpen(false);
      } else {
        setError(res.message || 'Invalid or expired OTP. Please check your Gmail.');
      }
    } catch (err) {
      setError('OTP verification failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in" onClick={(e) => { if (e.target === e.currentTarget) handleClose(); }}>
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden border border-agri-cream-dark">
        
        {/* Header with deep green background */}
        <div className="bg-agri-green p-6 text-white text-center relative border-b border-agri-green-light">
          <button
            onClick={handleClose}
            className="absolute top-4 right-4 p-1.5 rounded-full text-white/80 hover:text-white hover:bg-white/10 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          
          <div className="w-14 h-14 mx-auto mb-2.5 bg-white p-2 rounded-2xl shadow-md flex items-center justify-center">
            <Image src="/logo.png" alt="Agrivedam Logo" width={48} height={48} className="object-contain" priority />
          </div>

          <h3 className="text-xl font-bold font-serif tracking-wide">
            {view === 'register' ? 'Create Account' : view === 'forgot' || view === 'otp' ? 'Reset Account Password' : 'Sign In to Agrivedam'}
          </h3>
          <p className="text-[11px] text-agri-cream mt-0.5 font-sans">
            100% Pure Desi Ghee, Stone-ground Flour & Natural Spices
          </p>
        </div>

        {/* Auth Notice banner when triggered by protected action (Add to cart / Wishlist) */}
        {authModalMessage && (
          <div className="bg-[#eedccd]/60 border-b border-amber-300 px-4 py-2.5 flex items-center gap-2 text-xs text-amber-900 font-semibold">
            <ShieldAlert className="w-4 h-4 text-amber-700 flex-shrink-0" />
            <span>{authModalMessage}</span>
          </div>
        )}

        <div className="p-6">
          {/* Theme Styled Error Box */}
          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Theme Styled Success Box */}
          {success && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>{success}</span>
            </div>
          )}

          {/* 1. LOGIN VIEW */}
          {view === 'login' && (
            <form onSubmit={handleLogin} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError('');
                      if (authModalMessage && authModalMessage.toLowerCase().includes('blocked')) {
                        if (setAuthModalMessage) setAuthModalMessage('');
                      }
                    }}
                    placeholder="name@example.com"
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-gray-300 focus:outline-none focus:ring-1 focus:ring-agri-green"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError('');
                      if (authModalMessage && authModalMessage.toLowerCase().includes('blocked')) {
                        if (setAuthModalMessage) setAuthModalMessage('');
                      }
                    }}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-10 py-2 text-xs rounded-xl border border-gray-300 focus:outline-none focus:ring-1 focus:ring-agri-green"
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

              {/* Forgot password */}
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setSuccess('');
                    setView('forgot');
                  }}
                  className="text-xs text-agri-green font-bold hover:underline"
                >
                  Forgot Password? (Reset via OTP)
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 bg-agri-green hover:bg-agri-green-light active:scale-[0.98] text-white font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {loading ? 'Signing in...' : 'Sign In & Continue Shopping'}
                <ArrowRight className="w-4 h-4 text-agri-gold" />
              </button>

              <div className="mt-4 pt-3 border-t border-gray-100 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setSuccess('');
                    setView('register');
                  }}
                  className="text-xs text-agri-green font-bold hover:underline"
                >
                  New customer? Create an account here
                </button>
              </div>
            </form>
          )}

          {/* 2. SIGN UP VIEW (Full Name, Mobile Number, Email, Password) */}
          {view === 'register' && (
            <form onSubmit={handleRegister} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Ramesh Kumar"
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-gray-300"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Mobile Number</label>
                <div className="relative">
                  <Phone className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-gray-300"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-gray-300"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full pl-9 pr-10 py-2 text-xs rounded-xl border border-gray-300 focus:outline-none focus:ring-1 focus:ring-agri-green"
                    required
                    minLength={6}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-[10px] text-gray-500 mt-1">Minimum 6 characters (digits, letters, or symbols).</p>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 bg-agri-green hover:bg-agri-green-light active:scale-[0.98] text-white font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {loading ? 'Creating account...' : 'Create Account'}
                <ArrowRight className="w-4 h-4 text-agri-gold" />
              </button>

              <div className="mt-4 pt-3 border-t border-gray-100 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setSuccess('');
                    setView('login');
                  }}
                  className="text-xs text-agri-green font-bold hover:underline"
                >
                  Already have an account? Sign in here
                </button>
              </div>
            </form>
          )}

          {/* 3. FORGOT PASSWORD (STEP 1: EMAIL) */}
          {view === 'forgot' && (
            <form onSubmit={handleForgot} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Registered Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-gray-300"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-agri-green hover:bg-agri-green-light text-white font-bold rounded-xl shadow transition"
              >
                {loading ? 'Sending OTP...' : 'Send Verification OTP'}
              </button>

              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setSuccess('');
                    setView('login');
                  }}
                  className="text-xs text-gray-500 hover:text-agri-green font-semibold"
                >
                  Back to Sign In
                </button>
              </div>
            </form>
          )}

          {/* 4. VERIFY OTP AND SIGN IN (STEP 2) */}
          {view === 'otp' && (
            <div>
              <form onSubmit={handleOtpReset} className="space-y-3.5 text-xs" autoComplete="off">
                {/* Fake inputs to prevent browser autofill capturing OTP input */}
                <input type="text" style={{ display: 'none' }} tabIndex={-1} autoComplete="username" />
                <input type="password" style={{ display: 'none' }} tabIndex={-1} autoComplete="current-password" />

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Enter 6-Digit OTP</label>
                  <div className="relative">
                    <input
                      type="text"
                      name="agri_modal_otp"
                      id="agri_modal_otp_input"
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
                      className="w-full pl-3 pr-14 py-2 rounded-xl border border-gray-300 font-mono text-center tracking-widest text-base font-bold bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-agri-green/30"
                      required
                    />
                    {otp && (
                      <button
                        type="button"
                        onClick={() => setOtp('')}
                        className="absolute right-3 top-2 text-xs text-gray-400 hover:text-gray-600 font-sans font-semibold cursor-pointer"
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
                  disabled={loading}
                  className="w-full py-2.5 bg-agri-green hover:bg-agri-green-light text-white font-bold rounded-xl shadow transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {loading ? 'Verifying & Signing In...' : 'Verify OTP & Sign In'}
                </button>

                <div className="text-center pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setSuccess('');
                      setView('login');
                    }}
                    className="text-xs text-gray-500 hover:text-agri-green font-semibold"
                  >
                    Back to Sign In
                  </button>
                </div>
              </form>
            </div>
          )}

        </div>

      </div>
    </div>
  );
}
