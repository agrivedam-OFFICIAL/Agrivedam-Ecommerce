'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { api } from '../../../lib/api';
import AdminHeader from '../../../components/AdminHeader';
import FeedbackBanner from '../../../components/FeedbackBanner';
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ShieldCheck,
  Save,
  RefreshCw,
  KeyRound,
  Calendar,
} from 'lucide-react';

export default function AdminProfilePage() {
  const { adminUser, user, isHead, isManager, updateAdminProfile, updateUserProfile } = useAuth();
  const currentAdmin = adminUser || user;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [resetReason, setResetReason] = useState('');
  const [requestingReset, setRequestingReset] = useState(false);

  // Individual TOTP MFA Enrollment
  const [mfaSetupData, setMfaSetupData] = useState(null);
  const [mfaCode, setMfaCode] = useState('');
  const [mfaBusy, setMfaBusy] = useState(false);
  const [mfaEnabledLocal, setMfaEnabledLocal] = useState(false);

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ text: '', type: '' });

  useEffect(() => {
    if (!feedback?.text) return;
    const t = setTimeout(() => setFeedback({ text: '', type: '' }), 5000);
    return () => clearTimeout(t);
  }, [feedback]);

  useEffect(() => {
    if (currentAdmin) {
      setName(currentAdmin.name || '');
      setEmail(currentAdmin.email || '');
      setMfaEnabledLocal(Boolean(currentAdmin.mfaEnabled));
    }
  }, [currentAdmin]);

  const handleStartMfaSetup = async () => {
    setMfaBusy(true);
    setFeedback({ text: '', type: '' });
    try {
      const res = await api.setupMfa();
      if (res?.success) {
        setMfaSetupData(res);
      } else {
        setFeedback({ text: res?.message || 'Could not start MFA setup.', type: 'error' });
      }
    } finally {
      setMfaBusy(false);
    }
  };

  const handleVerifyEnableMfa = async (e) => {
    e.preventDefault();
    setMfaBusy(true);
    setFeedback({ text: '', type: '' });
    try {
      const res = await api.enableMfa(mfaCode);
      if (res?.success) {
        setMfaEnabledLocal(true);
        setMfaSetupData(null);
        setMfaCode('');
        setFeedback({ text: res.message, type: 'success' });
      } else {
        setFeedback({ text: res?.message || 'Invalid MFA code.', type: 'error' });
      }
    } finally {
      setMfaBusy(false);
    }
  };

  const handleDisableMfa = async () => {
    setMfaBusy(true);
    try {
      const res = await api.disableMfa();
      if (res?.success) {
        setMfaEnabledLocal(false);
        setMfaSetupData(null);
        setFeedback({ text: res.message, type: 'success' });
      }
    } finally {
      setMfaBusy(false);
    }
  };

  const initials = currentAdmin?.name
    ? currentAdmin.name
        .trim()
        .split(/\s+/)
        .map((n) => n[0])
        .join('')
        .substring(0, 2)
        .toUpperCase()
    : 'A';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ text: '', type: '' });

    if (!name.trim()) {
      setFeedback({ text: 'Please enter a valid Admin Username / Name.', type: 'error' });
      return;
    }

    if (!email.trim() || !email.includes('@')) {
      setFeedback({ text: 'Please enter a valid Admin Email Address.', type: 'error' });
      return;
    }

    if (isHead && password && password.length < 6) {
      setFeedback({ text: 'New password must be at least 6 characters long.', type: 'error' });
      return;
    }

    if (isHead && password && password !== confirmPassword) {
      setFeedback({ text: 'New password and Confirm password do not match.', type: 'error' });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        email: email.trim().toLowerCase(),
      };
      if (isHead && password) {
        payload.password = String(password);
      }

      const updateFunc = updateAdminProfile || updateUserProfile;
      const res = await updateFunc(payload);
      if (res.success) {
        setFeedback({
          text: isHead
            ? 'Head Administrator profile updated successfully! Changes are active.'
            : 'Profile details updated successfully!',
          type: 'success',
        });
        setPassword('');
        setConfirmPassword('');
      } else {
        setFeedback({
          text: res.message || 'Failed to update profile.',
          type: 'error',
        });
      }
    } catch (error) {
      setFeedback({
        text: 'An error occurred while updating profile settings.',
        type: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleRequestHeadPasswordReset = async (e) => {
    e.preventDefault();
    setRequestingReset(true);
    setFeedback({ text: '', type: '' });
    try {
      const res = await api.requestManagerReset({ reason: resetReason || 'Password reset requested from Manager profile' });
      if (res?.success) {
        setFeedback({ text: res.message, type: 'success' });
        setResetReason('');
      } else {
        setFeedback({ text: res?.message || 'Failed to submit reset request.', type: 'error' });
      }
    } finally {
      setRequestingReset(false);
    }
  };

  const assignedMods = Array.isArray(currentAdmin?.assignedModules) ? currentAdmin.assignedModules : [];

  return (
    <>
      <AdminHeader
        title="Admin Identity & Profile"
        subtitle={
          isHead
            ? 'Manage Head Administrator credentials & official identity'
            : 'View your duty assignment, expiry & submit Head-approved password reset requests'
        }
      />
      <main className="p-4 sm:p-6 lg:p-8 w-full max-w-none space-y-6">
        {feedback.text && (
          <FeedbackBanner feedback={feedback} onClose={() => setFeedback({ text: '', type: '' })} />
        )}

        <div className="bg-white rounded-3xl border border-[#dfcbba] shadow-sm overflow-hidden">
          <div className="bg-gradient-to-r from-[#01422e] to-[#02553c] p-6 sm:p-8 text-white relative">
            <div className="flex flex-col sm:flex-row sm:items-center gap-5 relative z-10">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-agri-gold text-[#01422e] font-bold flex items-center justify-center text-2xl sm:text-3xl shadow-lg border-2 border-white/20">
                {initials}
              </div>
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 text-agri-gold text-[10px] font-bold uppercase tracking-wider">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{isHead ? 'Head Administrator Account' : 'Manager Account'}</span>
                </div>
                <h2 className="font-serif text-xl sm:text-2xl font-bold text-white">
                  {currentAdmin?.name || 'Administrator'}
                </h2>
                <p className="text-xs text-white/80 font-mono">
                  {currentAdmin?.email || ''}
                  {currentAdmin?.employeeId ? ` • ID: ${currentAdmin.employeeId}` : ''}
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider">
                Display Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#dfcbba] text-xs sm:text-sm text-stone-800 bg-[#fffdfa] font-medium"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider">
                Registered Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  value={email}
                  disabled={!isHead}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#dfcbba] text-xs sm:text-sm text-stone-800 bg-[#fffdfa] disabled:bg-stone-100 font-medium"
                  required
                />
              </div>
            </div>

            {isHead ? (
              <div className="pt-4 border-t border-stone-100 space-y-4">
                <div>
                  <h3 className="font-serif font-bold text-sm text-[#01422e]">
                    Change Head Password (Leave blank to keep current password)
                  </h3>
                  <p className="text-[11px] text-stone-400">
                    Updating password immediately rotates active session tokens.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider">New Password</label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Minimum 6 characters"
                        autoComplete="new-password"
                        minLength={6}
                        className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-[#dfcbba] text-xs sm:text-sm bg-[#fffdfa]"
                      />
                      <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-3 text-stone-400">
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider">Confirm Password</label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Repeat new password"
                        autoComplete="new-password"
                        className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-[#dfcbba] text-xs sm:text-sm bg-[#fffdfa]"
                      />
                      <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-3 top-3 text-stone-400">
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="pt-4 border-t border-stone-100 space-y-3 text-xs">
                <div className="p-4 rounded-2xl bg-[#fcfbf9] border border-[#dfcbba] space-y-2">
                  <div className="font-bold text-[#01422e]">Assigned Modules & Authority Boundaries</div>
                  <div className="flex flex-wrap gap-1.5">
                    {assignedMods.length === 0 ? (
                      <span className="text-red-600 font-semibold">No modules currently assigned.</span>
                    ) : (
                      assignedMods.map((m) => (
                        <span key={m} className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-[10px] uppercase">
                          {m}
                        </span>
                      ))
                    )}
                  </div>
                  {currentAdmin?.accessExpiresAt && (
                    <p className="text-amber-800 font-semibold flex items-center gap-1.5 pt-1">
                      <Calendar className="w-3.5 h-3.5" />
                      Access valid until: {new Date(currentAdmin.accessExpiresAt).toLocaleDateString('en-IN')}
                    </p>
                  )}
                  <p className="text-[11px] text-stone-500">
                    Role changes, permission grants, staff blocks, and account deletions can only be performed by Head Administrators.
                  </p>
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-stone-100 flex items-center justify-end gap-3">
              <button
                type="submit"
                disabled={saving}
                className="w-full sm:w-auto px-6 py-3 bg-agri-green hover:bg-[#02402b] text-white font-bold text-xs sm:text-sm rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {saving ? <RefreshCw className="w-4 h-4 animate-spin text-agri-gold" /> : <Save className="w-4 h-4 text-agri-gold" />}
                <span>{saving ? 'Saving...' : 'Save Profile Changes'}</span>
              </button>
            </div>
          </form>
        </div>

        {/* Individual Two-Factor Authentication (TOTP MFA) */}
        <div className="bg-white rounded-3xl border border-[#dfcbba] p-6 sm:p-8 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[#01422e]">
              <ShieldCheck className="w-5 h-5 text-emerald-700" />
              <h3 className="font-serif font-bold text-base">Individual Two-Factor Authentication (TOTP MFA)</h3>
            </div>
            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${
              mfaEnabledLocal ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-stone-100 text-stone-600 border-stone-200'
            }`}>
              {mfaEnabledLocal ? 'MFA Enrolled & Active' : 'Not Enrolled'}
            </span>
          </div>
          <p className="text-xs text-stone-600">
            Protect your individual {isHead ? 'Head Administrator' : 'Manager'} account using any standard TOTP Authenticator App (Google Authenticator, Authy, 1Password).
          </p>

          {!mfaEnabledLocal && !mfaSetupData && (
            <button
              type="button"
              onClick={handleStartMfaSetup}
              disabled={mfaBusy}
              className="px-4 py-2.5 rounded-xl bg-[#01422e] hover:bg-agri-green-light text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {mfaBusy ? 'Generating Secret...' : 'Enroll Individual TOTP MFA'}
            </button>
          )}

          {mfaSetupData && (
            <form onSubmit={handleVerifyEnableMfa} className="p-4 rounded-2xl bg-[#fcfbf9] border border-[#dfcbba] space-y-3 text-xs">
              <p className="font-bold text-[#01422e]">Step 1: Add this setup key to your Authenticator app:</p>
              <div className="font-mono text-xs bg-white px-3 py-2 rounded-xl border border-[#dfcbba] break-all select-all">
                {mfaSetupData.secret}
              </div>
              <p className="text-[11px] text-stone-500 break-all">OTPAuth URI: {mfaSetupData.otpauthUri}</p>
              <p className="font-bold text-[#01422e]">Step 2: Enter the 6-digit code shown in your app:</p>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value)}
                  placeholder="6-digit code"
                  maxLength={6}
                  className="px-3 py-2 rounded-xl border border-[#dfcbba] font-mono text-center tracking-widest font-bold"
                  required
                />
                <button
                  type="submit"
                  disabled={mfaBusy}
                  className="px-4 py-2 rounded-xl bg-emerald-700 text-white font-bold cursor-pointer disabled:opacity-50"
                >
                  Verify &amp; Activate MFA
                </button>
                <button
                  type="button"
                  onClick={() => setMfaSetupData(null)}
                  className="px-3 py-2 rounded-xl border border-stone-300 text-stone-600 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {mfaEnabledLocal && (
            <button
              type="button"
              onClick={handleDisableMfa}
              disabled={mfaBusy}
              className="px-4 py-2 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              Disable MFA on My Account
            </button>
          )}
        </div>

        {/* Manager Head-Approved Password Reset Request Card */}
        {isManager && (
          <div className="bg-white rounded-3xl border border-[#dfcbba] p-6 sm:p-8 shadow-sm space-y-4">
            <div className="flex items-center gap-2 text-[#01422e]">
              <KeyRound className="w-5 h-5 text-amber-700" />
              <h3 className="font-serif font-bold text-base">Request Head-Approved Password Reset</h3>
            </div>
            <p className="text-xs text-stone-600">
              Managers cannot change their own password directly. Submit a request here; once a Head Administrator authorizes a single-use expiring token, use &quot;Have Manager Reset Token?&quot; on the admin sign-in screen to set your new password.
            </p>
            <form onSubmit={handleRequestHeadPasswordReset} className="flex flex-col sm:flex-row gap-3 text-xs">
              <input
                type="text"
                value={resetReason}
                onChange={(e) => setResetReason(e.target.value)}
                placeholder="Reason for password reset (optional)"
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#dfcbba]"
              />
              <button
                type="submit"
                disabled={requestingReset}
                className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer disabled:opacity-50"
              >
                {requestingReset ? 'Submitting...' : 'Submit Reset Request to Head'}
              </button>
            </form>
          </div>
        )}
      </main>
    </>
  );
}
