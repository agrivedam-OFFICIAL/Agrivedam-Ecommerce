"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { useAuth } from '../../context/AuthContext';
import {
  Mail,
  Lock,
  User,
  Phone,
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Check,
  Star
} from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const { login, logout, register, forgotPassword, verifyOtpLogin, resetPassword, isAuthenticated, isAdmin } = useAuth();

  // Mode: 'login' | 'register' | 'forgot' | 'otp'
  const [mode, setMode] = useState('login');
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

  // If already logged in, redirect
  React.useEffect(() => {
    if (isAuthenticated) {
      if (isAdmin) {
        router.push('/admin');
      } else {
        router.push('/profile');
      }
    }
  }, [isAuthenticated, isAdmin, router]);

  React.useEffect(() => {
    if (mode === 'otp') {
      setOtp('');
    }
  }, [mode]);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const res = await login(email, password);
      if (res.success) {
        router.push('/profile');
      } else {
        setError(res.message || 'Invalid email or password');
      }
    } catch (err) {
      setError('Connection failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    if (!name || !phone || !email || !password) {
      setError('Pura Naam, Mobile No, Email aur Password sabhi fields required hain.');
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
      if (res.success) {
        router.push('/profile');
      } else {
        setError(res.message || 'Registration failed');
      }
    } catch (err) {
      setError('Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e) => {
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
        setMode('otp');
      } else {
        setError(res.message || 'Email not found');
      }
    } catch (err) {
      setError('Failed to send OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleOtpResetSubmit = async (e) => {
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
        router.push('/profile');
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
    <>
      <Navbar />

      <main className="min-h-[85vh] bg-[#faf8f5] py-10 sm:py-16 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
        <div className="max-w-5xl w-full bg-white rounded-3xl shadow-2xl border border-[#ebdccf] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          
          {/* Left Column: Vedic Heritage Showcase Banner */}
          <div className="lg:col-span-5 bg-gradient-to-br from-[#012d20] via-[#01422e] to-[#025a3f] p-8 sm:p-12 text-white flex flex-col justify-between relative overflow-hidden">
            {/* Background Ornamental accents */}
            <div className="absolute -top-24 -right-24 w-64 h-64 bg-[#c59a3f]/15 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-[#c59a3f]/10 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10">
              {/* Brand Pill */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/20 backdrop-blur-md text-[11px] font-semibold text-[#f0e2b6] tracking-widest uppercase mb-6">
                <Sparkles className="w-3.5 h-3.5 text-[#c59a3f]" />
                <span>Agrivedam Pure Sanctum</span>
              </div>

              {/* Title */}
              <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-bold text-white leading-tight mb-4">
                Sacred Purity for Mind, Body &amp; Soul.
              </h2>
              <p className="text-xs sm:text-sm text-emerald-100/80 leading-relaxed mb-8">
                Welcome to India&apos;s verified haven of ancient nutrition. Experience single-origin Traditional Bilona Ghee, freshly stone-milled Chakki flours, and lab-certified spices.
              </p>

              {/* Key Highlights */}
              <div className="space-y-4 mb-8">
                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-[#c59a3f]/25 border border-[#c59a3f]/40 flex items-center justify-center flex-shrink-0 mt-0.5 text-[#f0e2b6]">
                    <Check className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">100% Gir Cow A2 Bilona Ghee</h4>
                    <p className="text-[11px] text-emerald-200/70">Cultured curd churned using two-way wooden bilona</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-[#c59a3f]/25 border border-[#c59a3f]/40 flex items-center justify-center flex-shrink-0 mt-0.5 text-[#f0e2b6]">
                    <Check className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">Fresh Slow Stone-Chakki Flours</h4>
                    <p className="text-[11px] text-emerald-200/70">Zero heating, nutrient-dense whole wheat with bran</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-[#c59a3f]/25 border border-[#c59a3f]/40 flex items-center justify-center flex-shrink-0 mt-0.5 text-[#f0e2b6]">
                    <Check className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">Zero Preservatives &amp; Lab Certified</h4>
                    <p className="text-[11px] text-emerald-200/70">Tested against 200+ adulterants &amp; harmful pesticides</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Social Trust Card */}
            <div className="relative z-10 p-4 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-md">
              <div className="flex items-center gap-1 text-[#c59a3f] mb-1.5">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-3.5 h-3.5 fill-[#c59a3f]" />
                ))}
              </div>
              <p className="text-[11px] text-white/90 italic">
                &ldquo;Switching to Agrivedam has transformed our family kitchen. The aroma of bilona ghee and freshness of flour is unparalleled.&rdquo;
              </p>
              <div className="mt-2 text-[10px] text-emerald-200 font-semibold">
                — Verified Customer Community (50,000+ Families)
              </div>
            </div>

          </div>

          {/* Right Column: Interactive Form */}
          <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-center bg-[#fffdfa]">
            
            {/* Header */}
            <div className="mb-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl bg-agri-cream/60 border border-agri-cream-dark flex items-center justify-center p-1.5">
                  <Image src="/logo.png" alt="Agrivedam Logo" width={32} height={32} className="object-contain" />
                </div>
                <div>
                  <span className="text-[10px] font-bold tracking-wider uppercase text-agri-gold-dark">Agrivedam Account</span>
                  <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#01422e]">
                    {mode === 'register'
                      ? 'Create Your Account'
                      : mode === 'forgot' || mode === 'otp'
                      ? 'Account Recovery'
                      : 'Welcome Back'}
                  </h1>
                </div>
              </div>
              <p className="text-xs text-gray-500">
                {mode === 'register'
                  ? 'Join our circle of wellness and track all your fresh farm deliveries'
                  : mode === 'forgot'
                  ? 'Enter your registered email to receive an instant verification OTP'
                  : mode === 'otp'
                  ? 'Enter the 6-digit OTP code and choose your new password'
                  : 'Sign in to access your orders, express checkout, and saved wishlist'}
              </p>
            </div>

            {/* Switch Tabs (Sign In / Sign Up) */}
            {(mode === 'login' || mode === 'register') && (
              <div className="flex bg-[#f3ece2] p-1.5 rounded-2xl mb-6 border border-[#dfcbba]">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                    setSuccess('');
                  }}
                  className={`flex-1 py-2.5 text-xs font-bold rounded-xl transition duration-200 cursor-pointer ${
                    mode === 'login'
                      ? 'bg-[#01422e] text-white shadow-sm'
                      : 'text-gray-700 hover:text-[#01422e]'
                  }`}
                >
                  Customer Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError('');
                    setSuccess('');
                  }}
                  className={`flex-1 py-2.5 text-xs font-bold rounded-xl transition duration-200 cursor-pointer ${
                    mode === 'register'
                      ? 'bg-[#01422e] text-white shadow-sm'
                      : 'text-gray-700 hover:text-[#01422e]'
                  }`}
                >
                  Create New Account
                </button>
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="mb-5 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2.5 shadow-2xs">
                <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Success Message */}
            {success && (
              <div className="mb-5 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold flex items-center gap-2.5 shadow-2xs">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>{success}</span>
              </div>
            )}

            {/* 1. SIGN IN FORM */}
            {mode === 'login' && (
              <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-gray-700 mb-1.5">Registered Email</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 absolute left-3.5 top-3 text-gray-400" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full pl-10 pr-4 py-2.5 sm:py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#01422e]/25 focus:border-[#01422e] font-medium bg-white"
                      required
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block font-bold text-gray-700">Account Password</label>
                    <button
                      type="button"
                      onClick={() => {
                        setError('');
                        setSuccess('');
                        setMode('forgot');
                      }}
                      className="text-[11px] text-agri-gold-dark hover:text-[#01422e] font-bold transition hover:underline cursor-pointer"
                    >
                      Forgot Password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 absolute left-3.5 top-3 text-gray-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-10 py-2.5 sm:py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#01422e]/25 focus:border-[#01422e] bg-white"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-3 text-gray-400 hover:text-gray-600 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full relative overflow-hidden group py-3 px-6 bg-[#01422e] hover:bg-[#025a3f] active:scale-[0.99] text-white font-bold text-xs sm:text-sm rounded-xl shadow-md transition duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <span>{loading ? 'Authenticating...' : 'Sign In to Agrivedam'}</span>
                    <ArrowRight className="w-4 h-4 text-agri-gold transition-transform group-hover:translate-x-1" />
                  </button>
                </div>
              </form>
            )}

            {/* 2. REGISTRATION FORM */}
            {mode === 'register' && (
              <form onSubmit={handleRegisterSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-gray-700 mb-1.5">Pura Naam (Full Name)</label>
                  <div className="relative">
                    <User className="w-4 h-4 absolute left-3.5 top-3 text-gray-400" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Ramesh Kumar Sharma"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#01422e]/25 focus:border-[#01422e] font-medium bg-white"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1.5">Mobile Number (For Delivery Updates)</label>
                  <div className="relative">
                    <Phone className="w-4 h-4 absolute left-3.5 top-3 text-gray-400" />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#01422e]/25 focus:border-[#01422e] font-medium bg-white"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1.5">Email Address</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 absolute left-3.5 top-3 text-gray-400" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#01422e]/25 focus:border-[#01422e] font-medium bg-white"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1.5">Create Secure Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 absolute left-3.5 top-3 text-gray-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#01422e]/25 focus:border-[#01422e] bg-white"
                      required
                      minLength={6}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-3 text-gray-400 hover:text-gray-600 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-[11px] text-gray-500 mt-1">Minimum 6 characters (digits, letters, or symbols).</p>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full relative overflow-hidden group py-3 px-6 bg-[#01422e] hover:bg-[#025a3f] active:scale-[0.99] text-white font-bold text-xs sm:text-sm rounded-xl shadow-md transition duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <span>{loading ? 'Creating account...' : 'Complete Registration'}</span>
                    <ArrowRight className="w-4 h-4 text-agri-gold transition-transform group-hover:translate-x-1" />
                  </button>
                </div>
              </form>
            )}

            {/* 3. FORGOT PASSWORD (STEP 1: EMAIL) */}
            {mode === 'forgot' && (
              <form onSubmit={handleForgotSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-gray-700 mb-1.5">Registered Email Address</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 absolute left-3.5 top-3 text-gray-400" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#01422e]/25 focus:border-[#01422e] font-medium bg-white"
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 bg-[#01422e] hover:bg-[#025a3f] text-white font-bold rounded-xl shadow transition cursor-pointer"
                >
                  {loading ? 'Sending OTP...' : 'Send Verification OTP'}
                </button>

                <div className="text-center pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setSuccess('');
                      setMode('login');
                    }}
                    className="text-xs text-gray-500 hover:text-[#01422e] font-semibold cursor-pointer underline underline-offset-2"
                  >
                    Return to Customer Sign In
                  </button>
                </div>
              </form>
            )}

            {/* 4. VERIFY OTP AND SIGN IN (STEP 2) */}
            {mode === 'otp' && (
              <div className="space-y-4 text-xs">
                <form onSubmit={handleOtpResetSubmit} className="space-y-4" autoComplete="off">
                  {/* Fake inputs to prevent browser autofill capturing OTP input */}
                  <input type="text" style={{ display: 'none' }} tabIndex={-1} autoComplete="username" />
                  <input type="password" style={{ display: 'none' }} tabIndex={-1} autoComplete="current-password" />

                  <div>
                    <label className="block font-bold text-gray-700 mb-1.5">Enter 6-Digit OTP</label>
                    <div className="relative">
                      <input
                        type="text"
                        name="agri_customer_otp"
                        id="agri_customer_otp_input"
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
                        className="w-full pl-4 pr-14 py-2.5 rounded-xl border border-gray-300 font-mono text-center tracking-widest text-lg font-bold focus:outline-none focus:ring-2 focus:ring-[#01422e]/25 focus:border-[#01422e] bg-white text-gray-900"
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
                    disabled={loading}
                    className="w-full py-3 bg-[#01422e] hover:bg-[#025a3f] text-white font-bold rounded-xl shadow transition cursor-pointer flex items-center justify-center gap-2"
                  >
                    {loading ? 'Verifying & Signing In...' : 'Verify OTP & Sign In'}
                  </button>

                  <div className="text-center pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setError('');
                        setSuccess('');
                        setMode('login');
                      }}
                      className="text-xs text-gray-500 hover:text-[#01422e] font-semibold cursor-pointer underline underline-offset-2"
                    >
                      Return to Customer Sign In
                    </button>
                  </div>
                </form>
              </div>
            )}


          </div>

        </div>
      </main>

      <Footer />
    </>
  );
}
