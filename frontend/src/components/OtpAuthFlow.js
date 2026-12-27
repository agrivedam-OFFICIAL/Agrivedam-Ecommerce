"use client";

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  RotateCcw,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function OtpAuthFlow({ onSuccess, onLinkNavigate }) {
  const { sendOtp, resendOtp, verifyOtp, completeOtpProfile, login } = useAuth();

  // step: 'mobile' | 'otp' | 'profile' | 'email'
  const [step, setStep] = useState('mobile');
  const [phone, setPhone] = useState('');
  const [maskedPhone, setMaskedPhone] = useState('');
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [registrationToken, setRegistrationToken] = useState('');

  // Screen 3 (new customer registration)
  const [fullName, setFullName] = useState('');
  const [profileEmail, setProfileEmail] = useState('');

  // Secondary option: Continue with Email
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const otpInputRefs = useRef([]);

  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(''), 6000);
    return () => clearTimeout(t);
  }, [error]);

  useEffect(() => {
    if (!success) return;
    const t = setTimeout(() => setSuccess(''), 5000);
    return () => clearTimeout(t);
  }, [success]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setTimeout(() => setResendCooldown((prev) => prev - 1), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  // Automatic OTP detection via WebOTP API where supported (Android Chrome / compatible browsers)
  useEffect(() => {
    if (step !== 'otp' || typeof window === 'undefined' || !('OTPCredential' in window) || !navigator?.credentials?.get) {
      return;
    }
    const ac = new AbortController();
    navigator.credentials
      .get({ otp: { transport: ['sms'] }, signal: ac.signal })
      .then((otpCred) => {
        const digits = String(otpCred?.code || '').replace(/\D/g, '').slice(0, 6);
        if (digits.length === 6) {
          setOtpDigits(digits.split(''));
        }
      })
      .catch(() => {});
    return () => ac.abort();
  }, [step]);

  const cleanPhone = phone.replace(/\D/g, '').slice(0, 10);
  const isValidMobile = /^[6-9]\d{9}$/.test(cleanPhone);

  const handleSendOtp = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setError('');
    setSuccess('');

    if (!isValidMobile) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    setLoading(true);
    try {
      const res = await sendOtp(cleanPhone);
      if (res && res.success) {
        setMaskedPhone(res.maskedPhone || res.maskedDestination || `+91 XXXXX XX${cleanPhone.slice(-3)}`);
        setResendCooldown(Number(res.resendInSeconds) || 30);
        setOtpDigits(['', '', '', '', '', '']);
        setStep('otp');
        setSuccess(res.message || `We've sent a 6-digit SMS OTP.`);
        setTimeout(() => otpInputRefs.current[0]?.focus(), 120);
      } else {
        setError(res?.message || 'Unable to send OTP. Please try again.');
        if (res?.retryAfterSeconds && res.retryAfterSeconds <= 60) {
          setResendCooldown(res.retryAfterSeconds);
        }
      }
    } catch {
      setError('Network error. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || loading) return;
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const res = await resendOtp(cleanPhone);
      if (res && res.success) {
        setOtpDigits(['', '', '', '', '', '']);
        setResendCooldown(Number(res.resendInSeconds) || 30);
        setSuccess('A new 6-digit SMS OTP has been sent to your mobile number.');
        setTimeout(() => otpInputRefs.current[0]?.focus(), 120);
      } else {
        setError(res?.message || 'Unable to resend OTP right now.');
        if (res?.retryAfterSeconds && res.retryAfterSeconds <= 60) {
          setResendCooldown(res.retryAfterSeconds);
        }
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleOtpDigitChange = (index, value) => {
    const cleaned = value.replace(/\D/g, '');
    const next = [...otpDigits];

    if (cleaned.length > 1) {
      const pasted = cleaned.slice(0, 6).split('');
      for (let i = 0; i < 6; i++) next[i] = pasted[i] || '';
      setOtpDigits(next);
      otpInputRefs.current[Math.min(pasted.length - 1, 5)]?.focus();
      return;
    }

    next[index] = cleaned;
    setOtpDigits(next);
    if (cleaned && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (e) => {
    const pasted = (e.clipboardData?.getData('text') || '').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const next = ['', '', '', '', '', ''];
    for (let i = 0; i < 6; i++) next[i] = pasted[i] || '';
    setOtpDigits(next);
    otpInputRefs.current[Math.min(pasted.length - 1, 5)]?.focus();
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const code = otpDigits.join('');
    if (code.length !== 6) {
      setError('Please enter the complete 6-digit OTP.');
      return;
    }

    setLoading(true);
    try {
      const res = await verifyOtp(cleanPhone, code);
      if (res && res.success) {
        if (res.requiresProfile && res.registrationToken) {
          setRegistrationToken(res.registrationToken);
          setMaskedPhone(res.maskedPhone || maskedPhone);
          setStep('profile');
          setSuccess('Mobile number verified! Just one quick step to finish.');
        } else {
          setSuccess('Verified! Logging you in...');
          if (onSuccess) setTimeout(() => onSuccess(res.user), 250);
        }
      } else {
        setError(res?.message || 'Incorrect or expired OTP. Please try again.');
      }
    } catch {
      setError('Verification failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteProfile = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const name = fullName.trim();
    if (name.length < 2) {
      setError('Please enter your full name.');
      return;
    }
    const emailTrim = profileEmail.trim();
    if (emailTrim && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrim)) {
      setError('Please enter a valid email address or leave it blank.');
      return;
    }

    setLoading(true);
    try {
      const res = await completeOtpProfile({
        registrationToken,
        fullName: name,
        email: emailTrim,
      });
      if (res && res.success) {
        setSuccess('Account created! Welcome to Agrivedam.');
        if (onSuccess) setTimeout(() => onSuccess(res.user), 250);
      } else {
        setError(res?.message || 'Could not create your account. Please try again.');
      }
    } catch {
      setError('Connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleEmailLogin = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!loginEmail.trim() || !loginPassword) {
      setError('Please enter your email address and password.');
      return;
    }

    setLoading(true);
    try {
      const res = await login(loginEmail.trim(), loginPassword);
      if (res && res.success) {
        setSuccess('Welcome back!');
        if (onSuccess) setTimeout(() => onSuccess(res.user), 200);
      } else {
        setError(res?.message || 'Invalid email or password.');
      }
    } catch {
      setError('Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="font-body text-[#01422E] dark:text-[#EEDCCD]">
      {/* Alerts */}
      {error && (
        <div
          role="alert"
          className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs sm:text-[13px] flex items-start gap-2"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0 text-red-500" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="mb-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-200 text-xs sm:text-[13px] flex items-start gap-2"
        >
          <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span>{success}</span>
        </div>
      )}

      {/* SCREEN 1: Login or Signup (Single Mobile Number Field) */}
      {step === 'mobile' && (
        <div className="space-y-5">
          <div className="text-center space-y-1">
            <h2 className="font-heading font-bold text-2xl text-[#01422E] dark:text-[#EEDCCD]">
              Welcome to Agrivedam
            </h2>
            <p className="text-sm text-[#01422E]/75 dark:text-[#EEDCCD]/75">
              Login or sign up with SMS OTP to continue.
            </p>
          </div>

          <form onSubmit={handleSendOtp} className="space-y-4">
            <div>
              <label htmlFor="otp-mobile-input" className="block text-xs font-semibold text-[#01422E] dark:text-[#EEDCCD]/90 mb-1.5">
                Mobile Number
              </label>
              <div className="flex items-center rounded-xl border border-[#01422E]/25 dark:border-[#EEDCCD]/25 bg-white dark:bg-[#14211B] overflow-hidden focus-within:border-[#01422E] focus-within:ring-2 focus-within:ring-[#01422E]/20 transition">
                <span className="px-3.5 py-3 bg-[#EEDCCD]/65 dark:bg-[#101A15] text-[#01422E] dark:text-[#EEDCCD] font-semibold text-sm border-r border-[#01422E]/15 dark:border-[#EEDCCD]/15 flex items-center gap-1.5 select-none flex-shrink-0">
                  <span aria-hidden="true">🇮🇳</span>
                  <span>+91</span>
                </span>
                <input
                  id="otp-mobile-input"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  maxLength={10}
                  value={cleanPhone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="Enter your mobile number"
                  className="w-full px-3.5 py-3 text-sm text-[#01422E] dark:text-[#EEDCCD] placeholder:text-[#01422E]/45 dark:placeholder:text-[#EEDCCD]/40 bg-transparent outline-none font-medium"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !isValidMobile}
              className="w-full min-h-[46px] py-3 bg-[#01422E] hover:bg-[#02563c] text-white font-semibold rounded-xl text-sm transition shadow-sm cursor-pointer disabled:opacity-55 flex items-center justify-center gap-2"
            >
              <span>{loading ? 'Sending OTP...' : 'Continue'}</span>
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          <div className="relative flex items-center justify-center">
            <span className="w-full border-t border-[#01422E]/15 dark:border-[#EEDCCD]/15" />
            <span className="px-3 text-[11px] font-medium uppercase tracking-wider text-[#01422E]/55 dark:text-[#EEDCCD]/55 bg-[#EEDCCD] dark:bg-[#0C1410] absolute">
              or
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              setError('');
              setSuccess('');
              setStep('email');
            }}
            className="w-full min-h-[44px] py-2.5 rounded-xl border border-[#01422E]/25 dark:border-[#EEDCCD]/25 bg-white/80 dark:bg-[#14211B] hover:bg-white dark:hover:bg-[#1a2b23] text-[#01422E] dark:text-[#EEDCCD] text-sm font-semibold inline-flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Mail className="w-4 h-4" />
            <span>Continue with Email</span>
          </button>

          <p className="text-center text-[11px] leading-relaxed text-[#01422E]/70 dark:text-[#EEDCCD]/65 pt-1">
            By continuing, you agree to our{' '}
            <Link href="/terms" onClick={onLinkNavigate} className="underline font-semibold hover:text-[#01422E]">
              Terms &amp; Conditions
            </Link>{' '}
            and{' '}
            <Link href="/privacy" onClick={onLinkNavigate} className="underline font-semibold hover:text-[#01422E]">
              Privacy Policy
            </Link>
            .
          </p>
        </div>
      )}

      {/* SCREEN 2: OTP Verification (6 individual boxes + paste + WebOTP + resend timer) */}
      {step === 'otp' && (
        <form onSubmit={handleVerifyOtp} className="space-y-5">
          <div className="text-center space-y-1">
            <h2 className="font-heading font-bold text-2xl text-[#01422E] dark:text-[#EEDCCD]">
              Verify Your Mobile Number
            </h2>
            <p className="text-sm text-[#01422E]/78 dark:text-[#EEDCCD]/75">
              We&apos;ve sent a 6-digit SMS OTP to <strong className="font-semibold text-[#01422E] dark:text-[#EEDCCD]">{maskedPhone}</strong>.
            </p>
          </div>

          <div
            className="flex justify-center items-center gap-2 sm:gap-2.5"
            onPaste={handleOtpPaste}
          >
            {otpDigits.map((digit, idx) => (
              <input
                key={idx}
                ref={(el) => (otpInputRefs.current[idx] = el)}
                type="text"
                inputMode="numeric"
                autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                maxLength={1}
                value={digit}
                aria-label={`OTP digit ${idx + 1}`}
                onChange={(e) => handleOtpDigitChange(idx, e.target.value)}
                onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                className="w-10 h-12 sm:w-12 sm:h-13 text-center text-lg sm:text-xl font-bold rounded-xl border-2 border-[#01422E]/25 dark:border-[#EEDCCD]/25 bg-white dark:bg-[#14211B] text-[#01422E] dark:text-[#EEDCCD] outline-none focus:border-[#01422E] focus:ring-2 focus:ring-[#01422E]/20 transition"
              />
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <button
              type="button"
              onClick={() => {
                setError('');
                setSuccess('');
                setOtpDigits(['', '', '', '', '', '']);
                setStep('mobile');
              }}
              className="min-h-[38px] px-2 py-1.5 rounded-lg text-[#01422E] dark:text-[#EEDCCD] font-semibold hover:bg-white/60 dark:hover:bg-white/5 inline-flex items-center gap-1 cursor-pointer transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Change mobile number</span>
            </button>

            {resendCooldown > 0 ? (
              <span className="min-h-[38px] inline-flex items-center px-2 text-[#01422E]/60 dark:text-[#EEDCCD]/60 font-medium">
                Resend OTP in {resendCooldown}s
              </span>
            ) : (
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={loading}
                className="min-h-[38px] px-3 py-1.5 rounded-lg bg-white/80 dark:bg-[#14211B] border border-[#01422E]/20 dark:border-[#EEDCCD]/20 text-[#01422E] dark:text-[#EEDCCD] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Resend OTP</span>
              </button>
            )}
          </div>

          <button
            type="submit"
            disabled={loading || otpDigits.join('').length !== 6}
            className="w-full min-h-[46px] py-3 bg-[#01422E] hover:bg-[#02563c] text-white font-semibold rounded-xl text-sm transition shadow-sm cursor-pointer disabled:opacity-55 flex items-center justify-center gap-2"
          >
            <span>{loading ? 'Verifying...' : 'Verify & Continue'}</span>
            {!loading && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>
      )}

      {/* SCREEN 3: New Customer Registration (Full Name + Optional Email) */}
      {step === 'profile' && (
        <form onSubmit={handleCompleteProfile} className="space-y-4">
          <div className="text-center space-y-1 mb-1">
            <h2 className="font-heading font-bold text-2xl text-[#01422E] dark:text-[#EEDCCD]">
              Let&apos;s Get to Know You
            </h2>
            <p className="text-sm text-[#01422E]/75 dark:text-[#EEDCCD]/75">
              Complete your profile to finish creating your account.
            </p>
          </div>

          <div>
            <label htmlFor="otp-full-name" className="block text-xs font-semibold text-[#01422E] dark:text-[#EEDCCD]/90 mb-1">
              Full Name <span className="text-red-600">*</span>
            </label>
            <div className="flex items-center rounded-xl border border-[#01422E]/25 dark:border-[#EEDCCD]/25 bg-white dark:bg-[#14211B] overflow-hidden focus-within:border-[#01422E] focus-within:ring-2 focus-within:ring-[#01422E]/20">
              <span className="pl-3.5 pr-2 text-[#01422E]/50 dark:text-[#EEDCCD]/50">
                <User className="w-4 h-4" />
              </span>
              <input
                id="otp-full-name"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full pr-3.5 py-3 text-sm text-[#01422E] dark:text-[#EEDCCD] bg-transparent outline-none"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#01422E] dark:text-[#EEDCCD]/90 mb-1">
              Mobile Number
            </label>
            <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800 text-sm">
              <span className="font-semibold text-[#01422E] dark:text-[#EEDCCD]">+91 {cleanPhone}</span>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5" /> Verified
              </span>
            </div>
          </div>

          <div>
            <label htmlFor="otp-email" className="block text-xs font-semibold text-[#01422E] dark:text-[#EEDCCD]/90 mb-1">
              Email Address <span className="font-normal text-[#01422E]/55 dark:text-[#EEDCCD]/55">(optional)</span>
            </label>
            <div className="flex items-center rounded-xl border border-[#01422E]/25 dark:border-[#EEDCCD]/25 bg-white dark:bg-[#14211B] overflow-hidden focus-within:border-[#01422E] focus-within:ring-2 focus-within:ring-[#01422E]/20">
              <span className="pl-3.5 pr-2 text-[#01422E]/50 dark:text-[#EEDCCD]/50">
                <Mail className="w-4 h-4" />
              </span>
              <input
                id="otp-email"
                type="email"
                autoComplete="email"
                value={profileEmail}
                onChange={(e) => setProfileEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pr-3.5 py-3 text-sm text-[#01422E] dark:text-[#EEDCCD] bg-transparent outline-none"
              />
            </div>
          </div>

          <p className="text-[11px] text-[#01422E]/65 dark:text-[#EEDCCD]/65">
            We&apos;ll ask for your delivery address during checkout.
          </p>

          <button
            type="submit"
            disabled={loading || fullName.trim().length < 2}
            className="w-full min-h-[46px] py-3 bg-[#01422E] hover:bg-[#02563c] text-white font-semibold rounded-xl text-sm transition shadow-sm cursor-pointer disabled:opacity-55 flex items-center justify-center gap-2"
          >
            <span>{loading ? 'Creating Account...' : 'Create Account'}</span>
            {!loading && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>
      )}

      {/* SECONDARY OPTION: Continue with Email (preserves existing email/password login during migration) */}
      {step === 'email' && (
        <form onSubmit={handleEmailLogin} className="space-y-4">
          <div className="text-center space-y-1">
            <h2 className="font-heading font-bold text-2xl text-[#01422E] dark:text-[#EEDCCD]">
              Sign In with Email
            </h2>
            <p className="text-sm text-[#01422E]/75 dark:text-[#EEDCCD]/75">
              For existing customers with a password account.
            </p>
          </div>

          <div>
            <label htmlFor="email-login-input" className="block text-xs font-semibold text-[#01422E] dark:text-[#EEDCCD]/90 mb-1">
              Email Address
            </label>
            <div className="flex items-center rounded-xl border border-[#01422E]/25 dark:border-[#EEDCCD]/25 bg-white dark:bg-[#14211B] overflow-hidden focus-within:border-[#01422E] focus-within:ring-2 focus-within:ring-[#01422E]/20">
              <span className="pl-3.5 pr-2 text-[#01422E]/50 dark:text-[#EEDCCD]/50">
                <Mail className="w-4 h-4" />
              </span>
              <input
                id="email-login-input"
                type="email"
                autoComplete="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pr-3.5 py-3 text-sm text-[#01422E] dark:text-[#EEDCCD] bg-transparent outline-none"
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="email-password-input" className="block text-xs font-semibold text-[#01422E] dark:text-[#EEDCCD]/90 mb-1">
              Password
            </label>
            <div className="flex items-center rounded-xl border border-[#01422E]/25 dark:border-[#EEDCCD]/25 bg-white dark:bg-[#14211B] overflow-hidden focus-within:border-[#01422E] focus-within:ring-2 focus-within:ring-[#01422E]/20">
              <span className="pl-3.5 pr-2 text-[#01422E]/50 dark:text-[#EEDCCD]/50">
                <Lock className="w-4 h-4" />
              </span>
              <input
                id="email-password-input"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full py-3 text-sm text-[#01422E] dark:text-[#EEDCCD] bg-transparent outline-none"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="px-3 text-[#01422E]/60 dark:text-[#EEDCCD]/60 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[46px] py-3 bg-[#01422E] hover:bg-[#02563c] text-white font-semibold rounded-xl text-sm transition shadow-sm cursor-pointer disabled:opacity-55 flex items-center justify-center gap-2"
          >
            <span>{loading ? 'Signing In...' : 'Sign In'}</span>
            {!loading && <ArrowRight className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => {
              setError('');
              setSuccess('');
              setStep('mobile');
            }}
            className="w-full min-h-[38px] text-xs font-semibold text-[#01422E] dark:text-[#EEDCCD] hover:underline inline-flex items-center justify-center gap-1 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Mobile OTP Login</span>
          </button>
        </form>
      )}
    </div>
  );
}
