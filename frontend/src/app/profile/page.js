"use client";

import React, { useState, useEffect, Suspense, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import ConfirmModal from '../../components/ConfirmModal';
import CustomerReturnModal from '../../components/CustomerReturnModal';
import CustomerRefundChatModal from '../../components/CustomerRefundChatModal';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { api } from '../../lib/api';
import { INDIAN_STATES } from '../../lib/constants';
import { isValidJaipurPincode, getJaipurPincodeError, cleanPincode, JAIPUR_ONLY_MESSAGE } from '../../lib/jaipurPincode';
import {
  User,
  Package,
  Clock,
  Heart,
  Wallet,
  Receipt,
  MapPin,
  Briefcase,
  ShieldCheck,
  Share2,
  Building2,
  HelpCircle,
  Sun,
  Moon,
  LogOut,
  ChevronRight,
  ArrowLeft,
  Download,
  RefreshCw,
  XCircle,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  ExternalLink,
  Phone,
  Mail,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Search,
  Printer,
  ShieldAlert,
  ArrowRight,
  Eye,
  EyeOff,
  ShoppingBag,
  Truck,
  RotateCcw,
  ArrowDownLeft,
  ArrowUpRight,
  Tag,
  Upload,
  MessageSquare
} from 'lucide-react';

const TRACKING_STEPS = [
  'Order Placed',
  'Confirmed',
  'Packed',
  'Shipped',
  'In Transit',
  'Out for Delivery',
  'Delivered'
];

function ProfilePageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') || 'overview';

  const {
    user,
    token,
    logout,
    updateUserProfile,
    cancelOrderWithRefund,
    theme,
    toggleTheme,
    sendDeleteOtp,
    confirmDeleteAccount,
    openAuthModal
  } = useAuth();

  const { wishlist, removeFromWishlist, addToCart, cart, cartSubtotal, appliedCoupon, applyCoupon } = useCart();

  // Active Menu / View Tab
  // 'overview' | 'profile' | 'orders' | 'track' | 'wishlist' | 'wallet' | 'payment-history' | 'addresses' | 'gst' | 'privacy' | 'share' | 'about' | 'support' | 'theme'
  const [activeTab, setActiveTab] = useState(initialTab);

  // Profile Form States
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState({ text: '', type: '' });

  // Orders & Returns State
  const [orders, setOrders] = useState([]);
  const [myReturns, setMyReturns] = useState([]);
  const [returnPolicy, setReturnPolicy] = useState(null);
  const [returnOrderModal, setReturnOrderModal] = useState(null);
  const [refundChatModal, setRefundChatModal] = useState({ isOpen: false, orderId: '' });
  const [uploadingReturnEvidenceId, setUploadingReturnEvidenceId] = useState('');
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [selectedOrderForInvoice, setSelectedOrderForInvoice] = useState(null);
  const [cancelModal, setCancelModal] = useState({ isOpen: false, order: null, reason: '', refundMethod: 'wallet' });
  const [cancellingOrder, setCancellingOrder] = useState(false);
  const [deleteOrderModal, setDeleteOrderModal] = useState({ isOpen: false, order: null });
  const [deletingCustomerOrder, setDeletingCustomerOrder] = useState(false);
  const [orderDeleteFeedback, setOrderDeleteFeedback] = useState({ text: '', type: '' });

  // Active Coupons State (live database fetch + automatic expiry removal)
  const [availableCoupons, setAvailableCoupons] = useState([]);
  const [loadingCoupons, setLoadingCoupons] = useState(false);
  const [copiedCouponCode, setCopiedCouponCode] = useState('');
  const [applyingCouponCode, setApplyingCouponCode] = useState('');
  const [couponActionMsg, setCouponActionMsg] = useState({ text: '', type: '' });
  const [couponNowMs, setCouponNowMs] = useState(() => Date.now());

  // Tracking State
  const [trackingQuery, setTrackingQuery] = useState('');
  const [trackingResult, setTrackingResult] = useState(null);
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackingError, setTrackingError] = useState('');

  // Payment History State
  const [payments, setPayments] = useState([]);
  const [loadingPayments, setLoadingPayments] = useState(false);

  // Address Book State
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
  const [addrIsDefault, setAddrIsDefault] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);
  const [addressError, setAddressError] = useState('');
  const [deleteAddressModal, setDeleteAddressModal] = useState({ isOpen: false, addressId: null });

  // GST State
  const [gstin, setGstin] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [billingAddress, setBillingAddress] = useState('');
  const [savingGst, setSavingGst] = useState(false);
  const [gstFeedback, setGstFeedback] = useState({ text: '', type: '' });

  // Privacy & Communication State
  const [emailConsent, setEmailConsent] = useState(true);
  const [smsConsent, setSmsConsent] = useState(true);
  const [whatsappConsent, setWhatsappConsent] = useState(true);
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [savingPrivacy, setSavingPrivacy] = useState(false);
  const [privacyFeedback, setPrivacyFeedback] = useState({ text: '', type: '' });

  // Account Deletion State
  const [deleteAccountModal, setDeleteAccountModal] = useState(false);
  const [deleteAccountOtpSent, setDeleteAccountOtpSent] = useState(false);
  const [deleteOtp, setDeleteOtp] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteFeedback, setDeleteFeedback] = useState({ text: '', type: '' });

  useEffect(() => {
    if (!profileFeedback?.text) return;
    const t = setTimeout(() => setProfileFeedback({ text: '', type: '' }), 5000);
    return () => clearTimeout(t);
  }, [profileFeedback]);

  useEffect(() => {
    if (!trackingError) return;
    const t = setTimeout(() => setTrackingError(''), 5000);
    return () => clearTimeout(t);
  }, [trackingError]);

  useEffect(() => {
    if (!gstFeedback?.text) return;
    const t = setTimeout(() => setGstFeedback({ text: '', type: '' }), 5000);
    return () => clearTimeout(t);
  }, [gstFeedback]);

  useEffect(() => {
    if (!privacyFeedback?.text) return;
    const t = setTimeout(() => setPrivacyFeedback({ text: '', type: '' }), 5000);
    return () => clearTimeout(t);
  }, [privacyFeedback]);

  useEffect(() => {
    if (!deleteFeedback?.text) return;
    const t = setTimeout(() => setDeleteFeedback({ text: '', type: '' }), 5000);
    return () => clearTimeout(t);
  }, [deleteFeedback]);

  useEffect(() => {
    if (!orderDeleteFeedback?.text) return;
    const t = setTimeout(() => setOrderDeleteFeedback({ text: '', type: '' }), 5000);
    return () => clearTimeout(t);
  }, [orderDeleteFeedback]);

  // Modals & UI States
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [copiedShareLink, setCopiedShareLink] = useState(false);
  const [expandedFaq, setExpandedFaq] = useState(null);
  const [supportConfig, setSupportConfig] = useState({
    supportTitle: 'Help & Support',
    supportSubtitle: 'Reach our dedicated customer care desk anytime',
    supportPhone: '+91 98765 43210',
    supportEmail: 'care.agrivedam@gmail.com',
    supportWhatsapp: '919876543210',
    supportFaqs: [
      {
        q: 'How does the Agrivedam Wallet work?',
        a: 'Store credits from refunds and welcome rewards are stored in your Agrivedam Wallet. They can be applied during checkout to reduce your total payable amount.'
      },
      {
        q: 'What is your cancellation and refund policy?',
        a: 'You can cancel any unfulfilled order directly from the My Orders tab. You can choose instant refund to your Agrivedam Wallet or original payment method.'
      },
      {
        q: 'How are your products tested and certified?',
        a: 'Every batch of A2 Bilona Ghee and Chakki Fresh Atta is certified for purity, zero adulteration, and traditional wood-fired processing below 35°C.'
      }
    ]
  });

  useEffect(() => {
    api.getOfferSettings().then((res) => {
      if (res?.success && res.settings) {
        const s = res.settings;
        setSupportConfig((prev) => ({
          supportTitle: s.supportTitle || prev.supportTitle,
          supportSubtitle: s.supportSubtitle || prev.supportSubtitle,
          supportPhone: s.supportPhone || prev.supportPhone,
          supportEmail: s.supportEmail || prev.supportEmail,
          supportWhatsapp: s.supportWhatsapp || prev.supportWhatsapp,
          supportFaqs: Array.isArray(s.supportFaqs) && s.supportFaqs.length > 0 ? s.supportFaqs : prev.supportFaqs,
        }));
      }
    }).catch(() => {});
  }, []);

  // Sync user profile details
  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setEmail(user.email || '');
      setPhone(user.phone || '');

      if (user.gstDetails) {
        setGstin(user.gstDetails.gstin || '');
        setBusinessName(user.gstDetails.businessName || '');
        setBillingAddress(user.gstDetails.billingAddress || '');
      }

      if (user.privacySettings) {
        setEmailConsent(user.privacySettings.emailConsent ?? true);
        smsConsent !== undefined && setSmsConsent(user.privacySettings.smsConsent ?? true);
        setWhatsappConsent(user.privacySettings.whatsappConsent ?? true);
        setMarketingConsent(user.privacySettings.marketingConsent ?? false);
      }

      let userAddrs = [];
      if (Array.isArray(user.addresses)) {
        userAddrs = user.addresses;
      } else if (user.address && user.address.street) {
        userAddrs = [{
          _id: 'default_1',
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

  // Load orders & linked returns/refund requests
  const loadOrders = async () => {
    if (!token) return;
    setLoadingOrders(true);
    try {
      const [res, retRes, polRes] = await Promise.all([
        api.getOrders(),
        api.getMyReturns().catch(() => ({ success: false, returns: [] })),
        api.getReturnPolicy().catch(() => ({ success: false, policy: null })),
      ]);
      if (res && res.success && Array.isArray(res.orders)) {
        setOrders(res.orders);
      }
      if (retRes?.success && Array.isArray(retRes.returns)) {
        setMyReturns(retRes.returns);
      }
      if (polRes?.success && polRes.policy) {
        setReturnPolicy(polRes.policy);
      }
    } catch (e) {
      console.error('Error fetching orders:', e);
    } finally {
      setLoadingOrders(false);
    }
  };

  const handleUploadProfileReturnEvidence = async (retId, e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !retId) return;
    setUploadingReturnEvidenceId(String(retId));
    setOrderDeleteFeedback({ text: '', type: '' });
    try {
      const up = await api.uploadFile(file, { purpose: 'return_evidence' });
      if (up?.success && up.url) {
        const isVid = file.type.startsWith('video/') || /\.(mp4|webm|mov)$/i.test(file.name);
        const addRes = await api.addReturnEvidence(retId, {
          evidence: [{ type: isVid ? 'video' : 'image', url: up.url }]
        });
        if (addRes?.success) {
          setOrderDeleteFeedback({ text: 'Product photo/video uploaded to your return/refund request!', type: 'success' });
          loadOrders();
        } else {
          setOrderDeleteFeedback({ text: addRes?.message || 'Failed to attach uploaded photo to return request.', type: 'error' });
        }
      } else {
        setOrderDeleteFeedback({ text: up?.message || 'Photo upload failed. Please try again.', type: 'error' });
      }
    } catch (err) {
      setOrderDeleteFeedback({ text: 'Network error uploading photo.', type: 'error' });
    } finally {
      setUploadingReturnEvidenceId('');
    }
  };

  // Load payment history
  const loadPaymentHistory = async () => {
    if (!token) return;
    setLoadingPayments(true);
    try {
      const res = await api.getPaymentHistory();
      if (res && res.success && Array.isArray(res.transactions)) {
        setPayments(res.transactions);
      }
    } catch (e) {
      console.error('Error fetching payment history:', e);
    } finally {
      setLoadingPayments(false);
    }
  };

  // Load customer coupons from MongoDB (only active & non-expired)
  const loadMyCoupons = async () => {
    if (!token) return;
    setLoadingCoupons(true);
    try {
      const res = await api.getMyCoupons(user?.email || email || '');
      if (res && res.success && Array.isArray(res.coupons)) {
        const now = Date.now();
        setCouponNowMs(now);
        setAvailableCoupons(
          res.coupons.filter((c) => c.isActive !== false && (!c.expiryDate || new Date(c.expiryDate).getTime() > now))
        );
      }
    } catch (e) {
      console.error('Error fetching user coupons:', e);
    } finally {
      setLoadingCoupons(false);
    }
  };

  useEffect(() => {
    if (token) {
      loadOrders();
      loadPaymentHistory();
      loadMyCoupons();
    }
  }, [token, user?.email]);

  useEffect(() => {
    if (token && (activeTab === 'orders' || activeTab === 'track')) {
      loadOrders();
    }
    if (token && activeTab === 'wallet') {
      loadMyCoupons();
    }
  }, [activeTab, token]);

  // Real-time coupon expiry tracker: removes expired coupons immediately when expiryDate passes
  const activeValidCoupons = availableCoupons.filter(
    (c) => c.isActive !== false && (!c.expiryDate || new Date(c.expiryDate).getTime() > couponNowMs)
  );

  useEffect(() => {
    if (!availableCoupons.length) return;
    const futureExpiries = availableCoupons
      .map((c) => (c.expiryDate ? new Date(c.expiryDate).getTime() : Infinity))
      .filter((t) => Number.isFinite(t) && t > couponNowMs);

    if (!futureExpiries.length) return;
    const soonestMs = Math.min(...futureExpiries) - couponNowMs;
    // Tick every second when under 2 minutes, every 30s otherwise, or exact expiry timeout
    const delayMs = soonestMs <= 120000 ? 1000 : Math.min(30000, soonestMs);
    const timer = setTimeout(() => {
      setCouponNowMs(Date.now());
    }, Math.max(500, delayMs));
    return () => clearTimeout(timer);
  }, [availableCoupons, couponNowMs]);

  useEffect(() => {
    if (!couponActionMsg?.text) return;
    const t = setTimeout(() => setCouponActionMsg({ text: '', type: '' }), 5000);
    return () => clearTimeout(t);
  }, [couponActionMsg]);

  const formatCouponExpiry = (expiryDate) => {
    if (!expiryDate) return 'Limited Time';
    const d = new Date(expiryDate);
    if (Number.isNaN(d.getTime())) return 'Limited Time';
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatRemainingValidity = (expiryDate, nowMs) => {
    if (!expiryDate) return 'Active';
    const diffMs = new Date(expiryDate).getTime() - nowMs;
    if (diffMs <= 0) return 'Expired';
    const totalSeconds = Math.floor(diffMs / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    if (days > 0) return `${days}d ${hours}h left`;
    if (hours > 0) return `${hours}h ${mins}m left`;
    if (mins > 0) return `${mins}m ${secs}s left`;
    return `${secs}s left`;
  };

  const handleCopyCouponCode = async (couponCode) => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(couponCode);
      }
      setCopiedCouponCode(couponCode);
      setTimeout(() => setCopiedCouponCode(''), 2000);
    } catch (e) {
      setCopiedCouponCode(couponCode);
      setTimeout(() => setCopiedCouponCode(''), 2000);
    }
  };

  const handleApplyCouponFromProfile = async (coupon) => {
    if (!coupon?.code) return;
    if (!Array.isArray(cart) || cart.length === 0 || cartSubtotal <= 0) {
      await handleCopyCouponCode(coupon.code);
      setCouponActionMsg({
        text: `Copied "${coupon.code}"! Add items to your cart to apply this discount.`,
        type: 'success',
      });
      return;
    }

    setApplyingCouponCode(coupon.code);
    try {
      const res = await api.applyCoupon({
        code: coupon.code,
        subtotal: cartSubtotal,
        email: user?.email || email || '',
      });
      if (res && res.success && res.coupon) {
        await applyCoupon(res.coupon);
        setCouponActionMsg({
          text: `Coupon ${res.coupon.code} applied to cart! ₹${res.coupon.appliedDiscount} will be deducted at checkout.`,
          type: 'success',
        });
      } else {
        setCouponActionMsg({
          text: res?.message || 'Unable to apply this coupon.',
          type: 'error',
        });
        if (res?.message?.toLowerCase().includes('expired')) {
          loadMyCoupons();
        }
      }
    } catch (err) {
      setCouponActionMsg({ text: 'Failed to apply coupon. Please try again.', type: 'error' });
    } finally {
      setApplyingCouponCode('');
    }
  };

  const handleConfirmDeleteCustomerOrder = async () => {
    const target = deleteOrderModal.order;
    if (!target) return;
    const targetId = target._id || target.id || target.orderNumber;
    const targetOrdNum = String(target.orderNumber || '').replace(/^#/, '').toLowerCase();
    setDeletingCustomerOrder(true);
    try {
      const res = await api.hideMyOrder(targetId);
      if (res && res.success) {
        setOrders((prev) =>
          prev.filter(
            (o) =>
              String(o._id || o.id || o.orderNumber) !== String(targetId) &&
              String(o.orderNumber || '').replace(/^#/, '').toLowerCase() !== targetOrdNum
          )
        );
        if (
          trackingResult &&
          (String(trackingResult._id || '') === String(target._id || '') ||
            String(trackingResult.orderNumber || '').replace(/^#/, '').toLowerCase() === targetOrdNum)
        ) {
          setTrackingResult(null);
        }
        if (String(trackingQuery || '').replace(/^#/, '').trim().toLowerCase() === targetOrdNum) {
          setTrackingQuery('');
        }
        setOrderDeleteFeedback({ text: 'Order deleted from your orders & tracking list.', type: 'success' });
        setDeleteOrderModal({ isOpen: false, order: null });
      } else {
        setOrderDeleteFeedback({ text: res?.message || 'Failed to delete order.', type: 'error' });
      }
    } catch (err) {
      setOrderDeleteFeedback({ text: 'Unable to delete order. Please try again.', type: 'error' });
    } finally {
      setDeletingCustomerOrder(false);
    }
  };

  // Handle URL tab changes
  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  // Track an order by ID / Consignment
  const handleTrackSubmit = async (e, orderNum) => {
    if (e) e.preventDefault();
    const query = orderNum || trackingQuery;
    if (!query) {
      setTrackingError('Please enter an Order ID or Consignment Number.');
      return;
    }
    setTrackingLoading(true);
    setTrackingError('');
    setTrackingResult(null);

    try {
      const res = await api.trackOrder(query.trim());
      if (res && res.success && res.order) {
        setTrackingResult(res.order);
      } else {
        setTrackingError('No shipment found with this ID. Please verify and try again.');
      }
    } catch (err) {
      setTrackingError('Failed to retrieve tracking info. Check your connection.');
    } finally {
      setTrackingLoading(false);
    }
  };

  // Profile Save
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileFeedback({ text: '', type: '' });

    if (password && password.length < 6) {
      setProfileFeedback({ text: 'New password must be at least 6 characters.', type: 'error' });
      return;
    }
    if (password && password !== confirmPassword) {
      setProfileFeedback({ text: 'Passwords do not match.', type: 'error' });
      return;
    }

    setSavingProfile(true);
    try {
      const payload = {
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim().toLowerCase(),
        password: password ? password : null
      };

      const res = await updateUserProfile(payload);
      if (res && res.success) {
        setProfileFeedback({ text: 'Profile updated successfully!', type: 'success' });
        setPassword('');
        setConfirmPassword('');
      } else {
        setProfileFeedback({ text: res?.message || 'Failed to update profile.', type: 'error' });
      }
    } catch (err) {
      setProfileFeedback({ text: 'Connection failed.', type: 'error' });
    } finally {
      setSavingProfile(false);
    }
  };

  // GST Save
  const handleSaveGst = async (e) => {
    e.preventDefault();
    setGstFeedback({ text: '', type: '' });

    if (gstin.trim()) {
      const gstinClean = gstin.trim().toUpperCase();
      const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
      if (!gstinRegex.test(gstinClean)) {
        setGstFeedback({
          text: 'Invalid GSTIN format. Must be 15 alphanumeric characters (e.g. 08AAAAA0000A1Z5).',
          type: 'error'
        });
        return;
      }
    }

    setSavingGst(true);
    try {
      const res = await updateUserProfile({
        gstDetails: {
          gstin: gstin.trim().toUpperCase(),
          businessName: businessName.trim(),
          billingAddress: billingAddress.trim()
        }
      });

      if (res && res.success) {
        setGstFeedback({ text: 'GST details saved successfully!', type: 'success' });
      } else {
        setGstFeedback({ text: res?.message || 'Failed to save GST details.', type: 'error' });
      }
    } catch (err) {
      setGstFeedback({ text: 'Error saving GST details.', type: 'error' });
    } finally {
      setSavingGst(false);
    }
  };

  // Privacy Save
  const handleSavePrivacy = async () => {
    setPrivacyFeedback({ text: '', type: '' });
    setSavingPrivacy(true);
    try {
      const res = await updateUserProfile({
        privacySettings: {
          emailConsent,
          smsConsent,
          whatsappConsent,
          marketingConsent
        }
      });
      if (res && res.success) {
        setPrivacyFeedback({ text: 'Communication preferences saved!', type: 'success' });
      } else {
        setPrivacyFeedback({ text: 'Failed to save preferences.', type: 'error' });
      }
    } catch (err) {
      setPrivacyFeedback({ text: 'Connection failed.', type: 'error' });
    } finally {
      setSavingPrivacy(false);
    }
  };

  // Address Save
  const handleSaveAddress = async (e) => {
    e.preventDefault();
    setAddressError('');
    if (!addrStreet.trim() || !addrCity.trim() || !addrPincode.trim()) {
      setAddressError('Please fill all required address fields.');
      return;
    }
    const pinErr = getJaipurPincodeError(addrPincode);
    if (pinErr) {
      setAddressError(pinErr);
      return;
    }
    setSavingAddress(true);
    const cleanPin = cleanPincode(addrPincode);

    let updatedAddrs = [...addresses];
    if (editingAddressId) {
      updatedAddrs = updatedAddrs.map((a) => {
        if (a._id === editingAddressId) {
          return {
            ...a,
            fullName: addrFullName.trim(),
            phone: addrPhone.trim(),
            street: addrStreet.trim(),
            city: addrCity.trim(),
            state: addrState,
            pincode: cleanPin,
            tag: addressTag,
            isDefault: addrIsDefault
          };
        }
        return addrIsDefault ? { ...a, isDefault: false } : a;
      });
    } else {
      if (addrIsDefault) {
        updatedAddrs = updatedAddrs.map((a) => ({ ...a, isDefault: false }));
      }
      const newAddr = {
        _id: 'addr_' + Date.now(),
        fullName: addrFullName.trim() || user?.name || '',
        phone: addrPhone.trim() || user?.phone || '',
        street: addrStreet.trim(),
        city: addrCity.trim(),
        state: addrState,
        pincode: cleanPin,
        country: 'India',
        tag: addressTag,
        isDefault: addrIsDefault || updatedAddrs.length === 0
      };
      updatedAddrs.push(newAddr);
    }

    try {
      const res = await updateUserProfile({ addresses: updatedAddrs });
      if (res && res.success) {
        setAddresses(updatedAddrs);
        setAddressFormOpen(false);
        setEditingAddressId(null);
        setAddressError('');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSavingAddress(false);
    }
  };

  // Delete Address
  const handleDeleteAddress = async (addrId) => {
    const nextAddrs = addresses.filter((a) => a._id !== addrId);
    try {
      const res = await updateUserProfile({ addresses: nextAddrs });
      if (res && res.success) {
        setAddresses(nextAddrs);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setDeleteAddressModal({ isOpen: false, addressId: null });
    }
  };

  // Set Address as Default
  const handleSetDefaultAddress = async (addrId) => {
    const updated = addresses.map((a) => ({
      ...a,
      isDefault: a._id === addrId
    }));
    try {
      const res = await updateUserProfile({ addresses: updated });
      if (res && res.success) {
        setAddresses(updated);
      }
    } catch (err) {}
  };

  // Cancel Order & Refund Request
  const handleCancelOrder = async () => {
    if (!cancelModal.order) return;
    setCancellingOrder(true);
    try {
      const res = await cancelOrderWithRefund(cancelModal.order._id, {
        reason: cancelModal.reason || 'Customer requested cancellation',
        refundMethod: cancelModal.refundMethod
      });
      if (res && res.success) {
        setCancelModal({ isOpen: false, order: null, reason: '', refundMethod: 'wallet' });
        loadOrders();
        loadPaymentHistory();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCancellingOrder(false);
    }
  };

  // Reorder All items in an order
  const handleReorder = (order) => {
    if (!order || !Array.isArray(order.items)) return;
    order.items.forEach((item) => {
      addToCart({
        _id: item.productId || item.sku || `item_${Date.now()}`,
        name: item.name,
        price: item.price,
        image: item.image,
        unit: item.unit
      }, item.quantity || 1);
    });
    router.push('/cart');
  };

  // Share website
  const handleShareWebsite = async () => {
    const shareData = {
      title: 'AGRIVEDAM | Pure Organic Vedic Living',
      text: 'Experience pure traditional Bilona A2 Gir Cow Ghee, stone-ground chakki fresh atta and lab-tested organic pulses directly from certified Gaushalas.',
      url: 'https://agrivedam.com/'
    };

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (err) {}
    } else {
      navigator.clipboard.writeText('https://agrivedam.com/');
      setCopiedShareLink(true);
      setTimeout(() => setCopiedShareLink(false), 2500);
    }
  };

  // Account deletion request
  const handleRequestDeleteOtp = async () => {
    setDeleteFeedback({ text: '', type: '' });
    try {
      const res = await sendDeleteOtp();
      if (res && res.success) {
        setDeleteAccountOtpSent(true);
        setDeleteFeedback({ text: res.message, type: 'success' });
      } else {
        setDeleteFeedback({ text: res?.message || 'Failed to send OTP.', type: 'error' });
      }
    } catch (err) {
      setDeleteFeedback({ text: 'Error sending OTP.', type: 'error' });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteOtp) return;
    setDeletingAccount(true);
    try {
      const res = await confirmDeleteAccount(deleteOtp);
      if (res && res.success) {
        router.push('/');
      } else {
        setDeleteFeedback({ text: res?.message || 'Invalid confirmation OTP.', type: 'error' });
      }
    } catch (err) {
      setDeleteFeedback({ text: 'Error completing account deletion.', type: 'error' });
    } finally {
      setDeletingAccount(false);
    }
  };

  // If guest, show prompt to sign in
  if (!user && !token) {
    return (
      <>
        <Navbar />
        <main className="min-h-screen bg-[#fcfbf9] dark:bg-[#0c1410] flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white dark:bg-[#121c17] rounded-3xl shadow-xl border border-[#eedccd] dark:border-emerald-950 p-8 text-center">
            <div className="w-16 h-16 mx-auto mb-4 bg-emerald-50 dark:bg-emerald-950 rounded-full flex items-center justify-center text-[#01422e] dark:text-emerald-400">
              <User className="w-8 h-8" />
            </div>
            <h1 className="font-serif text-2xl font-bold text-[#01422e] dark:text-emerald-300 mb-2">
              My Account
            </h1>
            <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mb-6">
              Please sign in with your mobile number or email to view your orders, wallet balance, and wishlist.
            </p>
            <button
              onClick={() => router.push('/login')}
              className="w-full py-3.5 bg-[#01422e] hover:bg-[#02563c] text-white font-bold rounded-2xl text-sm transition shadow-md cursor-pointer flex items-center justify-center gap-2"
            >
              Sign In to Agrivedam
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  // 13 DESKTOP MENU ITEMS
  const MENU_ITEMS = [
    { id: 'overview', label: 'Account Overview', icon: User },
    { id: 'profile', label: 'My Profile', icon: User },
    { id: 'orders', label: 'My Orders', icon: Package, badge: orders.length || null },
    { id: 'track', label: 'Track Order', icon: Clock },
    { id: 'wishlist', label: 'Wishlist', icon: Heart, badge: wishlist.length || null },
    { id: 'wallet', label: 'Wallet and Coupons', icon: Wallet, badge: `₹${user?.wallet?.balance || 0}` },
    { id: 'payment-history', label: 'Payment History', icon: Receipt },
    { id: 'addresses', label: 'Saved Addresses', icon: MapPin },
    { id: 'gst', label: 'GST Details (Optional)', icon: Briefcase },
    { id: 'privacy', label: 'Account Privacy', icon: ShieldCheck },
    { id: 'share', label: 'Share Website', icon: Share2 },
    { id: 'about', label: 'About Company', icon: Building2 },
    { id: 'support', label: 'Help & Support', icon: HelpCircle },
    { id: 'theme', label: 'Theme / Logout', icon: Sun }
  ];

  const recentOrder = orders && orders.length > 0 ? orders[0] : null;

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-[#fcfbf9] dark:bg-[#0b130f] transition-colors duration-200">
        {/* TOP BREADCRUMB / HERO */}
        <div className="bg-[#f7f2ea] dark:bg-[#121c17] border-b border-[#dfcbba] dark:border-emerald-950 py-3 sm:py-4 transition-colors">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-end sm:justify-between">
            <div className="hidden sm:flex items-center gap-2 text-xs sm:text-sm text-gray-600 dark:text-gray-400">
              <Link href="/" className="hover:text-[#01422e] dark:hover:text-emerald-400">Home</Link>
              <span>/</span>
              <span className="text-[#01422e] dark:text-emerald-300 font-bold">My Account</span>
            </div>

            {/* QUICK WALLET PILL */}
            <button
              type="button"
              onClick={() => setActiveTab('wallet')}
              className="group inline-flex items-center gap-2 pl-2 pr-1.5 py-1 bg-white dark:bg-[#0c1410] border border-[#dfcbba] dark:border-emerald-800/80 rounded-full shadow-xs hover:shadow-sm hover:border-[#ecac10] dark:hover:border-emerald-500 transition-all cursor-pointer whitespace-nowrap"
            >
              <span className="w-6 h-6 rounded-full bg-[#ecac10]/20 dark:bg-emerald-950 flex items-center justify-center text-[#b78103] dark:text-[#ecac10] flex-shrink-0">
                <Wallet className="w-3.5 h-3.5" />
              </span>
              <span className="text-[11px] sm:text-xs font-semibold text-gray-700 dark:text-gray-200 tracking-tight whitespace-nowrap">
                <span className="hidden sm:inline">Wallet &amp; </span>Coupons
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-[#01422e] dark:bg-emerald-500/20 text-white dark:text-emerald-300 text-[11px] sm:text-xs font-extrabold tabular-nums border border-transparent dark:border-emerald-500/30">
                ₹{Number(user?.wallet?.balance || 0).toLocaleString('en-IN')}
              </span>
            </button>
          </div>
        </div>

        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

            {/* ========================================================= */}
            {/* LEFT-SIDE PERSISTENT MENU (Desktop Wireframe Page 4)      */}
            {/* ========================================================= */}
            <aside className="hidden lg:block lg:col-span-3 bg-white dark:bg-[#121c17] rounded-3xl p-5 shadow-sm border border-[#eedccd] dark:border-emerald-950 sticky top-24 transition-colors">
              <div className="pb-4 mb-4 border-b border-gray-100 dark:border-emerald-950">
                <span className="text-[11px] font-extrabold uppercase tracking-widest text-[#ecac10]">
                  MY ACCOUNT
                </span>
                <h2 className="font-serif text-lg font-bold text-[#01422e] dark:text-emerald-300 truncate mt-0.5">
                  {user?.name || 'Customer'}
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                  {user?.phone ? `+91 ${user.phone.slice(-10)}` : user?.email}
                </p>
              </div>

              <nav className="space-y-1">
                {MENU_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => setActiveTab(item.id)}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-bold transition cursor-pointer ${
                        isActive
                          ? 'bg-[#01422e] text-white shadow-xs'
                          : 'text-gray-700 dark:text-gray-300 hover:bg-[#f5ede2] dark:hover:bg-[#0c1410] hover:text-[#01422e] dark:hover:text-emerald-300'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        <Icon className={`w-4 h-4 ${isActive ? 'text-[#ecac10]' : 'text-gray-400'}`} />
                        <span className="truncate">{item.label}</span>
                      </div>
                      {item.badge && (
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-extrabold ${
                          isActive ? 'bg-[#ecac10] text-[#01422e]' : 'bg-gray-100 dark:bg-emerald-950 text-gray-700 dark:text-gray-300'
                        }`}>
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>

              <div className="mt-6 pt-4 border-t border-gray-100 dark:border-emerald-950">
                <button
                  onClick={() => setLogoutModalOpen(true)}
                  className="w-full flex items-center gap-2 px-3.5 py-2.5 rounded-2xl text-xs font-bold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </aside>

            {/* ========================================================= */}
            {/* MOBILE ACCOUNT WIREFRAME (Page 5 Wireframe)               */}
            {/* ========================================================= */}
            <div className="block lg:hidden col-span-1 mb-4">
              {activeTab === 'overview' ? (
                <div className="bg-white dark:bg-[#121c17] rounded-3xl p-5 shadow-sm border border-[#eedccd] dark:border-emerald-950">
                  {/* MOBILE HEADER */}
                  <div className="flex items-center gap-3.5 pb-4 border-b border-gray-100 dark:border-emerald-950 mb-5">
                    <div className="w-12 h-12 rounded-full bg-[#01422e] text-white font-serif font-bold text-lg flex items-center justify-center flex-shrink-0 shadow-sm">
                      {user?.name ? user.name[0].toUpperCase() : 'A'}
                    </div>
                    <div className="truncate">
                      <h2 className="font-serif text-lg font-bold text-[#01422e] dark:text-emerald-300 truncate">
                        {user?.name || 'Customer'}
                      </h2>
                      <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                        <span>{user?.phone ? `+91 ${user.phone.slice(-10)}` : user?.email}</span>
                        <span className="inline-flex items-center text-[10px] text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.2 rounded">
                          Verified
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* 2x2 APP-STYLE GRID (Page 5 Wireframe: Orders, Track, Wishlist, Wallet) */}
                  <div className="grid grid-cols-2 gap-3 mb-6">
                    <button
                      onClick={() => setActiveTab('orders')}
                      className="p-4 bg-[#f8f5f0] dark:bg-[#0c1410] rounded-2xl text-left border border-[#dfcbba]/40 dark:border-emerald-950 hover:border-[#01422e] transition"
                    >
                      <Package className="w-5 h-5 text-[#01422e] dark:text-emerald-400 mb-1.5" />
                      <div className="font-bold text-sm text-[#01422e] dark:text-emerald-300">Orders</div>
                      <div className="text-[11px] text-gray-500">{orders.length} placed</div>
                    </button>

                    <button
                      onClick={() => setActiveTab('track')}
                      className="p-4 bg-[#f8f5f0] dark:bg-[#0c1410] rounded-2xl text-left border border-[#dfcbba]/40 dark:border-emerald-950 hover:border-[#01422e] transition"
                    >
                      <Clock className="w-5 h-5 text-[#01422e] dark:text-emerald-400 mb-1.5" />
                      <div className="font-bold text-sm text-[#01422e] dark:text-emerald-300">Track</div>
                      <div className="text-[11px] text-gray-500">Live status</div>
                    </button>

                    <button
                      onClick={() => setActiveTab('wishlist')}
                      className="p-4 bg-[#f8f5f0] dark:bg-[#0c1410] rounded-2xl text-left border border-[#dfcbba]/40 dark:border-emerald-950 hover:border-[#01422e] transition"
                    >
                      <Heart className="w-5 h-5 text-red-500 mb-1.5" />
                      <div className="font-bold text-sm text-[#01422e] dark:text-emerald-300">Wishlist</div>
                      <div className="text-[11px] text-gray-500">{wishlist.length} saved</div>
                    </button>

                    <button
                      onClick={() => setActiveTab('wallet')}
                      className="p-4 bg-[#f8f5f0] dark:bg-[#0c1410] rounded-2xl text-left border border-[#dfcbba]/40 dark:border-emerald-950 hover:border-[#01422e] transition"
                    >
                      <Wallet className="w-5 h-5 text-[#ecac10] mb-1.5" />
                      <div className="font-bold text-sm text-[#01422e] dark:text-emerald-300">Wallet and Coupons</div>
                      <div className="text-[11px] text-[#01422e] dark:text-emerald-400 font-bold">
                        ₹{user?.wallet?.balance || 0} • {activeValidCoupons.length} {activeValidCoupons.length === 1 ? 'Coupon' : 'Coupons'}
                      </div>
                    </button>
                  </div>

                  {/* CHEVRON LIST ITEMS (Page 5 Wireframe) */}
                  <div className="divide-y divide-gray-100 dark:divide-emerald-950 text-xs font-semibold text-gray-700 dark:text-gray-300">
                    <button
                      onClick={() => setActiveTab('profile')}
                      className="w-full py-3 flex items-center justify-between hover:text-[#01422e]"
                    >
                      <span>My Profile & Security</span>
                      <ChevronRight className="w-4 h-4 text-gray-400" />
                    </button>

                    <button
                      onClick={() => setActiveTab('payment-history')}
                      className="w-full py-3 flex items-center justify-between hover:text-[#01422e]"
                    >
                      <span>Payment History</span>
                      <ChevronRight className="w-4 h-4 text-gray-400" />
                    </button>

                    <button
                      onClick={() => setActiveTab('addresses')}
                      className="w-full py-3 flex items-center justify-between hover:text-[#01422e]"
                    >
                      <span>Saved Addresses</span>
                      <ChevronRight className="w-4 h-4 text-gray-400" />
                    </button>

                    <button
                      onClick={() => setActiveTab('gst')}
                      className="w-full py-3 flex items-center justify-between hover:text-[#01422e]"
                    >
                      <span>GST Details (Optional)</span>
                      <ChevronRight className="w-4 h-4 text-gray-400" />
                    </button>

                    <button
                      onClick={() => setActiveTab('privacy')}
                      className="w-full py-3 flex items-center justify-between hover:text-[#01422e]"
                    >
                      <span>Account Privacy</span>
                      <ChevronRight className="w-4 h-4 text-gray-400" />
                    </button>

                    <button
                      onClick={() => handleShareWebsite()}
                      className="w-full py-3 flex items-center justify-between hover:text-[#01422e]"
                    >
                      <span>Share Website</span>
                      <ChevronRight className="w-4 h-4 text-gray-400" />
                    </button>

                    <button
                      onClick={() => setActiveTab('about')}
                      className="w-full py-3 flex items-center justify-between hover:text-[#01422e]"
                    >
                      <span>About Company</span>
                      <ChevronRight className="w-4 h-4 text-gray-400" />
                    </button>

                    <button
                      onClick={() => setActiveTab('support')}
                      className="w-full py-3 flex items-center justify-between hover:text-[#01422e]"
                    >
                      <span>Help & Support</span>
                      <ChevronRight className="w-4 h-4 text-gray-400" />
                    </button>

                    <button
                      onClick={() => setActiveTab('theme')}
                      className="w-full py-3 flex items-center justify-between hover:text-[#01422e]"
                    >
                      <span>Light / Dark Theme</span>
                      <ChevronRight className="w-4 h-4 text-gray-400" />
                    </button>

                    <button
                      onClick={() => setLogoutModalOpen(true)}
                      className="w-full py-3 flex items-center justify-between text-red-600 dark:text-red-400"
                    >
                      <span>Logout</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : (
                /* Mobile back button when in sub-tab */
                <div className="mb-4">
                  <button
                    onClick={() => setActiveTab('overview')}
                    className="flex items-center gap-1.5 text-xs font-bold text-[#01422e] dark:text-emerald-400 px-3 py-2 bg-white dark:bg-[#121c17] rounded-xl border border-gray-200 dark:border-emerald-950"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back to Account Menu</span>
                  </button>
                </div>
              )}
            </div>

            {/* ========================================================= */}
            {/* RIGHT CONTENT PANEL (Responsive Desktop & Mobile View)    */}
            {/* ========================================================= */}
            <div className="col-span-1 lg:col-span-9 space-y-6">

              {/* --------------------------------------------------------- */}
              {/* TAB 0: OVERVIEW (Page 4 Desktop Wireframe)                */}
              {/* --------------------------------------------------------- */}
              {(activeTab === 'overview' || (typeof window !== 'undefined' && window.innerWidth >= 1024 && activeTab === 'overview')) && (
                <div className="space-y-6">
                  {/* WELCOME HERO */}
                  <div className="bg-white dark:bg-[#121c17] rounded-3xl p-6 sm:p-8 shadow-sm border border-[#eedccd] dark:border-emerald-950">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#01422e] dark:text-emerald-300">
                          Welcome, {user?.name || 'Customer'}
                        </h1>
                        <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-1">
                          Manage your account and purchases
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2 text-xs">
                        <span className="px-3 py-1 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-900 rounded-full font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          Verified Mobile: {user?.phone ? `+91 ${user.phone.slice(-10)}` : 'Verified'}
                        </span>
                        <span className="px-3 py-1 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-900 rounded-full font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          Verified Email
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* 4 SUMMARY CARDS (Page 4 Wireframe) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                    {/* CARD 1: MY ORDERS */}
                    <button
                      onClick={() => setActiveTab('orders')}
                      className="p-6 bg-white dark:bg-[#121c17] rounded-3xl shadow-sm border border-[#eedccd] dark:border-emerald-950 text-left hover:border-[#01422e] dark:hover:border-emerald-500 transition-all group cursor-pointer"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950 flex items-center justify-center text-[#01422e] dark:text-emerald-400 group-hover:scale-110 transition">
                          <Package className="w-5 h-5" />
                        </div>
                        <span className="text-xs font-bold text-[#01422e] dark:text-emerald-400 group-hover:translate-x-1 transition flex items-center gap-0.5">
                          View all →
                        </span>
                      </div>
                      <h3 className="font-serif text-lg font-bold text-[#01422e] dark:text-emerald-300">
                        My Orders
                      </h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        View purchase history ({orders.length} orders)
                      </p>
                    </button>

                    {/* CARD 2: WALLET */}
                    <button
                      onClick={() => setActiveTab('wallet')}
                      className="p-6 bg-white dark:bg-[#121c17] rounded-3xl shadow-sm border border-[#eedccd] dark:border-emerald-950 text-left hover:border-[#01422e] dark:hover:border-emerald-500 transition-all group cursor-pointer"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div className="w-10 h-10 rounded-2xl bg-amber-50 dark:bg-amber-950 flex items-center justify-center text-[#ecac10] group-hover:scale-110 transition">
                          <Wallet className="w-5 h-5" />
                        </div>
                        <span className="text-xs font-bold text-[#01422e] dark:text-emerald-400 group-hover:translate-x-1 transition flex items-center gap-0.5">
                          Ledger →
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="font-serif text-lg font-bold text-[#01422e] dark:text-emerald-300">
                          Wallet and Coupons
                        </h3>
                        <span className="font-extrabold text-base text-[#01422e] dark:text-emerald-400">
                          ₹{user?.wallet?.balance || 0}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        Balance, transactions &amp; {activeValidCoupons.length} active {activeValidCoupons.length === 1 ? 'coupon' : 'coupons'}
                      </p>
                    </button>

                    {/* CARD 3: WISHLIST */}
                    <button
                      onClick={() => setActiveTab('wishlist')}
                      className="p-6 bg-white dark:bg-[#121c17] rounded-3xl shadow-sm border border-[#eedccd] dark:border-emerald-950 text-left hover:border-[#01422e] dark:hover:border-emerald-500 transition-all group cursor-pointer"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div className="w-10 h-10 rounded-2xl bg-red-50 dark:bg-red-950 flex items-center justify-center text-red-500 group-hover:scale-110 transition">
                          <Heart className="w-5 h-5 fill-red-500 text-red-500" />
                        </div>
                        <span className="text-xs font-bold text-[#01422e] dark:text-emerald-400 group-hover:translate-x-1 transition flex items-center gap-0.5">
                          Saved items →
                        </span>
                      </div>
                      <h3 className="font-serif text-lg font-bold text-[#01422e] dark:text-emerald-300">
                        Wishlist
                      </h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        Saved products ({wishlist.length} items)
                      </p>
                    </button>

                    {/* CARD 4: TRACK ORDER */}
                    <button
                      onClick={() => setActiveTab('track')}
                      className="p-6 bg-white dark:bg-[#121c17] rounded-3xl shadow-sm border border-[#eedccd] dark:border-emerald-950 text-left hover:border-[#01422e] dark:hover:border-emerald-500 transition-all group cursor-pointer"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div className="w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-950 flex items-center justify-center text-blue-600 group-hover:scale-110 transition">
                          <Clock className="w-5 h-5" />
                        </div>
                        <span className="text-xs font-bold text-[#01422e] dark:text-emerald-400 group-hover:translate-x-1 transition flex items-center gap-0.5">
                          Live tracking →
                        </span>
                      </div>
                      <h3 className="font-serif text-lg font-bold text-[#01422e] dark:text-emerald-300">
                        Track Order
                      </h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        Shipment updates & dispatch status
                      </p>
                    </button>
                  </div>

                  {/* RECENT ORDER CARD (Page 4 Wireframe) */}
                  <div className="bg-white dark:bg-[#121c17] rounded-3xl p-6 sm:p-7 shadow-sm border border-[#eedccd] dark:border-emerald-950">
                    <div className="flex items-center justify-between pb-4 mb-4 border-b border-gray-100 dark:border-emerald-950">
                      <div>
                        <span className="text-[11px] font-extrabold uppercase tracking-widest text-[#ecac10]">
                          LATEST PURCHASE
                        </span>
                        <h2 className="font-serif text-xl font-bold text-[#01422e] dark:text-emerald-300 mt-0.5">
                          Recent order
                        </h2>
                      </div>
                      {recentOrder && (
                        <span className="px-3 py-1 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-[#01422e] dark:text-amber-300 rounded-full text-xs font-bold">
                          {recentOrder.currentStatus || 'Order Placed'}
                        </span>
                      )}
                    </div>

                    {recentOrder ? (() => {
                      const firstItem = recentOrder.items && recentOrder.items.length > 0 ? recentOrder.items[0] : null;
                      return (
                        <div>
                          {/* Order ID with Product Image, Name, and Quantity on the side */}
                          <div className="pb-4 border-b border-gray-100 dark:border-emerald-950">
                            <div className="flex items-center gap-3.5 sm:gap-4">
                              {/* Product Image right next to Order ID */}
                              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden bg-[#ece8e0] dark:bg-[#18261f] border border-[#dfcbba] dark:border-emerald-950 relative flex-shrink-0 shadow-2xs">
                                <img
                                  src={firstItem?.image || '/logo.png'}
                                  alt={firstItem?.name || 'Red Chilli Powder'}
                                  className="w-full h-full object-cover object-center"
                                />
                              </div>

                              {/* Order ID + Product details: Name and Qty • Unit */}
                              <div className="text-xs">
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="text-gray-400 dark:text-gray-400 font-medium">Order ID:</span>
                                  <span className="font-mono font-bold text-[#01422e] dark:text-emerald-400">
                                    #{recentOrder.orderNumber}
                                  </span>
                                </div>
                                <h3 className="font-serif font-bold text-sm sm:text-base text-gray-900 dark:text-white leading-tight">
                                  {firstItem?.name || 'Red Chilli Powder'}
                                </h3>
                                <p className="text-gray-600 dark:text-gray-300 font-medium mt-1">
                                  Qty: {firstItem?.quantity || 4} • {firstItem?.unit || '500 Gram (g)'}
                                </p>
                              </div>
                            </div>
                          </div>

                          {/* Recent order action buttons */}
                          <div className="flex flex-wrap items-center gap-3 pt-4">
                            <button
                              onClick={() => setActiveTab('orders')}
                              className="px-4 py-2 bg-[#01422e] hover:bg-[#02563c] text-white text-xs font-bold rounded-xl transition cursor-pointer"
                            >
                              View Details
                            </button>
                            <button
                              onClick={() => {
                                setActiveTab('track');
                                handleTrackSubmit(null, recentOrder.orderNumber);
                              }}
                              className="px-4 py-2 bg-emerald-50 dark:bg-emerald-950 hover:bg-emerald-100 text-[#01422e] dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-bold rounded-xl transition cursor-pointer"
                            >
                              Track
                            </button>
                            <button
                              onClick={() => setSelectedOrderForInvoice(recentOrder)}
                              className="px-4 py-2 bg-[#f8f5f0] dark:bg-[#0c1410] hover:bg-[#eedccd] text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-emerald-950 text-xs font-bold rounded-xl transition cursor-pointer flex items-center gap-1.5"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              Invoice
                            </button>
                          </div>
                        </div>
                      );
                    })() : (
                      <div className="py-6 text-center text-gray-500 dark:text-gray-400 text-xs">
                        <ShoppingBag className="w-8 h-8 mx-auto text-gray-300 mb-2" />
                        <p>No orders placed yet. Explore our freshly churned pure ghee and chakki fresh atta!</p>
                        <Link
                          href="/products"
                          className="mt-3 inline-block px-5 py-2 bg-[#01422e] text-white font-bold rounded-xl text-xs hover:bg-[#02563c]"
                        >
                          Explore Staples
                        </Link>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* --------------------------------------------------------- */}
              {/* TAB 1: MY PROFILE                                         */}
              {/* --------------------------------------------------------- */}
              {activeTab === 'profile' && (
                <div className="bg-white dark:bg-[#121c17] rounded-3xl p-6 sm:p-8 shadow-sm border border-[#eedccd] dark:border-emerald-950">
                  <div className="flex items-center justify-between pb-4 mb-6 border-b border-gray-100 dark:border-emerald-950">
                    <div>
                      <h2 className="font-serif text-2xl font-bold text-[#01422e] dark:text-emerald-300">
                        My Profile
                      </h2>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Verified personal details & account security
                      </p>
                    </div>
                  </div>

                  {profileFeedback.text && (
                    <div className={`mb-5 p-3.5 rounded-2xl text-xs font-medium flex items-center gap-2 ${
                      profileFeedback.type === 'success'
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200'
                        : 'bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border border-red-200'
                    }`}>
                      {profileFeedback.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                      <span>{profileFeedback.text}</span>
                    </div>
                  )}

                  <form onSubmit={handleSaveProfile} className="space-y-4 max-w-xl">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                          Full Name
                        </label>
                        <input
                          type="text"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-2xl border border-gray-300 dark:border-emerald-900 bg-white dark:bg-[#0a120e] text-xs sm:text-sm text-gray-900 dark:text-white outline-none focus:border-[#01422e]"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                          Verified Mobile Number
                        </label>
                        <div className="flex items-center rounded-2xl border border-gray-300 dark:border-emerald-900 overflow-hidden bg-white dark:bg-[#0a120e]">
                          <span className="px-3 py-2.5 bg-[#f8f5f0] dark:bg-[#121c17] text-gray-600 dark:text-gray-300 font-bold text-xs border-r border-gray-200 dark:border-emerald-900">
                            +91
                          </span>
                          <input
                            type="tel"
                            maxLength={10}
                            value={phone}
                            onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                            className="w-full px-3 py-2 text-xs sm:text-sm text-gray-900 dark:text-white bg-transparent outline-none font-medium"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                        Registered Email Address
                      </label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-2xl border border-gray-300 dark:border-emerald-900 bg-white dark:bg-[#0a120e] text-xs sm:text-sm text-gray-900 dark:text-white outline-none focus:border-[#01422e]"
                        required
                      />
                    </div>

                    <div className="pt-4 border-t border-gray-100 dark:border-emerald-950">
                      <h3 className="text-xs font-bold text-[#01422e] dark:text-emerald-400 uppercase tracking-wider mb-3">
                        Change Password (Leave blank to keep current)
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="relative">
                          <input
                            type={showPassword ? 'text' : 'password'}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="New password (min 6 chars)"
                            className="w-full px-3.5 py-2.5 pr-10 rounded-2xl border border-gray-300 dark:border-emerald-900 bg-white dark:bg-[#0a120e] text-xs sm:text-sm text-gray-900 dark:text-white outline-none focus:border-[#01422e]"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>

                        <div className="relative">
                          <input
                            type={showConfirmPassword ? 'text' : 'password'}
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Confirm new password"
                            className="w-full px-3.5 py-2.5 pr-10 rounded-2xl border border-gray-300 dark:border-emerald-900 bg-white dark:bg-[#0a120e] text-xs sm:text-sm text-gray-900 dark:text-white outline-none focus:border-[#01422e]"
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                            title={showConfirmPassword ? 'Hide password' : 'Show password'}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 cursor-pointer"
                          >
                            {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="px-6 py-3 bg-[#01422e] hover:bg-[#02563c] text-white font-bold rounded-2xl text-xs sm:text-sm transition shadow-sm cursor-pointer mt-2"
                    >
                      {savingProfile ? 'Saving Changes...' : 'Save Profile Changes'}
                    </button>
                  </form>
                </div>
              )}

              {/* --------------------------------------------------------- */}
              {/* TAB 2: MY ORDERS                                          */}
              {/* --------------------------------------------------------- */}
              {activeTab === 'orders' && (
                <div className="bg-white dark:bg-[#121c17] rounded-3xl p-6 sm:p-8 shadow-sm border border-[#eedccd] dark:border-emerald-950">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-6 border-b border-gray-100 dark:border-emerald-950">
                    <div>
                      <h2 className="font-serif text-2xl font-bold text-[#01422e] dark:text-emerald-300">
                        My Orders
                      </h2>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Track deliveries, download tax invoices, reorder & refunds
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto sm:justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          if (typeof window !== 'undefined' && window.innerWidth < 768) {
                            router.push('/refund-chat?from=profile');
                          } else {
                            setRefundChatModal({ isOpen: true, orderId: '' });
                          }
                        }}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 bg-amber-50 hover:bg-amber-100 text-[#01422e] border border-agri-gold text-xs font-bold rounded-full shadow-2xs transition cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-agri-gold-dark" />
                        <span>Chat for Refund</span>
                      </button>
                      <span className="text-xs font-bold text-gray-500">
                        {orders.length} Total Consignments
                      </span>
                    </div>
                  </div>

                  {orderDeleteFeedback?.text && (
                    <div
                      className={`mb-5 p-3.5 rounded-2xl border text-xs font-semibold ${
                        orderDeleteFeedback.type === 'success'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          : 'bg-red-50 border-red-200 text-red-700'
                      }`}
                    >
                      {orderDeleteFeedback.text}
                    </div>
                  )}

                  {loadingOrders ? (
                    <div className="py-12 text-center text-xs text-gray-400">Loading your orders...</div>
                  ) : orders.length === 0 ? (
                    <div className="py-12 text-center text-xs text-gray-500">
                      <Package className="w-10 h-10 mx-auto text-gray-300 mb-2" />
                      <p className="font-bold text-gray-700 dark:text-gray-300 text-sm">No orders found</p>
                      <p className="mt-1">Experience Vedic nutrition directly from holy cow gaushalas.</p>
                      <Link
                        href="/products"
                        className="mt-4 inline-block px-5 py-2.5 bg-[#01422e] text-white font-bold rounded-2xl text-xs"
                      >
                        Explore Pure Staples
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-5">
                      {orders.map((ord) => (
                        <div
                          key={ord._id || ord.orderNumber}
                          className="p-5 sm:p-6 rounded-3xl border border-[#eedccd] dark:border-emerald-950 bg-[#fdfcfb] dark:bg-[#0c1410] space-y-4"
                        >
                          {/* Order Header */}
                          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-200 dark:border-emerald-950">
                            <div>
                              <span className="text-[11px] font-mono text-gray-500 block">
                                Order ID: <strong className="text-[#01422e] dark:text-emerald-400">#{ord.orderNumber}</strong>
                              </span>
                              <span className="text-[11px] text-gray-400">
                                Placed on {new Date(ord.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                                ord.currentStatus === 'Delivered'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : ord.currentStatus === 'Cancelled'
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}>
                                {ord.currentStatus || 'Order Placed'}
                              </span>
                              {ord.refundStatus && ord.refundStatus !== 'None' && (
                                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                  ord.refundStatus === 'Refunded'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : ord.refundStatus === 'Approved'
                                    ? 'bg-amber-100 text-amber-900'
                                    : ord.refundStatus === 'Rejected'
                                    ? 'bg-red-100 text-red-800'
                                    : 'bg-blue-100 text-blue-800'
                                }`}>
                                  {`Refund: ${ord.refundStatus}`}
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => setDeleteOrderModal({ isOpen: true, order: ord })}
                                className="p-1.5 rounded-full text-red-500 hover:text-red-700 hover:bg-red-50 transition cursor-pointer"
                                title="Delete order from my history"
                                aria-label={`Delete order ${ord.orderNumber}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          {/* Order Items */}
                          <div className="space-y-3">
                            {ord.items?.map((it, idx) => (
                              <div key={idx} className="flex items-center gap-3.5">
                                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden bg-[#ece8e0] dark:bg-[#18261f] border border-[#dfcbba] dark:border-emerald-950 relative flex-shrink-0 shadow-2xs">
                                  <img
                                    src={it.image || '/logo.png'}
                                    alt={it.name}
                                    className="w-full h-full object-cover object-center hover:scale-105 transition-transform duration-300"
                                  />
                                </div>
                                <div className="flex-1 min-w-0 text-xs">
                                  <h4 className="font-bold text-gray-900 dark:text-white truncate">
                                    {it.name}
                                  </h4>
                                  <p className="text-gray-500">
                                    Qty: {it.quantity || 1} • {it.unit || '1 Pack'} • ₹{it.price} each
                                  </p>
                                </div>
                                <div className="font-extrabold text-xs text-[#01422e] dark:text-emerald-400">
                                  ₹{(Number(it.price) || 0) * (Number(it.quantity) || 1)}
                                </div>
                              </div>
                            ))}
                          </div>

                          {/* Price & GST Breakdown */}
                          <div className="pt-3 border-t border-dashed border-gray-200 dark:border-emerald-950 text-xs space-y-1 text-gray-600 dark:text-gray-400">
                            <div className="flex justify-between">
                              <span>Subtotal</span>
                              <span>₹{ord.subtotal !== undefined && ord.subtotal !== null ? ord.subtotal : ord.totalAmount}</span>
                            </div>
                            {ord.discountAmount > 0 && (
                              <div className="flex justify-between text-emerald-600 font-medium">
                                <span>Discount</span>
                                <span>-₹{ord.discountAmount}</span>
                              </div>
                            )}
                            {ord.comboDiscountAmount > 0 && (
                              <div className="flex justify-between text-emerald-600 font-medium">
                                <span>Combo Offer Savings</span>
                                <span>-₹{ord.comboDiscountAmount}</span>
                              </div>
                            )}
                            {ord.walletAmountApplied > 0 && (
                              <div className="flex justify-between text-amber-600 font-medium">
                                <span>Agrivedam Wallet Applied</span>
                                <span>-₹{ord.walletAmountApplied}</span>
                              </div>
                            )}
                            <div className="flex justify-between">
                              <span>Delivery Charge</span>
                              <span>{ord.deliveryCharge > 0 ? `₹${ord.deliveryCharge}` : 'FREE'}</span>
                            </div>
                            <div className="flex justify-between text-[11px] text-gray-400">
                              <span>Included GST (5% Food / Agri)</span>
                              <span>₹{Math.round((ord.totalAmount * 0.05 / 1.05) * 100) / 100}</span>
                            </div>
                            <div className="flex justify-between font-extrabold text-sm text-[#01422e] dark:text-emerald-300 pt-1 border-t border-gray-200 dark:border-emerald-950">
                              <span>Total Amount Paid</span>
                              <span>₹{ord.totalAmount} ({ord.paymentMethod})</span>
                            </div>
                          </div>

                          {/* Action Buttons */}
                          <div className="pt-3 border-t border-gray-200 dark:border-emerald-950 flex flex-wrap items-center gap-2.5">
                            <button
                              onClick={() => setSelectedOrderForInvoice(ord)}
                              className="px-3.5 py-2 bg-white dark:bg-[#121c17] hover:bg-[#eedccd] text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-emerald-900 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                              Download Invoice
                            </button>

                            <button
                              onClick={() => {
                                setActiveTab('track');
                                handleTrackSubmit(null, ord.orderNumber);
                              }}
                              className="px-3.5 py-2 bg-emerald-50 dark:bg-emerald-950 hover:bg-emerald-100 text-[#01422e] dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                            >
                              <Truck className="w-3.5 h-3.5" />
                              Track Consignment
                            </button>

                            <button
                              onClick={() => handleReorder(ord)}
                              className="px-3.5 py-2 bg-[#01422e] hover:bg-[#02563c] text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              Reorder All
                            </button>

                            {/* Cancellation & Refund button */}
                            {!['Delivered', 'Cancelled'].includes(ord.currentStatus) && (
                              <button
                                onClick={() => setCancelModal({ isOpen: true, order: ord, reason: '', refundMethod: 'wallet' })}
                                className="px-3.5 py-2 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ml-auto"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                Cancel & Refund
                              </button>
                            )}

                            {/* Delivered Order: Request Return / Replacement (Locked once Approved/Refunded/Rejected) */}
                            {ord.currentStatus === 'Delivered' && !ord.isReplacement && !['Approved', 'Refunded', 'Rejected'].includes(ord.refundStatus) && !['Approved', 'Completed', 'Rejected'].includes(ord.returnStatus) && (
                              <button
                                type="button"
                                onClick={() => setReturnOrderModal(ord)}
                                className="px-3.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ml-auto"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                Return / Replace Item
                              </button>
                            )}

                            {/* Chat for Refund (All Screens: Mobile, Tablet, Laptop, Desktop) */}
                            {(() => {
                              const linkedRet = myReturns.find(
                                (r) =>
                                  (ord._id && String(r.orderId) === String(ord._id)) ||
                                  (ord.orderNumber && String(r.orderNumber || '').replace(/^#/, '') === String(ord.orderNumber).replace(/^#/, ''))
                              );
                              const isRefundLocked =
                                ['Approved', 'Refunded', 'Rejected'].includes(ord.refundStatus) ||
                                ['Approved', 'Completed', 'Rejected'].includes(ord.returnStatus) ||
                                ['approved', 'pickup_waived', 'pickup_scheduled', 'in_transit_return', 'received', 'inspection_pending', 'resolved', 'replacement_pending', 'completed', 'closed', 'rejected'].includes(linkedRet?.status);

                              if (!isRefundLocked && (ord.currentStatus === 'Cancelled' || ord.refundStatus === 'Requested' || Boolean(linkedRet))) {
                                return (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const oid = String(ord._id || ord.id || '');
                                      if (typeof window !== 'undefined' && window.innerWidth < 768) {
                                        router.push(`/refund-chat?orderId=${encodeURIComponent(oid)}&from=profile`);
                                      } else {
                                        setRefundChatModal({ isOpen: true, orderId: oid });
                                      }
                                    }}
                                    className="px-3.5 py-2 bg-white hover:bg-amber-50 text-[#01422e] border border-agri-gold rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                                  >
                                    <MessageSquare className="w-3.5 h-3.5 text-agri-gold-dark" />
                                    Chat for Refund
                                  </button>
                                );
                              }
                              if (isRefundLocked) {
                                return (
                                  <span className={`px-3 py-1.5 rounded-xl border text-[11px] font-bold ${
                                    ord.refundStatus === 'Rejected' || linkedRet?.status === 'rejected'
                                      ? 'bg-red-50 border-red-200 text-red-700'
                                      : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                  }`}>
                                    {ord.refundStatus === 'Refunded' || linkedRet?.refund?.status === 'processed'
                                      ? 'Refund Completed (Refunded)'
                                      : ord.refundStatus === 'Rejected' || linkedRet?.status === 'rejected'
                                      ? 'Refund Rejected — Closed'
                                      : 'Refund Approved — Locked'}
                                  </span>
                                );
                              }
                              return null;
                            })()}
                          </div>

                          {/* Linked Return/Refund Summary */}
                          {(() => {
                            const linkedRet = myReturns.find(
                              (r) =>
                                (ord._id && String(r.orderId) === String(ord._id)) ||
                                (ord.orderNumber && String(r.orderNumber).replace(/^#/, '') === String(ord.orderNumber).replace(/^#/, ''))
                            );
                            if (!linkedRet) return null;
                            return (
                              <div className="pt-3 border-t border-dashed border-gray-200 dark:border-emerald-950 space-y-2 text-xs">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-mono font-bold text-[#01422e] dark:text-emerald-300">{linkedRet.returnNumber}</span>
                                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold uppercase">
                                      {linkedRet.status}
                                    </span>
                                    {linkedRet.creditNote?.number && (
                                      <span className="font-mono text-[11px] text-emerald-700 font-bold">
                                        Credit Note: {linkedRet.creditNote.number}
                                      </span>
                                    )}
                                  </div>
                                </div>
                                {Array.isArray(linkedRet.evidence) && linkedRet.evidence.length > 0 && (
                                  <div className="flex items-center gap-2 flex-wrap pt-1">
                                    {linkedRet.evidence.map((ev, eIdx) => (
                                      <a key={eIdx} href={ev.url} target="_blank" rel="noreferrer" className="w-11 h-11 rounded-lg overflow-hidden border border-[#dfcbba] block">
                                        {ev.type === 'video' ? (
                                          <video src={ev.url} className="w-full h-full object-cover" />
                                        ) : (
                                          <img src={ev.url} alt="Uploaded product evidence" className="w-full h-full object-cover" />
                                        )}
                                      </a>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })()}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* --------------------------------------------------------- */}
              {/* TAB 3: TRACK ORDER                                        */}
              {/* --------------------------------------------------------- */}
              {activeTab === 'track' && (
                <div className="bg-white dark:bg-[#121c17] rounded-3xl p-6 sm:p-8 shadow-sm border border-[#eedccd] dark:border-emerald-950">
                  <div className="flex items-center justify-between pb-4 mb-6 border-b border-gray-100 dark:border-emerald-950">
                    <div>
                      <h2 className="font-serif text-2xl font-bold text-[#01422e] dark:text-emerald-300">
                        Track Order
                      </h2>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Live shipment status & dispatch timeline
                      </p>
                    </div>
                  </div>

                  {/* SEARCH BAR */}
                  <form onSubmit={(e) => handleTrackSubmit(e)} className="flex items-center gap-2 max-w-lg mb-6">
                    <div className="relative flex-1">
                      <input
                        type="text"
                        value={trackingQuery}
                        onChange={(e) => setTrackingQuery(e.target.value)}
                        placeholder="Enter Order ID (e.g. ORD-1001) or Consignment Number"
                        className="w-full pl-9 pr-4 py-2.5 rounded-2xl border border-gray-300 dark:border-emerald-900 bg-white dark:bg-[#0a120e] text-xs sm:text-sm text-gray-900 dark:text-white outline-none focus:border-[#01422e]"
                      />
                      <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    </div>
                    <button
                      type="submit"
                      disabled={trackingLoading}
                      className="px-5 py-2.5 bg-[#01422e] hover:bg-[#02563c] text-white font-bold rounded-2xl text-xs transition cursor-pointer"
                    >
                      {trackingLoading ? 'Locating...' : 'Track'}
                    </button>
                  </form>

                  {/* QUICK ACTIVE ORDERS SELECTOR */}
                  {orders.length > 0 && !trackingResult && (
                    <div className="mb-6 p-4 rounded-2xl bg-[#f8f5f0] dark:bg-[#0c1410] border border-[#eedccd] dark:border-emerald-950">
                      <span className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-2">
                        Quick Track Active Orders:
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {orders.slice(0, 4).map((o) => (
                          <button
                            key={o.orderNumber}
                            type="button"
                            onClick={() => {
                              setTrackingQuery(o.orderNumber);
                              handleTrackSubmit(null, o.orderNumber);
                            }}
                            className="px-3 py-1.5 bg-white dark:bg-[#121c17] border border-gray-300 dark:border-emerald-900 rounded-xl text-xs font-bold text-[#01422e] dark:text-emerald-400 hover:bg-[#eedccd] transition cursor-pointer"
                          >
                            #{o.orderNumber} ({o.currentStatus})
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {trackingError && (
                    <div className="p-4 rounded-2xl bg-red-50 text-red-700 border border-red-200 text-xs mb-6">
                      {trackingError}
                    </div>
                  )}

                  {/* TRACKING TIMELINE RESULT */}
                  {trackingResult && (
                    <div className="space-y-6 animate-fadeIn">
                      <div className="p-5 rounded-2xl bg-[#f8f5f0] dark:bg-[#0c1410] border border-[#eedccd] dark:border-emerald-950 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                        <div>
                          <span className="text-gray-400 block">Consignment ID</span>
                          <span className="font-bold text-[#01422e] dark:text-emerald-400">#{trackingResult.orderNumber}</span>
                        </div>
                        <div>
                          <span className="text-gray-400 block">Courier Partner</span>
                          <span className="font-semibold text-gray-800 dark:text-gray-200">{trackingResult.courierPartner || 'Agrivedam Express'}</span>
                        </div>
                        <div>
                          <span className="text-gray-400 block">Current Status</span>
                          <span className="font-bold text-emerald-700 dark:text-emerald-400">{trackingResult.currentStatus}</span>
                        </div>
                        <div>
                          <span className="text-gray-400 block">Estimated Delivery</span>
                          <span className="font-semibold text-gray-800 dark:text-gray-200">{trackingResult.estimatedDelivery || 'Within 3 - 5 business days'}</span>
                        </div>
                      </div>

                      {/* SHIPMENT PROGRESS (SHOWING ALL STAGES: COMPLETED, CURRENT & PENDING) */}
                      <div>
                        {(() => {
                          const isCancelled = trackingResult.currentStatus === 'Cancelled';
                          const currentStepIndex = !isCancelled && trackingResult.currentStatus
                            ? TRACKING_STEPS.indexOf(trackingResult.currentStatus) !== -1
                              ? TRACKING_STEPS.indexOf(trackingResult.currentStatus)
                              : 0
                            : 0;

                          if (isCancelled) {
                            return (
                              <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50">
                                <div className="flex items-center gap-2 text-red-600 dark:text-red-400 font-bold mb-2">
                                  <XCircle className="w-5 h-5" />
                                  <span>Order Cancelled</span>
                                </div>
                                <p className="text-xs text-red-700 dark:text-red-300">
                                  This shipment was cancelled. If you requested a refund, it has been credited per your chosen method.
                                </p>
                              </div>
                            );
                          }

                          return (
                            <div>
                              <div className="flex items-center justify-between mb-4">
                                <h4 className="font-serif text-base font-bold text-[#01422e] dark:text-emerald-300">
                                  Shipment Progress
                                </h4>
                                <span className="text-xs font-bold text-gray-500 dark:text-gray-400">
                                  {trackingResult.currentStatus === 'Delivered'
                                    ? 'All 7 Milestones Completed'
                                    : `${currentStepIndex + 1} of ${TRACKING_STEPS.length} Stages Reached`}
                                </span>
                              </div>

                              {/* Desktop/Tablet Horizontal Stepper */}
                              <div className="hidden sm:block mb-8 p-4 rounded-2xl bg-[#fbf9f5] dark:bg-[#0c1410] border border-[#eedccd] dark:border-emerald-950">
                                <div className="relative pt-2 pb-1">
                                  <div className="absolute top-6 left-6 right-6 h-1 bg-stone-200 dark:bg-emerald-950" />
                                  <div
                                    className="absolute top-6 left-6 h-1 bg-yellow-400 transition-all duration-500"
                                    style={{ width: `${(Math.max(0, currentStepIndex) / (TRACKING_STEPS.length - 1)) * 92}%` }}
                                  />
                                  <div className="grid grid-cols-7 gap-1 relative z-10 text-center">
                                    {TRACKING_STEPS.map((step, idx) => {
                                      const isCompleted = idx < currentStepIndex || (idx === currentStepIndex && trackingResult.currentStatus === 'Delivered');
                                      const isCurrent = idx === currentStepIndex && trackingResult.currentStatus !== 'Delivered';
                                      return (
                                        <div key={step} className="flex flex-col items-center">
                                          <div
                                            className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition-all ${
                                              isCurrent
                                                ? 'bg-yellow-400 text-slate-950 border-2 border-yellow-500 ring-4 ring-yellow-400/50 scale-110 shadow-md'
                                                : isCompleted
                                                ? 'bg-yellow-400 text-slate-950 border border-yellow-500 shadow-xs'
                                                : 'bg-stone-100 dark:bg-[#18261f] text-stone-400 dark:text-stone-500 border border-stone-200 dark:border-emerald-950'
                                            }`}
                                          >
                                            {isCurrent ? (
                                              <Truck className="w-4 h-4 text-slate-950 stroke-[2.5]" />
                                            ) : isCompleted ? (
                                              <Check className="w-3.5 h-3.5 stroke-[3] text-slate-950" />
                                            ) : (
                                              idx + 1
                                            )}
                                          </div>
                                          <p className={`text-[10px] font-bold mt-2 leading-tight ${
                                            isCurrent
                                              ? 'text-yellow-600 dark:text-yellow-400 font-extrabold'
                                              : isCompleted
                                              ? 'text-stone-900 dark:text-stone-100 font-bold'
                                              : 'text-stone-400 dark:text-stone-500'
                                          }`}>
                                            {step}
                                          </p>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              </div>

                              {/* All 7 Stages Detailed Timeline */}
                              <div className="space-y-3">
                                {TRACKING_STEPS.map((step, idx) => {
                                  const isCompleted = idx < currentStepIndex || (idx === currentStepIndex && trackingResult.currentStatus === 'Delivered');
                                  const isCurrent = idx === currentStepIndex && trackingResult.currentStatus !== 'Delivered';
                                  const isPending = idx > currentStepIndex;

                                  // Match from tracking history if available
                                  const historyItem = trackingResult.trackingHistory?.find(
                                    (h) => h.status?.toLowerCase() === step.toLowerCase()
                                  ) || (isCurrent ? trackingResult.trackingHistory?.[trackingResult.trackingHistory.length - 1] : null);

                                  return (
                                    <div
                                      key={step}
                                      className={`flex items-start gap-3.5 p-3.5 sm:p-4 rounded-2xl border transition-all ${
                                        isCurrent
                                          ? 'bg-yellow-50/70 dark:bg-yellow-950/20 border-yellow-400 dark:border-yellow-600/50 shadow-xs ring-1 ring-yellow-400/30'
                                          : isCompleted
                                          ? 'bg-[#fcfaf7] dark:bg-[#0c1410] border-[#eedccd] dark:border-emerald-950'
                                          : 'bg-stone-50/50 dark:bg-[#0a120e] border-stone-200/70 dark:border-emerald-950/40 opacity-70'
                                      }`}
                                    >
                                      <div
                                        className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0 mt-0.5 ${
                                          isCurrent
                                            ? 'bg-yellow-400 text-slate-950 border-2 border-yellow-500 ring-2 ring-yellow-400/50 shadow-xs'
                                            : isCompleted
                                            ? 'bg-yellow-400 text-slate-950 border border-yellow-500 shadow-xs'
                                            : 'bg-stone-200 dark:bg-[#18261f] text-stone-400 dark:text-stone-500 border border-stone-300 dark:border-emerald-900'
                                        }`}
                                      >
                                        {isCurrent ? (
                                          <Truck className="w-3.5 h-3.5 text-slate-950 stroke-[2.5]" />
                                        ) : isCompleted ? (
                                          <Check className="w-3.5 h-3.5 stroke-[3] text-slate-950" />
                                        ) : (
                                          <span>{idx + 1}</span>
                                        )}
                                      </div>

                                      <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between gap-2 flex-wrap">
                                          <span
                                            className={`text-xs sm:text-sm font-bold ${
                                              isCurrent
                                                ? 'text-yellow-700 dark:text-yellow-400 font-extrabold'
                                                : isCompleted
                                                ? 'text-[#01422e] dark:text-emerald-300'
                                                : 'text-stone-500 dark:text-stone-400'
                                            }`}
                                          >
                                            {step}
                                          </span>

                                          {isCurrent && (
                                            <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-yellow-400 text-slate-950 border border-yellow-500 flex items-center gap-1 shadow-2xs">
                                              <Truck className="w-2.5 h-2.5" />
                                              <span>Current Status</span>
                                            </span>
                                          )}
                                          {isCompleted && (
                                            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                                              Completed
                                            </span>
                                          )}
                                          {isPending && (
                                            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-stone-100 dark:bg-[#121c17] text-stone-500 dark:text-stone-400 border border-stone-200 dark:border-emerald-950">
                                              Pending
                                            </span>
                                          )}
                                        </div>

                                        <div className="text-[11px] mt-1 text-stone-500 dark:text-stone-400">
                                          {isCurrent || isCompleted ? (
                                            historyItem ? (
                                              <span>
                                                {new Date(historyItem.timestamp).toLocaleString('en-IN')} • {historyItem.location || 'Jaipur Logistics Hub'}
                                              </span>
                                            ) : (
                                              <span>Milestone verified • Package moving towards destination</span>
                                            )
                                          ) : (
                                            <span className="text-stone-400 dark:text-stone-500">
                                              Upcoming stage • Will be processed after {TRACKING_STEPS[idx - 1] || 'previous milestone'}
                                            </span>
                                          )}
                                        </div>

                                        {historyItem?.note && (
                                          <p className="mt-1.5 text-xs text-gray-700 dark:text-gray-300 bg-white dark:bg-[#0b1410] p-2 rounded-xl border border-gray-100 dark:border-emerald-950">
                                            {historyItem.note}
                                          </p>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* --------------------------------------------------------- */}
              {/* TAB 4: WISHLIST                                           */}
              {/* --------------------------------------------------------- */}
              {activeTab === 'wishlist' && (
                <div className="bg-white dark:bg-[#121c17] rounded-3xl p-6 sm:p-8 shadow-sm border border-[#eedccd] dark:border-emerald-950">
                  <div className="flex items-center justify-between pb-4 mb-6 border-b border-gray-100 dark:border-emerald-950">
                    <div>
                      <h2 className="font-serif text-2xl font-bold text-[#01422e] dark:text-emerald-300">
                        My Wishlist
                      </h2>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Your saved organic staples across devices
                      </p>
                    </div>
                    <span className="text-xs font-bold text-gray-500">
                      {wishlist.length} Saved Items
                    </span>
                  </div>

                  {wishlist.length === 0 ? (
                    <div className="py-12 text-center text-xs text-gray-500">
                      <Heart className="w-10 h-10 mx-auto text-gray-300 mb-2" />
                      <p className="font-bold text-gray-700 dark:text-gray-300 text-sm">Your wishlist is empty</p>
                      <p className="mt-1">Tap the heart icon on any product to save it here.</p>
                      <Link
                        href="/products"
                        className="mt-4 inline-block px-5 py-2.5 bg-[#01422e] text-white font-bold rounded-2xl text-xs"
                      >
                        Browse Farm Harvest
                      </Link>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {wishlist.map((item) => (
                        <div
                          key={item._id || item.id}
                          className="p-4 rounded-3xl border border-[#eedccd] dark:border-emerald-950 bg-[#fdfcfb] dark:bg-[#0c1410] flex flex-col justify-between"
                        >
                          <div>
                            <div className="w-full h-44 sm:h-48 relative bg-stone-100 dark:bg-[#18261f] rounded-2xl overflow-hidden mb-3 border border-stone-200/60 dark:border-emerald-950/60">
                              <Image
                                src={item.images?.[0] || item.image || '/images/products/ghee.png'}
                                alt={item.name}
                                fill
                                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                                className="object-cover w-full h-full hover:scale-105 transition-transform duration-500"
                              />
                            </div>
                            <h4 className="font-bold text-xs sm:text-sm text-gray-900 dark:text-white line-clamp-1">
                              {item.name}
                            </h4>
                            <p className="text-xs text-gray-500 mt-0.5">
                              ₹{item.price} • {item.unit || '1 Pack'}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 mt-4 pt-3 border-t border-gray-100 dark:border-emerald-950">
                            <button
                              onClick={() => {
                                addToCart(item, 1);
                                removeFromWishlist(item._id || item.id);
                              }}
                              className="move-to-cart-btn flex-1 py-2 bg-[#01422e] hover:bg-[#02563c] text-white dark:hover:!text-black text-xs font-bold rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5"
                            >
                              <ShoppingBag className="w-3.5 h-3.5 transition-colors dark:hover:!text-black" />
                              <span className="transition-colors dark:hover:!text-black">Move to Cart</span>
                            </button>
                            <button
                              onClick={() => removeFromWishlist(item._id || item.id)}
                              className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl transition cursor-pointer"
                              title="Remove from wishlist"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* --------------------------------------------------------- */}
              {/* TAB 5: AGRIVEDAM WALLET                                    */}
              {/* --------------------------------------------------------- */}
              {activeTab === 'wallet' && (() => {
                const walletBalance = Number(user?.wallet?.balance || 0);
                const walletTx = Array.isArray(user?.wallet?.transactions) ? user.wallet.transactions : [];
                const totalCredited = walletTx
                  .filter(t => t.type === 'credit')
                  .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
                const totalRedeemed = walletTx
                  .filter(t => t.type !== 'credit')
                  .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

                return (
                  <div className="bg-white dark:bg-[#121c17] rounded-3xl p-5 sm:p-8 shadow-sm border border-[#eedccd] dark:border-emerald-950 space-y-6">
                    {/* Header Row */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-gray-100 dark:border-emerald-950">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-2xl bg-[#f7f2ea] dark:bg-[#0c1410] border border-[#dfcbba] dark:border-emerald-900 flex items-center justify-center text-[#01422e] dark:text-emerald-300 flex-shrink-0">
                          <Wallet className="w-5 h-5" />
                        </div>
                        <div>
                          <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#01422e] dark:text-white leading-tight">
                            Wallet and Coupons
                          </h2>
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                            Store credit balance, order refunds &amp; active discount coupons
                          </p>
                        </div>
                      </div>

                      <Link
                        href="/products"
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#01422e] hover:bg-[#02563c] text-white text-xs font-bold shadow-xs transition self-start sm:self-auto"
                      >
                        <ShoppingBag className="w-3.5 h-3.5 text-[#ecac10]" />
                        <span>Redeem at Store</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>

                    {/* WALLET HERO BALANCE CARD + SUMMARY STATS */}
                    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
                      {/* Primary Balance Card */}
                      <div className="xl:col-span-7 p-6 sm:p-7 rounded-3xl bg-gradient-to-br from-[#01422e] via-[#025038] to-[#01291d] text-white shadow-lg border border-[#ecac10]/30 relative overflow-hidden flex flex-col justify-between min-h-[210px]">
                        <div className="absolute -right-8 -top-8 w-44 h-44 rounded-full bg-[#ecac10]/10 blur-2xl pointer-events-none" />
                        <div className="absolute right-4 bottom-3 opacity-[0.07] pointer-events-none">
                          <Wallet className="w-36 h-36" />
                        </div>

                        <div className="flex items-start justify-between gap-3 relative z-10">
                          <div>
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-[10px] font-bold uppercase tracking-widest text-[#ecac10]">
                              <ShieldCheck className="w-3 h-3 text-[#ecac10]" />
                              <span>Active Store Credit</span>
                            </span>
                            <div className="font-serif text-4xl sm:text-5xl font-extrabold tracking-tight text-white mt-3 tabular-nums">
                              ₹{walletBalance.toLocaleString('en-IN')}
                            </div>
                            <p className="text-xs text-emerald-100/85 mt-1.5 max-w-md leading-relaxed">
                              Available balance ready to apply directly during checkout on any organic order.
                            </p>
                          </div>
                        </div>

                        <div className="relative z-10 mt-6 pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-[11px] text-emerald-100/90">
                          <div className="flex items-center gap-2">
                            <span className="text-white/60">Account Holder:</span>
                            <span className="font-bold text-white">{user?.name || 'Valued Patron'}</span>
                          </div>
                          <span className="inline-flex items-center gap-1 font-semibold text-[#ecac10]">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Zero Expiry on Refunds</span>
                          </span>
                        </div>
                      </div>

                      {/* Right Metrics & Benefits Column */}
                      <div className="xl:col-span-5 grid grid-cols-2 xl:grid-cols-1 gap-3.5">
                        <div className="p-4 rounded-2xl bg-[#fcfaf7] dark:bg-[#0c1410] border border-[#eedccd] dark:border-emerald-950 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-xl bg-emerald-100/80 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-400 flex items-center justify-center flex-shrink-0">
                              <ArrowDownLeft className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                              <span className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 block">
                                Total Credited
                              </span>
                              <span className="font-serif text-lg sm:text-xl font-bold text-[#01422e] dark:text-emerald-300 tabular-nums">
                                ₹{totalCredited.toLocaleString('en-IN')}
                              </span>
                            </div>
                          </div>
                          <span className="hidden sm:inline-block text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900">
                            Credits
                          </span>
                        </div>

                        <div className="p-4 rounded-2xl bg-[#fcfaf7] dark:bg-[#0c1410] border border-[#eedccd] dark:border-emerald-950 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-xl bg-amber-100/80 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 flex items-center justify-center flex-shrink-0">
                              <ArrowUpRight className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                              <span className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 block">
                                Total Redeemed
                              </span>
                              <span className="font-serif text-lg sm:text-xl font-bold text-gray-900 dark:text-gray-100 tabular-nums">
                                ₹{totalRedeemed.toLocaleString('en-IN')}
                              </span>
                            </div>
                          </div>
                          <span className="hidden sm:inline-block text-[10px] font-bold px-2 py-0.5 rounded-full bg-stone-100 dark:bg-[#18261f] text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-emerald-900">
                            Spent
                          </span>
                        </div>

                        <div className="col-span-2 xl:col-span-1 p-4 rounded-2xl bg-[#f7f2ea]/70 dark:bg-[#0c1410] border border-[#dfcbba]/80 dark:border-emerald-950 flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-[#ecac10]/20 text-[#b78103] dark:text-[#ecac10] flex items-center justify-center flex-shrink-0">
                            <Sparkles className="w-4 h-4" />
                          </div>
                          <p className="text-[11px] text-gray-700 dark:text-gray-300 leading-snug">
                            <strong className="text-[#01422e] dark:text-emerald-300">100% Usable:</strong> Select &ldquo;Apply Agrivedam Wallet Credit&rdquo; on the checkout page with zero minimum cart limit.
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* AVAILABLE DISCOUNT COUPONS (Real-time DB sync & auto-expiry removal) */}
                    <div className="pt-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
                        <div>
                          <h3 className="font-serif text-lg font-bold text-[#01422e] dark:text-white flex items-center gap-2">
                            <Tag className="w-4 h-4 text-[#ecac10]" />
                            <span>Available Discount Coupons</span>
                          </h3>
                          <p className="text-[11px] text-gray-500 dark:text-gray-400">
                            Active coupons generated for you — expired coupons automatically disappear once validity ends
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-[#f7f2ea] dark:bg-[#0c1410] text-[#01422e] dark:text-emerald-300 border border-[#dfcbba] dark:border-emerald-900">
                            {activeValidCoupons.length} {activeValidCoupons.length === 1 ? 'Active Coupon' : 'Active Coupons'}
                          </span>
                          <button
                            type="button"
                            onClick={loadMyCoupons}
                            disabled={loadingCoupons}
                            className="p-2 rounded-xl border border-[#dfcbba] dark:border-emerald-900 bg-[#fcfaf7] dark:bg-[#0c1410] text-[#01422e] dark:text-emerald-300 hover:bg-[#f7f2ea] transition cursor-pointer disabled:opacity-50"
                            title="Refresh Coupons"
                          >
                            <RefreshCw className={`w-3.5 h-3.5 ${loadingCoupons ? 'animate-spin' : ''}`} />
                          </button>
                        </div>
                      </div>

                      {couponActionMsg.text && (
                        <div
                          className={`mb-3.5 px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 border ${
                            couponActionMsg.type === 'success'
                              ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                              : 'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border-red-200 dark:border-red-900'
                          }`}
                        >
                          {couponActionMsg.type === 'success' ? (
                            <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-600" />
                          ) : (
                            <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-600" />
                          )}
                          <span>{couponActionMsg.text}</span>
                        </div>
                      )}

                      {loadingCoupons && activeValidCoupons.length === 0 ? (
                        <div className="py-8 px-4 text-center rounded-2xl border border-[#dfcbba]/60 dark:border-emerald-950 bg-[#fcfaf7] dark:bg-[#0c1410] text-xs font-semibold text-gray-500">
                          Loading active coupons...
                        </div>
                      ) : activeValidCoupons.length === 0 ? (
                        <div className="py-8 px-4 text-center rounded-2xl border border-dashed border-[#dfcbba] dark:border-emerald-950 bg-[#fcfaf7] dark:bg-[#0c1410]">
                          <Tag className="w-8 h-8 text-gray-300 dark:text-emerald-900 mx-auto mb-2" />
                          <p className="text-xs font-bold text-gray-700 dark:text-gray-300">No active coupons available right now</p>
                          <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                            New festival offers and exclusive discounts from Agrivedam will appear here automatically.
                          </p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                          {activeValidCoupons.map((c) => {
                            const isApplied = appliedCoupon?.code === c.code;
                            const isCopied = copiedCouponCode === c.code;
                            const minOrder = Number(c.minOrderValue || 0);
                            const discountBadgeText =
                              c.discountType === 'percentage'
                                ? `${c.discountAmount}% OFF`
                                : `₹${c.discountAmount} OFF`;

                            return (
                              <div
                                key={c._id || c.code}
                                className={`p-4 rounded-2xl border transition flex flex-col justify-between gap-3 ${
                                  isApplied
                                    ? 'bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-400 dark:border-emerald-700'
                                    : 'bg-[#fcfaf7] dark:bg-[#0c1410] border-[#dfcbba] dark:border-emerald-900 hover:border-[#01422e]'
                                }`}
                              >
                                <div className="space-y-2">
                                  <div className="flex items-start justify-between gap-2">
                                    <span className="px-2.5 py-1 rounded-lg bg-[#01422e] text-[#ecac10] text-[11px] font-extrabold tracking-wide shadow-2xs">
                                      {discountBadgeText}
                                    </span>
                                    <span className="px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-[10px] font-bold flex items-center gap-1 whitespace-nowrap">
                                      <Clock className="w-3 h-3" />
                                      <span>{formatRemainingValidity(c.expiryDate, couponNowMs)}</span>
                                    </span>
                                  </div>

                                  <div>
                                    <h4 className="font-serif font-bold text-sm text-[#01422e] dark:text-white leading-snug">
                                      {c.title}
                                    </h4>
                                    {c.description && (
                                      <p className="text-[11px] text-gray-600 dark:text-gray-400 mt-0.5 leading-relaxed">
                                        {c.description}
                                      </p>
                                    )}
                                  </div>

                                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-gray-600 dark:text-gray-400 pt-0.5">
                                    <span className="font-semibold text-gray-700 dark:text-gray-300">
                                      {minOrder > 0 ? `Min. Order: ₹${minOrder}` : 'No Minimum Order'}
                                    </span>
                                    <span>•</span>
                                    <span>
                                      Valid till: <strong className="text-gray-800 dark:text-gray-200">{formatCouponExpiry(c.expiryDate)}</strong>
                                    </span>
                                  </div>
                                </div>

                                <div className="pt-2.5 border-t border-dashed border-[#dfcbba] dark:border-emerald-900 flex items-center justify-between gap-2 flex-wrap">
                                  <button
                                    type="button"
                                    onClick={() => handleCopyCouponCode(c.code)}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-[#121c17] border border-[#dfcbba] dark:border-emerald-800 text-xs font-mono font-extrabold text-[#01422e] dark:text-emerald-300 hover:bg-[#f7f2ea] transition cursor-pointer"
                                    title="Copy Coupon Code"
                                  >
                                    <span>{c.code}</span>
                                    {isCopied ? (
                                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                                    ) : (
                                      <Copy className="w-3.5 h-3.5 text-gray-400" />
                                    )}
                                  </button>

                                  {isApplied ? (
                                    <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-[11px] font-bold">
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                      <span>Applied in Cart</span>
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => handleApplyCouponFromProfile(c)}
                                      disabled={applyingCouponCode === c.code}
                                      className="px-3.5 py-1.5 rounded-xl bg-[#01422e] hover:bg-[#025a3f] text-[#ecac10] text-[11px] font-bold transition cursor-pointer disabled:opacity-50"
                                    >
                                      {applyingCouponCode === c.code
                                        ? 'Applying...'
                                        : cart.length > 0
                                          ? 'Apply to Cart'
                                          : isCopied
                                            ? 'Copied!'
                                            : 'Copy Code'}
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* LEDGER TRANSACTION HISTORY */}
                    <div className="pt-2">
                      <div className="flex items-center justify-between mb-3.5">
                        <div>
                          <h3 className="font-serif text-lg font-bold text-[#01422e] dark:text-white">
                            Wallet Transaction History
                          </h3>
                          <p className="text-[11px] text-gray-500 dark:text-gray-400">
                            Complete chronological statement of store credits &amp; redemptions
                          </p>
                        </div>
                        <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-[#f7f2ea] dark:bg-[#0c1410] text-[#01422e] dark:text-emerald-300 border border-[#dfcbba] dark:border-emerald-900">
                          {walletTx.length} {walletTx.length === 1 ? 'Transaction' : 'Transactions'}
                        </span>
                      </div>

                      {walletTx.length === 0 ? (
                        <div className="py-10 px-4 text-center rounded-2xl border border-dashed border-[#dfcbba] dark:border-emerald-950 bg-[#fcfaf7] dark:bg-[#0c1410]">
                          <Receipt className="w-9 h-9 text-gray-300 dark:text-emerald-900 mx-auto mb-2" />
                          <p className="text-xs font-bold text-gray-700 dark:text-gray-300">No wallet transactions logged yet</p>
                          <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                            Rewards and instant order refunds will appear here automatically.
                          </p>
                        </div>
                      ) : (
                        <div className="divide-y divide-gray-100 dark:divide-emerald-950 rounded-2xl border border-[#eedccd] dark:border-emerald-950 overflow-hidden bg-white dark:bg-[#0c1410]">
                          {walletTx.map((tx, idx) => {
                            const isCredit = tx.type === 'credit';
                            return (
                              <div
                                key={tx.id || idx}
                                className="p-4 sm:px-5 flex items-center justify-between gap-4 hover:bg-[#fcfaf7] dark:hover:bg-[#121c17] transition-colors"
                              >
                                <div className="flex items-center gap-3.5 min-w-0">
                                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 border ${
                                    isCredit
                                      ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-900 text-emerald-600 dark:text-emerald-400'
                                      : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400'
                                  }`}>
                                    {isCredit ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                                  </div>

                                  <div className="min-w-0">
                                    <div className="font-bold text-xs sm:text-sm text-gray-900 dark:text-white truncate">
                                      {tx.description || (isCredit ? 'Store Credit Added' : 'Applied to Order')}
                                    </div>
                                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                                      <span>
                                        {tx.date
                                          ? new Date(tx.date).toLocaleString('en-IN', {
                                              day: 'numeric',
                                              month: 'short',
                                              year: 'numeric',
                                              hour: '2-digit',
                                              minute: '2-digit'
                                            })
                                          : 'Recent'}
                                      </span>
                                      {tx.referenceId && (
                                        <span className="font-mono text-[10px] px-1.5 py-0.2 rounded bg-gray-100 dark:bg-[#18261f] text-gray-600 dark:text-gray-300">
                                          Ref: {tx.referenceId}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                <div className="text-right flex-shrink-0">
                                  <span className={`font-mono font-extrabold text-sm sm:text-base tabular-nums block ${
                                    isCredit ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                                  }`}>
                                    {isCredit ? '+' : '-'}₹{Number(tx.amount || 0).toLocaleString('en-IN')}
                                  </span>
                                  <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full mt-0.5 ${
                                    isCredit
                                      ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'
                                      : 'bg-stone-100 dark:bg-[#18261f] text-gray-600 dark:text-gray-300'
                                  }`}>
                                    {isCredit ? 'Credited' : 'Redeemed'}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* --------------------------------------------------------- */}
              {/* TAB 6: PAYMENT HISTORY                                    */}
              {/* --------------------------------------------------------- */}
              {activeTab === 'payment-history' && (
                <div className="bg-white dark:bg-[#121c17] rounded-3xl p-6 sm:p-8 shadow-sm border border-[#eedccd] dark:border-emerald-950">
                  <div className="flex items-center justify-between pb-4 mb-6 border-b border-gray-100 dark:border-emerald-950">
                    <div>
                      <h2 className="font-serif text-2xl font-bold text-[#01422e] dark:text-emerald-300">
                        Payment History
                      </h2>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Order transaction records with masked payment credentials
                      </p>
                    </div>
                  </div>

                  {loadingPayments ? (
                    <div className="py-8 text-center text-xs text-gray-400">Loading payment ledger...</div>
                  ) : payments.length === 0 ? (
                    <div className="py-8 text-center text-xs text-gray-500">
                      No payments found on your account.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#f8f5f0] dark:bg-[#0c1410] text-[#01422e] dark:text-emerald-400 font-bold uppercase tracking-wider">
                          <tr>
                            <th className="p-3.5 rounded-l-2xl">Date</th>
                            <th className="p-3.5">Order ID</th>
                            <th className="p-3.5">Amount</th>
                            <th className="p-3.5">Payment Method</th>
                            <th className="p-3.5">Payment Status</th>
                            <th className="p-3.5 rounded-r-2xl">Refund Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-emerald-950 font-medium text-gray-700 dark:text-gray-300">
                          {payments.map((p) => (
                            <tr key={p.id}>
                              <td className="p-3.5">{new Date(p.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                              <td className="p-3.5 font-bold font-mono text-[#01422e] dark:text-emerald-400">#{p.orderId}</td>
                              <td className="p-3.5 font-bold">₹{p.amount}</td>
                              <td className="p-3.5">{p.paymentMethod}</td>
                              <td className="p-3.5">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  p.paymentStatus === 'Completed' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                                }`}>
                                  {p.paymentStatus}
                                </span>
                              </td>
                              <td className="p-3.5">
                                {p.refundStatus && p.refundStatus !== 'None' ? (
                                  <span className="text-blue-600 font-bold">{p.refundStatus} (₹{p.refundAmount})</span>
                                ) : (
                                  <span className="text-gray-400">-</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* --------------------------------------------------------- */}
              {/* TAB 7: SAVED ADDRESSES                                    */}
              {/* --------------------------------------------------------- */}
              {activeTab === 'addresses' && (
                <div className="bg-white dark:bg-[#121c17] rounded-3xl p-6 sm:p-8 shadow-sm border border-[#eedccd] dark:border-emerald-950">
                  <div className="flex items-center justify-between pb-4 mb-6 border-b border-gray-100 dark:border-emerald-950">
                    <div>
                      <h2 className="font-serif text-2xl font-bold text-[#01422e] dark:text-emerald-300">
                        Saved Addresses
                      </h2>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Manage your delivery and billing locations
                      </p>
                    </div>

                    {!addressFormOpen && (
                      <button
                        onClick={() => {
                          setEditingAddressId(null);
                          setAddrFullName(user?.name || '');
                          setAddrPhone(user?.phone || '');
                          setAddrStreet('');
                          setAddrCity('');
                          setAddrState('Rajasthan');
                          setAddrPincode('');
                          setAddressError('');
                          setAddrIsDefault(addresses.length === 0);
                          setAddressFormOpen(true);
                        }}
                        className="px-4 py-2 bg-[#01422e] hover:bg-[#02563c] text-white text-xs font-bold rounded-2xl transition cursor-pointer flex items-center gap-1.5"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add New Address
                      </button>
                    )}
                  </div>

                  {/* ADDRESS FORM */}
                  {addressFormOpen && (
                    <form onSubmit={handleSaveAddress} className="mb-6 p-5 rounded-3xl bg-[#f8f5f0] dark:bg-[#0c1410] border border-[#eedccd] dark:border-emerald-950 space-y-3.5">
                      <h3 className="font-serif text-base font-bold text-[#01422e] dark:text-emerald-300">
                        {editingAddressId ? 'Edit Address' : 'Add New Address'}
                      </h3>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="text"
                          value={addrFullName}
                          onChange={(e) => setAddrFullName(e.target.value)}
                          placeholder="Recipient Full Name"
                          className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-emerald-900 bg-white dark:bg-[#121c17] text-xs outline-none"
                          required
                        />
                        <input
                          type="tel"
                          maxLength={10}
                          value={addrPhone}
                          onChange={(e) => setAddrPhone(e.target.value.replace(/\D/g, ''))}
                          placeholder="10-digit Phone Number"
                          className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-emerald-900 bg-white dark:bg-[#121c17] text-xs outline-none"
                          required
                        />
                      </div>

                      <input
                        type="text"
                        value={addrStreet}
                        onChange={(e) => setAddrStreet(e.target.value)}
                        placeholder="House / Flat No., Street, Colony, Landmark"
                        className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-emerald-900 bg-white dark:bg-[#121c17] text-xs outline-none"
                        required
                      />

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <input
                          type="text"
                          value={addrCity}
                          onChange={(e) => setAddrCity(e.target.value)}
                          placeholder="City"
                          className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-emerald-900 bg-white dark:bg-[#121c17] text-xs outline-none"
                          required
                        />
                        <select
                          value={addrState}
                          onChange={(e) => setAddrState(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-emerald-900 bg-white dark:bg-[#121c17] text-xs outline-none"
                        >
                          {INDIAN_STATES.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                        <input
                          type="text"
                          maxLength={6}
                          value={addrPincode}
                          onChange={(e) => {
                            setAddrPincode(e.target.value.replace(/\D/g, ''));
                            setAddressError('');
                          }}
                          placeholder="6-digit Jaipur Pincode"
                          className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-emerald-900 bg-white dark:bg-[#121c17] text-xs outline-none"
                          required
                        />
                      </div>

                      {(addressError || (cleanPincode(addrPincode).length === 6 && !isValidJaipurPincode(addrPincode))) && (
                        <div className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs font-bold">
                          {addressError || JAIPUR_ONLY_MESSAGE}
                        </div>
                      )}

                      <div className="flex items-center gap-4 pt-1">
                        <div className="flex items-center gap-2">
                          {['Home', 'Work', 'Other'].map((tag) => (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => setAddressTag(tag)}
                              className={`px-3 py-1 rounded-full text-xs font-bold transition ${
                                addressTag === tag
                                  ? 'bg-[#01422e] text-white'
                                  : 'bg-white dark:bg-[#121c17] border border-gray-200 dark:border-emerald-950 text-gray-700 dark:text-gray-300'
                              }`}
                            >
                              {tag}
                            </button>
                          ))}
                        </div>

                        <label className="flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-400 ml-auto cursor-pointer">
                          <input
                            type="checkbox"
                            checked={addrIsDefault}
                            onChange={(e) => setAddrIsDefault(e.target.checked)}
                            className="rounded text-[#01422e]"
                          />
                          <span>Set as Default Delivery Address</span>
                        </label>
                      </div>

                      <div className="flex items-center gap-2 pt-2">
                        <button
                          type="submit"
                          disabled={savingAddress}
                          className="px-5 py-2 bg-[#01422e] hover:bg-[#02563c] text-white font-bold rounded-xl text-xs transition cursor-pointer"
                        >
                          {savingAddress ? 'Saving Address...' : 'Save Address'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAddressFormOpen(false);
                            setAddressError('');
                          }}
                          className="px-4 py-2 bg-gray-200 dark:bg-emerald-950 text-gray-700 dark:text-gray-300 font-bold rounded-xl text-xs transition cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}

                  {/* ADDRESS CARDS */}
                  {addresses.length === 0 ? (
                    <p className="text-xs text-gray-500 py-6 text-center">No addresses saved yet.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {addresses.map((addr) => (
                        <div
                          key={addr._id}
                          className={`p-4 rounded-3xl border transition relative ${
                            addr.isDefault
                              ? 'border-[#01422e] bg-emerald-50/40 dark:bg-emerald-950/20'
                              : 'border-[#eedccd] dark:border-emerald-950 bg-[#fdfcfb] dark:bg-[#0c1410]'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#01422e] text-white">
                              {addr.tag || 'Home'}
                            </span>
                            {addr.isDefault && (
                              <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950 px-2 py-0.5 rounded-full">
                                Default
                              </span>
                            )}
                          </div>

                          <h4 className="font-bold text-xs sm:text-sm text-gray-900 dark:text-white">
                            {addr.fullName || user?.name}
                          </h4>
                          <p className="text-xs text-gray-600 dark:text-gray-400 mt-1 line-clamp-2">
                            {addr.street}, {addr.city}, {addr.state} - {addr.pincode}
                          </p>
                          <p className="text-xs text-gray-500 mt-0.5">Phone: +91 {addr.phone}</p>

                          <div className="flex items-center gap-2 mt-4 pt-3 border-t border-gray-100 dark:border-emerald-950 text-xs">
                            {!addr.isDefault && (
                              <button
                                onClick={() => handleSetDefaultAddress(addr._id)}
                                className="text-[#01422e] dark:text-emerald-400 font-semibold hover:underline"
                              >
                                Set as Default
                              </button>
                            )}
                            <button
                              onClick={() => {
                                setEditingAddressId(addr._id);
                                setAddrFullName(addr.fullName || user?.name || '');
                                setAddrPhone(addr.phone || user?.phone || '');
                                setAddrStreet(addr.street);
                                setAddrCity(addr.city);
                                setAddrState(addr.state);
                                setAddrPincode(addr.pincode);
                                setAddressTag(addr.tag || 'Home');
                                setAddrIsDefault(Boolean(addr.isDefault));
                                setAddressFormOpen(true);
                              }}
                              className="text-gray-600 dark:text-gray-300 font-semibold hover:underline ml-auto"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => setDeleteAddressModal({ isOpen: true, addressId: addr._id })}
                              className="text-red-500 font-semibold hover:underline ml-2"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* --------------------------------------------------------- */}
              {/* TAB 8: GST DETAILS (OPTIONAL)                             */}
              {/* --------------------------------------------------------- */}
              {activeTab === 'gst' && (
                <div className="bg-white dark:bg-[#121c17] rounded-3xl p-6 sm:p-8 shadow-sm border border-[#eedccd] dark:border-emerald-950">
                  <div className="flex items-center justify-between pb-4 mb-6 border-b border-gray-100 dark:border-emerald-950">
                    <div>
                      <h2 className="font-serif text-2xl font-bold text-[#01422e] dark:text-emerald-300">
                        GST Details (Optional)
                      </h2>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Optional for individuals. Add business GSTIN for tax invoice input credit.
                      </p>
                    </div>
                  </div>

                  <div className="mb-5 p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-amber-900 dark:text-amber-200 text-xs">
                    <strong>Note:</strong> Regular consumers can leave this blank. Businesses can enter their 15-character GSTIN to receive B2B invoices with itemized tax breakdowns.
                  </div>

                  {gstFeedback.text && (
                    <div className={`mb-5 p-3 rounded-2xl text-xs font-medium ${
                      gstFeedback.type === 'success' ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700'
                    }`}>
                      {gstFeedback.text}
                    </div>
                  )}

                  <form onSubmit={handleSaveGst} className="space-y-4 max-w-lg">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                        GSTIN Number (15 alphanumeric characters)
                      </label>
                      <input
                        type="text"
                        maxLength={15}
                        value={gstin}
                        onChange={(e) => setGstin(e.target.value.toUpperCase())}
                        placeholder="e.g. 08AAAAA0000A1Z5"
                        className="w-full px-3.5 py-2.5 rounded-2xl border border-gray-300 dark:border-emerald-900 bg-white dark:bg-[#0a120e] text-xs sm:text-sm font-mono uppercase text-gray-900 dark:text-white outline-none focus:border-[#01422e]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                        Registered Business / Company Name
                      </label>
                      <input
                        type="text"
                        value={businessName}
                        onChange={(e) => setBusinessName(e.target.value)}
                        placeholder="e.g. Vedic Retail Enterprises Pvt Ltd"
                        className="w-full px-3.5 py-2.5 rounded-2xl border border-gray-300 dark:border-emerald-900 bg-white dark:bg-[#0a120e] text-xs sm:text-sm text-gray-900 dark:text-white outline-none focus:border-[#01422e]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                        Registered Billing Address
                      </label>
                      <textarea
                        rows={2}
                        value={billingAddress}
                        onChange={(e) => setBillingAddress(e.target.value)}
                        placeholder="Official registered GST address"
                        className="w-full px-3.5 py-2 rounded-2xl border border-gray-300 dark:border-emerald-900 bg-white dark:bg-[#0a120e] text-xs sm:text-sm text-gray-900 dark:text-white outline-none focus:border-[#01422e]"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={savingGst}
                      className="px-6 py-2.5 bg-[#01422e] hover:bg-[#02563c] text-white font-bold rounded-2xl text-xs sm:text-sm transition shadow-sm cursor-pointer"
                    >
                      {savingGst ? 'Validating & Saving...' : 'Save GST Details'}
                    </button>
                  </form>
                </div>
              )}

              {/* --------------------------------------------------------- */}
              {/* TAB 9: ACCOUNT PRIVACY & DELETION                         */}
              {/* --------------------------------------------------------- */}
              {activeTab === 'privacy' && (
                <div className="bg-white dark:bg-[#121c17] rounded-3xl p-6 sm:p-8 shadow-sm border border-[#eedccd] dark:border-emerald-950 space-y-6">
                  <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-emerald-950">
                    <div>
                      <h2 className="font-serif text-2xl font-bold text-[#01422e] dark:text-emerald-300">
                        Account Privacy & Preferences
                      </h2>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Communication toggles, data privacy policy & account closure
                      </p>
                    </div>
                  </div>

                  {privacyFeedback.text && (
                    <div className="p-3 rounded-2xl bg-emerald-50 text-emerald-800 text-xs">
                      {privacyFeedback.text}
                    </div>
                  )}

                  {/* COMMUNICATION TOGGLES (Page 3 Requirement 10) */}
                  <div className="space-y-4 max-w-lg">
                    <h3 className="font-serif text-base font-bold text-[#01422e] dark:text-emerald-300">
                      Communication Channels
                    </h3>

                    <label className="flex items-center justify-between p-3.5 rounded-2xl bg-[#f8f5f0] dark:bg-[#0c1410] cursor-pointer">
                      <div>
                        <span className="font-bold text-xs text-gray-900 dark:text-white block">Email Notifications</span>
                        <span className="text-[11px] text-gray-500">Order receipts & account security notices</span>
                      </div>
                      <input
                        type="checkbox"
                        checked={emailConsent}
                        onChange={(e) => setEmailConsent(e.target.checked)}
                        className="w-4 h-4 text-[#01422e] rounded"
                      />
                    </label>

                    <label className="flex items-center justify-between p-3.5 rounded-2xl bg-[#f8f5f0] dark:bg-[#0c1410] cursor-pointer">
                      <div>
                        <span className="font-bold text-xs text-gray-900 dark:text-white block">SMS Updates</span>
                        <span className="text-[11px] text-gray-500">Delivery tracking & dispatch codes</span>
                      </div>
                      <input
                        type="checkbox"
                        checked={smsConsent}
                        onChange={(e) => setSmsConsent(e.target.checked)}
                        className="w-4 h-4 text-[#01422e] rounded"
                      />
                    </label>

                    <label className="flex items-center justify-between p-3.5 rounded-2xl bg-[#f8f5f0] dark:bg-[#0c1410] cursor-pointer">
                      <div>
                        <span className="font-bold text-xs text-gray-900 dark:text-white block">WhatsApp Alerts</span>
                        <span className="text-[11px] text-gray-500">Consignment status via WhatsApp message</span>
                      </div>
                      <input
                        type="checkbox"
                        checked={whatsappConsent}
                        onChange={(e) => setWhatsappConsent(e.target.checked)}
                        className="w-4 h-4 text-[#01422e] rounded"
                      />
                    </label>

                    <label className="flex items-center justify-between p-3.5 rounded-2xl bg-[#f8f5f0] dark:bg-[#0c1410] cursor-pointer">
                      <div>
                        <span className="font-bold text-xs text-gray-900 dark:text-white block">Farm Harvest Updates</span>
                        <span className="text-[11px] text-gray-500">New seasonal harvest releases & special offers (Optional)</span>
                      </div>
                      <input
                        type="checkbox"
                        checked={marketingConsent}
                        onChange={(e) => setMarketingConsent(e.target.checked)}
                        className="w-4 h-4 text-[#01422e] rounded"
                      />
                    </label>

                    <button
                      type="button"
                      onClick={handleSavePrivacy}
                      disabled={savingPrivacy}
                      className="px-5 py-2.5 bg-[#01422e] hover:bg-[#02563c] text-white font-bold rounded-2xl text-xs transition cursor-pointer"
                    >
                      {savingPrivacy ? 'Saving...' : 'Save Preferences'}
                    </button>
                  </div>

                  {/* DANGER ZONE: DELETE ACCOUNT */}
                  <div className="pt-6 border-t border-red-100 dark:border-red-950 max-w-lg">
                    <h3 className="font-serif text-base font-bold text-red-600 dark:text-red-400 mb-1">
                      Delete Account
                    </h3>
                    <p className="text-xs text-gray-500 mb-4">
                      Permanent deletion will anonymize personal records. Statutory tax invoices will be retained securely in compliance with applicable law. Unspent wallet balances will be forfeited.
                    </p>

                    <button
                      type="button"
                      onClick={() => {
                        setDeleteAccountModal(true);
                        handleRequestDeleteOtp();
                      }}
                      className="px-4 py-2 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-2xl text-xs font-bold transition cursor-pointer"
                    >
                      Request Account Deletion with OTP
                    </button>
                  </div>
                </div>
              )}

              {/* --------------------------------------------------------- */}
              {/* TAB 10: SHARE WEBSITE                                     */}
              {/* --------------------------------------------------------- */}
              {activeTab === 'share' && (
                <div className="bg-white dark:bg-[#121c17] rounded-3xl p-6 sm:p-8 shadow-sm border border-[#eedccd] dark:border-emerald-950 text-center max-w-xl mx-auto">
                  <div className="w-16 h-16 rounded-full bg-amber-50 dark:bg-amber-950 mx-auto flex items-center justify-center text-[#ecac10] mb-4">
                    <Share2 className="w-8 h-8" />
                  </div>
                  <h2 className="font-serif text-2xl font-bold text-[#01422e] dark:text-emerald-300">
                    Share Agrivedam
                  </h2>
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-2 max-w-md mx-auto">
                    Share the sacred promise of 100% traditional Vedic bilona ghee and chakki fresh atta with your family and friends.
                  </p>

                  <div className="my-6 p-3 rounded-2xl bg-[#f8f5f0] dark:bg-[#0c1410] border border-[#eedccd] dark:border-emerald-950 flex items-center justify-between max-w-sm mx-auto text-xs font-mono">
                    <span className="truncate text-gray-700 dark:text-gray-300">https://agrivedam.com/</span>
                    <button
                      onClick={handleShareWebsite}
                      className="px-3 py-1 bg-[#01422e] text-white rounded-xl font-bold text-[11px] hover:bg-[#02563c] cursor-pointer"
                    >
                      {copiedShareLink ? 'Copied!' : 'Share / Copy'}
                    </button>
                  </div>

                  <div className="flex items-center justify-center gap-3">
                    <a
                      href="https://api.whatsapp.com/send?text=Experience%20pure%20Vedic%20organic%20living%20with%20Agrivedam%3A%20https%3A%2F%2Fagrivedam.com%2F"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition"
                    >
                      WhatsApp
                    </a>
                    <button
                      onClick={handleShareWebsite}
                      className="px-4 py-2 bg-[#01422e] hover:bg-[#02563c] text-white rounded-xl text-xs font-bold transition cursor-pointer"
                    >
                      Native Share
                    </button>
                  </div>
                </div>
              )}

              {/* --------------------------------------------------------- */}
              {/* TAB 11: ABOUT COMPANY                                     */}
              {/* --------------------------------------------------------- */}
              {activeTab === 'about' && (
                <div className="bg-white dark:bg-[#121c17] rounded-3xl p-6 sm:p-8 shadow-sm border border-[#eedccd] dark:border-emerald-950 space-y-6">
                  <div>
                    <h2 className="font-serif text-2xl font-bold text-[#01422e] dark:text-emerald-300">
                      About Agrivedam Private Limited
                    </h2>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Heritage, gaushala roots, and purity certifications
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-5 rounded-3xl bg-[#f8f5f0] dark:bg-[#0c1410] border border-[#eedccd] dark:border-emerald-950">
                      <h3 className="font-serif text-lg font-bold text-[#01422e] dark:text-emerald-300">
                        Our Purity Roots
                      </h3>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mt-2 line-clamp-3">
                        Founded with a mission to bring sacred traditional food systems back to modern households. Freshly churned A2 Gir cow bilona ghee and stone-ground flours.
                      </p>
                      <Link
                        href="/about"
                        className="mt-3 inline-block text-xs font-bold text-[#01422e] dark:text-emerald-400 hover:underline"
                      >
                        Read Full Story →
                      </Link>
                    </div>

                    <div className="p-5 rounded-3xl bg-[#f8f5f0] dark:bg-[#0c1410] border border-[#eedccd] dark:border-emerald-950">
                      <h3 className="font-serif text-lg font-bold text-[#01422e] dark:text-emerald-300">
                        Know Your Farms & Gaushalas
                      </h3>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mt-2 line-clamp-3">
                        Transparent farm verification certificates, indigenous breed gaushalas, zero-chemical regenerative soil farming, and video harvest logs.
                      </p>
                      <Link
                        href="/farm-life"
                        className="mt-3 inline-block text-xs font-bold text-[#01422e] dark:text-emerald-400 hover:underline"
                      >
                        Explore Farm Life →
                      </Link>
                    </div>
                  </div>
                </div>
              )}

              {/* --------------------------------------------------------- */}
              {/* TAB 12: HELP & SUPPORT                                    */}
              {/* --------------------------------------------------------- */}
              {activeTab === 'support' && (
                <div className="bg-white dark:bg-[#121c17] rounded-3xl p-6 sm:p-8 shadow-sm border border-[#eedccd] dark:border-emerald-950 space-y-6">
                  <div>
                    <h2 className="font-serif text-2xl font-bold text-[#01422e] dark:text-emerald-300">
                      {supportConfig.supportTitle}
                    </h2>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {supportConfig.supportSubtitle}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <a
                      href={`tel:${String(supportConfig.supportPhone || '').replace(/\s+/g, '')}`}
                      className="p-4 rounded-2xl bg-[#f8f5f0] dark:bg-[#0c1410] border border-[#eedccd] dark:border-emerald-950 text-center hover:border-[#01422e] transition"
                    >
                      <Phone className="w-5 h-5 text-[#01422e] dark:text-emerald-400 mx-auto mb-1.5" />
                      <div className="font-bold text-xs text-gray-900 dark:text-white">Phone Support</div>
                      <div className="text-[11px] text-gray-500 mt-0.5">{supportConfig.supportPhone}</div>
                    </a>

                    <a
                      href={`mailto:${supportConfig.supportEmail}`}
                      className="p-4 rounded-2xl bg-[#f8f5f0] dark:bg-[#0c1410] border border-[#eedccd] dark:border-emerald-950 text-center hover:border-[#01422e] transition"
                    >
                      <Mail className="w-5 h-5 text-[#01422e] dark:text-emerald-400 mx-auto mb-1.5" />
                      <div className="font-bold text-xs text-gray-900 dark:text-white">Email Helpdesk</div>
                      <div className="text-[11px] text-gray-500 mt-0.5">{supportConfig.supportEmail}</div>
                    </a>

                    <a
                      href={`https://wa.me/${String(supportConfig.supportWhatsapp || '').replace(/\D/g, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-4 rounded-2xl bg-[#f8f5f0] dark:bg-[#0c1410] border border-[#eedccd] dark:border-emerald-950 text-center hover:border-[#01422e] transition"
                    >
                      <Sparkles className="w-5 h-5 text-emerald-600 mx-auto mb-1.5" />
                      <div className="font-bold text-xs text-gray-900 dark:text-white">WhatsApp Chat</div>
                      <div className="text-[11px] text-gray-500 mt-0.5">Instant live chat</div>
                    </a>
                  </div>

                  {/* FAQS */}
                  <div className="pt-4 border-t border-gray-100 dark:border-emerald-950">
                    <h3 className="font-serif text-lg font-bold text-[#01422e] dark:text-emerald-300 mb-3">
                      Frequently Asked Questions
                    </h3>

                    <div className="space-y-2.5">
                      {(supportConfig.supportFaqs || []).map((faq, i) => (
                        <div
                          key={i}
                          className="rounded-2xl border border-gray-200 dark:border-emerald-950 overflow-hidden"
                        >
                          <button
                            onClick={() => setExpandedFaq(expandedFaq === i ? null : i)}
                            className="w-full p-3.5 text-left text-xs font-bold text-gray-900 dark:text-white flex items-center justify-between bg-white dark:bg-[#0c1410] cursor-pointer"
                          >
                            <span>{faq.q}</span>
                            {expandedFaq === i ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </button>
                          {expandedFaq === i && (
                            <div className="p-3.5 pt-0 text-xs text-gray-600 dark:text-gray-400 bg-white dark:bg-[#0c1410]">
                              {faq.a}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* --------------------------------------------------------- */}
              {/* TAB 13: THEME / LOGOUT (Page 3 Requirement 12)             */}
              {/* --------------------------------------------------------- */}
              {activeTab === 'theme' && (
                <div className="bg-white dark:bg-[#121c17] rounded-3xl p-6 sm:p-8 shadow-sm border border-[#eedccd] dark:border-emerald-950 space-y-6">
                  <div>
                    <h2 className="font-serif text-2xl font-bold text-[#01422e] dark:text-emerald-300">
                      Display Theme & Sign Out
                    </h2>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Customize website visual contrast and manage active sessions
                    </p>
                  </div>

                  {/* THEME SELECTOR */}
                  <div>
                    <span className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-3">
                      Select Theme
                    </span>
                    <div className="grid grid-cols-2 gap-3 max-w-sm">
                      <button
                        type="button"
                        onClick={() => toggleTheme('light')}
                        className={`p-4 rounded-2xl border text-center transition cursor-pointer ${
                          theme === 'light'
                            ? 'border-[#01422e] bg-[#f8f5f0] text-[#01422e] font-bold shadow-xs'
                            : 'border-gray-200 dark:border-emerald-950 text-gray-700 dark:text-gray-300'
                        }`}
                      >
                        <Sun className="w-6 h-6 mx-auto mb-1 text-amber-500" />
                        <span className="text-xs">Light Theme</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleTheme('dark')}
                        className={`p-4 rounded-2xl border text-center transition cursor-pointer ${
                          theme === 'dark'
                            ? 'border-emerald-500 bg-[#0c1410] text-emerald-400 font-bold shadow-xs'
                            : 'border-gray-200 dark:border-emerald-950 text-gray-700 dark:text-gray-300'
                        }`}
                      >
                        <Moon className="w-6 h-6 mx-auto mb-1 text-blue-400" />
                        <span className="text-xs">Dark Theme</span>
                      </button>
                    </div>
                  </div>

                  <div className="pt-6 border-t border-gray-100 dark:border-emerald-950">
                    <button
                      onClick={() => setLogoutModalOpen(true)}
                      className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-2xl text-xs sm:text-sm transition shadow-sm cursor-pointer flex items-center gap-2"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out from Agrivedam</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* ========================================================= */}
      {/* INVOICE MODAL (Printable Tax Invoice)                     */}
      {/* ========================================================= */}
      {selectedOrderForInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="relative w-full max-w-2xl bg-white text-gray-900 rounded-3xl p-6 sm:p-8 max-h-[90vh] overflow-y-auto print:p-0">
            <button
              onClick={() => setSelectedOrderForInvoice(null)}
              className="absolute right-4 top-4 p-2 text-gray-400 hover:text-gray-700 print:hidden cursor-pointer"
            >
              ✕
            </button>

            {/* INVOICE CONTENT */}
            <div className="space-y-5">
              <div className="flex items-center justify-between pb-4 border-b border-gray-200">
                <div>
                  <h3 className="font-serif text-xl font-extrabold text-[#01422e]">
                    AGRIVEDAM PRIVATE LIMITED
                  </h3>
                  <p className="text-[11px] text-gray-500">
                    Tax Invoice / Consignment Receipt • CIN: U01111RJ2026PTC099881
                  </p>
                </div>
                <div className="text-right">
                  <span className="font-mono text-sm font-bold text-[#01422e]">
                    #{selectedOrderForInvoice.orderNumber}
                  </span>
                  <p className="text-[11px] text-gray-500">
                    {new Date(selectedOrderForInvoice.createdAt).toLocaleDateString('en-IN')}
                  </p>
                </div>
              </div>

              {/* Billed To / Shipped To */}
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="font-bold text-gray-500 uppercase text-[10px] block">Customer Details</span>
                  <p className="font-bold text-gray-900">{selectedOrderForInvoice.customerDetails?.name}</p>
                  <p className="text-gray-600">{selectedOrderForInvoice.customerDetails?.email}</p>
                  <p className="text-gray-600">+91 {selectedOrderForInvoice.customerDetails?.phone}</p>
                  {selectedOrderForInvoice.gstDetails?.gstin && (
                    <p className="font-mono font-bold text-[#01422e] mt-1">
                      GSTIN: {selectedOrderForInvoice.gstDetails.gstin}
                    </p>
                  )}
                </div>
                <div>
                  <span className="font-bold text-gray-500 uppercase text-[10px] block">Delivery Location</span>
                  <p className="text-gray-700">
                    {selectedOrderForInvoice.customerDetails?.address?.street}, {selectedOrderForInvoice.customerDetails?.address?.city}, {selectedOrderForInvoice.customerDetails?.address?.state} - {selectedOrderForInvoice.customerDetails?.address?.pincode}
                  </p>
                </div>
              </div>

              {/* Items Table */}
              <table className="w-full text-xs text-left">
                <thead className="bg-[#f8f5f0] text-gray-700 font-bold">
                  <tr>
                    <th className="p-2.5">Staple Item</th>
                    <th className="p-2.5 text-center">Qty</th>
                    <th className="p-2.5 text-right">Unit Price</th>
                    <th className="p-2.5 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {selectedOrderForInvoice.items?.map((it, idx) => (
                    <tr key={idx}>
                      <td className="p-2.5 font-bold">{it.name} ({it.unit})</td>
                      <td className="p-2.5 text-center">{it.quantity || 1}</td>
                      <td className="p-2.5 text-right">₹{it.price}</td>
                      <td className="p-2.5 text-right font-bold">₹{(Number(it.price) || 0) * (Number(it.quantity) || 1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Summary */}
              <div className="border-t border-gray-200 pt-3 text-xs space-y-1 text-right">
                <div>Subtotal: ₹{selectedOrderForInvoice.subtotal !== undefined && selectedOrderForInvoice.subtotal !== null ? selectedOrderForInvoice.subtotal : selectedOrderForInvoice.totalAmount}</div>
                {selectedOrderForInvoice.discountAmount > 0 && (
                  <div className="text-emerald-700">Discount: -₹{selectedOrderForInvoice.discountAmount}</div>
                )}
                {selectedOrderForInvoice.comboDiscountAmount > 0 && (
                  <div className="text-emerald-700">Combo Savings: -₹{selectedOrderForInvoice.comboDiscountAmount}</div>
                )}
                {selectedOrderForInvoice.walletAmountApplied > 0 && (
                  <div className="text-amber-700">Wallet Used: -₹{selectedOrderForInvoice.walletAmountApplied}</div>
                )}
                <div>Delivery: {selectedOrderForInvoice.deliveryCharge > 0 ? `₹${selectedOrderForInvoice.deliveryCharge}` : 'FREE'}</div>
                <div className="font-serif font-extrabold text-base text-[#01422e] pt-1">
                  Final Payable Amount: ₹{selectedOrderForInvoice.totalAmount}
                </div>
              </div>

              <div className="pt-4 border-t border-gray-200 flex items-center justify-between print:hidden">
                <span className="text-[11px] text-gray-500">
                  Agrivedam Vedic Organics • Certified Natural
                </span>
                <button
                  onClick={() => window.print()}
                  className="px-4 py-2 bg-[#01422e] text-white rounded-xl text-xs font-bold hover:bg-[#02563c] cursor-pointer flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print / Save PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* ORDER CANCELLATION & REFUND MODAL (Page 3 Requirement 09)  */}
      {/* ========================================================= */}
      {cancelModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white dark:bg-[#121c17] rounded-3xl p-6 shadow-2xl border border-[#eedccd] dark:border-emerald-950">
            <h3 className="font-serif text-xl font-bold text-[#01422e] dark:text-emerald-300 mb-1">
              Cancel Order #{cancelModal.order?.orderNumber}
            </h3>
            <p className="text-xs text-gray-500 mb-4">
              Select reason and refund destination (Refund amount: ₹{cancelModal.order?.totalAmount})
            </p>

            <div className="space-y-4 text-xs">
              <div>
                <label className="font-semibold block mb-1">Cancellation Reason</label>
                <select
                  value={cancelModal.reason}
                  onChange={(e) => setCancelModal({ ...cancelModal, reason: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-gray-300 dark:border-emerald-900 bg-white dark:bg-[#0c1410]"
                >
                  <option value="Changed my mind">Changed my mind</option>
                  <option value="Ordered wrong staple quantity">Ordered wrong staple quantity</option>
                  <option value="Delivery timing not convenient">Delivery timing not convenient</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              {/* REFUND CHOICE: Wallet or Original Payment Method */}
              <div>
                <span className="font-semibold block mb-1.5">Refund Destination</span>
                <div className="grid grid-cols-1 gap-2">
                  <label className="flex items-center gap-2 p-3 rounded-xl border border-[#01422e] bg-emerald-50/50 dark:bg-emerald-950/40 cursor-pointer">
                    <input
                      type="radio"
                      name="refundMethod"
                      value="wallet"
                      checked={cancelModal.refundMethod === 'wallet'}
                      onChange={() => setCancelModal({ ...cancelModal, refundMethod: 'wallet' })}
                      className="text-[#01422e]"
                    />
                    <div>
                      <span className="font-bold block text-[#01422e] dark:text-emerald-300">
                        Agrivedam Wallet (Instant Store Credit)
                      </span>
                      <span className="text-[11px] text-gray-500">
                        Credited instantly to your wallet for next purchase
                      </span>
                    </div>
                  </label>

                  <label className="flex items-center gap-2 p-3 rounded-xl border border-gray-200 dark:border-emerald-950 cursor-pointer">
                    <input
                      type="radio"
                      name="refundMethod"
                      value="original_payment"
                      checked={cancelModal.refundMethod === 'original_payment'}
                      onChange={() => setCancelModal({ ...cancelModal, refundMethod: 'original_payment' })}
                      className="text-[#01422e]"
                    />
                    <div>
                      <span className="font-bold block text-gray-900 dark:text-white">
                        Original Payment Method
                      </span>
                      <span className="text-[11px] text-gray-500">
                        Reversed to source account within 3 - 5 bank business days
                      </span>
                    </div>
                  </label>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-3">
                <button
                  onClick={handleCancelOrder}
                  disabled={cancellingOrder}
                  className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl text-xs cursor-pointer"
                >
                  {cancellingOrder ? 'Processing Cancellation...' : 'Confirm Cancellation'}
                </button>
                <button
                  onClick={() => setCancelModal({ isOpen: false, order: null, reason: '', refundMethod: 'wallet' })}
                  className="px-4 py-2.5 bg-gray-200 dark:bg-emerald-950 text-gray-700 dark:text-gray-300 font-bold rounded-xl text-xs cursor-pointer"
                >
                  Keep Order
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* ACCOUNT DELETION OTP CONFIRMATION MODAL                   */}
      {/* ========================================================= */}
      {deleteAccountModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white dark:bg-[#121c17] rounded-3xl p-6 shadow-2xl border border-red-200 dark:border-red-950">
            <h3 className="font-serif text-xl font-bold text-red-600 dark:text-red-400 mb-1">
              Confirm Account Deletion
            </h3>
            <p className="text-xs text-gray-600 dark:text-gray-400 mb-4">
              Enter the 6-digit verification code sent to your registered email address.
            </p>

            {deleteFeedback.text && (
              <div className={`p-2.5 rounded-xl text-xs mb-3 ${
                deleteFeedback.type === 'success' ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700'
              }`}>
                {deleteFeedback.text}
              </div>
            )}

            <div className="space-y-3">
              <input
                type="text"
                maxLength={6}
                value={deleteOtp}
                onChange={(e) => setDeleteOtp(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 6-digit code"
                className="w-full p-3 text-center text-lg font-bold rounded-xl border border-gray-300 dark:border-emerald-900 bg-white dark:bg-[#0a120e] tracking-widest"
              />

              <div className="flex items-center gap-2 pt-2">
                <button
                  onClick={handleConfirmDelete}
                  disabled={deletingAccount || deleteOtp.length !== 6}
                  className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl text-xs disabled:opacity-50 cursor-pointer"
                >
                  {deletingAccount ? 'Verifying & Deleting...' : 'Permanently Delete Account'}
                </button>
                <button
                  onClick={() => setDeleteAccountModal(false)}
                  className="px-4 py-2.5 bg-gray-200 dark:bg-emerald-950 text-gray-700 dark:text-gray-300 font-bold rounded-xl text-xs cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CUSTOMER RETURN / REPLACEMENT MODAL (With Photo/Video Evidence Upload) */}
      <CustomerReturnModal
        isOpen={Boolean(returnOrderModal)}
        onClose={() => setReturnOrderModal(null)}
        order={returnOrderModal}
        policy={returnPolicy}
        onSuccess={() => {
          loadOrders();
          loadPaymentHistory();
        }}
      />

      {/* CHAT FOR REFUND MODAL (All Screens + Photo Sharing) */}
      <CustomerRefundChatModal
        isOpen={refundChatModal.isOpen}
        onClose={() => setRefundChatModal({ isOpen: false, orderId: '' })}
        initialOrderId={refundChatModal.orderId}
        fallbackOrders={orders}
        fallbackReturns={myReturns}
        onUpdated={() => {
          loadOrders();
          loadPaymentHistory();
        }}
      />

      {/* DELETE ORDER CONFIRMATION MODAL */}
      <ConfirmModal
        isOpen={deleteOrderModal.isOpen}
        title="Are you sure want to delete?"
        message={`Order #${String(deleteOrderModal.order?.orderNumber || '').replace(/^#/, '')} will be removed from your My Orders and Track Order list.`}
        confirmText="Delete"
        cancelText="Cancel"
        type="danger"
        loading={deletingCustomerOrder}
        onConfirm={handleConfirmDeleteCustomerOrder}
        onCancel={() => setDeleteOrderModal({ isOpen: false, order: null })}
      />

      {/* DELETE ADDRESS CONFIRMATION MODAL */}
      <ConfirmModal
        isOpen={deleteAddressModal.isOpen}
        title="Delete Address"
        message="Are you sure you want to remove this delivery address from your account?"
        confirmText="Delete Address"
        confirmColor="red"
        onConfirm={() => handleDeleteAddress(deleteAddressModal.addressId)}
        onCancel={() => setDeleteAddressModal({ isOpen: false, addressId: null })}
      />

      {/* LOGOUT CONFIRMATION MODAL */}
      <ConfirmModal
        isOpen={logoutModalOpen}
        title="Sign Out"
        message="Are you sure you want to sign out from your Agrivedam account?"
        confirmText="Sign Out"
        confirmColor="red"
        onConfirm={() => {
          setLogoutModalOpen(false);
          logout();
          router.push('/');
        }}
        onCancel={() => setLogoutModalOpen(false)}
      />

      <Footer />
    </>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#fcfbf9] dark:bg-[#0c1410] flex items-center justify-center text-xs text-gray-500">Loading Account...</div>}>
      <ProfilePageContent />
    </Suspense>
  );
}
