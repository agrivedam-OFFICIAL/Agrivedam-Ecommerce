"use client";

import React, { useState, useEffect, useRef } from 'react';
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
  AlertCircle,
  RotateCcw,
  Sparkles,
  Check,
  ArrowLeft
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

export default function AuthModal() {
  const {
    authModalOpen,
    setAuthModalOpen,
    authModalMessage,
    setAuthModalMessage,
    login,
    registerWithOtp,
    sendLoginOtp,
    verifyLoginOtp,
    sendRegisterOtp,
    forgotPassword,
    resetPassword
  } = useAuth();

  // Mode: 'login' | 'register' | 'forgot'
  const [mode, setMode] = useState('login');

  // Form states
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
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(false);

  // Forgot password
  const [forgotChannel, setForgotChannel] = useState('email'); // 'email' | 'sms'
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotPhone, setForgotPhone] = useState('');
  const [newPassword, setNewPassword] = useState('');

  // 6-digit OTP states
  const [otpSent, setOtpSent] = useState(false);
  const [maskedDestination, setMaskedDestination] = useState('');
  const [maskedRegEmail, setMaskedRegEmail] = useState('');
  const [maskedRegPhone, setMaskedRegPhone] = useState('');
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [smsOtpDigits, setSmsOtpDigits] = useState(['', '', '', '', '', '']);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [smsResendCooldown, setSmsResendCooldown] = useState(0);

  // UI state
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const otpInputRefs = useRef([]);
  const smsOtpInputRefs = useRef([]);

  const handleClose = () => {
    setAuthModalOpen(false);
    if (setAuthModalMessage) setAuthModalMessage('');
    setError('');
    setSuccess('');
    setOtpSent(false);
    setOtpDigits(['', '', '', '', '', '']);
    setSmsOtpDigits(['', '', '', '', '', '']);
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

  if (!authModalOpen) return null;

  const handleSwitchMode = (m) => {
    setMode(m);
    setOtpSent(false);
    setOtpDigits(['', '', '', '', '', '']);
    setSmsOtpDigits(['', '', '', '', '', '']);
    setError('');
    setSuccess('');
    setLoginWithPasswordOnly(false);
  };

  // Parameterized OTP Box handler (Email OTP & SMS OTP)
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

  // Send Login OTP (Supports Email OTP or SMS OTP)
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
        setError(res?.message || 'Failed to send OTP.');
      }
    } catch (err) {
      setError('Connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Verify Login OTP
  const handleVerifyLoginOtp = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const otpCode = otpDigits.join('');
    if (otpCode.length !== 6) {
      setError('Please enter the 6-digit verification code.');
      return;
    }

    const isSms = loginChannel === 'sms';
    const identifier = isSms ? loginPhone.replace(/\D/g, '') : emailAddress.trim().toLowerCase();

    setLoading(true);
    try {
      const res = await verifyLoginOtp({ identifier, otp: otpCode, type: isSms ? 'sms' : 'email' });
      if (res && res.success) {
        setSuccess('Login successful!');
        setTimeout(() => handleClose(), 500);
      } else {
        setError(res?.message || 'Invalid or expired OTP.');
      }
    } catch (err) {
      setError('Verification failed.');
    } finally {
      setLoading(false);
    }
  };

  // Password fallback login
  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const identifier = emailAddress.trim();
    if (!identifier || !password) {
      setError('Please enter your email and password.');
      return;
    }

    setLoading(true);
    try {
      const res = await login(identifier, password);
      if (res && res.success) {
        handleClose();
      } else {
        setError(res?.message || 'Invalid credentials.');
      }
    } catch (err) {
      setError('Login failed.');
    } finally {
      setLoading(false);
    }
  };

  // Register send Dual OTP (Email OTP + SMS OTP)
  const handleSendRegisterOtp = async (e, resendType = 'both') => {
    if (e && e.preventDefault) e.preventDefault();
    setError('');
    setSuccess('');

    const cleanEmail = regEmail.trim().toLowerCase();
    const cleanPhone = regPhone.replace(/\D/g, '');
    if (!regName.trim() || !cleanPhone || !cleanEmail || !regPassword) {
      setError('Please fill all registration fields.');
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

    if (regPassword.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (!acceptedTerms) {
      setError('Please accept Terms & Conditions and Privacy Policy.');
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
          setSuccess(res.message || `OTPs sent to Email & +91 ${cleanPhone}`);
          setTimeout(() => otpInputRefs.current[0]?.focus(), 150);
        }
      } else {
        setError(res?.message || 'Registration failed.');
      }
    } catch (err) {
      setError('Connection error.');
    } finally {
      setLoading(false);
    }
  };

  // Verify Register (Both Email & SMS OTP)
  const handleVerifyRegister = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const emailOtpCode = otpDigits.join('');
    const smsOtpCode = smsOtpDigits.join('');
    if (emailOtpCode.length !== 6) {
      setError('Please enter 6-digit Email OTP.');
      return;
    }
    if (smsOtpCode.length !== 6) {
      setError('Please enter 6-digit Mobile SMS OTP.');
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
        setSuccess('Registration successful! Email & Mobile verified. ₹250 wallet credit added.');
        setTimeout(() => handleClose(), 500);
      } else {
        setError(res?.message || 'Registration failed.');
      }
    } catch (err) {
      setError('Error during registration.');
    } finally {
      setLoading(false);
    }
  };

  // Forgot Password (Supports Email OTP or SMS OTP)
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
      setError('Failed to send reset OTP.');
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
        setSuccess('Password updated successfully! Please sign in.');
        setTimeout(() => handleSwitchMode('login'), 1000);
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
      <div className="relative w-full max-w-md bg-white dark:bg-[#121c17] rounded-3xl shadow-2xl border border-[#eedccd] dark:border-emerald-950 p-6 sm:p-7 max-h-[92vh] overflow-y-auto">
        {/* CLOSE BUTTON */}
        <button
          onClick={handleClose}
          className="absolute right-4 top-4 p-2 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 rounded-full hover:bg-gray-100 dark:hover:bg-emerald-950 transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* LOGO & HEADING */}
        <div className="text-center mb-5">
          <div className="flex items-center justify-center gap-1.5 mb-1">
            <Image
              src="/logo.png"
              alt="Agrivedam Logo"
              width={38}
              height={38}
              className="h-8 sm:h-9 w-auto object-contain flex-shrink-0"
            />
            <span className="font-serif text-xl font-extrabold text-[#01422e] dark:text-emerald-400">
              AGRIVEDAM
            </span>
          </div>
          <p className="text-[11px] uppercase tracking-wider text-[#ecac10] font-semibold">
            Pure Organic Living
          </p>
        </div>

        {/* OPTIONAL AUTH PROMPT REASON */}
        {authModalMessage && (
          <div className="mb-4 p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-200 text-xs flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 flex-shrink-0 text-[#ecac10]" />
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
        {/* LOGIN VIEW                                               */}
        {/* ======================================================== */}
        {mode === 'login' && (
          <div>
            <div className="text-center mb-4">
              <h2 className="font-serif text-xl font-bold text-[#01422e] dark:text-emerald-300">
                Welcome back
              </h2>
              <p className="text-xs text-gray-500">Sign in to your account</p>
            </div>

            {!otpSent ? (
              <>
                {!loginWithPasswordOnly ? (
                  <form onSubmit={handleSendLoginOtp} className="space-y-3.5">
                    <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#f5efe6] dark:bg-[#0a120e] border border-[#dfcbba] dark:border-emerald-950">
                      <button
                        type="button"
                        onClick={() => {
                          setLoginChannel('email');
                          setError('');
                        }}
                        className={`py-1.5 px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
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
                        className={`py-1.5 px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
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
                      <div className="relative">
                        <input
                          type="email"
                          value={emailAddress}
                          onChange={(e) => setEmailAddress(e.target.value)}
                          placeholder="Enter registered email for OTP"
                          className="w-full pl-9 pr-4 py-2.5 rounded-2xl border border-gray-300 dark:border-emerald-900 text-sm text-gray-900 dark:text-white bg-white dark:bg-[#0a120e] outline-none"
                          required
                        />
                        <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      </div>
                    ) : (
                      <div className="flex items-center rounded-2xl border border-gray-300 dark:border-emerald-900 overflow-hidden bg-white dark:bg-[#0a120e]">
                        <span className="px-3 py-2.5 bg-[#f8f5f0] dark:bg-[#121c17] text-gray-600 dark:text-gray-300 font-bold text-xs border-r border-gray-200 dark:border-emerald-900">
                          +91
                        </span>
                        <input
                          type="tel"
                          maxLength={10}
                          value={loginPhone}
                          onChange={(e) => setLoginPhone(e.target.value.replace(/\D/g, ''))}
                          placeholder="10-digit registered mobile"
                          className="w-full px-3 py-2.5 text-sm text-gray-900 dark:text-white bg-transparent outline-none font-medium"
                          required
                        />
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3 bg-[#01422e] hover:bg-[#02563c] text-white font-bold rounded-2xl text-xs sm:text-sm transition shadow-sm cursor-pointer"
                    >
                      {loading ? 'Sending OTP...' : (loginChannel === 'sms' ? 'Send SMS OTP' : 'Send Email OTP')}
                    </button>

                    <div className="flex items-center justify-between pt-1 text-[11px]">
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
                  <form onSubmit={handlePasswordLogin} className="space-y-3">
                    <input
                      type="email"
                      value={emailAddress}
                      onChange={(e) => setEmailAddress(e.target.value)}
                      placeholder="Email address"
                      className="w-full px-3.5 py-2.5 rounded-2xl border border-gray-300 dark:border-emerald-900 text-sm text-gray-900 dark:text-white bg-white dark:bg-[#0a120e] outline-none"
                      required
                    />
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter password"
                        className="w-full px-3.5 py-2.5 pr-10 rounded-2xl border border-gray-300 dark:border-emerald-900 text-sm text-gray-900 dark:text-white bg-white dark:bg-[#0a120e] outline-none"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        title={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#01422e] dark:hover:text-emerald-300 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3 bg-[#01422e] hover:bg-[#02563c] text-white font-bold rounded-2xl text-xs sm:text-sm transition shadow-sm cursor-pointer"
                    >
                      {loading ? 'Signing in...' : 'Sign In'}
                    </button>

                    <div className="flex items-center justify-between pt-1 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setLoginWithPasswordOnly(false)}
                        className="text-[#01422e] dark:text-emerald-400 font-semibold hover:underline cursor-pointer"
                      >
                        ← Back to OTP Login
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
                )}
              </>
            ) : (
              /* OTP VERIFICATION VIEW */
              <form onSubmit={handleVerifyLoginOtp} className="space-y-4 animate-fadeIn">
                <div className="text-center">
                  <p className="text-xs text-gray-500">Enter verification code sent to:</p>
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
                  className="w-full py-3 bg-[#01422e] hover:bg-[#02563c] text-white font-bold rounded-2xl text-xs sm:text-sm transition shadow-sm cursor-pointer"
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
                  Register here
                </button>
              </p>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* REGISTRATION VIEW                                        */}
        {/* ======================================================== */}
        {mode === 'register' && (
          <div>
            <div className="text-center mb-4">
              <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/40 text-[#01422e] dark:text-amber-300 text-[11px] font-bold mb-1">
                <Sparkles className="w-3 h-3 text-[#ecac10]" />
                <span>₹250 Welcome Credit</span>
              </div>
              <h2 className="font-serif text-xl font-bold text-[#01422e] dark:text-emerald-300">
                Create an Account
              </h2>
            </div>

            {!otpSent ? (
              <form onSubmit={handleSendRegisterOtp} className="space-y-3">
                <input
                  type="text"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-gray-300 dark:border-emerald-900 text-xs sm:text-sm text-gray-900 dark:text-white bg-white dark:bg-[#0a120e] outline-none"
                  required
                />

                <div className="flex items-center rounded-2xl border border-gray-300 dark:border-emerald-900 overflow-hidden bg-white dark:bg-[#0a120e]">
                  <span className="px-3 py-2.5 bg-[#f8f5f0] dark:bg-[#121c17] text-gray-600 dark:text-gray-300 font-bold text-xs border-r border-gray-200 dark:border-emerald-900">
                    +91
                  </span>
                  <input
                    type="tel"
                    maxLength={10}
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value.replace(/\D/g, ''))}
                    placeholder="10-digit mobile number"
                    className="w-full px-3 py-2 text-xs sm:text-sm text-gray-900 dark:text-white bg-transparent outline-none font-medium"
                    required
                  />
                </div>

                <input
                  type="email"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="Email address"
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-gray-300 dark:border-emerald-900 text-xs sm:text-sm text-gray-900 dark:text-white bg-white dark:bg-[#0a120e] outline-none"
                  required
                />

                <div className="relative">
                  <input
                    type={showRegPassword ? 'text' : 'password'}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Password (min 6 chars)"
                    className="w-full px-3.5 py-2.5 pr-10 rounded-2xl border border-gray-300 dark:border-emerald-900 text-xs sm:text-sm text-gray-900 dark:text-white bg-white dark:bg-[#0a120e] outline-none"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPassword((prev) => !prev)}
                    aria-label={showRegPassword ? 'Hide password' : 'Show password'}
                    title={showRegPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#01422e] dark:hover:text-emerald-300 cursor-pointer"
                  >
                    {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                <label className="flex items-start gap-2 text-[11px] text-gray-600 dark:text-gray-400 pt-0.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className="mt-0.5 w-3.5 h-3.5 text-[#01422e] rounded"
                    required
                  />
                  <span>
                    I accept Terms & Conditions and Privacy Policy.
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={loading || !acceptedTerms}
                  className="w-full py-3 bg-[#01422e] hover:bg-[#02563c] text-white font-bold rounded-2xl text-xs sm:text-sm transition shadow-sm cursor-pointer disabled:opacity-50 touch-manipulation mt-2"
                >
                  {loading ? 'Sending Email & SMS OTPs...' : 'Verify Email & Mobile OTP'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyRegister} className="space-y-3.5 animate-fadeIn">
                <div className="p-3 rounded-2xl bg-[#fbf8f3] dark:bg-[#0a140f] border border-[#e6d8c5] dark:border-emerald-900 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold text-[#01422e] dark:text-emerald-300 truncate flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5 shrink-0" />
                      <span>Email OTP ({maskedRegEmail || regEmail})</span>
                    </span>
                    {resendCooldown > 0 ? (
                      <span className="text-gray-400 font-medium shrink-0">{resendCooldown}s</span>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => handleSendRegisterOtp(e, 'email')}
                        disabled={loading}
                        className="font-bold text-[#01422e] dark:text-emerald-300 hover:underline shrink-0 cursor-pointer"
                      >
                        Resend Email
                      </button>
                    )}
                  </div>
                  <div className="flex justify-center items-center gap-1.5 sm:gap-2">
                    {otpDigits.map((digit, idx) => (
                      <input
                        key={`modal-reg-email-${idx}`}
                        ref={(el) => (otpInputRefs.current[idx] = el)}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => updateOtpDigitsAt(setOtpDigits, otpInputRefs, otpDigits, idx, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(idx, e, otpDigits, otpInputRefs)}
                        className="w-9 h-10 sm:w-10 sm:h-11 text-center text-base font-extrabold rounded-xl border-2 border-gray-300 dark:border-emerald-900 bg-white dark:bg-[#0b1410] text-[#01422e] dark:text-white outline-none focus:border-[#01422e]"
                      />
                    ))}
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-[#fbf8f3] dark:bg-[#0a140f] border border-[#e6d8c5] dark:border-emerald-900 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold text-[#01422e] dark:text-emerald-300 truncate flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 shrink-0" />
                      <span>SMS OTP ({maskedRegPhone || `+91 ${regPhone}`})</span>
                    </span>
                    {smsResendCooldown > 0 ? (
                      <span className="text-gray-400 font-medium shrink-0">{smsResendCooldown}s</span>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => handleSendRegisterOtp(e, 'sms')}
                        disabled={loading}
                        className="font-bold text-[#01422e] dark:text-emerald-300 hover:underline shrink-0 cursor-pointer"
                      >
                        Resend SMS
                      </button>
                    )}
                  </div>
                  <div className="flex justify-center items-center gap-1.5 sm:gap-2">
                    {smsOtpDigits.map((digit, idx) => (
                      <input
                        key={`modal-reg-sms-${idx}`}
                        ref={(el) => (smsOtpInputRefs.current[idx] = el)}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => updateOtpDigitsAt(setSmsOtpDigits, smsOtpInputRefs, smsOtpDigits, idx, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(idx, e, smsOtpDigits, smsOtpInputRefs)}
                        className="w-9 h-10 sm:w-10 sm:h-11 text-center text-base font-extrabold rounded-xl border-2 border-gray-300 dark:border-emerald-900 bg-white dark:bg-[#0b1410] text-[#01422e] dark:text-white outline-none focus:border-[#01422e]"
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
                    className="min-h-[36px] px-2 py-1.5 rounded-lg text-[#01422e] dark:text-emerald-400 font-semibold hover:bg-[#f5efe6] dark:hover:bg-emerald-950/60 inline-flex items-center gap-1 cursor-pointer touch-manipulation select-none transition"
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
                  className="w-full py-3 bg-[#01422e] hover:bg-[#02563c] text-white font-bold rounded-2xl text-xs sm:text-sm transition shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {loading ? 'Verifying & Creating...' : 'Verify Both OTPs & Create Account'}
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
                  Sign In
                </button>
              </p>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* FORGOT PASSWORD VIEW (Supports Email OTP & SMS OTP)      */}
        {/* ======================================================== */}
        {mode === 'forgot' && (
          <div>
            <div className="text-center mb-4">
              <h2 className="font-serif text-xl font-bold text-[#01422e] dark:text-emerald-300">
                Reset Password
              </h2>
              <p className="text-xs text-gray-500">
                Choose Email OTP or SMS OTP to reset your password
              </p>
            </div>

            {!otpSent ? (
              <form onSubmit={handleSendForgotOtp} className="space-y-3.5">
                <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#f5efe6] dark:bg-[#0a120e] border border-[#dfcbba] dark:border-emerald-950">
                  <button
                    type="button"
                    onClick={() => {
                      setForgotChannel('email');
                      setError('');
                    }}
                    className={`py-1.5 px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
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
                    className={`py-1.5 px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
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
                  <div className="relative">
                    <input
                      type="email"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      placeholder="Registered email address"
                      className="w-full pl-9 pr-4 py-2.5 rounded-2xl border border-gray-300 dark:border-emerald-900 text-sm text-gray-900 dark:text-white bg-white dark:bg-[#0a120e] outline-none"
                      required
                    />
                    <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  </div>
                ) : (
                  <div className="flex items-center rounded-2xl border border-gray-300 dark:border-emerald-900 overflow-hidden bg-white dark:bg-[#0a120e]">
                    <span className="px-3 py-2.5 bg-[#f8f5f0] dark:bg-[#121c17] text-gray-600 dark:text-gray-300 font-bold text-xs border-r border-gray-200 dark:border-emerald-900">
                      +91
                    </span>
                    <input
                      type="tel"
                      maxLength={10}
                      value={forgotPhone}
                      onChange={(e) => setForgotPhone(e.target.value.replace(/\D/g, ''))}
                      placeholder="10-digit registered mobile"
                      className="w-full px-3 py-2.5 text-sm text-gray-900 dark:text-white bg-transparent outline-none font-medium"
                      required
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 bg-[#01422e] hover:bg-[#02563c] text-white font-bold rounded-2xl text-xs sm:text-sm transition shadow-sm cursor-pointer"
                >
                  {loading ? 'Sending OTP...' : (forgotChannel === 'sms' ? 'Send SMS OTP' : 'Send Email OTP')}
                </button>

                <div className="text-center pt-1">
                  <button
                    type="button"
                    onClick={() => handleSwitchMode('login')}
                    className="text-[11px] text-[#01422e] dark:text-emerald-400 font-semibold hover:underline cursor-pointer"
                  >
                    ← Back to Sign In
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleResetPassword} className="space-y-3.5 animate-fadeIn">
                <div className="text-center">
                  <p className="text-xs text-gray-500">Enter OTP sent to <strong>{maskedDestination}</strong></p>
                </div>

                <div className="flex justify-center items-center gap-1.5 sm:gap-2">
                  {otpDigits.map((digit, idx) => (
                    <input
                      key={`modal-forgot-${idx}`}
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

                <div className="relative">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="New password (min 6 chars)"
                    className="w-full px-3.5 py-2.5 pr-10 rounded-2xl border border-gray-300 dark:border-emerald-900 text-sm text-gray-900 dark:text-white bg-white dark:bg-[#0a120e] outline-none"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#01422e] dark:hover:text-emerald-300 cursor-pointer"
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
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
                    <span>{forgotChannel === 'sms' ? 'Change mobile' : 'Change email'}</span>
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
                  className="w-full py-3 bg-[#01422e] hover:bg-[#02563c] text-white font-bold rounded-2xl text-xs sm:text-sm transition shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {loading ? 'Updating Password...' : 'Save New Password & Log In'}
                </button>
              </form>
            )}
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
