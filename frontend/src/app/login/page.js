"use client";

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { useAuth } from '../../context/AuthContext';
import {
  Phone,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Check,
  RotateCcw,
  ArrowLeft
} from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const {
    registerWithOtp,
    sendLoginOtp,
    verifyLoginOtp,
    sendRegisterOtp,
    isAuthenticated,
    isAdmin
  } = useAuth();

  // Mode: 'login' | 'register'
  const [mode, setMode] = useState('login');

  // Mobile Number states
  const [loginPhone, setLoginPhone] = useState('');
  const [regPhone, setRegPhone] = useState('');

  // 6-digit OTP states
  const [otpSent, setOtpSent] = useState(false);
  const [maskedDestination, setMaskedDestination] = useState('');
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [resendCooldown, setResendCooldown] = useState(0);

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

  // Redirect if already logged in
  useEffect(() => {
    if (isAuthenticated) {
      if (isAdmin) {
        router.push('/admin');
      } else {
        const redirectTarget = typeof window !== 'undefined' ? sessionStorage.getItem('agrivedam_post_auth_redirect') : '';
        if (redirectTarget) {
          sessionStorage.removeItem('agrivedam_post_auth_redirect');
          router.push(redirectTarget);
        } else {
          router.push('/profile');
        }
      }
    }
  }, [isAuthenticated, isAdmin, router]);

  useEffect(() => {
    let timer;
    if (resendCooldown > 0) {
      timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const handleSwitchMode = (newMode) => {
    setMode(newMode);
    setOtpSent(false);
    setOtpDigits(['', '', '', '', '', '']);
    setError('');
    setSuccess('');
  };

  const handleOtpDigitChange = (index, value) => {
    const cleaned = value.replace(/\D/g, '');
    const newDigits = [...otpDigits];

    if (cleaned.length > 1) {
      const pasted = cleaned.slice(0, 6).split('');
      for (let i = 0; i < 6; i++) {
        newDigits[i] = pasted[i] || '';
      }
      setOtpDigits(newDigits);
      const nextIndex = Math.min(pasted.length, 5);
      otpInputRefs.current[nextIndex]?.focus();
      return;
    }

    newDigits[index] = cleaned;
    setOtpDigits(newDigits);

    if (cleaned && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  // --- 1. SEND LOGIN SMS OTP ---
  const handleSendLoginOtp = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setError('');
    setSuccess('');

    const cleanPhone = loginPhone.replace(/\D/g, '');
    if (cleanPhone.length !== 10) {
      setError('Please enter your valid 10-digit registered mobile number.');
      return;
    }

    setLoading(true);
    try {
      const res = await sendLoginOtp({ identifier: cleanPhone, type: 'sms' });
      if (res && res.success) {
        setOtpSent(true);
        setMaskedDestination(res.maskedDestination || `+91 ${cleanPhone}`);
        setResendCooldown(30);
        setSuccess(`SMS OTP sent to ${res.maskedDestination || `+91 ${cleanPhone}`}`);
        setTimeout(() => otpInputRefs.current[0]?.focus(), 150);
      } else {
        setError(res?.message || 'Failed to send SMS OTP. Please verify your mobile number.');
      }
    } catch (err) {
      setError('Connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // --- 2. VERIFY LOGIN SMS OTP ---
  const handleVerifyLoginOtp = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const otpCode = otpDigits.join('');
    if (otpCode.length !== 6) {
      setError('Please enter the complete 6-digit SMS verification code.');
      return;
    }

    const cleanPhone = loginPhone.replace(/\D/g, '');
    setLoading(true);
    try {
      const res = await verifyLoginOtp({ identifier: cleanPhone, otp: otpCode, type: 'sms' });
      if (res && res.success) {
        setSuccess('Login successful! Redirecting...');
      } else {
        setError(res?.message || 'Invalid or expired OTP. Please try again.');
      }
    } catch (err) {
      setError('Verification failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // --- 3. SEND SIGNUP SMS OTP ---
  const handleSendRegisterOtp = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setError('');
    setSuccess('');

    const cleanPhone = regPhone.replace(/\D/g, '');
    if (cleanPhone.length !== 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }

    setLoading(true);
    try {
      const res = await sendRegisterOtp({ phone: cleanPhone, identifier: cleanPhone });
      if (res && res.success) {
        setOtpSent(true);
        setMaskedDestination(res.maskedDestination || `+91 ${cleanPhone}`);
        setResendCooldown(30);
        setSuccess(res.message || `Verification OTP sent to +91 ${cleanPhone}`);
        setTimeout(() => otpInputRefs.current[0]?.focus(), 150);
      } else {
        setError(res?.message || 'Signup failed. Mobile number may already be registered.');
      }
    } catch (err) {
      setError('Connection failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // --- 4. VERIFY SIGNUP SMS OTP ---
  const handleVerifyRegister = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const smsOtpCode = otpDigits.join('');
    if (smsOtpCode.length !== 6) {
      setError('Please enter the 6-digit Mobile SMS OTP.');
      return;
    }

    const cleanPhone = regPhone.replace(/\D/g, '');
    setLoading(true);
    try {
      const res = await registerWithOtp({
        phone: cleanPhone,
        smsOtp: smsOtpCode,
        otp: smsOtpCode
      });

      if (res && res.success) {
        setSuccess('Registration successful! ₹250 welcome credit added!');
      } else {
        setError(res?.message || 'Verification failed. Please check the SMS OTP.');
      }
    } catch (err) {
      setError('Registration failed. Please try again.');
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
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#01422e] via-[#ecac10] to-[#01422e]" />

            {/* Mode Switcher Tabs: Login | Sign Up */}
            <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#f5efe6] dark:bg-[#0a120e] border border-[#dfcbba] dark:border-emerald-950 mb-5">
              <button
                type="button"
                onClick={() => handleSwitchMode('login')}
                className={`py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  mode === 'login'
                    ? 'bg-[#01422e] text-white shadow-xs'
                    : 'text-gray-600 dark:text-gray-300 hover:text-[#01422e]'
                }`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => handleSwitchMode('register')}
                className={`py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  mode === 'register'
                    ? 'bg-[#01422e] text-white shadow-xs'
                    : 'text-gray-600 dark:text-gray-300 hover:text-[#01422e]'
                }`}
              >
                Sign Up
              </button>
            </div>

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

            {/* VIEW 1: LOGIN (MOBILE + SMS OTP ONLY) */}
            {mode === 'login' && (
              <div>
                <div className="text-center mb-6">
                  <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#01422e] dark:text-emerald-300">
                    Welcome Back
                  </h1>
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-1">
                    Login using your registered Mobile Number &amp; SMS OTP
                  </p>
                </div>

                {!otpSent ? (
                  <form onSubmit={handleSendLoginOtp} className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                        Registered Mobile Number
                      </label>
                      <div className="flex items-center rounded-2xl border border-gray-300 dark:border-emerald-900 bg-white dark:bg-[#0a120e] overflow-hidden focus-within:border-[#01422e] focus-within:ring-2 focus-within:ring-[#01422e]/20 transition">
                        <span className="px-3.5 py-3 bg-[#f8f5f0] dark:bg-[#121c17] text-gray-600 dark:text-gray-300 font-bold text-xs border-r border-gray-200 dark:border-emerald-900 flex items-center gap-1">
                          <Phone className="w-3.5 h-3.5 text-agri-gold-dark" />
                          <span>+91</span>
                        </span>
                        <input
                          type="tel"
                          inputMode="numeric"
                          maxLength={10}
                          value={loginPhone}
                          onChange={(e) => setLoginPhone(e.target.value.replace(/\D/g, ''))}
                          placeholder="10-digit mobile number"
                          className="w-full px-3.5 py-3 text-sm text-gray-900 dark:text-white bg-transparent outline-none font-medium"
                          required
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading || loginPhone.replace(/\D/g, '').length !== 10}
                      className="w-full py-3.5 bg-[#01422e] hover:bg-[#02563c] text-white font-bold rounded-2xl text-sm transition-all shadow-md hover:shadow-lg disabled:opacity-60 cursor-pointer flex items-center justify-center gap-2"
                    >
                      <span>{loading ? 'Sending SMS OTP...' : 'Send OTP'}</span>
                      {!loading && <ArrowRight className="w-4 h-4" />}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleVerifyLoginOtp} className="space-y-5 animate-fadeIn">
                    <div className="text-center">
                      <p className="text-xs font-medium text-gray-600 dark:text-gray-400">
                        Enter 6-digit SMS OTP sent to:
                      </p>
                      <p className="font-bold text-sm text-[#01422e] dark:text-emerald-300 mt-0.5 tracking-wide">
                        {maskedDestination}
                      </p>
                    </div>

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
                        className="min-h-[36px] px-2 py-1.5 rounded-lg text-[#01422e] dark:text-emerald-400 font-semibold hover:bg-[#f5efe6] dark:hover:bg-emerald-950/60 inline-flex items-center gap-1.5 cursor-pointer transition"
                      >
                        <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                        <span>Change mobile</span>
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
                          className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#f5efe6] hover:bg-[#ebdecb] dark:bg-emerald-950/60 dark:hover:bg-emerald-900 text-[#01422e] dark:text-emerald-300 font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition"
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
                      <span>{loading ? 'Verifying...' : 'Verify & Login'}</span>
                      {!loading && <ArrowRight className="w-4 h-4" />}
                    </button>
                  </form>
                )}

                <div className="mt-8 pt-5 border-t border-gray-100 dark:border-emerald-950 text-center">
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    New customer?{' '}
                    <button
                      type="button"
                      onClick={() => handleSwitchMode('register')}
                      className="font-bold text-[#01422e] dark:text-emerald-400 hover:underline cursor-pointer"
                    >
                      Sign up with Mobile OTP
                    </button>
                  </p>
                </div>
              </div>
            )}

            {/* VIEW 2: NEW CUSTOMER SIGNUP (MOBILE + SMS OTP ONLY) */}
            {mode === 'register' && (
              <div>
                <div className="text-center mb-6">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[#01422e] dark:text-amber-300 text-xs font-bold mb-2">
                    <Sparkles className="w-3.5 h-3.5 text-[#ecac10]" />
                    <span>Get ₹250 Welcome Store Credit</span>
                  </div>
                  <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#01422e] dark:text-emerald-300">
                    Create Your Account
                  </h1>
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-1">
                    Enter your Mobile Number to receive instant SMS OTP
                  </p>
                </div>

                {!otpSent ? (
                  <form onSubmit={handleSendRegisterOtp} className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                        Mobile Number *
                      </label>
                      <div className="flex items-center rounded-2xl border border-gray-300 dark:border-emerald-900 bg-white dark:bg-[#0a120e] overflow-hidden focus-within:border-[#01422e] focus-within:ring-2 focus-within:ring-[#01422e]/20">
                        <span className="px-3.5 py-3 bg-[#f8f5f0] dark:bg-[#121c17] text-gray-600 dark:text-gray-300 font-bold text-xs border-r border-gray-200 dark:border-emerald-900 flex items-center gap-1">
                          <Phone className="w-3.5 h-3.5 text-agri-gold-dark" />
                          <span>+91</span>
                        </span>
                        <input
                          type="tel"
                          inputMode="numeric"
                          maxLength={10}
                          value={regPhone}
                          onChange={(e) => setRegPhone(e.target.value.replace(/\D/g, ''))}
                          placeholder="10-digit mobile number"
                          className="w-full px-3.5 py-3 text-sm text-gray-900 dark:text-white bg-transparent outline-none font-medium"
                          required
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading || regPhone.replace(/\D/g, '').length !== 10}
                      className="w-full py-3.5 bg-[#01422e] hover:bg-[#02563c] text-white font-bold rounded-2xl text-sm transition-all shadow-md hover:shadow-lg disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
                    >
                      <span>{loading ? 'Sending SMS OTP...' : 'Send OTP'}</span>
                      {!loading && <ArrowRight className="w-4 h-4" />}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleVerifyRegister} className="space-y-5 animate-fadeIn">
                    <div className="text-center">
                      <p className="text-xs font-medium text-gray-600 dark:text-gray-400">
                        Enter 6-digit SMS OTP sent to:
                      </p>
                      <p className="font-bold text-sm text-[#01422e] dark:text-emerald-300 mt-0.5 tracking-wide">
                        {maskedDestination}
                      </p>
                    </div>

                    <div className="flex justify-center items-center gap-2 sm:gap-3">
                      {otpDigits.map((digit, idx) => (
                        <input
                          key={`reg-sms-${idx}`}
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

                    <div className="flex items-center justify-between gap-2 text-xs px-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setOtpSent(false);
                          setOtpDigits(['', '', '', '', '', '']);
                        }}
                        className="min-h-[36px] px-2 py-1.5 rounded-lg text-[#01422e] dark:text-emerald-400 font-semibold hover:bg-[#f5efe6] dark:hover:bg-emerald-950/60 inline-flex items-center gap-1.5 cursor-pointer transition"
                      >
                        <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                        <span>Change mobile</span>
                      </button>

                      {resendCooldown > 0 ? (
                        <span className="text-gray-400 font-medium">Resend in {resendCooldown}s</span>
                      ) : (
                        <button
                          type="button"
                          onClick={handleSendRegisterOtp}
                          disabled={loading}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#f5efe6] hover:bg-[#ebdecb] dark:bg-emerald-950/60 dark:hover:bg-emerald-900 text-[#01422e] dark:text-emerald-300 font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition"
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
                      <span>{loading ? 'Verifying & Signing Up...' : 'Verify OTP & Sign Up'}</span>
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
                      Login with Mobile OTP
                    </button>
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* PRIVACY & TERMS FOOTER LINKS */}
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
