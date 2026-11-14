'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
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
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Sparkles
} from 'lucide-react';

export default function AdminProfilePage() {
  const { adminUser, user, updateAdminProfile, updateUserProfile } = useAuth();
  const currentAdmin = adminUser || user;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ text: '', type: '' });

  useEffect(() => {
    if (currentAdmin) {
      setName(currentAdmin.name || '');
      setEmail(currentAdmin.email || '');
    }
  }, [currentAdmin]);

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

    if (password && password.length < 6) {
      setFeedback({ text: 'New password must be at least 6 characters long.', type: 'error' });
      return;
    }

    if (password && password !== confirmPassword) {
      setFeedback({ text: 'New password and Confirm password do not match.', type: 'error' });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        email: email.trim().toLowerCase(),
      };
      if (password) {
        payload.password = String(password);
      }

      const updateFunc = updateAdminProfile || updateUserProfile;
      const res = await updateFunc(payload);
      if (res.success) {
        setFeedback({
          text: 'Admin profile updated successfully! Changes are active.',
          type: 'success',
        });
        setPassword('');
        setConfirmPassword('');
      } else {
        setFeedback({ text: res.message || 'Failed to update profile.', type: 'error' });
      }
    } catch (err) {
      setFeedback({ text: 'Server connection error updating profile.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <AdminHeader
        title="Admin Dashboard Profile & Security"
        subtitle="Manage your administrative credentials, primary communication email, and access password"
      />

      <main className="p-4 sm:p-6 lg:p-8 space-y-6">

      {/* Alert Feedback */}
      <FeedbackBanner
        feedback={feedback}
        onClose={() => setFeedback({ text: '', type: '' })}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Identity Card */}
        <div className="lg:col-span-4 bg-white rounded-3xl border border-[#dfcbba] p-6 shadow-sm text-center space-y-4">
          <div className="relative w-20 h-20 sm:w-24 sm:h-24 mx-auto rounded-full bg-agri-green text-agri-gold flex items-center justify-center font-serif text-2xl sm:text-3xl font-bold shadow-md border-4 border-[#eedccd]">
            <span>{initials}</span>
            <span className="absolute bottom-1 right-1 w-5 h-5 bg-emerald-500 rounded-full border-2 border-white shadow-xs" title="Admin Online" />
          </div>

          <div>
            <h3 className="font-serif font-bold text-lg text-[#01422e]">{user?.name || 'Admin'}</h3>
            <p className="text-xs text-stone-500 font-mono mt-0.5 break-all">{user?.email || 'admin@agrivedam.com'}</p>
          </div>

          <div className="pt-2 border-t border-stone-100 space-y-2 text-xs text-left">
            <div className="flex items-center justify-between text-stone-600">
              <span className="font-medium">Account Authority:</span>
              <span className="font-bold text-[#01422e]">Admin</span>
            </div>
            <div className="flex items-center justify-between text-stone-600">
              <span className="font-medium">Security Level:</span>
              <span className="text-emerald-700 font-semibold flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" /> High / Encrypted
              </span>
            </div>
            <div className="flex items-center justify-between text-stone-600">
              <span className="font-medium">Platform:</span>
              <span className="font-bold text-agri-gold-dark">Agrivedam Organics</span>
            </div>
          </div>
        </div>

        {/* Right: Profile Edit Form */}
        <div className="lg:col-span-8 bg-white rounded-3xl border border-[#dfcbba] p-6 sm:p-8 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <h2 className="font-serif font-bold text-base sm:text-lg text-[#01422e]">
                Edit Profile Details
              </h2>
              <p className="text-xs text-stone-500">
                You can change your name, login email, and set a new password anytime.
              </p>
            </div>

            {/* Admin Name / Username */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider">
                Admin Name / Username
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Rahul Sharma"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#dfcbba] text-xs sm:text-sm text-stone-800 bg-[#fffdfa] focus:outline-none focus:ring-2 focus:ring-agri-green/30 focus:border-agri-green font-medium"
                  required
                />
              </div>
            </div>

            {/* Email Address */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider">
                Registered Admin Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@agrivedam.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#dfcbba] text-xs sm:text-sm text-stone-800 bg-[#fffdfa] focus:outline-none focus:ring-2 focus:ring-agri-green/30 focus:border-agri-green font-medium"
                  required
                />
              </div>
              <p className="text-[11px] text-stone-400">
                This email is used to log in at <span className="font-mono text-[#01422e]">/admin</span>.
              </p>
            </div>

            {/* Password Section */}
            <div className="pt-4 border-t border-stone-100 space-y-4">
              <div>
                <h3 className="font-serif font-bold text-sm text-[#01422e]">
                  Change Password (Leave blank to keep current password)
                </h3>
                <p className="text-[11px] text-stone-400">
                  Only fill these fields if you wish to change your Admin password.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* New Password */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider">
                    New Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 characters (numbers, letters, symbols)"
                      autoComplete="new-password"
                      minLength={6}
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-[#dfcbba] text-xs sm:text-sm text-stone-800 bg-[#fffdfa] focus:outline-none focus:ring-2 focus:ring-agri-green/30 focus:border-agri-green font-medium"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-3 text-stone-400 hover:text-stone-600"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Confirm Password */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider">
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat new password"
                      autoComplete="new-password"
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-[#dfcbba] text-xs sm:text-sm text-stone-800 bg-[#fffdfa] focus:outline-none focus:ring-2 focus:ring-agri-green/30 focus:border-agri-green font-medium"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-3 text-stone-400 hover:text-stone-600"
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <div className="pt-4 border-t border-stone-100 flex items-center justify-end gap-3">
              <button
                type="submit"
                disabled={saving}
                className="w-full sm:w-auto px-6 py-3 bg-agri-green hover:bg-[#02402b] text-white font-bold text-xs sm:text-sm rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-agri-gold" />
                    <span>Saving Profile...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 text-agri-gold" />
                    <span>Save Profile Changes</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
      </main>
    </>
  );
}
