"use client";

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../context/AuthContext';
import {
  X,
  Phone,
  ShieldAlert,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Sparkles,
  ArrowLeft
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

export default function AuthModal() {
  const router = useRouter();
  const {
    authModalOpen,
    setAuthModalOpen,
    authModalMessage,
    setAuthModalMessage,
    registerWithOtp,
    sendLoginOtp,
    verifyLoginOtp,
    sendRegisterOtp
  } = useAuth();

  // Mode: 'login' | 'register'
  const [mode, setMode] = useState('login');

  // Mobile Number States (10-digit Indian mobile)
  const [loginPhone, setLoginPhone] = useState('');
  const [regPhone, setRegPhone] = useState('');

  // 6-digit OTP states
  const [otpSent, setOtpSent] = useState(false);
  const [maskedDestination, setMaskedDestination] = useState('');
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [resendCooldown, setResendCooldown] = useState(0);

  // UI state
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const otpInputRefs = useRef([]);

  const handleClose = () => {
    setAuthModalOpen(false);
    if (setAuthModalMessage) setAuthModalMessage('');
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('agrivedam_post_auth_redirect');
    }
    setError('');
    setSuccess('');
    setOtpSent(false);
    setOtpDigits(['', '', '', '', '', '']);
  };

  const completeAuthSuccess = () => {
    let redirectPath = '';
    if (typeof window !== 'undefined') {
      redirectPath = sessionStorage.getItem('agrivedam_post_auth_redirect') || '';
      sessionStorage.removeItem('agrivedam_post_auth_redirect');
    }
    setAuthModalOpen(false);
    if (setAuthModalMessage) setAuthModalMessage('');
    setError('');
    setSuccess('');
    setOtpSent(false);
    setOtpDigits(['', '', '', '', '', '']);
    if (redirectPath) {
      router.push(redirectPath);
    }
  };

  useEffect(() => {
    if (authModalOpen) {
      setError('');
      setSuccess('');
    }
  }, [authModalOpen]);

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

  useEffect(() => {
    let timer;
    if (resendCooldown > 0) {
      timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  if (!authModalOpen) return null;

  const handleSwitchMode = (m) => {
    setMode(m);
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

  // Send 2Factor SMS OTP for Login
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
        setError(res?.message || 'Failed to send SMS OTP.');
      }
    } catch (err) {
      setError('Connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Verify Login SMS OTP
  const handleVerifyLoginOtp = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const otpCode = otpDigits.join('');
    if (otpCode.length !== 6) {
      setError('Please enter the 6-digit SMS OTP.');
      return;
    }

    const cleanPhone = loginPhone.replace(/\D/g, '');
    setLoading(true);
    try {
      const res = await verifyLoginOtp({ identifier: cleanPhone, otp: otpCode, type: 'sms' });
      if (res && res.success) {
        setSuccess('Login successful!');
        setTimeout(() => completeAuthSuccess(), 350);
      } else {
        setError(res?.message || 'Invalid or expired OTP.');
      }
    } catch (err) {
      setError('Verification failed.');
    } finally {
      setLoading(false);
    }
  };

  // Send 2Factor SMS OTP for Signup (Mobile Number only)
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
        setSuccess(res.message || `SMS OTP sent to +91 ${cleanPhone}`);
        setTimeout(() => otpInputRefs.current[0]?.focus(), 150);
      } else {
        setError(res?.message || 'Registration failed.');
      }
    } catch (err) {
      setError('Connection error.');
    } finally {
      setLoading(false);
    }
  };

  // Verify Signup SMS OTP & Create Account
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
        setSuccess('Signup successful! ₹250 welcome store credit added.');
        setTimeout(() => completeAuthSuccess(), 350);
      } else {
        setError(res?.message || 'Invalid or expired SMS OTP.');
      }
    } catch (err) {
      setError('Error during registration.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
      <div className="bg-white dark:bg-[#121c17] w-full max-w-md rounded-3xl p-6 sm:p-7 relative shadow-2xl border border-[#eedccd] dark:border-emerald-950 overflow-y-auto max-h-[92vh]">
        {/* Top bar */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#01422e] via-[#ecac10] to-[#01422e]" />

        <button
          onClick={handleClose}
          className="absolute top-4 right-4 p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-full hover:bg-gray-100 dark:hover:bg-emerald-950 transition cursor-pointer"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Brand Mini Header */}
        <div className="flex flex-col items-center mb-4">
          <Image
            src="/logo.png"
            alt="Agrivedam Logo"
            width={40}
            height={40}
            className="h-9 w-auto object-contain mb-1"
          />
          <span className="font-agrivedam-logo text-xl text-[#113c1a] dark:text-emerald-400 tracking-wide">
            AGRIVEDAM
          </span>
        </div>

        {/* Mode Switcher Tabs: Login | Sign Up */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#f5efe6] dark:bg-[#0a120e] border border-[#dfcbba] dark:border-emerald-950 mb-4">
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

        {/* Custom Reason Alert Banner */}
        {authModalMessage && (
          <div className={`mb-4 p-3 rounded-xl text-xs flex items-start gap-2 border ${
            authModalMessage.toLowerCase().includes('blocked')
              ? 'bg-red-50 border-red-200 text-red-700'
              : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300'
          }`}>
            <ShieldAlert className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span>{authModalMessage}</span>
          </div>
        )}

        {/* ALERTS */}
        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0 text-red-500" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-200 text-xs flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0 text-emerald-600" />
            <span>{success}</span>
          </div>
        )}

        {/* ======================================================== */}
        {/* LOGIN VIEW (MOBILE NO. + 2FACTOR SMS OTP ONLY)           */}
        {/* ======================================================== */}
        {mode === 'login' && (
          <div>
            <div className="text-center mb-4">
              <h2 className="font-serif text-xl font-bold text-[#01422e] dark:text-emerald-300">
                Welcome Back
              </h2>
              <p className="text-xs text-gray-500">Enter your registered mobile number to receive SMS OTP</p>
            </div>

            {!otpSent ? (
              <form onSubmit={handleSendLoginOtp} className="space-y-4">
                <div className="flex items-center rounded-2xl border border-gray-300 dark:border-emerald-900 overflow-hidden bg-white dark:bg-[#0a120e] focus-within:border-[#01422e] focus-within:ring-2 focus-within:ring-[#01422e]/20">
                  <span className="px-3.5 py-2.5 bg-[#f8f5f0] dark:bg-[#121c17] text-gray-600 dark:text-gray-300 font-bold text-xs border-r border-gray-200 dark:border-emerald-900 flex items-center gap-1">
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
                    className="w-full px-3.5 py-2.5 text-sm text-gray-900 dark:text-white bg-transparent outline-none font-medium"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading || loginPhone.replace(/\D/g, '').length !== 10}
                  className="w-full py-3 bg-[#01422e] hover:bg-[#02563c] text-white font-bold rounded-2xl text-xs sm:text-sm transition shadow-sm cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <span>{loading ? 'Sending OTP...' : 'Send OTP'}</span>
                  {!loading && <ArrowRight className="w-4 h-4" />}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyLoginOtp} className="space-y-4 animate-fadeIn">
                <div className="text-center">
                  <p className="text-xs text-gray-500">Enter 6-digit SMS OTP sent to:</p>
                  <p className="font-bold text-xs sm:text-sm text-[#01422e] dark:text-emerald-300 mt-0.5">
                    {maskedDestination}
                  </p>
                </div>

                <div className="flex justify-center items-center gap-1.5 sm:gap-2">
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
                      className="w-9 h-11 sm:w-11 sm:h-12 text-center text-lg font-extrabold rounded-xl border-2 border-gray-300 dark:border-emerald-900 bg-white dark:bg-[#0b1410] text-[#01422e] dark:text-white outline-none focus:border-[#01422e]"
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
                      Resend in {resendCooldown}s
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
                  className="w-full py-3 bg-[#01422e] hover:bg-[#02563c] text-white font-bold rounded-2xl text-xs sm:text-sm transition shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {loading ? 'Verifying...' : 'Verify & Login'}
                </button>
              </form>
            )}

            <div className="mt-5 pt-4 border-t border-gray-100 dark:border-emerald-950 text-center">
              <p className="text-xs text-gray-500">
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

        {/* ======================================================== */}
        {/* SIGN UP VIEW (MOBILE NO. + 2FACTOR SMS OTP ONLY)         */}
        {/* ======================================================== */}
        {mode === 'register' && (
          <div>
            <div className="text-center mb-4">
              <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/40 text-[#01422e] dark:text-amber-300 text-[11px] font-bold mb-1">
                <Sparkles className="w-3 h-3 text-[#ecac10]" />
                <span>₹250 Welcome Credit</span>
              </div>
              <h2 className="font-serif text-xl font-bold text-[#01422e] dark:text-emerald-300">
                Create Your Account
              </h2>
              <p className="text-xs text-gray-500">Quick signup using only your mobile number</p>
            </div>

            {!otpSent ? (
              <form onSubmit={handleSendRegisterOtp} className="space-y-4">
                <div className="flex items-center rounded-2xl border border-gray-300 dark:border-emerald-900 overflow-hidden bg-white dark:bg-[#0a120e] focus-within:border-[#01422e] focus-within:ring-2 focus-within:ring-[#01422e]/20">
                  <span className="px-3.5 py-2.5 bg-[#f8f5f0] dark:bg-[#121c17] text-gray-600 dark:text-gray-300 font-bold text-xs border-r border-gray-200 dark:border-emerald-900 flex items-center gap-1">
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
                    className="w-full px-3.5 py-2.5 text-sm text-gray-900 dark:text-white bg-transparent outline-none font-medium"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading || regPhone.replace(/\D/g, '').length !== 10}
                  className="w-full py-3 bg-[#01422e] hover:bg-[#02563c] text-white font-bold rounded-2xl text-xs sm:text-sm transition shadow-sm cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <span>{loading ? 'Sending SMS OTP...' : 'Send OTP'}</span>
                  {!loading && <ArrowRight className="w-4 h-4" />}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyRegister} className="space-y-4 animate-fadeIn">
                <div className="text-center">
                  <p className="text-xs text-gray-500">Enter 6-digit SMS OTP sent to:</p>
                  <p className="font-bold text-xs sm:text-sm text-[#01422e] dark:text-emerald-300 mt-0.5">
                    {maskedDestination}
                  </p>
                </div>

                <div className="flex justify-center items-center gap-1.5 sm:gap-2">
                  {otpDigits.map((digit, idx) => (
                    <input
                      key={`modal-reg-sms-${idx}`}
                      ref={(el) => (otpInputRefs.current[idx] = el)}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpDigitChange(idx, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                      className="w-9 h-11 sm:w-11 sm:h-12 text-center text-lg font-extrabold rounded-xl border-2 border-gray-300 dark:border-emerald-900 bg-white dark:bg-[#0b1410] text-[#01422e] dark:text-white outline-none focus:border-[#01422e]"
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
                    className="min-h-[36px] px-2 py-1.5 rounded-lg text-[#01422e] dark:text-emerald-400 font-semibold hover:bg-[#f5efe6] dark:hover:bg-emerald-950/60 inline-flex items-center gap-1 cursor-pointer transition"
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
                  className="w-full py-3 bg-[#01422e] hover:bg-[#02563c] text-white font-bold rounded-2xl text-xs sm:text-sm transition shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {loading ? 'Verifying & Signing Up...' : 'Verify OTP & Sign Up'}
                </button>
              </form>
            )}

            <div className="mt-4 pt-3 border-t border-gray-100 dark:border-emerald-950 text-center">
              <p className="text-xs text-gray-500">
                Already registered?{' '}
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

        {/* BOTTOM TERMS & PRIVACY */}
        <div className="mt-4 text-center text-[10px] text-gray-400 space-x-2">
          <Link href="/privacy" onClick={handleClose} className="hover:underline">Privacy Policy</Link>
          <span>•</span>
          <Link href="/terms" onClick={handleClose} className="hover:underline">Terms of Service</Link>
        </div>
      </div>
    </div>
  );
}
