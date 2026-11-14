"use client";

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { INDIAN_STATES } from '../../lib/constants';
import {
  User,
  MapPin,
  Lock,
  Eye,
  EyeOff,
  Save,
  CheckCircle2,
  AlertCircle,
  Phone,
  Mail,
  ShieldCheck,
  Sparkles,
  LogOut,
  ExternalLink,
  Tag,
  Copy,
  Check,
  Plus,
  Trash2,
  Edit2,
  Home,
  Briefcase,
  Bookmark
} from 'lucide-react';

function ProfilePageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') || 'profile';

  const { user, updateUserProfile, logout, setAuthModalOpen } = useAuth();

  // Active sub-section: 'profile' | 'address' | 'coupons'
  const [activeTab, setActiveTab] = useState(initialTab);

  // Profile Form States
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState({ text: '', type: '' });

  // Multiple Addresses State
  const [addresses, setAddresses] = useState([]);
  const [addressFormOpen, setAddressFormOpen] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [addressTag, setAddressTag] = useState('Home');
  const [addrFullName, setAddrFullName] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrState, setAddrState] = useState('Rajasthan');
  const [addrPincode, setAddrPincode] = useState('');
  const [addrCountry, setAddrCountry] = useState('India');
  const [addrIsDefault, setAddrIsDefault] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);
  const [addressFeedback, setAddressFeedback] = useState({ text: '', type: '' });

  // Coupons State
  const [myCoupons, setMyCoupons] = useState([]);
  const [loadingCoupons, setLoadingCoupons] = useState(false);
  const [copiedCode, setCopiedCode] = useState('');

  const loadMyCoupons = async () => {
    if (!user?.email) return;
    setLoadingCoupons(true);
    try {
      const res = await api.getMyCoupons(user.email);
      if (res.success && res.coupons) {
        setMyCoupons(res.coupons);
      }
    } catch (e) {
      console.error('Error fetching my coupons:', e);
    } finally {
      setLoadingCoupons(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'coupons') {
      loadMyCoupons();
    }
  }, [activeTab, user]);

  const copyCouponCode = (code) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(''), 2000);
  };

  // Sync user details and addresses
  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setEmail(user.email || '');
      setPhone(user.phone || '');

      let userAddrs = [];
      if (Array.isArray(user.addresses) && user.addresses.length > 0) {
        userAddrs = user.addresses;
      } else if (user.address && user.address.street) {
        userAddrs = [{
          _id: 'default_' + Date.now(),
          fullName: user.name || '',
          phone: user.phone || '',
          street: user.address.street,
          city: user.address.city || '',
          state: user.address.state || 'Rajasthan',
          pincode: user.address.pincode || '',
          country: user.address.country || 'India',
          tag: 'Home',
          isDefault: true
        }];
      }
      setAddresses(userAddrs);
    }
  }, [user]);

  // Safe user initial
  const initials = user?.name?.trim()
    ? user.name.trim().split(/\s+/).map((n) => n[0]).join('').substring(0, 2).toUpperCase()
    : (user?.email ? user.email[0].toUpperCase() : 'U');

  // Handle Profile Update
  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setProfileFeedback({ text: '', type: '' });

    if (!name.trim()) {
      setProfileFeedback({ text: 'Please enter your Full Name.', type: 'error' });
      return;
    }

    if (password && password.length < 6) {
      setProfileFeedback({ text: 'New password must be at least 6 characters long.', type: 'error' });
      return;
    }

    if (password && password !== confirmPassword) {
      setProfileFeedback({ text: 'Password and Confirm Password do not match.', type: 'error' });
      return;
    }

    setSavingProfile(true);
    try {
      const updateData = { name, phone };
      if (password) updateData.password = password;

      const res = await updateUserProfile(updateData);
      if (res.success) {
        setProfileFeedback({ text: 'Profile & Security credentials updated successfully!', type: 'success' });
        setPassword('');
        setConfirmPassword('');
      } else {
        setProfileFeedback({ text: res.message || 'Failed to update profile.', type: 'error' });
      }
    } catch (err) {
      setProfileFeedback({ text: 'Error updating profile. Please try again.', type: 'error' });
    } finally {
      setSavingProfile(false);
    }
  };

  // Open Form for Adding New Address
  const handleOpenAddAddress = () => {
    setEditingAddressId(null);
    setAddressTag('Home');
    setAddrFullName(user?.name || '');
    setAddrPhone(user?.phone || '');
    setAddrStreet('');
    setAddrCity('');
    setAddrState('Rajasthan');
    setAddrPincode('');
    setAddrCountry('India');
    setAddrIsDefault(addresses.length === 0);
    setAddressFormOpen(true);
    setAddressFeedback({ text: '', type: '' });
  };

  // Open Form for Editing Existing Address
  const handleOpenEditAddress = (addr) => {
    setEditingAddressId(addr._id || addr.id);
    setAddressTag(addr.tag || 'Home');
    setAddrFullName(addr.fullName || user?.name || '');
    setAddrPhone(addr.phone || user?.phone || '');
    setAddrStreet(addr.street || '');
    setAddrCity(addr.city || '');
    setAddrState(addr.state || 'Rajasthan');
    setAddrPincode(addr.pincode || '');
    setAddrCountry(addr.country || 'India');
    setAddrIsDefault(Boolean(addr.isDefault));
    setAddressFormOpen(true);
    setAddressFeedback({ text: '', type: '' });
  };

  // Save (Create or Update) Address
  const handleSaveAddress = async (e) => {
    e.preventDefault();
    if (!addrStreet.trim() || !addrCity.trim() || !addrPincode.trim()) {
      setAddressFeedback({ text: 'Please fill in Street Address, City, and PIN code.', type: 'error' });
      return;
    }

    setSavingAddress(true);
    try {
      let updatedList = [...addresses];

      const newAddrObj = {
        _id: editingAddressId || 'addr_' + Date.now(),
        tag: addressTag,
        fullName: addrFullName.trim() || user?.name || '',
        phone: addrPhone.trim() || user?.phone || '',
        street: addrStreet.trim(),
        city: addrCity.trim(),
        state: addrState,
        pincode: addrPincode.trim(),
        country: addrCountry.trim() || 'India',
        isDefault: addrIsDefault || updatedList.length === 0
      };

      if (editingAddressId) {
        updatedList = updatedList.map(a => {
          if ((a._id && a._id === editingAddressId) || (a.id && a.id === editingAddressId)) {
            return newAddrObj;
          }
          return newAddrObj.isDefault ? { ...a, isDefault: false } : a;
        });
      } else {
        if (newAddrObj.isDefault) {
          updatedList = updatedList.map(a => ({ ...a, isDefault: false }));
        }
        updatedList.push(newAddrObj);
      }

      const res = await updateUserProfile({ addresses: updatedList });
      if (res.success) {
        setAddresses(res.user?.addresses || updatedList);
        setAddressFormOpen(false);
        setEditingAddressId(null);
        setAddressFeedback({ text: 'Delivery address saved successfully!', type: 'success' });
      } else {
        setAddressFeedback({ text: res.message || 'Failed to save address.', type: 'error' });
      }
    } catch (err) {
      setAddressFeedback({ text: 'Error saving address. Please try again.', type: 'error' });
    } finally {
      setSavingAddress(false);
    }
  };

  // Delete Address
  const handleDeleteAddress = async (id) => {
    if (!confirm('Are you sure you want to delete this delivery address?')) return;
    try {
      const updatedList = addresses.filter(a => a._id !== id && a.id !== id);
      if (updatedList.length > 0 && !updatedList.some(a => a.isDefault)) {
        updatedList[0].isDefault = true;
      }
      const res = await updateUserProfile({ addresses: updatedList });
      if (res.success) {
        setAddresses(res.user?.addresses || updatedList);
        setAddressFeedback({ text: 'Address removed successfully!', type: 'success' });
      }
    } catch (err) {
      alert('Failed to delete address');
    }
  };

  // Set Address as Default
  const handleSetDefaultAddress = async (id) => {
    try {
      const updatedList = addresses.map(a => ({
        ...a,
        isDefault: (a._id === id || a.id === id)
      }));
      const res = await updateUserProfile({ addresses: updatedList });
      if (res.success) {
        setAddresses(res.user?.addresses || updatedList);
        setAddressFeedback({ text: 'Default address updated successfully!', type: 'success' });
      }
    } catch (err) {
      alert('Failed to set default address');
    }
  };

  if (!user) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto">
        <div className="w-16 h-16 rounded-3xl bg-[#f5efe6] border border-[#dfcbba] flex items-center justify-center text-[#01422e] mb-4 shadow-xs">
          <User className="w-8 h-8 text-agri-gold-dark" />
        </div>
        <h2 className="font-serif text-2xl font-bold text-gray-900 mb-1">
          Account Login Required
        </h2>
        <p className="text-xs text-gray-600 mb-6 leading-relaxed">
          Please sign in to access your profile settings and manage your delivery addresses.
        </p>
        <button
          onClick={() => setAuthModalOpen(true)}
          className="px-7 py-3 bg-[#01422e] hover:bg-[#025a3f] text-agri-gold font-bold text-xs rounded-full shadow-md transition cursor-pointer"
        >
          Sign In / Register
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Profile Header Card */}
      <div className="bg-white rounded-3xl border border-[#dfcbba] p-6 sm:p-8 shadow-xs mb-8 flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden">
        <div className="absolute -top-16 -right-16 w-48 h-48 bg-agri-gold/10 rounded-full blur-2xl pointer-events-none" />

        <div className="flex items-center gap-4 sm:gap-6 relative z-10">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#01422e] text-agri-gold font-serif font-bold text-2xl sm:text-3xl flex items-center justify-center shadow-md border border-[#dfcbba] flex-shrink-0">
            {initials}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <h1 className="font-serif text-xl sm:text-2xl font-bold text-gray-900">
                {user?.name || (user?.email ? user.email.split('@')[0] : 'Valued Patron')}
              </h1>
              <span className="inline-flex items-center gap-1 bg-[#f5efe6] text-[#01422e] border border-[#dfcbba] text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                <Sparkles className="w-3 h-3 text-agri-gold-dark" />
                Valued Patron
              </span>
            </div>
            <p className="text-xs text-gray-600 flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1">
                <Mail className="w-3.5 h-3.5 text-gray-400" />
                {user?.email || 'No email registered'}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-gray-400" />
                {user?.phone || 'No phone added'}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 relative z-10">
          <button
            onClick={() => {
              if (window.confirm('Are you sure you want to log out of your Agrivedam account?')) {
                logout();
                router.push('/');
              }
            }}
            className="flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-red-600 hover:bg-red-50 rounded-xl border border-red-200 transition cursor-pointer shadow-2xs hover:shadow-xs"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Profile Section Tabs */}
      <div className="flex items-center gap-3 border-b border-[#dfcbba] mb-8 pb-3 overflow-x-auto">
        <button
          onClick={() => setActiveTab('profile')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
            activeTab === 'profile'
              ? 'bg-[#01422e] text-agri-gold shadow-xs border border-[#01422e]'
              : 'text-gray-600 hover:text-[#01422e] hover:bg-[#f5efe6] border border-transparent'
          }`}
        >
          <User className="w-4 h-4" />
          <span>Edit Profile & Security</span>
        </button>

        <button
          onClick={() => setActiveTab('address')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
            activeTab === 'address'
              ? 'bg-[#01422e] text-agri-gold shadow-xs border border-[#01422e]'
              : 'text-gray-600 hover:text-[#01422e] hover:bg-[#f5efe6] border border-transparent'
          }`}
        >
          <MapPin className="w-4 h-4" />
          <span>Delivery Addresses ({addresses.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('coupons')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
            activeTab === 'coupons'
              ? 'bg-[#01422e] text-agri-gold shadow-xs border border-[#01422e]'
              : 'text-gray-600 hover:text-[#01422e] hover:bg-[#f5efe6] border border-transparent'
          }`}
        >
          <Tag className="w-4 h-4" />
          <span>My Coupons</span>
        </button>
      </div>

      {/* ==================== TAB 1: EDIT PROFILE & SECURITY ==================== */}
      {activeTab === 'profile' && (
        <div className="max-w-2xl bg-white p-6 sm:p-8 rounded-3xl border border-[#dfcbba] shadow-xs">
          <div className="flex items-center gap-2.5 mb-6 pb-4 border-b border-gray-100">
            <User className="w-5 h-5 text-[#01422e]" />
            <div>
              <h3 className="font-serif font-bold text-lg text-gray-900">Edit Profile & Security</h3>
              <p className="text-xs text-gray-500">Update your name, contact information, and account password.</p>
            </div>
          </div>

          {profileFeedback.text && (
            <div
              className={`p-3.5 mb-6 rounded-xl flex items-center gap-2 text-xs font-semibold ${
                profileFeedback.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-red-50 text-red-700 border border-red-200'
              }`}
            >
              {profileFeedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
              )}
              <span>{profileFeedback.text}</span>
            </div>
          )}

          <form onSubmit={handleUpdateProfile} className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Full Name *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-xs focus:outline-hidden focus:border-[#01422e]"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  disabled
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-xs bg-gray-50 text-gray-500 cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. 9610058300"
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-xs focus:outline-hidden focus:border-[#01422e]"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-gray-100">
              <h4 className="font-serif font-bold text-sm text-[#01422e] mb-1">
                Change Password
              </h4>
              <p className="text-[11px] text-gray-500 mb-4">
                Leave blank if you don&apos;t wish to change your current password.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="relative">
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    New Password
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters (numbers, letters, symbols)"
                    autoComplete="new-password"
                    minLength={6}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-xs focus:outline-hidden focus:border-[#01422e]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-8 text-gray-400 hover:text-gray-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    Confirm New Password
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat password"
                    autoComplete="new-password"
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-xs focus:outline-hidden focus:border-[#01422e]"
                  />
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={savingProfile}
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#01422e] hover:bg-[#025a3f] text-agri-gold font-bold text-xs rounded-xl shadow-xs transition disabled:opacity-50 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{savingProfile ? 'Updating Credentials...' : 'Save Profile Changes'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== TAB 2: MULTIPLE DELIVERY ADDRESSES WITH STATE DROPDOWN ==================== */}
      {activeTab === 'address' && (
        <div className="space-y-6">
          {/* Header Strip & Add New Address Button */}
          <div className="bg-white p-5 sm:p-6 rounded-3xl border border-[#dfcbba] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#01422e]/10 flex items-center justify-center text-[#01422e]">
                <MapPin className="w-5 h-5 text-agri-gold-dark" />
              </div>
              <div>
                <h3 className="font-serif font-bold text-base sm:text-lg text-gray-900">
                  Saved Delivery Addresses ({addresses.length})
                </h3>
                <p className="text-xs text-gray-500">
                  Save multiple doorstep delivery locations for quick 1-click checkout.
                </p>
              </div>
            </div>

            <button
              onClick={handleOpenAddAddress}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#01422e] hover:bg-[#025a3f] text-agri-gold font-bold text-xs rounded-xl shadow-xs transition cursor-pointer self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Address</span>
            </button>
          </div>

          {addressFeedback.text && (
            <div
              className={`p-3.5 rounded-xl flex items-center gap-2 text-xs font-semibold ${
                addressFeedback.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-red-50 text-red-700 border border-red-200'
              }`}
            >
              {addressFeedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
              )}
              <span>{addressFeedback.text}</span>
            </div>
          )}

          {/* Add / Edit Address Form (Modal / Card) */}
          {addressFormOpen && (
            <div className="bg-white p-6 sm:p-8 rounded-3xl border-2 border-[#01422e]/30 shadow-md space-y-5 animate-in fade-in">
              <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#01422e]" />
                  <h4 className="font-serif font-bold text-base text-[#01422e]">
                    {editingAddressId ? 'Edit Delivery Address' : 'Add New Delivery Address'}
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setAddressFormOpen(false)}
                  className="text-gray-400 hover:text-gray-600 text-sm font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleSaveAddress} className="space-y-4">
                {/* Tag Selection: Home / Work / Other */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    Address Label / Tag
                  </label>
                  <div className="flex items-center gap-3">
                    {[
                      { id: 'Home', icon: Home },
                      { id: 'Work', icon: Briefcase },
                      { id: 'Other', icon: Bookmark }
                    ].map(tagItem => {
                      const Icon = tagItem.icon;
                      const isSelected = addressTag === tagItem.id;
                      return (
                        <button
                          key={tagItem.id}
                          type="button"
                          onClick={() => setAddressTag(tagItem.id)}
                          className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer border ${
                            isSelected
                              ? 'bg-[#01422e] text-agri-gold border-[#01422e] shadow-xs'
                              : 'bg-gray-50 hover:bg-gray-100 text-gray-700 border-gray-200'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span>{tagItem.id}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5">
                      Recipient Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={addrFullName}
                      onChange={(e) => setAddrFullName(e.target.value)}
                      placeholder="e.g. Ramesh Kumar"
                      className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-xs focus:outline-hidden focus:border-[#01422e]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5">
                      Contact Phone *
                    </label>
                    <input
                      type="tel"
                      required
                      value={addrPhone}
                      onChange={(e) => setAddrPhone(e.target.value)}
                      placeholder="e.g. 9610058300"
                      className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-xs focus:outline-hidden focus:border-[#01422e]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    Street Address / Flat / Building / Colony *
                  </label>
                  <input
                    type="text"
                    required
                    value={addrStreet}
                    onChange={(e) => setAddrStreet(e.target.value)}
                    placeholder="e.g. 104, Royal Enclave, Gandhi Path"
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-xs focus:outline-hidden focus:border-[#01422e]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5">
                      City / Town *
                    </label>
                    <input
                      type="text"
                      required
                      value={addrCity}
                      onChange={(e) => setAddrCity(e.target.value)}
                      placeholder="e.g. Jaipur"
                      className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-xs focus:outline-hidden focus:border-[#01422e]"
                    />
                  </div>

                  {/* Indian State Dropdown */}
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5">
                      State / Union Territory *
                    </label>
                    <select
                      value={addrState}
                      onChange={(e) => setAddrState(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-gray-300 text-xs bg-white text-gray-800 font-medium focus:outline-hidden focus:border-[#01422e]"
                    >
                      {INDIAN_STATES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5">
                      PIN Code *
                    </label>
                    <input
                      type="text"
                      required
                      value={addrPincode}
                      onChange={(e) => setAddrPincode(e.target.value)}
                      placeholder="e.g. 302021"
                      className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-xs font-mono focus:outline-hidden focus:border-[#01422e]"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <input
                    type="checkbox"
                    id="addrDefault"
                    checked={addrIsDefault}
                    onChange={(e) => setAddrIsDefault(e.target.checked)}
                    className="w-4 h-4 rounded text-[#01422e] focus:ring-[#01422e]"
                  />
                  <label htmlFor="addrDefault" className="text-xs font-semibold text-gray-700 cursor-pointer">
                    Make this my default delivery address
                  </label>
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setAddressFormOpen(false)}
                    className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded-xl transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingAddress}
                    className="px-6 py-2.5 bg-[#01422e] hover:bg-[#025a3f] text-agri-gold text-xs font-bold rounded-xl shadow-xs transition disabled:opacity-50 cursor-pointer"
                  >
                    {savingAddress ? 'Saving to Database...' : (editingAddressId ? 'Update Address' : 'Save Address')}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* List of Saved Addresses */}
          {addresses.length === 0 && !addressFormOpen ? (
            <div className="bg-white rounded-3xl border border-[#dfcbba] p-10 text-center max-w-md mx-auto shadow-xs">
              <MapPin className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <h4 className="font-serif font-bold text-gray-800 text-base mb-1">
                No Delivery Addresses Saved Yet
              </h4>
              <p className="text-xs text-gray-500 mb-5">
                Add your home or office address to ensure doorstep dispatch of pure organic staples.
              </p>
              <button
                onClick={handleOpenAddAddress}
                className="px-6 py-2.5 bg-[#01422e] text-agri-gold font-bold text-xs rounded-none shadow-xs cursor-pointer"
              >
                + Add First Address
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {addresses.map((addr, idx) => {
                const addrId = addr._id || addr.id || `addr_${idx}`;
                return (
                  <div
                    key={addrId}
                    className={`bg-white rounded-3xl border p-5 sm:p-6 shadow-xs flex flex-col justify-between transition relative ${
                      addr.isDefault
                        ? 'border-[#01422e] ring-2 ring-[#01422e]/10'
                        : 'border-[#dfcbba] hover:border-[#01422e]/50'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#f5efe6] text-[#01422e] border border-[#dfcbba]">
                          {addr.tag === 'Home' && <Home className="w-3 h-3 text-agri-gold-dark" />}
                          {addr.tag === 'Work' && <Briefcase className="w-3 h-3 text-agri-gold-dark" />}
                          {addr.tag === 'Other' && <Bookmark className="w-3 h-3 text-agri-gold-dark" />}
                          <span>{addr.tag || 'Home'}</span>
                        </span>

                        {addr.isDefault ? (
                          <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                            Default Address
                          </span>
                        ) : (
                          <button
                            onClick={() => handleSetDefaultAddress(addrId)}
                            className="text-[10px] font-bold text-gray-400 hover:text-[#01422e] underline cursor-pointer"
                          >
                            Set as Default
                          </button>
                        )}
                      </div>

                      <div className="space-y-1 text-xs text-gray-700 mb-4">
                        <p className="font-bold text-sm text-gray-900">
                          {addr.fullName || user?.name || 'Valued Patron'}
                        </p>
                        <p className="text-gray-600 leading-relaxed">
                          {addr.street}
                        </p>
                        <p className="text-gray-600 font-medium">
                          {addr.city}, <strong className="text-gray-800">{addr.state}</strong> - {addr.pincode}
                        </p>
                        <p className="text-gray-400 text-[11px] font-mono">
                          {addr.country || 'India'}
                        </p>
                        <p className="text-gray-500 pt-1 text-[11px] flex items-center gap-1">
                          <Phone className="w-3 h-3 text-gray-400" />
                          <span>{addr.phone || user?.phone || 'No phone'}</span>
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-gray-100 flex items-center justify-between">
                      <button
                        onClick={() => handleOpenEditAddress(addr)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#01422e] hover:underline cursor-pointer"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>

                      <button
                        onClick={() => handleDeleteAddress(addrId)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-red-500 hover:text-red-700 hover:underline cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 3: MY COUPONS & SPECIAL OFFERS ==================== */}
      {activeTab === 'coupons' && (
        <div className="space-y-6">
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-[#dfcbba] shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-gray-100 gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-agri-gold/20 flex items-center justify-center text-[#01422e]">
                  <Tag className="w-5 h-5 text-agri-gold-dark" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-lg text-gray-900">My Special Coupons & Vouchers</h3>
                  <p className="text-xs text-gray-500">Exclusive discount coupons unlocked for your registered Agrivedam account.</p>
                </div>
              </div>
              <button
                onClick={loadMyCoupons}
                className="text-xs font-bold text-[#01422e] hover:underline self-start sm:self-auto cursor-pointer"
              >
                Refresh Offers
              </button>
            </div>

            {loadingCoupons ? (
              <div className="py-12 text-center text-xs text-gray-500">
                Checking your active vouchers...
              </div>
            ) : myCoupons.length === 0 ? (
              <div className="py-12 text-center max-w-sm mx-auto">
                <Tag className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                <h4 className="font-serif font-bold text-gray-800 text-sm mb-1">No Active Coupons Right Now</h4>
                <p className="text-xs text-gray-500 mb-5">
                  Keep shopping authentic organic staples! Special discount vouchers granted by Agrivedam will appear directly here.
                </p>
                <Link
                  href="/products"
                  className="inline-block px-6 py-2.5 bg-agri-gold text-[#01422e] font-bold text-xs rounded-none shadow-xs"
                >
                  Explore Pure Staples
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-6">
                {myCoupons.map((coupon) => {
                  const daysLeft = Math.max(0, Math.ceil((new Date(coupon.expiryDate) - new Date()) / (1000 * 60 * 60 * 24)));

                  return (
                    <div
                      key={coupon._id || coupon.code}
                      className="relative bg-gradient-to-br from-[#fcfbf9] to-[#f7f2ea] p-5 rounded-2xl border-2 border-dashed border-[#dfcbba] hover:border-agri-gold transition flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                            {coupon.targetType === 'specific' ? 'Exclusive To You' : 'All Customers Offer'}
                          </span>
                          <span className="text-[11px] font-bold text-gray-500">
                            {daysLeft} days remaining
                          </span>
                        </div>

                        <div className="flex items-baseline gap-2 mb-1">
                          <span className="font-serif text-2xl font-black text-[#01422e]">
                            {coupon.discountType === 'percentage' ? `${coupon.discountAmount}% OFF` : `₹${coupon.discountAmount} Flat OFF`}
                          </span>
                        </div>

                        <p className="text-xs text-gray-600 mb-3 font-medium">
                          {coupon.description || 'Special seasonal organic pantry discount.'}
                        </p>

                        <div className="flex items-center justify-between bg-white px-3 py-2 rounded-xl border border-[#dfcbba] text-xs">
                          <span className="font-mono font-bold tracking-wider text-[#01422e]">
                            {coupon.code}
                          </span>
                          <button
                            onClick={() => copyCouponCode(coupon.code)}
                            className="flex items-center gap-1 text-[11px] font-bold text-agri-gold-dark hover:text-[#01422e] transition cursor-pointer"
                          >
                            {copiedCode === coupon.code ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                <span className="text-emerald-600">Copied!</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copy Code</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="mt-3 pt-2 border-t border-gray-200/60 flex items-center justify-between text-[10px] text-gray-500">
                        <span>Min Order: ₹{coupon.minOrderAmount || 0}</span>
                        <span>Valid till: {new Date(coupon.expiryDate).toLocaleDateString('en-IN')}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function ProfilePage() {
  return (
    <>
      <Navbar />
      <Suspense fallback={
        <div className="min-h-[70vh] flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-agri-gold" />
        </div>
      }>
        <ProfilePageContent />
      </Suspense>
      <Footer />
    </>
  );
}
