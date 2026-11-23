"use client";

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import ConfirmModal from '../../components/ConfirmModal';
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
  Tag,
  Copy,
  Check,
  Plus,
  Trash2,
  Edit2,
  Home,
  Briefcase,
  Bookmark,
  Package,
  Calendar,
  ArrowRight,
  UserCheck,
  ShieldAlert,
  Clock,
  Heart,
  KeyRound
} from 'lucide-react';

function ProfilePageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') || 'profile';

  const { user, updateUserProfile, logout, setAuthModalOpen, setAuthModalMessage } = useAuth();

  // Active tab: 'profile' | 'address' | 'coupons'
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

  // Confirmation Modals State
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, addressId: null });
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);

  const loadMyCoupons = async () => {
    if (!user?.email) return;
    setLoadingCoupons(true);
    try {
      const res = await api.getMyCoupons(user.email);
      if (res && res.success && res.coupons) {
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
      if (Array.isArray(user.addresses)) {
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

  // Safe user initials
  const initials = user?.name?.trim()
    ? user.name.trim().split(/\s+/).map((n) => n[0]).join('').substring(0, 2).toUpperCase()
    : (user?.email ? user.email[0].toUpperCase() : 'U');

  // Format joined date
  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
    : '2026';

  // Handle Profile & Password Update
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
      setProfileFeedback({ text: 'New Password and Confirm Password do not match.', type: 'error' });
      return;
    }

    setSavingProfile(true);
    try {
      const updateData = { name: name.trim(), phone: phone.trim() };
      if (password) updateData.password = password;

      const res = await updateUserProfile(updateData);
      if (res.success) {
        setProfileFeedback({ text: 'Profile credentials and security updated successfully!', type: 'success' });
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

  // Reset Form for Adding New Address
  const handleResetAddressForm = () => {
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
  };

  // Open Form for Adding New Address
  const handleOpenAddAddress = () => {
    handleResetAddressForm();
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
          if (String(a._id) === String(editingAddressId) || String(a.id) === String(editingAddressId)) {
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

      // Update UI immediately
      setAddresses(updatedList);
      const res = await updateUserProfile({ addresses: updatedList });
      if (res.success) {
        setAddresses(res.user?.addresses || updatedList);
        handleResetAddressForm();
        setAddressFeedback({ text: 'Delivery address saved successfully!', type: 'success' });
      } else {
        setAddresses(addresses);
        setAddressFeedback({ text: res.message || 'Failed to save address.', type: 'error' });
      }
    } catch (err) {
      setAddresses(addresses);
      setAddressFeedback({ text: 'Error saving address. Please try again.', type: 'error' });
    } finally {
      setSavingAddress(false);
    }
  };

  // Delete Address - Instant UI update + DB persistence
  const confirmDeleteAddress = async () => {
    if (!deleteModal.addressId) return;
    const targetId = String(deleteModal.addressId);
    try {
      const updatedList = addresses.filter(a => String(a._id) !== targetId && String(a.id) !== targetId);
      if (updatedList.length > 0 && !updatedList.some(a => a.isDefault)) {
        updatedList[0].isDefault = true;
      }
      // Instant UI removal: card disappears right away
      setAddresses(updatedList);
      if (editingAddressId && String(editingAddressId) === targetId) {
        handleResetAddressForm();
      }
      const res = await updateUserProfile({ addresses: updatedList });
      if (res.success) {
        setAddresses(res.user?.addresses || updatedList);
        setAddressFeedback({ text: 'Address removed successfully!', type: 'success' });
      } else {
        setAddresses(addresses);
        setAddressFeedback({ text: res.message || 'Failed to delete address.', type: 'error' });
      }
    } catch (err) {
      setAddresses(addresses);
      setAddressFeedback({ text: 'Failed to delete address.', type: 'error' });
    } finally {
      setDeleteModal({ isOpen: false, addressId: null });
    }
  };

  // Set Address as Default
  const handleSetDefaultAddress = async (id) => {
    try {
      const targetId = String(id);
      const updatedList = addresses.map(a => ({
        ...a,
        isDefault: (String(a._id) === targetId || String(a.id) === targetId)
      }));
      setAddresses(updatedList);
      const res = await updateUserProfile({ addresses: updatedList });
      if (res.success) {
        setAddresses(res.user?.addresses || updatedList);
        setAddressFeedback({ text: 'Primary delivery destination updated successfully!', type: 'success' });
      } else {
        setAddresses(addresses);
        setAddressFeedback({ text: 'Failed to update default address.', type: 'error' });
      }
    } catch (err) {
      setAddresses(addresses);
      setAddressFeedback({ text: 'Failed to update default address.', type: 'error' });
    }
  };

  if (!user) {
    return (
      <div className="min-h-[65vh] flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto">
        <div className="w-20 h-20 rounded-3xl bg-[#f5efe6] border border-[#dfcbba] flex items-center justify-center text-[#01422e] mb-5 shadow-sm">
          <User className="w-10 h-10 text-agri-gold-dark" />
        </div>
        <span className="text-[11px] font-bold text-emerald-900 uppercase tracking-widest bg-emerald-100 px-3.5 py-1 rounded-full border border-emerald-200 mb-2">
          Agrivedam Store Security
        </span>
        <h2 className="font-serif text-2xl sm:text-3xl font-bold text-gray-900 mb-2">
          Account Login Required
        </h2>
        <p className="text-xs sm:text-sm text-gray-600 mb-6 leading-relaxed">
          Please sign in to access your personal profile, manage delivery addresses, and view your exclusive discount coupons.
        </p>
        <button
          onClick={() => {
            if (setAuthModalMessage) setAuthModalMessage('');
            setAuthModalOpen(true);
          }}
          className="px-8 py-3.5 bg-[#01422e] hover:bg-[#025a3f] active:scale-95 text-agri-gold font-bold text-xs sm:text-sm rounded-full shadow-md hover:shadow-lg transition cursor-pointer"
        >
          Sign In / Create Account
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-[75vh] max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 sm:py-14 text-left">
      
      {/* Top Header & Breadcrumb */}
      <div className="mb-8 pb-6 border-b border-[#dfcbba] flex flex-col sm:flex-row sm:items-end justify-between gap-4 items-start text-left">
        <div className="text-left flex flex-col items-start">
          <span className="inline-block text-[11px] sm:text-xs font-bold text-emerald-900 uppercase tracking-widest bg-emerald-100 px-4 py-1 rounded-full border border-emerald-200">
            Customer Dashboard
          </span>
          <h1 className="font-serif text-2xl sm:text-4xl font-bold text-[#01422e] mt-3 text-left">
            My Account & Profile
          </h1>
          <p className="text-xs sm:text-sm text-gray-600 mt-1 text-left">
            Manage your personal credentials, doorstep delivery locations, and active discount vouchers.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <Link
            href="/orders"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#dfcbba] bg-[#f5efe6] hover:bg-[#ece3d4] text-[#01422e] text-xs font-bold transition shadow-2xs hover:shadow-xs"
          >
            <Package className="w-4 h-4 text-agri-gold-dark" />
            <span>My Orders</span>
          </Link>

          <button
            onClick={() => setLogoutModalOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold transition shadow-2xs cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Luxury Patron Overview Card */}
      <div className="bg-white rounded-3xl border border-[#dfcbba] p-6 sm:p-8 shadow-xs mb-8 relative overflow-hidden">
        <div className="absolute -top-16 -right-16 w-56 h-56 bg-agri-gold/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 -left-16 w-56 h-56 bg-[#01422e]/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          {/* User Bio & Avatar */}
          <div className="flex items-center gap-4 sm:gap-6">
            <div className="relative">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-[#01422e] to-[#025a3f] text-agri-gold font-serif font-black text-2xl sm:text-3xl flex items-center justify-center shadow-md border-2 border-agri-gold/40 flex-shrink-0">
                {initials}
              </div>
              <div className="absolute -bottom-1 -right-1 p-1 bg-white rounded-full shadow-xs border border-[#dfcbba]">
                <ShieldCheck className="w-4 h-4 text-emerald-600 fill-emerald-100" />
              </div>
            </div>

            <div className="space-y-1 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-serif text-lg sm:text-2xl font-bold text-gray-900 leading-tight">
                  {user?.name || (user?.email ? user.email.split('@')[0] : 'Valued Patron')}
                </h2>
                <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-900 border border-agri-gold/40 text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider flex-shrink-0">
                  <Sparkles className="w-3 h-3 text-agri-gold-dark" />
                  Verified Customer
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-600 pt-1">
                <span className="inline-flex items-center gap-1.5 min-w-0 max-w-full">
                  <Mail className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                  <span className="break-all">{user?.email || 'No email registered'}</span>
                </span>
                {user?.phone && (
                  <span className="inline-flex items-center gap-1.5 flex-shrink-0">
                    <Phone className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                    <span>{user.phone}</span>
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 text-gray-400 flex-shrink-0">
                  <Calendar className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                  <span>Member since {memberSince}</span>
                </span>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Segmented Navigation Tabs */}
      <div className="flex items-center gap-2 sm:gap-3 border-b border-[#dfcbba] mb-8 pb-3 overflow-x-auto scrollbar-thin">
        <button
          onClick={() => setActiveTab('profile')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition whitespace-nowrap cursor-pointer ${
            activeTab === 'profile'
              ? 'bg-[#01422e] text-agri-gold shadow-xs border border-[#01422e]'
              : 'text-gray-700 hover:text-[#01422e] bg-[#f5efe6] hover:bg-[#ece3d4] border border-[#dfcbba]/60'
          }`}
        >
          <UserCheck className="w-4 h-4" />
          <span>Profile & Security</span>
        </button>

        <Link
          href="/orders"
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition whitespace-nowrap cursor-pointer bg-[#f5efe6] text-gray-700 hover:text-[#01422e] hover:bg-[#ece3d4] border border-[#dfcbba]/60"
        >
          <Package className="w-4 h-4 text-agri-gold-dark" />
          <span>My Orders</span>
        </Link>

        <button
          onClick={() => setActiveTab('address')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition whitespace-nowrap cursor-pointer ${
            activeTab === 'address'
              ? 'bg-[#01422e] text-agri-gold shadow-xs border border-[#01422e]'
              : 'text-gray-700 hover:text-[#01422e] bg-[#f5efe6] hover:bg-[#ece3d4] border border-[#dfcbba]/60'
          }`}
        >
          <MapPin className="w-4 h-4" />
          <span>Delivery Addresses ({addresses.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('coupons')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition whitespace-nowrap cursor-pointer ${
            activeTab === 'coupons'
              ? 'bg-[#01422e] text-agri-gold shadow-xs border border-[#01422e]'
              : 'text-gray-700 hover:text-[#01422e] bg-[#f5efe6] hover:bg-[#ece3d4] border border-[#dfcbba]/60'
          }`}
        >
          <Tag className="w-4 h-4" />
          <span>My Coupons & Vouchers</span>
        </button>
      </div>

      {/* ==================== TAB 1: EDIT PROFILE & SECURITY ==================== */}
      {activeTab === 'profile' && (
        <div className="space-y-6">
          {profileFeedback.text && (
            <div
              className={`p-4 rounded-2xl flex items-center gap-2.5 text-xs sm:text-sm font-semibold shadow-xs animate-in fade-in ${
                profileFeedback.type === 'success'
                  ? 'bg-emerald-50 text-emerald-900 border border-emerald-300'
                  : 'bg-red-50 text-red-800 border border-red-300'
              }`}
            >
              {profileFeedback.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
              ) : (
                <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
              )}
              <span>{profileFeedback.text}</span>
            </div>
          )}

          <form onSubmit={handleUpdateProfile} className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* Card 1: Personal Credentials & Contact Info */}
              <div className="bg-white p-6 sm:p-8 rounded-3xl border border-[#dfcbba] shadow-xs space-y-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2.5 pb-4 border-b border-gray-100 mb-5">
                    <div className="w-9 h-9 rounded-xl bg-[#01422e]/10 flex items-center justify-center text-[#01422e]">
                      <User className="w-4 h-4 text-[#01422e]" />
                    </div>
                    <div>
                      <h3 className="font-serif font-bold text-base sm:text-lg text-gray-900">
                        Personal Information
                      </h3>
                      <p className="text-xs text-gray-500">
                        Your registered customer name and contact coordinates.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    {/* Full Name */}
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1.5">
                        Full Name <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
                        <input
                          type="text"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-300 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#01422e]/20 focus:border-[#01422e] bg-[#fcfbf9] transition"
                          required
                          placeholder="Your complete name"
                        />
                      </div>
                    </div>

                    {/* Email Address (Account Identifier) */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="block text-xs font-bold text-gray-700">
                          Registered Email Address
                        </label>
                        <span className="text-[10px] font-bold text-emerald-700 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Account ID (Locked)
                        </span>
                      </div>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
                        <input
                          type="email"
                          value={email}
                          disabled
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm font-medium bg-gray-100 text-gray-500 cursor-not-allowed select-none"
                        />
                      </div>
                      <p className="text-[10px] text-gray-400 mt-1">
                        Email address is tied to your order history and cannot be edited.
                      </p>
                    </div>

                    {/* Mobile Number */}
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1.5">
                        Mobile Phone Number
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
                        <input
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="e.g. 9876543210"
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-300 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#01422e]/20 focus:border-[#01422e] bg-[#fcfbf9] transition"
                        />
                      </div>
                      <p className="text-[10px] text-gray-400 mt-1">
                        Used for courier dispatch updates and doorstep OTP alerts.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-gray-100 text-xs text-gray-500 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>Your data is protected under Agrivedam Organic Privacy Standards.</span>
                </div>
              </div>

              {/* Card 2: Security & Password Update */}
              <div className="bg-white p-6 sm:p-8 rounded-3xl border border-[#dfcbba] shadow-xs space-y-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2.5 pb-4 border-b border-gray-100 mb-5">
                    <div className="w-9 h-9 rounded-xl bg-amber-50 flex items-center justify-center text-[#01422e] border border-agri-gold/40">
                      <KeyRound className="w-4 h-4 text-agri-gold-dark" />
                    </div>
                    <div>
                      <h3 className="font-serif font-bold text-base sm:text-lg text-gray-900">
                        Password & Security
                      </h3>
                      <p className="text-xs text-gray-500">
                        Set a new password to keep your account safe. Leave blank to keep unchanged.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    {/* New Password */}
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1.5">
                        New Account Password
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Enter new password (min. 6 chars)"
                          autoComplete="new-password"
                          minLength={6}
                          className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-gray-300 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#01422e]/20 focus:border-[#01422e] bg-[#fcfbf9] transition"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3.5 top-2.5 text-gray-400 hover:text-gray-600 cursor-pointer p-0.5"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {/* Confirm New Password */}
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1.5">
                        Confirm New Password
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Re-enter new password"
                          autoComplete="new-password"
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-300 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#01422e]/20 focus:border-[#01422e] bg-[#fcfbf9] transition"
                        />
                      </div>
                      {password && confirmPassword && (
                        <p className={`text-[10px] font-bold mt-1.5 flex items-center gap-1 ${
                          password === confirmPassword ? 'text-emerald-600' : 'text-red-500'
                        }`}>
                          {password === confirmPassword ? (
                            <>
                              <CheckCircle2 className="w-3 h-3" /> Passwords match perfectly
                            </>
                          ) : (
                            <>
                              <AlertCircle className="w-3 h-3" /> Passwords do not match yet
                            </>
                          )}
                        </p>
                      )}
                    </div>

                    {/* Security Tip Note */}
                    <div className="p-3 rounded-2xl bg-[#f5efe6] border border-[#dfcbba] text-[11px] text-[#01422e] leading-relaxed">
                      💡 <strong>Security Note:</strong> Passwords are encrypted with industry-standard bcrypt hashing. If you don&apos;t want to change your password, simply leave both password fields blank.
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                  <span className="flex items-center gap-1">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" /> 256-Bit SSL Protection
                  </span>
                </div>
              </div>

            </div>

            {/* Bottom Save Action Button */}
            <div className="pt-2 flex items-center justify-end">
              <button
                type="submit"
                disabled={savingProfile}
                className="relative overflow-hidden group py-3 sm:py-3.5 px-8 bg-amber-50 md:bg-amber-50 active:bg-agri-gold border-2 border-agri-gold text-[#01422e] font-bold text-xs sm:text-sm rounded-none shadow-md transition-colors duration-300 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 active:scale-98"
              >
                <span className="hidden md:block absolute inset-0 w-0 bg-agri-gold transition-all duration-300 ease-out group-hover:w-full" />
                <Save className="relative z-10 w-4 h-4 text-[#01422e] transition-colors" />
                <span className="relative z-10 font-bold text-[#01422e] transition-colors">
                  {savingProfile ? 'Updating Credentials...' : 'Save All Changes'}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== TAB 2: MULTIPLE DELIVERY ADDRESSES ==================== */}
      {activeTab === 'address' && (
        <div className="space-y-6">
          {addressFeedback.text && (
            <div
              className={`p-4 rounded-2xl flex items-center gap-2.5 text-xs sm:text-sm font-semibold shadow-xs animate-in fade-in ${
                addressFeedback.type === 'success'
                  ? 'bg-emerald-50 text-emerald-900 border border-emerald-300'
                  : 'bg-red-50 text-red-800 border border-red-300'
              }`}
            >
              {addressFeedback.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
              ) : (
                <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
              )}
              <span>{addressFeedback.text}</span>
            </div>
          )}

          {/* Side-by-Side Responsive Grid: Left = Add/Edit Form, Right = Stacked Address Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Left Column (col-span-7): Form for Add / Edit Address */}
            <div className="lg:col-span-7 bg-white p-6 sm:p-8 rounded-3xl border border-[#dfcbba] shadow-xs space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-gray-100 flex-wrap gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-[#01422e]/10 flex items-center justify-center text-[#01422e] flex-shrink-0">
                    <MapPin className="w-5 h-5 text-agri-gold-dark" />
                  </div>
                  <div>
                    <h3 className="font-serif font-bold text-base sm:text-lg text-gray-900">
                      {editingAddressId ? 'Edit Delivery Destination' : 'Add New Delivery Destination'}
                    </h3>
                    <p className="text-xs text-gray-500">
                      Enter complete doorstep delivery coordinates for authentic organic consignment delivery.
                    </p>
                  </div>
                </div>

                {editingAddressId && (
                  <button
                    type="button"
                    onClick={handleResetAddressForm}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#01422e] bg-[#f5efe6] hover:bg-[#ece3d4] px-3.5 py-1.5 rounded-xl border border-[#dfcbba] transition cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-agri-gold-dark" />
                    <span>Add New Instead</span>
                  </button>
                )}
              </div>

              <form onSubmit={handleSaveAddress} className="space-y-5">
                {/* Tag Selection: Home / Work / Other */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-2">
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
                          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer border ${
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
                      Recipient Full Name <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
                      <input
                        type="text"
                        required
                        value={addrFullName}
                        onChange={(e) => setAddrFullName(e.target.value)}
                        placeholder="e.g. Rahul Sharma"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-300 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#01422e]/20 focus:border-[#01422e] bg-[#fcfbf9] transition"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5">
                      Contact Phone Number <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
                      <input
                        type="tel"
                        required
                        value={addrPhone}
                        onChange={(e) => setAddrPhone(e.target.value)}
                        placeholder="e.g. 9876543210"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-300 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#01422e]/20 focus:border-[#01422e] bg-[#fcfbf9] transition"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    Street Address / Flat No / Society / Colony <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      required
                      value={addrStreet}
                      onChange={(e) => setAddrStreet(e.target.value)}
                      placeholder="e.g. Flat 304, Royal Palace, Gandhi Nagar"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-300 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#01422e]/20 focus:border-[#01422e] bg-[#fcfbf9] transition"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5">
                      City / District <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={addrCity}
                      onChange={(e) => setAddrCity(e.target.value)}
                      placeholder="e.g. Jaipur"
                      className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#01422e]/20 focus:border-[#01422e] bg-[#fcfbf9] transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5">
                      State / UT <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={addrState}
                      onChange={(e) => setAddrState(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-gray-300 text-xs sm:text-sm bg-[#fcfbf9] text-gray-800 font-medium focus:outline-none focus:ring-2 focus:ring-[#01422e]/20 focus:border-[#01422e] cursor-pointer"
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
                      Postal PIN Code <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={addrPincode}
                      onChange={(e) => setAddrPincode(e.target.value)}
                      placeholder="e.g. 302001"
                      className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-xs sm:text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#01422e]/20 focus:border-[#01422e] bg-[#fcfbf9] transition"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="addrDefault"
                    checked={addrIsDefault}
                    onChange={(e) => setAddrIsDefault(e.target.checked)}
                    className="w-4 h-4 rounded text-[#01422e] focus:ring-[#01422e] cursor-pointer"
                  />
                  <label htmlFor="addrDefault" className="text-xs font-bold text-gray-700 cursor-pointer">
                    Set this as my primary delivery address for 1-click doorstep delivery
                  </label>
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={handleResetAddressForm}
                    className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded-xl transition cursor-pointer"
                  >
                    {editingAddressId ? 'Cancel Edit' : 'Reset Form'}
                  </button>
                  <button
                    type="submit"
                    disabled={savingAddress}
                    className="relative overflow-hidden group py-2.5 sm:py-3 px-7 bg-amber-50 md:bg-amber-50 active:bg-agri-gold border-2 border-agri-gold text-[#01422e] font-bold text-xs sm:text-sm rounded-none shadow-md transition-colors duration-300 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 active:scale-98"
                  >
                    <span className="hidden md:block absolute inset-0 w-0 bg-agri-gold transition-all duration-300 ease-out group-hover:w-full" />
                    <Save className="relative z-10 w-4 h-4 text-[#01422e] transition-colors" />
                    <span className="relative z-10 font-bold text-[#01422e] transition-colors">
                      {savingAddress ? 'Saving Address...' : (editingAddressId ? 'Update Address' : 'Save Delivery Address')}
                    </span>
                  </button>
                </div>
              </form>
            </div>

            {/* Right Column (col-span-5): Saved Addresses Stacked Vertically */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-white p-5 rounded-3xl border border-[#dfcbba] shadow-xs flex items-center justify-between">
                <div>
                  <h4 className="font-serif font-bold text-gray-900 text-sm sm:text-base">
                    Saved Destinations ({addresses.length})
                  </h4>
                  <p className="text-[11px] text-gray-500">
                    Your doorstep delivery coordinates
                  </p>
                </div>
                <span className="text-[11px] font-bold text-[#01422e] bg-[#f5efe6] px-3 py-1 rounded-full border border-[#dfcbba]">
                  {addresses.filter(a => a.isDefault).length > 0 ? 'Primary Selected' : 'No Primary'}
                </span>
              </div>

              {addresses.length === 0 ? (
                <div className="bg-white rounded-3xl border border-[#dfcbba] p-8 text-center shadow-xs flex flex-col items-center justify-center">
                  <div className="w-14 h-14 rounded-2xl bg-[#f5efe6] flex items-center justify-center text-[#01422e] mb-3 border border-[#dfcbba]">
                    <MapPin className="w-6 h-6 text-agri-gold-dark" />
                  </div>
                  <h5 className="font-serif font-bold text-gray-900 text-sm mb-1">
                    No Addresses Saved Yet
                  </h5>
                  <p className="text-xs text-gray-500 leading-relaxed max-w-xs">
                    Fill out the form on the left to add your first delivery address.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {addresses.map((addr, idx) => {
                    const addrId = addr._id || addr.id || `addr_${idx}`;
                    const isEditing = editingAddressId && String(editingAddressId) === String(addrId);
                    return (
                      <div
                        key={addrId}
                        className={`bg-white rounded-3xl p-5 sm:p-6 shadow-xs transition relative text-left border ${
                          isEditing
                            ? 'border-2 border-agri-gold ring-2 ring-agri-gold/20 bg-amber-50/20'
                            : addr.isDefault
                              ? 'border-2 border-[#01422e] ring-2 ring-[#01422e]/10 bg-[#fcfbf9]'
                              : 'border-[#dfcbba] hover:border-[#01422e]/40'
                        }`}
                      >
                        {/* Top Label & Selection Button */}
                        <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-gray-100 flex-wrap gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#f5efe6] text-[#01422e] border border-[#dfcbba]">
                            {addr.tag === 'Home' && <Home className="w-3 h-3 text-agri-gold-dark" />}
                            {addr.tag === 'Work' && <Briefcase className="w-3 h-3 text-agri-gold-dark" />}
                            {addr.tag === 'Other' && <Bookmark className="w-3 h-3 text-agri-gold-dark" />}
                            <span>{addr.tag || 'Home'}</span>
                          </span>

                          {addr.isDefault ? (
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-300">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              Primary Delivery
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleSetDefaultAddress(addrId)}
                              className="inline-flex items-center gap-1 text-[11px] font-bold px-3 py-1 rounded-full bg-white hover:bg-[#01422e] text-[#01422e] hover:text-agri-gold border border-[#dfcbba] hover:border-[#01422e] transition shadow-2xs cursor-pointer group"
                            >
                              <Check className="w-3.5 h-3.5 text-agri-gold-dark group-hover:text-agri-gold" />
                              <span>Choose for Delivery</span>
                            </button>
                          )}
                        </div>

                        {/* Address Details */}
                        <div className="space-y-1 text-xs text-gray-700 mb-3">
                          <div className="flex items-center gap-1.5">
                            <User className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                            <p className="font-serif font-bold text-sm text-gray-900">
                              {addr.fullName || user?.name || 'Valued Patron'}
                            </p>
                          </div>
                          <div className="flex items-start gap-1.5 pt-0.5">
                            <MapPin className="w-3.5 h-3.5 text-gray-400 flex-shrink-0 mt-0.5" />
                            <div>
                              <p className="text-gray-700 leading-snug font-medium">
                                {addr.street}
                              </p>
                              <p className="text-gray-600 font-semibold text-[11px] mt-0.5">
                                {addr.city}, <span className="text-gray-900">{addr.state}</span> - {addr.pincode}
                              </p>
                            </div>
                          </div>
                          {addr.phone && (
                            <div className="flex items-center gap-1.5 pt-0.5 text-gray-600 text-[11px]">
                              <Phone className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                              <span className="font-medium">{addr.phone}</span>
                            </div>
                          )}
                        </div>

                        {/* Action Bar: Edit & Delete */}
                        <div className="pt-2.5 border-t border-gray-100 flex items-center justify-between">
                          <button
                            type="button"
                            onClick={() => handleOpenEditAddress(addr)}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#01422e] hover:underline cursor-pointer"
                          >
                            <Edit2 className="w-3 h-3" />
                            <span>{isEditing ? 'Editing Form Active' : 'Edit Address'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeleteModal({ isOpen: true, addressId: addrId })}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-red-600 hover:text-red-700 hover:underline cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 3: MY COUPONS & SPECIAL OFFERS ==================== */}
      {activeTab === 'coupons' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Card 1: Available Coupons & Promotional Vouchers */}
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-[#dfcbba] shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-4 border-b border-gray-100 mb-5 flex-wrap gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-amber-50 border border-agri-gold/40 flex items-center justify-center text-[#01422e]">
                      <Tag className="w-4 h-4 text-agri-gold-dark" />
                    </div>
                    <div>
                      <h3 className="font-serif font-bold text-base sm:text-lg text-gray-900">
                        Available Coupons & Vouchers ({myCoupons.length})
                      </h3>
                      <p className="text-xs text-gray-500">
                        Exclusive promotional vouchers active for your account.
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={loadMyCoupons}
                    className="text-xs font-bold text-[#01422e] hover:underline cursor-pointer"
                  >
                    ↻ Refresh
                  </button>
                </div>

                {loadingCoupons ? (
                  <div className="py-16 text-center text-xs text-gray-500 flex flex-col items-center justify-center">
                    <div className="w-8 h-8 rounded-full border-2 border-agri-gold border-t-transparent animate-spin mb-3" />
                    <span>Checking your active discount vouchers...</span>
                  </div>
                ) : myCoupons.length === 0 ? (
                  <div className="py-12 text-left">
                    <div className="w-12 h-12 rounded-2xl bg-[#f5efe6] flex items-center justify-center text-[#01422e] mb-3 border border-[#dfcbba]">
                      <Tag className="w-6 h-6 text-agri-gold-dark" />
                    </div>
                    <h4 className="font-serif font-bold text-gray-900 text-base mb-1">
                      No Active Vouchers Right Now
                    </h4>
                    <p className="text-xs text-gray-500 mb-5 leading-relaxed">
                      Keep shopping authentic organic staples! Special promotional vouchers granted by Agrivedam will appear directly here.
                    </p>
                    <Link
                      href="/products"
                      className="inline-flex items-center gap-2 px-6 py-2.5 bg-agri-gold hover:bg-agri-gold-dark text-[#01422e] font-bold text-xs rounded-xl shadow-xs transition"
                    >
                      <span>Explore Pure Staples</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {myCoupons.map((coupon) => {
                      const daysLeft = Math.max(0, Math.ceil((new Date(coupon.expiryDate) - new Date()) / (1000 * 60 * 60 * 24)));

                      return (
                        <div
                          key={coupon._id || coupon.code}
                          className="relative bg-gradient-to-br from-[#fcfbf9] to-[#f7f2ea] p-5 rounded-2xl border-2 border-dashed border-[#dfcbba] hover:border-agri-gold transition flex flex-col justify-between shadow-2xs text-left"
                        >
                          <div>
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                                {coupon.targetType === 'specific' ? 'Exclusive To You' : 'All Customers Offer'}
                              </span>
                              <span className="text-[11px] font-bold text-gray-500 flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5 text-gray-400" />
                                {daysLeft} days remaining
                              </span>
                            </div>

                            <div className="flex items-baseline gap-2 mb-1">
                              <span className="font-serif text-xl sm:text-2xl font-black text-[#01422e]">
                                {coupon.discountType === 'percentage' ? `${coupon.discountAmount}% OFF` : `₹${coupon.discountAmount} Flat OFF`}
                              </span>
                            </div>

                            <p className="text-xs text-gray-600 mb-3 font-medium leading-relaxed">
                              {coupon.description || 'Special seasonal organic pantry discount.'}
                            </p>

                            <div className="flex items-center justify-between bg-white px-3.5 py-2 rounded-xl border border-[#dfcbba] text-xs shadow-2xs">
                              <span className="font-mono font-bold tracking-widest text-sm text-[#01422e]">
                                {coupon.code}
                              </span>
                              <button
                                onClick={() => copyCouponCode(coupon.code)}
                                className="flex items-center gap-1.5 text-xs font-bold text-agri-gold-dark hover:text-[#01422e] transition cursor-pointer"
                              >
                                {copiedCode === coupon.code ? (
                                  <>
                                    <Check className="w-4 h-4 text-emerald-600" />
                                    <span className="text-emerald-600 font-bold">Copied!</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-4 h-4" />
                                    <span>Copy Code</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>

                          <div className="mt-3 pt-2.5 border-t border-gray-200/60 flex items-center justify-between text-[11px] text-gray-500">
                            <span>Min Order: <strong>₹{coupon.minOrderAmount || 0}</strong></span>
                            <span>Valid till: {new Date(coupon.expiryDate).toLocaleDateString('en-IN')}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Card 2: Voucher Redemption Guide & Patron Guidelines */}
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-[#dfcbba] shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2.5 pb-4 border-b border-gray-100 mb-5">
                  <div className="w-9 h-9 rounded-xl bg-[#01422e]/10 flex items-center justify-center text-[#01422e]">
                    <Sparkles className="w-4 h-4 text-[#01422e]" />
                  </div>
                  <div>
                    <h3 className="font-serif font-bold text-base sm:text-lg text-gray-900">
                      How to Redeem & Voucher Terms
                    </h3>
                    <p className="text-xs text-gray-500">
                      Simple step-by-step guidelines for applying coupons at checkout.
                    </p>
                  </div>
                </div>

                <div className="space-y-4 text-xs text-gray-700 leading-relaxed">
                  <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-[#fcfbf9] border border-[#dfcbba]/60">
                    <span className="w-6 h-6 rounded-full bg-[#01422e] text-agri-gold font-bold flex items-center justify-center text-xs flex-shrink-0">
                      1
                    </span>
                    <div>
                      <h4 className="font-bold text-gray-900 mb-0.5">Explore Pure Farm Staples</h4>
                      <p className="text-gray-600">Add cold stone-milled flours, A2 bilona ghee, or natural spices to your consignment.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-[#fcfbf9] border border-[#dfcbba]/60">
                    <span className="w-6 h-6 rounded-full bg-[#01422e] text-agri-gold font-bold flex items-center justify-center text-xs flex-shrink-0">
                      2
                    </span>
                    <div>
                      <h4 className="font-bold text-gray-900 mb-0.5">Apply Coupon in Cart or Checkout</h4>
                      <p className="text-gray-600">Copy the coupon code from this page and paste it into the promo box in your Shopping Cart or Checkout page.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-[#fcfbf9] border border-[#dfcbba]/60">
                    <span className="w-6 h-6 rounded-full bg-[#01422e] text-agri-gold font-bold flex items-center justify-center text-xs flex-shrink-0">
                      3
                    </span>
                    <div>
                      <h4 className="font-bold text-gray-900 mb-0.5">Instant Pure Savings</h4>
                      <p className="text-gray-600">The discount will be instantly deducted from your total payable amount before payment.</p>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-agri-gold/40 text-amber-900 font-medium">
                    💡 <strong>Patron Tip:</strong> Coupons are non-transferable and can only be redeemed once per customer order meeting the minimum consignment value.
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500 mt-6">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" /> Agrivedam Verified Vouchers
                </span>
                <Link href="/products" className="font-bold text-[#01422e] hover:underline">
                  Shop Now →
                </Link>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* Delete Address Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModal.isOpen}
        title="Delete Delivery Address?"
        message="Are you sure you want to remove this delivery address from your profile? This cannot be undone."
        confirmText="Yes, Delete"
        cancelText="Cancel"
        type="danger"
        onConfirm={confirmDeleteAddress}
        onCancel={() => setDeleteModal({ isOpen: false, addressId: null })}
      />

      {/* Logout Confirmation Modal */}
      <ConfirmModal
        isOpen={logoutModalOpen}
        title="Sign Out of Agrivedam?"
        message="Are you sure you want to sign out of your customer account?"
        confirmText="Sign Out"
        cancelText="Stay Signed In"
        type="warning"
        onConfirm={() => {
          setLogoutModalOpen(false);
          logout();
          router.push('/');
        }}
        onCancel={() => setLogoutModalOpen(false)}
      />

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
