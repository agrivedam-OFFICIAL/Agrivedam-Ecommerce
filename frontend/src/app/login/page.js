"use client";

import React, { useState, useEffect, useRef } from 'react';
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
  RotateCcw,
  Wallet,
  ArrowLeft
} from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const {
    login,
    registerWithOtp,
    sendLoginOtp,
    verifyLoginOtp,
    sendRegisterOtp,
    forgotPassword,
    resetPassword,
    isAuthenticated,
    isAdmin
  } = useAuth();

  // Mode: 'login' | 'register' | 'forgot'
  const [mode, setMode] = useState('login');

  // Input states
  const [loginChannel, setLoginChannel] = useState('email'); // 'email' | 'sms'
  const [emailAddress, setEmailAddress] = useState('');
  const [loginPhone, setLoginPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [loginWithPasswordOnly, setLoginWithPasswordOnly] = useState(false);

  // Registration fields
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(false);

  // Forgot password field
  const [forgotChannel, setForgotChannel] = useState('email'); // 'email' | 'sms'
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotPhone, setForgotPhone] = useState('');
  const [newPassword, setNewPassword] = useState('');

  // 6-digit OTP state
  const [otpSent, setOtpSent] = useState(false);
  const [maskedDestination, setMaskedDestination] = useState('');
  const [maskedRegEmail, setMaskedRegEmail] = useState('');
  const [maskedRegPhone, setMaskedRegPhone] = useState('');
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [smsOtpDigits, setSmsOtpDigits] = useState(['', '', '', '', '', '']);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [smsResendCooldown, setSmsResendCooldown] = useState(0);

  // Feedback states
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(''), 5000);
    return () => clearTimeout(t);
  }, [error]);

  useEffect(() => {
    if (!success) return;
    const t = setTimeout(() => setSuccess(''), 5000);
    return () => clearTimeout(t);
  }, [success]);

  const otpInputRefs = useRef([]);
  const smsOtpInputRefs = useRef([]);

  // Redirect if already logged in
  useEffect(() => {
    if (isAuthenticated) {
      if (isAdmin) {
        router.push('/admin');
      } else {
        router.push('/profile');
      }
    }
  }, [isAuthenticated, isAdmin, router]);

  // Resend cooldown timers
  useEffect(() => {
    let timer;
    if (resendCooldown > 0) {
      timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  useEffect(() => {
    let timer;
    if (smsResendCooldown > 0) {
      timer = setTimeout(() => setSmsResendCooldown(smsResendCooldown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [smsResendCooldown]);

  // Reset states on mode switch
  const handleSwitchMode = (newMode) => {
    setMode(newMode);
    setOtpSent(false);
    setOtpDigits(['', '', '', '', '', '']);
    setSmsOtpDigits(['', '', '', '', '', '']);
    setError('');
    setSuccess('');
    setLoginWithPasswordOnly(false);
  };

  // Parameterized OTP box handler (works for Email OTP & Mobile SMS OTP rows)
  const updateOtpDigitsAt = (setter, refs, currentDigits, index, value) => {
    const cleaned = value.replace(/\D/g, '');
    const newDigits = [...currentDigits];

    if (cleaned.length > 1) {
      const pasted = cleaned.slice(0, 6).split('');
      for (let i = 0; i < 6; i++) {
        newDigits[i] = pasted[i] || '';
      }
      setter(newDigits);
      const nextIndex = Math.min(pasted.length, 5);
      refs.current[nextIndex]?.focus();
      return;
    }

    newDigits[index] = cleaned;
    setter(newDigits);

    if (cleaned && index < 5) {
      refs.current[index + 1]?.focus();
    }
  };

  const handleOtpDigitChange = (index, value) => {
    updateOtpDigitsAt(setOtpDigits, otpInputRefs, otpDigits, index, value);
  };

  const handleOtpKeyDown = (index, e, digitsArr = otpDigits, refs = otpInputRefs) => {
    if (e.key === 'Backspace' && !digitsArr[index] && index > 0) {
      refs.current[index - 1]?.focus();
    }
  };

  // --- 1. SEND LOGIN OTP (Supports Email OTP or SMS OTP) ---
  const handleSendLoginOtp = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setError('');
    setSuccess('');

    const isSms = loginChannel === 'sms';
    const identifier = isSms ? loginPhone.replace(/\D/g, '') : emailAddress.trim().toLowerCase();

    if (isSms) {
      if (identifier.length !== 10) {
        setError('Please enter your valid 10-digit registered mobile number.');
        return;
      }
    } else if (!identifier || !identifier.includes('@')) {
      setError('Please enter your registered email address.');
      return;
    }

    setLoading(true);
    try {
      const res = await sendLoginOtp({ identifier, type: isSms ? 'sms' : 'email' });
      if (res && res.success) {
        setOtpSent(true);
        setMaskedDestination(res.maskedDestination || (isSms ? `+91 ${identifier}` : identifier));
        setResendCooldown(30);
        setSuccess(
          isSms
            ? `SMS OTP sent to ${res.maskedDestination || `+91 ${identifier}`}`
            : `Email OTP sent to ${res.maskedDestination || identifier}`
        );
        setTimeout(() => otpInputRefs.current[0]?.focus(), 150);
      } else {
        setError(res?.message || 'Failed to send OTP. Please verify your details.');
      }
    } catch (err) {
      setError('Connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // --- 2. VERIFY LOGIN OTP ---
  const handleVerifyLoginOtp = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const otpCode = otpDigits.join('');
    if (otpCode.length !== 6) {
      setError('Please enter the complete 6-digit verification code.');
      return;
    }

    const isSms = loginChannel === 'sms';
    const identifier = isSms ? loginPhone.replace(/\D/g, '') : emailAddress.trim().toLowerCase();

    setLoading(true);
    try {
      const res = await verifyLoginOtp({ identifier, otp: otpCode, type: isSms ? 'sms' : 'email' });
      if (res && res.success) {
        setSuccess('Login successful! Redirecting to your account...');
        setTimeout(() => router.push('/profile'), 400);
      } else {
        setError(res?.message || 'Invalid or expired OTP. Please try again.');
      }
    } catch (err) {
      setError('Verification failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // --- 3. PASSWORD FALLBACK LOGIN ---
  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const identifier = emailAddress.trim();
    if (!identifier || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setLoading(true);
    try {
      const res = await login(identifier, password);
      if (res && res.success) {
        setSuccess('Welcome back! Logging you in...');
        setTimeout(() => router.push('/profile'), 400);
      } else {
        setError(res?.message || 'Invalid credentials. Please verify your password.');
      }
    } catch (err) {
      setError('Login failed. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  // --- 4. REGISTRATION WITH DUAL OTP (EMAIL + MOBILE SMS) ---
  const handleSendRegisterOtp = async (e, resendType = 'both') => {
    if (e && e.preventDefault) e.preventDefault();
    setError('');
    setSuccess('');

    const cleanEmail = regEmail.trim().toLowerCase();
    const cleanPhone = regPhone.replace(/\D/g, '');
    if (!regName.trim() || !cleanPhone || !cleanEmail || !regPassword) {
      setError('Please fill in all registration fields.');
      return;
    }

    if (regPassword.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (cleanPhone.length !== 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }

    if (!cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      setError('Please enter a valid email address for OTP verification.');
      return;
    }

    if (!acceptedTerms) {
      setError('Please accept the Terms & Conditions and Privacy Policy.');
      return;
    }

    setLoading(true);
    try {
      const res = await sendRegisterOtp({
        email: cleanEmail,
        phone: cleanPhone,
        name: regName.trim(),
        type: resendType
      });
      if (res && res.success) {
        setOtpSent(true);
        if (res.maskedEmail) setMaskedRegEmail(res.maskedEmail);
        if (res.maskedPhone) setMaskedRegPhone(res.maskedPhone);
        setMaskedDestination(res.maskedDestination || `${cleanEmail} & +91 ${cleanPhone}`);
        if (resendType === 'email') {
          setResendCooldown(30);
          setSuccess(`Email OTP resent to ${res.maskedEmail || cleanEmail}`);
        } else if (resendType === 'sms') {
          setSmsResendCooldown(30);
          setSuccess(`SMS OTP resent to ${res.maskedPhone || `+91 ${cleanPhone}`}`);
        } else {
          setResendCooldown(30);
          setSmsResendCooldown(30);
          setSuccess(res.message || `Verification OTPs sent to Email and +91 ${cleanPhone}`);
          setTimeout(() => otpInputRefs.current[0]?.focus(), 150);
        }
      } else {
        setError(res?.message || 'Registration failed. Email or mobile may already be registered.');
      }
    } catch (err) {
      setError('Connection failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyRegister = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const emailOtpCode = otpDigits.join('');
    const smsOtpCode = smsOtpDigits.join('');
    if (emailOtpCode.length !== 6) {
      setError('Please enter the 6-digit Email OTP.');
      return;
    }
    if (smsOtpCode.length !== 6) {
      setError('Please enter the 6-digit Mobile SMS OTP.');
      return;
    }

    setLoading(true);
    try {
      const res = await registerWithOtp({
        name: regName,
        phone: regPhone,
        email: regEmail,
        password: regPassword,
        emailOtp: emailOtpCode,
        smsOtp: smsOtpCode,
        otp: emailOtpCode,
        acceptedTerms,
        marketingConsent
      });

      if (res && res.success) {
        setSuccess('Registration successful! Email & Mobile verified. ₹250 welcome credit added!');
        setTimeout(() => router.push('/profile'), 400);
      } else {
        setError(res?.message || 'Verification failed. Please check Email & SMS OTPs.');
      }
    } catch (err) {
      setError('Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // --- 5. FORGOT PASSWORD (Supports Email OTP or SMS OTP) ---
  const handleSendForgotOtp = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setError('');
    setSuccess('');

    const isSms = forgotChannel === 'sms';
    const targetIdentifier = isSms ? forgotPhone.replace(/\D/g, '') : forgotEmail.trim().toLowerCase();

    if (isSms) {
      if (targetIdentifier.length !== 10) {
        setError('Please enter your registered 10-digit mobile number.');
        return;
      }
    } else if (!targetIdentifier || !targetIdentifier.includes('@')) {
      setError('Please enter your registered email address.');
      return;
    }

    setLoading(true);
    try {
      const res = await forgotPassword({ identifier: targetIdentifier, channel: isSms ? 'sms' : 'email' });
      if (res && res.success) {
        setOtpSent(true);
        setMaskedDestination(res.maskedDestination || (isSms ? `+91 ${targetIdentifier}` : targetIdentifier));
        setResendCooldown(30);
        setSuccess(res.message || 'Password reset OTP sent.');
        setTimeout(() => otpInputRefs.current[0]?.focus(), 150);
      } else {
        setError(res?.message || `No registered account found with this ${isSms ? 'mobile number' : 'email'}.`);
      }
    } catch (err) {
      setError('Failed to send OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const otpCode = otpDigits.join('');
    if (otpCode.length !== 6) {
      setError('Please enter the 6-digit OTP.');
      return;
    }

    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }

    const targetIdentifier = forgotChannel === 'sms' ? forgotPhone.replace(/\D/g, '') : forgotEmail.trim().toLowerCase();

    setLoading(true);
    try {
      const res = await resetPassword({ identifier: targetIdentifier, otp: otpCode, newPassword });
      if (res && res.success) {
        setSuccess('Password updated successfully! Please log in.');
        setTimeout(() => handleSwitchMode('login'), 1200);
      } else {
        setError(res?.message || 'Password reset failed.');
      }
    } catch (err) {
      setError('Error resetting password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-[#fcfbf9] dark:bg-[#0c1410] py-8 sm:py-14 px-4 sm:px-6 transition-colors duration-200">
        <div className="max-w-md mx-auto">
          {/* BRAND HEADER */}
          <div className="text-center mb-6">
            <Link href="/" className="inline-block transition-transform hover:scale-105">
              <div className="flex items-center justify-center gap-2">
                <Image
                  src="/logo.png"
                  alt="Agrivedam Logo"
                  width={52}
                  height={52}
                  className="h-10 sm:h-12 w-auto object-contain flex-shrink-0"
                  priority
                />
                <span className="font-agrivedam-logo text-2xl sm:text-3xl text-[#113c1a] dark:text-emerald-400 leading-none">
                  AGRIVEDAM
                </span>
              </div>
            </Link>
            <p className="font-agrivedam-tagline text-[10px] sm:text-xs uppercase text-[#ecac10] font-semibold mt-1">
              For Better Tomorrow
            </p>
          </div>

          {/* MAIN CARD */}
          <div className="bg-white dark:bg-[#121c17] rounded-3xl shadow-xl border border-[#eedccd] dark:border-emerald-950 p-6 sm:p-8 relative overflow-hidden transition-colors">
            {/* Top decorative gradient bar */}
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#01422e] via-[#ecac10] to-[#01422e]" />

            {/* ERROR / SUCCESS ALERTS */}
            {error && (
              <div className="mb-5 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs sm:text-sm flex items-start gap-2.5 animate-fadeIn">
                <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0 text-red-500" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="mb-5 p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs sm:text-sm flex items-start gap-2.5 animate-fadeIn">
                <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>{success}</span>
              </div>
            )}

            {/* ========================================================= */}
            {/* VIEW 1: CUSTOMER LOGIN (Page 5 Wireframe)                */}
            {/* ========================================================= */}
            {mode === 'login' && (
              <div>
                <div className="text-center mb-6">
                  <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#01422e] dark:text-emerald-300">
                    Welcome back
                  </h1>
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-1">
                    Sign in to your account
                  </p>
                </div>

                {!otpSent ? (
                  <>
                    {!loginWithPasswordOnly ? (
                      /* EMAIL / SMS OTP LOGIN SELECTOR */
                      <form onSubmit={handleSendLoginOtp} className="space-y-4">
                        <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#f5efe6] dark:bg-[#0a120e] border border-[#dfcbba] dark:border-emerald-950">
                          <button
                            type="button"
                            onClick={() => {
                              setLoginChannel('email');
                              setError('');
                            }}
                            className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                              loginChannel === 'email'
                                ? 'bg-[#01422e] text-white shadow-xs'
                                : 'text-gray-600 dark:text-gray-300 hover:text-[#01422e]'
                            }`}
                          >
                            <Mail className="w-3.5 h-3.5" />
                            <span>Email OTP</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setLoginChannel('sms');
                              setError('');
                            }}
                            className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                              loginChannel === 'sms'
                                ? 'bg-[#01422e] text-white shadow-xs'
                                : 'text-gray-600 dark:text-gray-300 hover:text-[#01422e]'
                            }`}
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>SMS OTP</span>
                          </button>
                        </div>

                        {loginChannel === 'email' ? (
                          <div>
                            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                              Registered Email Address
                            </label>
                            <div className="relative">
                              <input
                                type="email"
                                value={emailAddress}
                                onChange={(e) => setEmailAddress(e.target.value)}
                                placeholder="name@example.com"
                                className="w-full pl-10 pr-4 py-3 rounded-2xl border border-gray-300 dark:border-emerald-900 bg-white dark:bg-[#0a120e] text-sm text-gray-900 dark:text-white outline-none focus:border-[#01422e] focus:ring-2 focus:ring-[#01422e]/20 transition"
                                required
                              />
                              <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                            </div>
                          </div>
                        ) : (
                          <div>
                            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                              Registered Mobile Number
                            </label>
                            <div className="flex items-center rounded-2xl border border-gray-300 dark:border-emerald-900 bg-white dark:bg-[#0a120e] overflow-hidden focus-within:border-[#01422e] focus-within:ring-2 focus-within:ring-[#01422e]/20 transition">
                              <span className="px-3.5 py-3 bg-[#f8f5f0] dark:bg-[#121c17] text-gray-600 dark:text-gray-300 font-bold text-xs border-r border-gray-200 dark:border-emerald-900">
                                +91
                              </span>
                              <input
                                type="tel"
                                maxLength={10}
                                value={loginPhone}
                                onChange={(e) => setLoginPhone(e.target.value.replace(/\D/g, ''))}
                                placeholder="10-digit mobile number"
                                className="w-full px-3.5 py-3 text-sm text-gray-900 dark:text-white bg-transparent outline-none font-medium"
                                required
                              />
                            </div>
                          </div>
                        )}

                        <button
                          type="submit"
                          disabled={loading}
                          className="w-full py-3.5 bg-[#01422e] hover:bg-[#02563c] text-white font-bold rounded-2xl text-sm transition-all shadow-md hover:shadow-lg disabled:opacity-60 cursor-pointer flex items-center justify-center gap-2"
                        >
                          {loading ? 'Sending OTP...' : (loginChannel === 'sms' ? 'Send SMS OTP' : 'Send Email OTP')}
                          {!loading && <ArrowRight className="w-4 h-4" />}
                        </button>

                        <div className="pt-2 flex items-center justify-between text-xs">
                          <button
                            type="button"
                            onClick={() => setLoginWithPasswordOnly(true)}
                            className="text-[#01422e] dark:text-emerald-400 font-semibold hover:underline cursor-pointer"
                          >
                            Sign in with Password
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSwitchMode('forgot')}
                            className="text-gray-500 dark:text-gray-400 font-semibold hover:text-[#01422e] hover:underline cursor-pointer"
                          >
                            Forgot password?
                          </button>
                        </div>
                      </form>
                    ) : (
                      /* PASSWORD FALLBACK LOGIN (Email Only) */
                      <form onSubmit={handlePasswordLogin} className="space-y-4">
                        <div>
                          <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                            Email Address
                          </label>
                          <input
                            type="email"
                            value={emailAddress}
                            onChange={(e) => setEmailAddress(e.target.value)}
                            placeholder="Email address"
                            className="w-full px-4 py-3 rounded-2xl border border-gray-300 dark:border-emerald-900 bg-white dark:bg-[#0a120e] text-sm text-gray-900 dark:text-white outline-none focus:border-[#01422e]"
                            required
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                              Password
                            </label>
                            <button
                              type="button"
                              onClick={() => handleSwitchMode('forgot')}
                              className="text-[11px] text-[#01422e] dark:text-emerald-400 hover:underline"
                            >
                              Forgot password?
                            </button>
                          </div>
                          <div className="relative">
                            <input
                              type={showPassword ? 'text' : 'password'}
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              placeholder="••••••••"
                              className="w-full px-4 py-3 pr-10 rounded-2xl border border-gray-300 dark:border-emerald-900 bg-white dark:bg-[#0a120e] text-sm text-gray-900 dark:text-white outline-none focus:border-[#01422e]"
                              required
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword(!showPassword)}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                            >
                              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={loading}
                          className="w-full py-3.5 bg-[#01422e] hover:bg-[#02563c] text-white font-bold rounded-2xl text-sm transition-all shadow-md cursor-pointer"
                        >
                          {loading ? 'Signing in...' : 'Sign In with Password'}
                        </button>

                        <div className="pt-2 text-center">
                          <button
                            type="button"
                            onClick={() => setLoginWithPasswordOnly(false)}
                            className="text-xs text-[#01422e] dark:text-emerald-400 font-semibold hover:underline"
                          >
                            ← Back to OTP Login
                          </button>
                        </div>
                      </form>
                    )}
                  </>
                ) : (
                  /* 6-DIGIT OTP VERIFICATION BOXES (Page 5 Wireframe) */
                  <form onSubmit={handleVerifyLoginOtp} className="space-y-5 animate-fadeIn">
                    <div className="text-center">
                      <p className="text-xs font-medium text-gray-600 dark:text-gray-400">
                        Enter 6-digit verification code sent to:
                      </p>
                      <p className="font-bold text-sm text-[#01422e] dark:text-emerald-300 mt-0.5 tracking-wide">
                        {maskedDestination}
                      </p>
                    </div>

                    {/* 6 Digit Input Grid */}
                    <div className="flex justify-center items-center gap-2 sm:gap-3">
                      {otpDigits.map((digit, idx) => (
                        <input
                          key={idx}
                          ref={(el) => (otpInputRefs.current[idx] = el)}
                          type="text"
                          inputMode="numeric"
                          maxLength={1}
                          value={digit}
                          onChange={(e) => handleOtpDigitChange(idx, e.target.value)}
                          onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                          className="w-11 h-13 sm:w-12 sm:h-14 text-center text-xl font-extrabold rounded-2xl border-2 border-gray-300 dark:border-emerald-900 bg-white dark:bg-[#0b1410] text-[#01422e] dark:text-white outline-none focus:border-[#01422e] focus:ring-2 focus:ring-[#01422e]/30 transition shadow-inner"
                        />
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs px-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setOtpSent(false);
                          setOtpDigits(['', '', '', '', '', '']);
                        }}
                        className="min-h-[36px] px-2 py-1.5 rounded-lg text-[#01422e] dark:text-emerald-400 font-semibold hover:bg-[#f5efe6] dark:hover:bg-emerald-950/60 inline-flex items-center gap-1.5 cursor-pointer touch-manipulation select-none transition"
                      >
                        <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                        <span>{loginChannel === 'sms' ? 'Change mobile' : 'Change email'}</span>
                      </button>

                      {resendCooldown > 0 ? (
                        <span className="min-h-[36px] inline-flex items-center px-2 py-1.5 text-gray-400 font-medium">
                          Resend OTP in {resendCooldown}s
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={handleSendLoginOtp}
                          disabled={loading}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#f5efe6] hover:bg-[#ebdecb] dark:bg-emerald-950/60 dark:hover:bg-emerald-900 text-[#01422e] dark:text-emerald-300 font-bold inline-flex items-center gap-1.5 cursor-pointer touch-manipulation select-none disabled:opacity-50 transition"
                        >
                          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                          <span>Resend OTP</span>
                        </button>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={loading || otpDigits.join('').length !== 6}
                      className="w-full py-3.5 bg-[#01422e] hover:bg-[#02563c] text-white font-bold rounded-2xl text-sm transition-all shadow-md hover:shadow-lg disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
                    >
                      {loading ? 'Verifying...' : 'Verify & Login'}
                      {!loading && <ArrowRight className="w-4 h-4" />}
                    </button>
                  </form>
                )}

                {/* BOTTOM REGISTRATION LINK */}
                <div className="mt-8 pt-5 border-t border-gray-100 dark:border-emerald-950 text-center">
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    New customer?{' '}
                    <button
                      type="button"
                      onClick={() => handleSwitchMode('register')}
                      className="font-bold text-[#01422e] dark:text-emerald-400 hover:underline cursor-pointer"
                    >
                      Register here
                    </button>
                  </p>
                </div>
              </div>
            )}

            {/* ========================================================= */}
            {/* VIEW 2: NEW CUSTOMER REGISTRATION                        */}
            {/* ========================================================= */}
            {mode === 'register' && (
              <div>
                <div className="text-center mb-6">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[#01422e] dark:text-amber-300 text-xs font-bold mb-2">
                    <Sparkles className="w-3.5 h-3.5 text-[#ecac10]" />
                    <span>Get ₹250 Welcome Store Credit</span>
                  </div>
                  <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#01422e] dark:text-emerald-300">
                    Create an Account
                  </h1>
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-1">
                    Join Agrivedam for farm-fresh Vedic organic staples
                  </p>
                </div>

                {!otpSent ? (
                  <form onSubmit={handleSendRegisterOtp} className="space-y-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        placeholder="Your full name"
                        className="w-full px-4 py-2.5 rounded-2xl border border-gray-300 dark:border-emerald-900 bg-white dark:bg-[#0a120e] text-sm text-gray-900 dark:text-white outline-none focus:border-[#01422e]"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                        Mobile Number *
                      </label>
                      <div className="flex items-center rounded-2xl border border-gray-300 dark:border-emerald-900 bg-white dark:bg-[#0a120e] overflow-hidden focus-within:border-[#01422e]">
                        <span className="px-3 py-2.5 bg-[#f8f5f0] dark:bg-[#121c17] text-gray-600 dark:text-gray-300 font-bold text-xs border-r border-gray-200 dark:border-emerald-900">
                          +91
                        </span>
                        <input
                          type="tel"
                          maxLength={10}
                          value={regPhone}
                          onChange={(e) => setRegPhone(e.target.value.replace(/\D/g, ''))}
                          placeholder="10-digit mobile number"
                          className="w-full px-3 py-2.5 text-sm text-gray-900 dark:text-white bg-transparent outline-none font-medium"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                        Email Address (for Email OTP Verification) *
                      </label>
                      <input
                        type="email"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder="name@example.com"
                        className="w-full px-4 py-2.5 rounded-2xl border border-gray-300 dark:border-emerald-900 bg-white dark:bg-[#0a120e] text-sm text-gray-900 dark:text-white outline-none focus:border-[#01422e]"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                        Password (min 6 characters) *
                      </label>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          placeholder="Create strong password"
                          className="w-full px-4 py-2.5 pr-10 rounded-2xl border border-gray-300 dark:border-emerald-900 bg-white dark:bg-[#0a120e] text-sm text-gray-900 dark:text-white outline-none focus:border-[#01422e]"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {/* MANDATORY TERMS CHECKBOX */}
                    <label className="flex items-start gap-2 text-xs text-gray-600 dark:text-gray-400 pt-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={acceptedTerms}
                        onChange={(e) => setAcceptedTerms(e.target.checked)}
                        className="mt-0.5 w-4 h-4 text-[#01422e] rounded border-gray-300 focus:ring-[#01422e]"
                        required
                      />
                      <span>
                        I agree to Agrivedam&apos;s{' '}
                        <Link href="/terms" className="text-[#01422e] dark:text-emerald-400 font-semibold underline">
                          Terms & Conditions
                        </Link>{' '}
                        and{' '}
                        <Link href="/privacy" className="text-[#01422e] dark:text-emerald-400 font-semibold underline">
                          Privacy Policy
                        </Link>.
                      </span>
                    </label>

                    {/* OPTIONAL MARKETING CONSENT CHECKBOX */}
                    <label className="flex items-start gap-2 text-xs text-gray-600 dark:text-gray-400 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={marketingConsent}
                        onChange={(e) => setMarketingConsent(e.target.checked)}
                        className="mt-0.5 w-4 h-4 text-[#01422e] rounded border-gray-300 focus:ring-[#01422e]"
                      />
                      <span>
                        Receive farm harvest updates and exclusive offers via WhatsApp / SMS (Optional).
                      </span>
                    </label>

                    <button
                      type="submit"
                      disabled={loading || !acceptedTerms}
                      className="w-full py-3.5 bg-[#01422e] hover:bg-[#02563c] text-white font-bold rounded-2xl text-sm transition-all shadow-md hover:shadow-lg disabled:opacity-50 cursor-pointer touch-manipulation flex items-center justify-center gap-2 mt-4"
                    >
                      {loading ? 'Sending Email & SMS OTPs...' : 'Verify Email & Mobile OTP'}
                      {!loading && <ArrowRight className="w-4 h-4" />}
                    </button>
                  </form>
                ) : (
                  /* DUAL REGISTRATION OTP CONFIRMATION (EMAIL + SMS) */
                  <form onSubmit={handleVerifyRegister} className="space-y-4 animate-fadeIn">
                    <div className="p-3.5 rounded-2xl bg-[#fbf8f3] dark:bg-[#0a140f] border border-[#e6d8c5] dark:border-emerald-900 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-[#01422e] dark:text-emerald-300 flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5" />
                          <span>Email OTP ({maskedRegEmail || regEmail})</span>
                        </span>
                        {resendCooldown > 0 ? (
                          <span className="text-[11px] text-gray-400 font-medium">{resendCooldown}s</span>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => handleSendRegisterOtp(e, 'email')}
                            disabled={loading}
                            className="text-[11px] font-bold text-[#01422e] dark:text-emerald-300 hover:underline cursor-pointer"
                          >
                            Resend Email
                          </button>
                        )}
                      </div>
                      <div className="flex justify-center items-center gap-1.5 sm:gap-2">
                        {otpDigits.map((digit, idx) => (
                          <input
                            key={`reg-email-${idx}`}
                            ref={(el) => (otpInputRefs.current[idx] = el)}
                            type="text"
                            inputMode="numeric"
                            maxLength={1}
                            value={digit}
                            onChange={(e) => updateOtpDigitsAt(setOtpDigits, otpInputRefs, otpDigits, idx, e.target.value)}
                            onKeyDown={(e) => handleOtpKeyDown(idx, e, otpDigits, otpInputRefs)}
                            className="w-9 h-11 sm:w-11 sm:h-12 text-center text-lg font-extrabold rounded-xl border-2 border-gray-300 dark:border-emerald-900 bg-white dark:bg-[#0b1410] text-[#01422e] dark:text-white outline-none focus:border-[#01422e] focus:ring-2 focus:ring-[#01422e]/30 transition shadow-inner"
                          />
                        ))}
                      </div>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-[#fbf8f3] dark:bg-[#0a140f] border border-[#e6d8c5] dark:border-emerald-900 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-[#01422e] dark:text-emerald-300 flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5" />
                          <span>Mobile SMS OTP ({maskedRegPhone || `+91 ${regPhone}`})</span>
                        </span>
                        {smsResendCooldown > 0 ? (
                          <span className="text-[11px] text-gray-400 font-medium">{smsResendCooldown}s</span>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => handleSendRegisterOtp(e, 'sms')}
                            disabled={loading}
                            className="text-[11px] font-bold text-[#01422e] dark:text-emerald-300 hover:underline cursor-pointer"
                          >
                            Resend SMS
                          </button>
                        )}
                      </div>
                      <div className="flex justify-center items-center gap-1.5 sm:gap-2">
                        {smsOtpDigits.map((digit, idx) => (
                          <input
                            key={`reg-sms-${idx}`}
                            ref={(el) => (smsOtpInputRefs.current[idx] = el)}
                            type="text"
                            inputMode="numeric"
                            maxLength={1}
                            value={digit}
                            onChange={(e) => updateOtpDigitsAt(setSmsOtpDigits, smsOtpInputRefs, smsOtpDigits, idx, e.target.value)}
                            onKeyDown={(e) => handleOtpKeyDown(idx, e, smsOtpDigits, smsOtpInputRefs)}
                            className="w-9 h-11 sm:w-11 sm:h-12 text-center text-lg font-extrabold rounded-xl border-2 border-gray-300 dark:border-emerald-900 bg-white dark:bg-[#0b1410] text-[#01422e] dark:text-white outline-none focus:border-[#01422e] focus:ring-2 focus:ring-[#01422e]/30 transition shadow-inner"
                          />
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-xs px-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setOtpSent(false);
                          setOtpDigits(['', '', '', '', '', '']);
                          setSmsOtpDigits(['', '', '', '', '', '']);
                        }}
                        className="min-h-[36px] px-2 py-1.5 rounded-lg text-[#01422e] dark:text-emerald-400 font-semibold hover:bg-[#f5efe6] dark:hover:bg-emerald-950/60 inline-flex items-center gap-1.5 cursor-pointer touch-manipulation select-none transition"
                      >
                        <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                        <span>Edit details</span>
                      </button>

                      {resendCooldown > 0 && smsResendCooldown > 0 ? (
                        <span className="text-gray-400 font-medium">Wait {Math.min(resendCooldown, smsResendCooldown)}s</span>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => handleSendRegisterOtp(e, 'both')}
                          disabled={loading}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#f5efe6] hover:bg-[#ebdecb] dark:bg-emerald-950/60 dark:hover:bg-emerald-900 text-[#01422e] dark:text-emerald-300 font-bold inline-flex items-center gap-1.5 cursor-pointer touch-manipulation select-none disabled:opacity-50 transition"
                        >
                          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                          <span>Resend Both</span>
                        </button>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={loading || otpDigits.join('').length !== 6 || smsOtpDigits.join('').length !== 6}
                      className="w-full py-3.5 bg-[#01422e] hover:bg-[#02563c] text-white font-bold rounded-2xl text-sm transition-all shadow-md hover:shadow-lg disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
                    >
                      {loading ? 'Verifying & Creating...' : 'Verify Both OTPs & Create Account'}
                      {!loading && <Check className="w-4 h-4" />}
                    </button>
                  </form>
                )}

                <div className="mt-6 pt-5 border-t border-gray-100 dark:border-emerald-950 text-center">
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => handleSwitchMode('login')}
                      className="font-bold text-[#01422e] dark:text-emerald-400 hover:underline cursor-pointer"
                    >
                      Sign In
                    </button>
                  </p>
                </div>
              </div>
            )}

            {/* ========================================================= */}
            {/* VIEW 3: FORGOT PASSWORD                                  */}
            {/* ========================================================= */}
            {mode === 'forgot' && (
              <div>
                <div className="text-center mb-6">
                  <h1 className="font-serif text-2xl font-bold text-[#01422e] dark:text-emerald-300">
                    Reset Password
                  </h1>
                  <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                    Choose Email OTP or SMS OTP to reset your password
                  </p>
                </div>

                {!otpSent ? (
                  <form onSubmit={handleSendForgotOtp} className="space-y-4">
                    <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#f5efe6] dark:bg-[#0a120e] border border-[#dfcbba] dark:border-emerald-950">
                      <button
                        type="button"
                        onClick={() => {
                          setForgotChannel('email');
                          setError('');
                        }}
                        className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                          forgotChannel === 'email'
                            ? 'bg-[#01422e] text-white shadow-xs'
                            : 'text-gray-600 dark:text-gray-300 hover:text-[#01422e]'
                        }`}
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>Email OTP</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setForgotChannel('sms');
                          setError('');
                        }}
                        className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                          forgotChannel === 'sms'
                            ? 'bg-[#01422e] text-white shadow-xs'
                            : 'text-gray-600 dark:text-gray-300 hover:text-[#01422e]'
                        }`}
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>SMS OTP</span>
                      </button>
                    </div>

                    {forgotChannel === 'email' ? (
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                          Registered Email Address
                        </label>
                        <input
                          type="email"
                          value={forgotEmail}
                          onChange={(e) => setForgotEmail(e.target.value)}
                          placeholder="name@example.com"
                          className="w-full px-4 py-3 rounded-2xl border border-gray-300 dark:border-emerald-900 bg-white dark:bg-[#0a120e] text-sm text-gray-900 dark:text-white outline-none focus:border-[#01422e]"
                          required
                        />
                      </div>
                    ) : (
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                          Registered Mobile Number
                        </label>
                        <div className="flex items-center rounded-2xl border border-gray-300 dark:border-emerald-900 bg-white dark:bg-[#0a120e] overflow-hidden focus-within:border-[#01422e]">
                          <span className="px-3.5 py-3 bg-[#f8f5f0] dark:bg-[#121c17] text-gray-600 dark:text-gray-300 font-bold text-xs border-r border-gray-200 dark:border-emerald-900">
                            +91
                          </span>
                          <input
                            type="tel"
                            maxLength={10}
                            value={forgotPhone}
                            onChange={(e) => setForgotPhone(e.target.value.replace(/\D/g, ''))}
                            placeholder="10-digit mobile number"
                            className="w-full px-3.5 py-3 text-sm text-gray-900 dark:text-white bg-transparent outline-none font-medium"
                            required
                          />
                        </div>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3.5 bg-[#01422e] hover:bg-[#02563c] text-white font-bold rounded-2xl text-sm transition-all shadow-md cursor-pointer flex items-center justify-center gap-2"
                    >
                      {loading ? 'Sending OTP...' : (forgotChannel === 'sms' ? 'Send SMS OTP' : 'Send Email OTP')}
                      {!loading && <ArrowRight className="w-4 h-4" />}
                    </button>

                    <div className="pt-2 text-center">
                      <button
                        type="button"
                        onClick={() => handleSwitchMode('login')}
                        className="text-xs text-[#01422e] dark:text-emerald-400 font-semibold hover:underline"
                      >
                        ← Back to Sign In
                      </button>
                    </div>
                  </form>
                ) : (
                  <form onSubmit={handleResetPassword} className="space-y-4 animate-fadeIn">
                    <div className="text-center mb-2">
                      <p className="text-xs text-gray-500">
                        Enter code sent to <strong>{maskedDestination}</strong>
                      </p>
                    </div>

                    <div className="flex justify-center items-center gap-2">
                      {otpDigits.map((digit, idx) => (
                        <input
                          key={idx}
                          ref={(el) => (otpInputRefs.current[idx] = el)}
                          type="text"
                          inputMode="numeric"
                          maxLength={1}
                          value={digit}
                          onChange={(e) => handleOtpDigitChange(idx, e.target.value)}
                          onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                          className="w-10 h-12 text-center text-lg font-bold rounded-xl border-2 border-gray-300 dark:border-emerald-900 bg-white dark:bg-[#0b1410] text-[#01422e] dark:text-white outline-none focus:border-[#01422e]"
                        />
                      ))}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                        New Password (min 6 characters)
                      </label>
                      <div className="relative">
                        <input
                          type={showNewPassword ? 'text' : 'password'}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Enter new password"
                          className="w-full px-4 py-2.5 pr-11 rounded-2xl border border-gray-300 dark:border-emerald-900 bg-white dark:bg-[#0a120e] text-sm text-gray-900 dark:text-white outline-none focus:border-[#01422e]"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword((prev) => !prev)}
                          aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                          title={showNewPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#01422e] dark:hover:text-emerald-300 cursor-pointer"
                        >
                          {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs px-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setOtpSent(false);
                          setOtpDigits(['', '', '', '', '', '']);
                        }}
                        className="min-h-[36px] px-2 py-1.5 rounded-lg text-[#01422e] dark:text-emerald-400 font-semibold hover:bg-[#f5efe6] dark:hover:bg-emerald-950/60 inline-flex items-center gap-1.5 cursor-pointer touch-manipulation select-none transition"
                      >
                        <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                        <span>{loginChannel === 'sms' ? 'Change mobile' : 'Change email'}</span>
                      </button>

                      {resendCooldown > 0 ? (
                        <span className="min-h-[36px] inline-flex items-center px-2 py-1.5 text-gray-400 font-medium">
                          Resend in {resendCooldown}s
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={handleSendForgotOtp}
                          disabled={loading}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#f5efe6] hover:bg-[#ebdecb] dark:bg-emerald-950/60 dark:hover:bg-emerald-900 text-[#01422e] dark:text-emerald-300 font-bold inline-flex items-center gap-1.5 cursor-pointer touch-manipulation select-none disabled:opacity-50 transition"
                        >
                          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                          <span>Resend OTP</span>
                        </button>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={loading || otpDigits.join('').length !== 6}
                      className="w-full py-3 bg-[#01422e] hover:bg-[#02563c] text-white font-bold rounded-2xl text-sm transition-all shadow-md cursor-pointer disabled:opacity-50 touch-manipulation"
                    >
                      {loading ? 'Updating Password...' : 'Save New Password & Log In'}
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>

          {/* PRIVACY & TERMS FOOTER LINKS (Page 5 Wireframe) */}
          <div className="mt-6 text-center text-xs text-gray-500 dark:text-gray-400 space-x-3">
            <Link href="/privacy" className="hover:text-[#01422e] dark:hover:text-emerald-400 underline">
              Privacy Policy
            </Link>
            <span>|</span>
            <Link href="/terms" className="hover:text-[#01422e] dark:hover:text-emerald-400 underline">
              Terms
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
