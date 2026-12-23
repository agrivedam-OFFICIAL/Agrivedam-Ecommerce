"use client";

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { api } from '../../lib/api';
import { INDIAN_STATES } from '../../lib/constants';
import { toPaise, fromPaise, formatRupee, computeShippingCharge } from '../../lib/pricing';
import { isValidJaipurPincode, getJaipurPincodeError, cleanPincode, JAIPUR_ONLY_MESSAGE } from '../../lib/jaipurPincode';
import {
  ShieldCheck,
  Truck,
  CreditCard,
  Banknote,
  CheckCircle2,
  ArrowRight,
  MapPin,
  Phone,
  User,
  ShoppingBag,
  Sparkles,
  Plus,
  Edit2,
  Home,
  Briefcase,
  Bookmark,
  Tag,
  X
} from 'lucide-react';

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isBuyNowMode = searchParams.get('mode') === 'buynow';
  const { user, updateUserProfile, setAuthModalOpen, setAuthModalMessage } = useAuth();
  const { cart, cartSubtotal, clearCart, appliedCoupon, applyCoupon, removeCoupon, comboDiscount, appliedCombos } = useCart();

  const [buyNowItem, setBuyNowItem] = useState(null);
  const [buyNowHydrated, setBuyNowHydrated] = useState(!isBuyNowMode);
  const [buyNowCoupon, setBuyNowCoupon] = useState(null);
  const [checkoutCouponCode, setCheckoutCouponCode] = useState('');
  const [checkoutCouponError, setCheckoutCouponError] = useState('');
  const [checkoutCouponLoading, setCheckoutCouponLoading] = useState(false);

  useEffect(() => {
    if (!isBuyNowMode) {
      setBuyNowItem(null);
      setBuyNowHydrated(true);
      return;
    }
    try {
      const raw = typeof window !== 'undefined' ? sessionStorage.getItem('agrivedam_instant_buy') : null;
      setBuyNowItem(raw ? JSON.parse(raw) : null);
    } catch {
      setBuyNowItem(null);
    } finally {
      setBuyNowHydrated(true);
    }
  }, [isBuyNowMode]);

  // Saved Addresses & Selection State
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('new');
  const [editingAddressId, setEditingAddressId] = useState(null);

  // Address Input Form States (for new custom address or editing)
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('Rajasthan');
  const [pincode, setPincode] = useState('');
  const [saveToProfile, setSaveToProfile] = useState(true);
  const [addressTag, setAddressTag] = useState('Home');

  const [paymentMethod, setPaymentMethod] = useState('Online');
  const [paymentStage, setPaymentStage] = useState(''); // '' | 'creating' | 'checkout' | 'verifying' | 'saving'
  const [loading, setLoading] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(null);
  const [error, setError] = useState('');
  const [addressSaveSuccess, setAddressSaveSuccess] = useState('');
  const [addressSaveError, setAddressSaveError] = useState('');
  const [savingAddress, setSavingAddress] = useState(false);

  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(''), 5000);
    return () => clearTimeout(t);
  }, [error]);

  useEffect(() => {
    if (!addressSaveSuccess) return;
    const t = setTimeout(() => setAddressSaveSuccess(''), 5000);
    return () => clearTimeout(t);
  }, [addressSaveSuccess]);

  useEffect(() => {
    if (!addressSaveError) return;
    const t = setTimeout(() => setAddressSaveError(''), 5000);
    return () => clearTimeout(t);
  }, [addressSaveError]);

  // Agrivedam Wallet & GST checkout states
  const [applyWallet, setApplyWallet] = useState(false);
  const [showGstForm, setShowGstForm] = useState(false);
  const [checkoutGstin, setCheckoutGstin] = useState('');
  const [checkoutBusinessName, setCheckoutBusinessName] = useState('');

  const [deliverySettings, setDeliverySettings] = useState({
    freeDeliveryThreshold: 999,
    standardDeliveryCharge: 70
  });
  const [productShippingMap, setProductShippingMap] = useState({});

  useEffect(() => {
    api.getDeliverySettings().then((res) => {
      if (res && res.success && res.settings) {
        setDeliverySettings(res.settings);
      }
    }).catch((err) => console.error('Failed to load delivery settings in checkout:', err));

    api.getProducts().then((res) => {
      if (res && res.success && Array.isArray(res.products)) {
        const map = {};
        res.products.forEach((p) => {
          const pid = String(p._id || p.id || '');
          if (pid) {
            map[pid] = {
              freeShipping: Boolean(p.freeShipping),
              shippingCharge: Number(p.shippingCharge || 0)
            };
          }
        });
        setProductShippingMap(map);
      }
    }).catch((err) => console.error('Failed to load product shipping metadata in checkout:', err));
  }, []);

  // Sync user saved addresses & GST details
  useEffect(() => {
    if (user) {
      if (user.gstDetails?.gstin) {
        setCheckoutGstin(user.gstDetails.gstin);
        setCheckoutBusinessName(user.gstDetails.businessName || '');
        setShowGstForm(true);
      }
      let addrs = [];
      if (Array.isArray(user.addresses) && user.addresses.length > 0) {
        addrs = user.addresses;
      } else if (user.address && user.address.street) {
        addrs = [{
          _id: 'default',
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
      setSavedAddresses(addrs);

      if (addrs.length > 0) {
        const defaultAddr = addrs.find(a => a.isDefault) || addrs[0];
        const chosenId = defaultAddr._id || defaultAddr.id || 'default';
        setSelectedAddressId(chosenId);
        setName(defaultAddr.fullName || user.name || '');
        setPhone(defaultAddr.phone || user.phone || '');
        setStreet(defaultAddr.street || '');
        setCity(defaultAddr.city || '');
        setState(defaultAddr.state || 'Rajasthan');
        setPincode(defaultAddr.pincode || '');
      } else {
        setSelectedAddressId('new');
        setName(user.name || '');
        setPhone(user.phone || '');
      }
    }
  }, [user]);

  // Handle switching selected address
  const handleSelectAddress = (addr) => {
    setSelectedAddressId(addr._id || addr.id);
    setEditingAddressId(null);
    setError('');
    setAddressSaveError('');
    setName(addr.fullName || user?.name || '');
    setPhone(addr.phone || user?.phone || '');
    setStreet(addr.street || '');
    setCity(addr.city || '');
    setState(addr.state || 'Rajasthan');
    setPincode(addr.pincode || '');
  };

  // Switch to new custom address mode
  const handleSelectNewAddress = () => {
    setSelectedAddressId('new');
    setEditingAddressId(null);
    setError('');
    setAddressSaveError('');
    setName(user?.name || '');
    setPhone(user?.phone || '');
    setStreet('');
    setCity('');
    setState('Rajasthan');
    setPincode('');
    setAddressTag('Home');
  };

  // Open inline edit for a saved address
  const handleStartEdit = (addr) => {
    setEditingAddressId(addr._id || addr.id);
    setName(addr.fullName || user?.name || '');
    setPhone(addr.phone || user?.phone || '');
    setStreet(addr.street || '');
    setCity(addr.city || '');
    setState(addr.state || 'Rajasthan');
    setPincode(addr.pincode || '');
    setAddressTag(addr.tag || 'Home');
  };

  // Save edited address back to user profile
  const handleSaveEditedAddress = async () => {
    if (!name.trim() || !phone.trim() || !street.trim() || !city.trim() || !pincode.trim()) {
      setError('Please fill all required address fields.');
      return;
    }
    const pinErr = getJaipurPincodeError(pincode);
    if (pinErr) {
      setError(pinErr);
      return;
    }
    setError('');
    const cleanPin = cleanPincode(pincode);
    const updated = savedAddresses.map(a => {
      if ((a._id && a._id === editingAddressId) || (a.id && a.id === editingAddressId)) {
        return {
          ...a,
          fullName: name.trim(),
          phone: phone.trim(),
          street: street.trim(),
          city: city.trim(),
          state: state,
          pincode: cleanPin,
          tag: addressTag
        };
      }
      return a;
    });
    setPincode(cleanPin);
    setSavedAddresses(updated);
    setEditingAddressId(null);
    try {
      await updateUserProfile({ addresses: updated });
    } catch (e) {
      console.warn('Failed to persist edited address to profile:', e);
    }
  };

  // Save new custom address explicitly
  const handleSaveNewAddress = async () => {
    setAddressSaveError('');
    setAddressSaveSuccess('');
    if (!name.trim() || !phone.trim() || !street.trim() || !city.trim() || !pincode.trim()) {
      setAddressSaveError('Please fill in all address fields to save.');
      return;
    }
    const pinErr = getJaipurPincodeError(pincode);
    if (pinErr) {
      setAddressSaveError(pinErr);
      return;
    }
    setSavingAddress(true);
    const cleanPin = cleanPincode(pincode);
    const newAddressObj = {
      _id: 'addr_' + Date.now(),
      tag: addressTag || 'Home',
      fullName: name.trim(),
      phone: phone.trim(),
      street: street.trim(),
      city: city.trim(),
      state: state,
      pincode: cleanPin,
      country: 'India',
      isDefault: savedAddresses.length === 0
    };
    const updated = [...savedAddresses, newAddressObj];
    setSavedAddresses(updated);
    setSelectedAddressId(newAddressObj._id);
    setAddressSaveSuccess('Address saved successfully!');
    try {
      await updateUserProfile({ addresses: updated });
    } catch (e) {
      console.warn('Failed to persist new address to profile:', e);
    } finally {
      setSavingAddress(false);
    }
  };

  if (!user) {
    return (
      <>
        <Navbar />
        <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto">
          <div className="w-16 h-16 rounded-3xl bg-[#f5efe6] border border-[#dfcbba] flex items-center justify-center text-[#01422e] mb-4 shadow-xs">
            <User className="w-8 h-8 text-agri-gold-dark" />
          </div>
          <h2 className="font-serif text-2xl font-bold text-gray-900 mb-2">
            Mobile Verification Required
          </h2>
          <p className="text-xs text-gray-600 mb-6 leading-relaxed">
            Please sign up or verify your mobile number via OTP to place your order and track your pure consignments.
          </p>
          <button
            onClick={() => {
              if (setAuthModalMessage) setAuthModalMessage('Verify your Mobile Number via OTP to complete checkout.');
              setAuthModalOpen(true);
            }}
            className="px-6 py-2.5 bg-[#01422e] text-agri-gold text-xs font-bold rounded-none shadow-md cursor-pointer hover:bg-[#025a3f] transition"
          >
            Verify Mobile &amp; Checkout
          </button>
        </div>
        <Footer />
      </>
    );
  }

  const checkoutItems = isBuyNowMode ? (buyNowItem ? [buyNowItem] : []) : cart;
  const checkoutSubtotal = isBuyNowMode
    ? fromPaise(toPaise(buyNowItem?.price) * Math.max(1, Number(buyNowItem?.quantity) || 1))
    : cartSubtotal;
  const activeCoupon = isBuyNowMode ? buyNowCoupon : appliedCoupon;
  const activeComboDiscount = isBuyNowMode ? 0 : comboDiscount;
  const activeCombos = isBuyNowMode ? [] : appliedCombos;

  const handleApplyCheckoutCoupon = async (e) => {
    e.preventDefault();
    if (!checkoutCouponCode.trim()) return;
    setCheckoutCouponError('');
    setCheckoutCouponLoading(true);
    try {
      const res = await api.applyCoupon({
        code: checkoutCouponCode.trim(),
        subtotal: checkoutSubtotal,
        email: user?.email || ''
      });
      if (res && res.success && res.coupon) {
        if (isBuyNowMode) {
          setBuyNowCoupon(res.coupon);
        } else {
          await applyCoupon(res.coupon);
        }
        setCheckoutCouponCode('');
      } else {
        setCheckoutCouponError(res?.message || 'Invalid or expired coupon code');
      }
    } catch (err) {
      setCheckoutCouponError('Failed to apply coupon');
    } finally {
      setCheckoutCouponLoading(false);
    }
  };

  const handleRemoveCheckoutCoupon = async () => {
    setCheckoutCouponCode('');
    setCheckoutCouponError('');
    if (isBuyNowMode) {
      setBuyNowCoupon(null);
    } else if (removeCoupon) {
      await removeCoupon();
    }
  };

  // Live recalculation & automatic expiry removal for Buy Now checkout coupons
  const buyNowCouponCode = buyNowCoupon?.code || '';
  const buyNowCouponDiscount = Number(buyNowCoupon?.appliedDiscount || 0);
  const buyNowCouponExpiry = buyNowCoupon?.expiryDate || '';
  useEffect(() => {
    if (!isBuyNowMode || !buyNowCouponCode) return;
    if (buyNowCouponExpiry && new Date(buyNowCouponExpiry).getTime() <= Date.now()) {
      setBuyNowCoupon(null);
      setCheckoutCouponError(`Coupon ${buyNowCouponCode} has expired and was removed.`);
      return;
    }
    let cancelled = false;
    api.applyCoupon({
      code: buyNowCouponCode,
      subtotal: checkoutSubtotal,
      email: user?.email || ''
    }).then((res) => {
      if (cancelled) return;
      if (res && res.success && res.coupon) {
        const nextDisc = Number(res.coupon.appliedDiscount || 0);
        if (Math.abs(nextDisc - buyNowCouponDiscount) > 0.009 || (!buyNowCouponExpiry && res.coupon.expiryDate)) {
          setBuyNowCoupon(res.coupon);
        }
      } else {
        setBuyNowCoupon(null);
        setCheckoutCouponError(res?.message || `Coupon ${buyNowCouponCode} removed.`);
      }
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [isBuyNowMode, buyNowCouponCode, buyNowCouponDiscount, buyNowCouponExpiry, checkoutSubtotal, user?.email]);

  useEffect(() => {
    if (!isBuyNowMode || !buyNowCouponCode || !buyNowCouponExpiry) return;
    const msLeft = new Date(buyNowCouponExpiry).getTime() - Date.now();
    if (msLeft <= 0) {
      setBuyNowCoupon(null);
      setCheckoutCouponError(`Coupon ${buyNowCouponCode} has expired and was removed.`);
      return;
    }
    if (msLeft > 2147483647) return;
    const timer = setTimeout(() => {
      setBuyNowCoupon(null);
      setCheckoutCouponError(`Coupon ${buyNowCouponCode} has expired and was removed.`);
    }, msLeft);
    return () => clearTimeout(timer);
  }, [isBuyNowMode, buyNowCouponCode, buyNowCouponExpiry]);

  if (!buyNowHydrated && !orderSuccess) {
    return (
      <>
        <Navbar />
        <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center">
          <div className="w-10 h-10 rounded-full border-4 border-agri-gold border-t-[#01422e] animate-spin mb-3" />
          <p className="text-xs font-bold text-[#01422e]">Preparing Instant Checkout...</p>
        </div>
        <Footer />
      </>
    );
  }

  if (checkoutItems.length === 0 && !orderSuccess) {
    return (
      <>
        <Navbar />
        <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center">
          <ShoppingBag className="w-12 h-12 text-gray-400 mb-2" />
          <h2 className="font-serif text-xl font-bold text-gray-800 mb-1">
            {isBuyNowMode ? 'No Instant Buy Item Selected' : 'Your Cart is Empty'}
          </h2>
          <p className="text-xs text-gray-500 mb-4">
            {isBuyNowMode
              ? 'Please select a product and click Instant Checkout to proceed.'
              : 'Please add products to your cart before checking out.'}
          </p>
          <Link href="/products" className="px-5 py-2 bg-[#01422e] text-agri-gold text-xs font-bold rounded-full shadow-xs">
            Browse Products
          </Link>
        </div>
        <Footer />
      </>
    );
  }


  const deliveryThreshold = deliverySettings.freeDeliveryThreshold !== undefined && deliverySettings.freeDeliveryThreshold !== null
    ? Number(deliverySettings.freeDeliveryThreshold)
    : 999;
  const standardCharge = deliverySettings.standardDeliveryCharge !== undefined && deliverySettings.standardDeliveryCharge !== null
    ? Number(deliverySettings.standardDeliveryCharge)
    : 70;

  const subtotalPaise = toPaise(checkoutSubtotal);
  const shippingSummary = computeShippingCharge({
    items: checkoutItems,
    subtotal: checkoutSubtotal,
    freeDeliveryThreshold: deliveryThreshold,
    standardDeliveryCharge: standardCharge,
    productMap: productShippingMap
  });
  const deliveryPaise = shippingSummary.deliveryPaise;
  const discountPaise = activeCoupon ? Math.min(subtotalPaise, toPaise(activeCoupon.appliedDiscount)) : 0;
  const comboDiscountPaise = Math.min(Math.max(0, subtotalPaise - discountPaise), toPaise(activeComboDiscount || 0));
  const grossTotalPaise = Math.max(0, subtotalPaise - discountPaise - comboDiscountPaise) + deliveryPaise;
  const userWalletBalancePaise = toPaise(user?.wallet?.balance || 0);
  const walletDeductionPaise = applyWallet ? Math.min(userWalletBalancePaise, grossTotalPaise) : 0;
  const totalAmountPaise = Math.max(0, grossTotalPaise - walletDeductionPaise);

  const deliveryCharge = fromPaise(deliveryPaise);
  const discountAmount = fromPaise(discountPaise);
  const comboDiscountAmount = fromPaise(comboDiscountPaise);
  const userWalletBalance = fromPaise(userWalletBalancePaise);
  const walletDeduction = fromPaise(walletDeductionPaise);
  const totalAmount = fromPaise(totalAmountPaise);

  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      if (typeof window !== 'undefined' && window.Razorpay) {
        return resolve(true);
      }
      const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
      if (existing) {
        let settled = false;
        const done = (ok) => {
          if (settled) return;
          settled = true;
          resolve(ok);
        };
        existing.addEventListener('load', () => done(Boolean(window.Razorpay)), { once: true });
        existing.addEventListener('error', () => {
          existing.remove();
          done(false);
        }, { once: true });
        setTimeout(() => {
          if (window.Razorpay) {
            done(true);
          } else {
            // Retry clean script injection if preloaded script failed or stalled
            existing.remove();
            const retryScript = document.createElement('script');
            retryScript.src = 'https://checkout.razorpay.com/v1/checkout.js';
            retryScript.async = true;
            retryScript.onload = () => done(Boolean(window.Razorpay));
            retryScript.onerror = () => done(false);
            document.body.appendChild(retryScript);
          }
        }, 1800);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => resolve(Boolean(window.Razorpay));
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setError('');

    if (!name.trim() || !phone.trim() || !street.trim() || !city.trim() || !pincode.trim()) {
      setError('Please fill in all shipping address fields.');
      return;
    }

    const pinErr = getJaipurPincodeError(pincode);
    if (pinErr) {
      setError(pinErr);
      return;
    }

    setLoading(true);

    try {
      // Live server re-verification of applied coupon before payment/order creation
      if (activeCoupon?.code) {
        const couponCheck = await api.applyCoupon({
          code: activeCoupon.code,
          subtotal: checkoutSubtotal,
          email: user?.email || ''
        });
        if (!couponCheck || !couponCheck.success || !couponCheck.coupon) {
          if (isBuyNowMode) {
            setBuyNowCoupon(null);
          } else if (removeCoupon) {
            await removeCoupon();
          }
          setError(couponCheck?.message || `Coupon ${activeCoupon.code} has expired or is no longer valid.`);
          setCheckoutCouponError(couponCheck?.message || 'Coupon expired or invalid.');
          setLoading(false);
          return;
        }
        if (Math.abs(Number(couponCheck.coupon.appliedDiscount || 0) - Number(activeCoupon.appliedDiscount || 0)) > 0.009) {
          if (isBuyNowMode) {
            setBuyNowCoupon(couponCheck.coupon);
          } else {
            await applyCoupon(couponCheck.coupon);
          }
          setError('Coupon discount recalculated based on latest cart total. Please review Grand Total and submit again.');
          setLoading(false);
          return;
        }
      }

      // If user placed order with a new address and requested save, persist it to user addresses in DB
      if (selectedAddressId === 'new' && saveToProfile) {
        const newAddressObj = {
          _id: 'addr_' + Date.now(),
          tag: addressTag || 'Home',
          fullName: name.trim(),
          phone: phone.trim(),
          street: street.trim(),
          city: city.trim(),
          state: state,
          pincode: pincode.trim(),
          country: 'India',
          isDefault: savedAddresses.length === 0
        };
        const updatedList = [...savedAddresses, newAddressObj];
        updateUserProfile({ addresses: updatedList }).catch(() => {});
      }

      const resolvedMethod = totalAmount === 0 && walletDeduction > 0 ? 'Wallet' : paymentMethod;
      const orderPayload = {
        customerDetails: {
          name: name.trim(),
          email: user.email || '',
          phone: phone.trim(),
          address: {
            street: street.trim(),
            city: city.trim(),
            state: state,
            pincode: pincode.trim()
          }
        },
        items: checkoutItems.map(item => {
          const itemPrice = Number(item.price) || 0;
          const origPrice = Number(item.originalPrice) || (item.discountPercent ? Math.round(itemPrice / (1 - item.discountPercent / 100)) : itemPrice);
          const discPct = Number(item.discountPercent) || (origPrice > itemPrice ? Math.round(((origPrice - itemPrice) / origPrice) * 100) : 0);
          return {
            productId: item._id || item.id,
            sku: item.sku || '',
            name: item.name,
            price: itemPrice,
            originalPrice: origPrice,
            discountPercent: discPct,
            quantity: item.quantity,
            unit: item.unit || '1 Unit',
            image: item.images?.[0] || item.image || '/logo.png',
            category: item.category || ''
          };
        }),
        subtotal: checkoutSubtotal,
        discountAmount,
        comboDiscountAmount,
        appliedComboOffers: activeCombos || [],
        walletAmountApplied: walletDeduction,
        couponCode: activeCoupon ? activeCoupon.code : '',
        deliveryCharge,
        totalAmount,
        paymentMethod: resolvedMethod,
        gstDetails: showGstForm && checkoutGstin.trim() ? {
          gstin: checkoutGstin.trim().toUpperCase(),
          businessName: checkoutBusinessName.trim(),
          billingAddress: street.trim()
        } : null,
      };

      // Online Razorpay Standard Checkout Flow
      if (resolvedMethod === 'Online' && totalAmountPaise > 0) {
        const amountInPaise = totalAmountPaise;
        if (amountInPaise < 100) {
          setError('Minimum payable amount for online Razorpay checkout is ₹1 (100 paise).');
          setPaymentStage('');
          setLoading(false);
          return;
        }

        setPaymentStage('creating');
        const rzpOrderRes = await api.createRazorpayOrder({
          amount: amountInPaise,
          currency: 'INR',
          receipt: `agri_rcpt_${Date.now()}`,
          notes: {
            customer_name: name.trim(),
            customer_email: user.email || '',
            city: city.trim(),
            pincode: cleanPincode(pincode),
            items_count: String(checkoutItems.length),
            coupon_code: activeCoupon ? activeCoupon.code : 'NONE',
            storefront: 'Agrivedam'
          }
        });

        if (!rzpOrderRes?.success || !rzpOrderRes?.order_id) {
          setError(rzpOrderRes?.message || 'Unable to initiate Razorpay payment order.');
          setPaymentStage('');
          setLoading(false);
          return;
        }

        const scriptReady = await loadRazorpayScript();
        if (!scriptReady || !window.Razorpay) {
          setError('Razorpay Checkout SDK could not load. Please check your internet connection and retry.');
          setPaymentStage('');
          setLoading(false);
          return;
        }

        const razorpayKeyId = rzpOrderRes.keyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
        if (!razorpayKeyId) {
          setError('Razorpay key is missing. Please contact support.');
          setPaymentStage('');
          setLoading(false);
          return;
        }

        const sanitizedContact = phone.replace(/\D/g, '').slice(-10) || phone.trim();
        const originUrl = typeof window !== 'undefined' ? window.location.origin : '';

        const options = {
          key: razorpayKeyId,
          amount: rzpOrderRes.amount,
          currency: rzpOrderRes.currency || 'INR',
          name: 'Agrivedam Foods',
          description: `${checkoutItems.length} ${checkoutItems.length === 1 ? 'Pure Vedic Item' : 'Pure Vedic Items'} • Secure Checkout`,
          image: originUrl ? `${originUrl}/logo.png` : '/logo.png',
          order_id: rzpOrderRes.order_id,
          prefill: {
            name: name.trim(),
            email: user.email || '',
            contact: sanitizedContact
          },
          notes: {
            city: city.trim(),
            state: state,
            pincode: pincode.trim()
          },
          theme: {
            color: '#01422e',
            backdrop_color: 'rgba(1, 45, 32, 0.58)'
          },
          retry: {
            enabled: true,
            max_count: 3
          },
          remember_customer: true,
          modal: {
            confirm_close: true,
            escape: true,
            animation: true,
            ondismiss: () => {
              setPaymentStage('');
              setLoading(false);
              setError('Payment window was closed before completion. Click Pay Online to retry.');
            }
          },
          handler: async (response) => {
            try {
              setPaymentStage('verifying');
              const verifyRes = await api.verifyRazorpayPayment({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature
              });

              if (!verifyRes?.success || !verifyRes?.verified) {
                setError(verifyRes?.message || 'Payment verification failed! Order was not confirmed.');
                setPaymentStage('');
                setLoading(false);
                return;
              }

              setPaymentStage('saving');
              const finalRes = await api.createOrder({
                ...orderPayload,
                paymentStatus: 'Completed',
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature
              });

              if (finalRes?.success && finalRes?.order) {
                setOrderSuccess(finalRes.order);
                if (isBuyNowMode) {
                  if (typeof window !== 'undefined') sessionStorage.removeItem('agrivedam_instant_buy');
                  setBuyNowItem(null);
                } else {
                  clearCart();
                  if (removeCoupon) removeCoupon();
                }
              } else {
                setError(finalRes?.message || 'Payment succeeded, but saving order failed. Please contact support with Payment ID: ' + response.razorpay_payment_id);
              }
            } catch (verifyErr) {
              setError('Error verifying Razorpay payment signature. Please contact support.');
            } finally {
              setPaymentStage('');
              setLoading(false);
            }
          }
        };

        const rzp = new window.Razorpay(options);
        rzp.on('payment.failed', (failureResp) => {
          setPaymentStage('');
          setLoading(false);
          setError(failureResp?.error?.description || failureResp?.error?.reason || 'Razorpay payment failed. Please try again.');
        });
        setPaymentStage('checkout');
        rzp.open();
        return;
      }

      // COD or 100% Wallet Order Flow
      const res = await api.createOrder({
        ...orderPayload,
        paymentStatus: resolvedMethod === 'Wallet' ? 'Completed' : 'Pending'
      });
      if (res.success && res.order) {
        setOrderSuccess(res.order);
        if (isBuyNowMode) {
          if (typeof window !== 'undefined') sessionStorage.removeItem('agrivedam_instant_buy');
          setBuyNowItem(null);
        } else {
          clearCart();
          if (removeCoupon) removeCoupon();
        }
      } else {
        setError(res.message || 'Failed to place order. Please try again.');
      }
      setLoading(false);
    } catch (err) {
      setError('Connection error. Please try again.');
      setLoading(false);
    }
  };

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-[#fcfbf9] dark:bg-[#0b130f]">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 sm:py-12">
        {orderSuccess ? (
          /* Order Confirmation Screen */
          <div className="max-w-xl mx-auto bg-white rounded-3xl border border-agri-cream-dark p-6 sm:p-10 text-center shadow-lg animate-fade-in">
            <div className="w-16 h-16 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mb-4">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <span className="text-xs font-bold text-emerald-800 uppercase tracking-widest bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
              Order Confirmed & Sealed
            </span>

            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#01422e] dark:!text-white mt-3 mb-1">
              Thank You, {name}!
            </h2>
            <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mb-4">
              Your Agrivedam consignment has been booked and dispatched to our packaging hub.
            </p>

            <div className="bg-[#f5efe6] border border-[#dfcbba] rounded-2xl p-4 text-left space-y-2 mb-6 text-xs">
              <div className="flex justify-between">
                <span className="text-gray-500">Order ID:</span>
                <span className="font-bold text-[#01422e] font-mono">{orderSuccess.orderNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Tracking Number:</span>
                <span className="font-bold text-agri-gold-dark font-mono">{orderSuccess.trackingNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Delivery Address:</span>
                <span className="font-medium text-gray-800 text-right max-w-xs">{street}, {city}, {state} - {pincode}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Total Amount:</span>
                <span className="font-bold text-gray-900">₹{orderSuccess.totalAmount} ({orderSuccess.paymentMethod})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Payment Status:</span>
                <span className={`font-bold ${orderSuccess.paymentStatus === 'Completed' ? 'text-emerald-700' : 'text-amber-700'}`}>
                  {orderSuccess.paymentStatus === 'Completed' ? 'Paid & Verified' : 'Pay on Delivery (Pending)'}
                </span>
              </div>
              {orderSuccess.razorpayPaymentId && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Transaction ID:</span>
                  <span className="font-bold text-[#01422e] font-mono">{orderSuccess.razorpayPaymentId}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-gray-500">Estimated Delivery:</span>
                <span className="font-semibold text-emerald-700">{orderSuccess.estimatedDelivery || 'Within 3 - 5 Days'}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 justify-center">
              <Link
                href={`/track?orderNumber=${orderSuccess.orderNumber}`}
                className="w-full sm:w-auto px-6 py-2.5 bg-[#01422e] hover:bg-[#025a3f] text-agri-gold text-xs font-bold rounded-full shadow transition flex items-center justify-center gap-2"
              >
                <span>Track Live Order Status</span>
                <ArrowRight className="w-4 h-4 text-agri-gold" />
              </Link>
              <Link
                href="/"
                className="w-full sm:w-auto px-5 py-2.5 bg-agri-cream/60 text-[#01422e] text-xs font-bold rounded-full border border-[#dfcbba] hover:bg-[#ece3d4] transition text-center"
              >
                Return to Store
              </Link>
            </div>
          </div>
        ) : (
          /* Checkout Form */
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#01422e] dark:!text-white mb-1">
              Secure Checkout
            </h1>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-8">
              Purity guaranteed packaging directly dispatched to your chosen doorstep address.
            </p>

            {error && (
              <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                {error}
              </div>
            )}

            <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8">
              
              {/* Shipping Address Section */}
              <div className="lg:col-span-7 min-w-0 space-y-5 sm:space-y-6">
                <div className="bg-white p-4 sm:p-6 rounded-3xl border border-[#dfcbba] shadow-xs space-y-5 overflow-hidden">
                  <div className="flex items-center justify-between border-b border-gray-100 dark:border-emerald-950/60 pb-3">
                    <h3 className="font-serif font-bold text-base text-[#01422e] dark:!text-white flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-agri-gold-dark" />
                      <span>Select Delivery Address</span>
                    </h3>
                  </div>

                  {/* 1. Multiple Saved Addresses Options */}
                  {savedAddresses.length > 0 && (
                    <div className="space-y-3">
                      <p className="text-xs font-semibold text-gray-700">
                        Choose from your saved addresses:
                      </p>

                      <div className="grid grid-cols-1 gap-3">
                        {savedAddresses.map((addr) => {
                          const addrId = addr._id || addr.id;
                          const isSelected = selectedAddressId === addrId;
                          const isEditing = editingAddressId === addrId;

                          return (
                            <div
                              key={addrId}
                              className={`p-3.5 sm:p-4 rounded-2xl border transition overflow-hidden ${
                                isSelected
                                  ? 'border-[#01422e] dark:border-emerald-500 bg-[#f5efe6]/40 dark:bg-[#18261f] ring-1 ring-[#01422e] dark:ring-emerald-500'
                                  : 'border-gray-200 dark:border-emerald-950/80 hover:border-gray-300 dark:hover:border-emerald-800 bg-white dark:bg-[#0c1410]'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2 sm:gap-3">
                                <label className="flex items-start gap-2.5 sm:gap-3 cursor-pointer flex-1 min-w-0">
                                  <input
                                    type="radio"
                                    name="selectedAddress"
                                    checked={isSelected && !isEditing}
                                    onChange={() => handleSelectAddress(addr)}
                                    className="mt-1 flex-shrink-0 text-[#01422e] dark:text-emerald-500 focus:ring-[#01422e]"
                                  />
                                  <div className="text-xs text-gray-700 dark:text-gray-300 space-y-0.5 min-w-0 flex-1">
                                    <div className="flex items-center flex-wrap gap-1.5 sm:gap-2">
                                      <span className="font-bold text-gray-900 dark:text-white text-sm break-words">
                                        {addr.fullName || user?.name || 'Customer'}
                                      </span>
                                      <span className="text-[10px] font-bold px-2 py-0.5 bg-gray-100 dark:bg-[#18261f] rounded-md text-gray-600 dark:text-gray-300 border border-transparent dark:border-emerald-950">
                                        {addr.tag || 'Home'}
                                      </span>
                                      {addr.isDefault && (
                                        <span className="text-[9px] font-bold px-2 py-0.5 bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 rounded-md border border-transparent dark:border-emerald-800">
                                          Default
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-gray-600 dark:text-gray-300 pt-0.5 break-words">{addr.street}</p>
                                    <p className="text-gray-600 dark:text-gray-300 break-words">
                                      {addr.city}, <strong className="text-gray-800 dark:text-white">{addr.state}</strong> - {addr.pincode}
                                    </p>
                                    {!isValidJaipurPincode(addr.pincode) && (
                                      <p className="text-[11px] font-bold text-red-600 pt-0.5">
                                        {JAIPUR_ONLY_MESSAGE}
                                      </p>
                                    )}
                                    <p className="text-gray-500 dark:text-gray-400 text-[11px] pt-0.5 flex items-center gap-1">
                                      <Phone className="w-3 h-3 text-gray-400 flex-shrink-0" />
                                      <span className="truncate">{addr.phone || user?.phone || 'No phone'}</span>
                                    </p>
                                  </div>
                                </label>

                                <button
                                  type="button"
                                  onClick={() => handleStartEdit(addr)}
                                  aria-label="Edit address"
                                  title="Edit address"
                                  className="p-1.5 rounded-lg text-[#01422e] hover:bg-[#f5efe6] dark:text-emerald-300 dark:hover:bg-[#18261f] transition cursor-pointer shrink-0"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              {/* Inline Edit Form for this specific address */}
                              {isEditing && (
                                <div className="mt-4 pt-4 border-t border-[#dfcbba] space-y-3 bg-white p-3.5 rounded-xl">
                                  <p className="text-xs font-bold text-[#01422e]">Edit This Address</p>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                      <label className="block text-[11px] font-semibold text-gray-600 mb-1">Full Name</label>
                                      <input
                                        type="text"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        className="w-full px-3 py-1.5 text-xs rounded-xl border border-gray-300"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[11px] font-semibold text-gray-600 mb-1">Contact Phone</label>
                                      <input
                                        type="tel"
                                        value={phone}
                                        onChange={(e) => setPhone(e.target.value)}
                                        className="w-full px-3 py-1.5 text-xs rounded-xl border border-gray-300"
                                      />
                                    </div>
                                  </div>

                                  <div>
                                    <label className="block text-[11px] font-semibold text-gray-600 mb-1">Street Address</label>
                                    <input
                                      type="text"
                                      value={street}
                                      onChange={(e) => setStreet(e.target.value)}
                                      className="w-full px-3 py-1.5 text-xs rounded-xl border border-gray-300"
                                    />
                                  </div>

                                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    <div>
                                      <label className="block text-[11px] font-semibold text-gray-600 mb-1">City</label>
                                      <input
                                        type="text"
                                        value={city}
                                        onChange={(e) => setCity(e.target.value)}
                                        className="w-full px-3 py-1.5 text-xs rounded-xl border border-gray-300"
                                      />
                                    </div>

                                    {/* Indian State Dropdown */}
                                    <div>
                                      <label className="block text-[11px] font-semibold text-gray-600 mb-1">State</label>
                                      <select
                                        value={state}
                                        onChange={(e) => setState(e.target.value)}
                                        className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-gray-300 bg-white"
                                      >
                                        {INDIAN_STATES.map((st) => (
                                          <option key={st} value={st}>{st}</option>
                                        ))}
                                      </select>
                                    </div>

                                    <div>
                                      <label className="block text-[11px] font-semibold text-gray-600 mb-1">Pincode</label>
                                      <input
                                        type="text"
                                        maxLength={6}
                                        value={pincode}
                                        onChange={(e) => {
                                          setPincode(e.target.value.replace(/\D/g, ''));
                                          setError('');
                                        }}
                                        className="w-full px-3 py-1.5 text-xs rounded-xl border border-gray-300 font-mono"
                                      />
                                      {cleanPincode(pincode).length === 6 && !isValidJaipurPincode(pincode) && (
                                        <p className="text-[11px] font-bold text-red-600 mt-1">{JAIPUR_ONLY_MESSAGE}</p>
                                      )}
                                    </div>
                                  </div>

                                  <div className="flex justify-end gap-2 pt-2">
                                    <button
                                      type="button"
                                      onClick={() => setEditingAddressId(null)}
                                      className="cancel-address-btn px-3.5 py-1.5 bg-gray-200 hover:bg-gray-300 text-gray-800 dark:bg-gray-200 dark:hover:bg-gray-300 dark:!text-black text-xs font-bold rounded-lg transition cursor-pointer"
                                    >
                                      Cancel
                                    </button>
                                    <button
                                      type="button"
                                      onClick={handleSaveEditedAddress}
                                      className="px-4 py-1.5 bg-[#01422e] text-agri-gold text-xs font-bold rounded-lg transition cursor-pointer"
                                    >
                                      Save & Use
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Option to Add / Deliver to New Custom Address */}
                      <label
                        className={`flex items-center gap-3 p-3.5 rounded-2xl border cursor-pointer transition ${
                          selectedAddressId === 'new'
                            ? 'border-[#01422e] dark:border-emerald-500 bg-[#f5efe6]/40 dark:bg-[#18261f] ring-1 ring-[#01422e] dark:ring-emerald-500'
                            : 'border-dashed border-gray-300 dark:border-emerald-950/80 hover:border-gray-400 dark:hover:border-emerald-800 bg-white dark:bg-[#0c1410]'
                        }`}
                      >
                        <input
                          type="radio"
                          name="selectedAddress"
                          checked={selectedAddressId === 'new'}
                          onChange={handleSelectNewAddress}
                          className="text-[#01422e] dark:text-emerald-500 focus:ring-[#01422e]"
                        />
                        <span className="text-xs font-bold text-[#01422e] dark:text-emerald-300 flex items-center gap-1.5">
                          <Plus className="w-4 h-4" />
                          <span>Deliver to a New / Custom Address</span>
                        </span>
                      </label>
                    </div>
                  )}

                  {/* 2. New Custom Address Form (Shown if selectedAddressId === 'new' or no addresses saved) */}
                  {(selectedAddressId === 'new' || savedAddresses.length === 0) && (
                    <div className="space-y-4 pt-2">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <p className="text-xs font-bold text-gray-800 leading-snug">
                          Enter New Destination Address Details:
                        </p>
                        <div className="flex items-center flex-wrap gap-1.5">
                          {['Home', 'Work', 'Other'].map(tagItem => (
                            <button
                              key={tagItem}
                              type="button"
                              onClick={() => setAddressTag(tagItem)}
                              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border cursor-pointer transition ${
                                addressTag === tagItem
                                  ? 'bg-[#01422e] text-agri-gold border-[#01422e]'
                                  : 'bg-gray-50 text-gray-600 border-gray-200'
                              }`}
                            >
                              {tagItem}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-gray-700 mb-1">Full Name *</label>
                          <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="e.g. Ramesh Kumar"
                            className="w-full px-3 py-2 text-xs rounded-xl border border-gray-300 focus:outline-none focus:ring-1 focus:ring-[#01422e]"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-gray-700 mb-1">Contact Phone *</label>
                          <input
                            type="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="e.g. 9610058300"
                            className="w-full px-3 py-2 text-xs rounded-xl border border-gray-300 focus:outline-none focus:ring-1 focus:ring-[#01422e]"
                            required
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">House / Street / Flat / Colony *</label>
                        <input
                          type="text"
                          value={street}
                          onChange={(e) => setStreet(e.target.value)}
                          placeholder="e.g. Flat 301, Krishna Enclave, Gandhi Path"
                          className="w-full px-3 py-2 text-xs rounded-xl border border-gray-300 focus:outline-none focus:ring-1 focus:ring-[#01422e]"
                          required
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-gray-700 mb-1">City *</label>
                          <input
                            type="text"
                            value={city}
                            onChange={(e) => setCity(e.target.value)}
                            placeholder="e.g. Jaipur"
                            className="w-full px-3 py-2 text-xs rounded-xl border border-gray-300 focus:outline-none focus:ring-1 focus:ring-[#01422e]"
                            required
                          />
                        </div>

                        {/* Indian State Dropdown */}
                        <div>
                          <label className="block text-xs font-semibold text-gray-700 mb-1">State *</label>
                          <select
                            value={state}
                            onChange={(e) => setState(e.target.value)}
                            className="w-full px-3 py-2 text-xs rounded-xl border border-gray-300 bg-white text-gray-800 font-medium focus:outline-none focus:ring-1 focus:ring-[#01422e]"
                            required
                          >
                            {INDIAN_STATES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-gray-700 mb-1">Pincode *</label>
                          <input
                            type="text"
                            maxLength={6}
                            value={pincode}
                            onChange={(e) => {
                              setPincode(e.target.value.replace(/\D/g, ''));
                              setError('');
                              setAddressSaveError('');
                            }}
                            placeholder="302001"
                            className="w-full px-3 py-2 text-xs rounded-xl border border-gray-300 font-mono focus:outline-none focus:ring-1 focus:ring-[#01422e]"
                            required
                          />
                          {cleanPincode(pincode).length === 6 && !isValidJaipurPincode(pincode) && (
                            <p className="text-[11px] font-bold text-red-600 mt-1">
                              {JAIPUR_ONLY_MESSAGE}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            id="saveProfileCheck"
                            checked={saveToProfile}
                            onChange={(e) => setSaveToProfile(e.target.checked)}
                            className="w-4 h-4 rounded text-[#01422e] dark:text-emerald-500 focus:ring-[#01422e]"
                          />
                          <label htmlFor="saveProfileCheck" className="text-xs text-gray-700 dark:text-gray-300 font-semibold cursor-pointer">
                            Save this delivery address to my Agrivedam profile for future orders
                          </label>
                        </div>

                        <button
                          type="button"
                          onClick={handleSaveNewAddress}
                          disabled={savingAddress}
                          className="px-5 py-2.5 bg-[#01422e] hover:bg-[#025a3f] text-agri-gold font-bold text-xs rounded-xl shadow-xs transition cursor-pointer self-start sm:self-auto flex items-center gap-1.5 active:scale-98 disabled:opacity-50"
                        >
                          <Bookmark className="w-3.5 h-3.5 text-agri-gold" />
                          <span>{savingAddress ? 'Saving Address...' : 'Save Address'}</span>
                        </button>
                      </div>

                      {addressSaveSuccess && (
                        <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                          <span>{addressSaveSuccess}</span>
                        </div>
                      )}

                      {addressSaveError && (
                        <div className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs font-semibold">
                          {addressSaveError}
                        </div>
                      )}
                    </div>
                  )}

                  {/* OPTIONAL GST DETAILS FOR B2B TAX INVOICE */}
                  <div className="mt-4 pt-4 border-t border-gray-100">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={showGstForm}
                        onChange={(e) => setShowGstForm(e.target.checked)}
                        className="w-4 h-4 rounded text-[#01422e] focus:ring-[#01422e]"
                      />
                      <span className="text-xs font-bold text-gray-800">
                        Add GST Details for Business Tax Invoice (Optional)
                      </span>
                    </label>

                    {showGstForm && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 p-3.5 bg-[#f8f5f0] rounded-2xl border border-gray-200">
                        <div>
                          <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                            GSTIN (15 characters)
                          </label>
                          <input
                            type="text"
                            maxLength={15}
                            value={checkoutGstin}
                            onChange={(e) => setCheckoutGstin(e.target.value.toUpperCase())}
                            placeholder="08AAAAA0000A1Z5"
                            className="w-full px-3 py-2 text-xs font-mono uppercase rounded-xl border border-gray-300 bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                            Business / Company Name
                          </label>
                          <input
                            type="text"
                            value={checkoutBusinessName}
                            onChange={(e) => setCheckoutBusinessName(e.target.value)}
                            placeholder="Company Name"
                            className="w-full px-3 py-2 text-xs rounded-xl border border-gray-300 bg-white"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Payment Selection */}
                <div className="bg-white p-4 sm:p-6 rounded-3xl border border-[#dfcbba] shadow-xs space-y-4 overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 dark:border-emerald-950/60 pb-3">
                    <h3 className="font-serif font-bold text-base text-[#01422e] dark:!text-white flex items-center gap-2">
                      <Banknote className="w-4 h-4 text-agri-gold-dark" />
                      <span>Choose Payment Option</span>
                    </h3>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-full border border-emerald-200 dark:border-emerald-800">
                      <ShieldCheck className="w-3 h-3" />
                      <span>256-Bit SSL Encrypted</span>
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label
                      className={`flex items-start gap-3 p-4 rounded-2xl border cursor-pointer transition ${
                        paymentMethod === 'Online'
                          ? 'border-[#01422e] dark:border-emerald-500 bg-[#f5efe6]/60 dark:bg-[#18261f] ring-1 ring-[#01422e] dark:ring-emerald-500 shadow-xs'
                          : 'border-gray-200 dark:border-emerald-950/80 hover:border-gray-300 dark:hover:border-emerald-800 bg-white dark:bg-[#0c1410]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="payment"
                        value="Online"
                        checked={paymentMethod === 'Online'}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                        className="mt-1 text-[#01422e] dark:text-emerald-500 focus:ring-[#01422e]"
                      />
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-gray-900 dark:text-white">
                          <CreditCard className="w-4 h-4 text-[#01422e] dark:text-emerald-400 flex-shrink-0" />
                          <span>Online Payment</span>
                          <span className="text-[9px] uppercase tracking-wider font-extrabold px-2 py-0.5 rounded-full bg-agri-gold/30 text-[#01422e] dark:text-amber-300">
                            Recommended
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-snug">
                          UPI, Debit/Credit Cards, NetBanking &amp; Wallets via Razorpay.
                        </p>
                        <div className="flex flex-wrap items-center gap-1 pt-0.5">
                          {['UPI / QR', 'Visa / Master / RuPay', 'NetBanking', 'Wallets'].map((badge) => (
                            <span
                              key={badge}
                              className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-white dark:bg-[#0c1410] border border-[#dfcbba] dark:border-emerald-900 text-[#01422e] dark:text-emerald-300"
                            >
                              {badge}
                            </span>
                          ))}
                        </div>
                      </div>
                    </label>

                    <label
                      className={`flex items-start gap-3 p-4 rounded-2xl border cursor-pointer transition ${
                        paymentMethod === 'COD'
                          ? 'border-[#01422e] dark:border-emerald-500 bg-[#f5efe6]/60 dark:bg-[#18261f] ring-1 ring-[#01422e] dark:ring-emerald-500 shadow-xs'
                          : 'border-gray-200 dark:border-emerald-950/80 hover:border-gray-300 dark:hover:border-emerald-800 bg-white dark:bg-[#0c1410]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="payment"
                        value="COD"
                        checked={paymentMethod === 'COD'}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                        className="mt-1 text-[#01422e] dark:text-emerald-500 focus:ring-[#01422e]"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-gray-900 dark:text-white">
                          <Banknote className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                          <span>Cash on Delivery (COD)</span>
                        </div>
                        <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-snug">
                          Pay by cash or doorstep UPI scan when your order arrives.
                        </p>
                      </div>
                    </label>
                  </div>
                </div>
              </div>

              {/* Order Summary Sidebar (5 cols) */}
              <div className="lg:col-span-5 min-w-0 space-y-5 sm:space-y-6">
                <div className="bg-[#f5efe6] p-4 sm:p-6 rounded-3xl border border-[#dfcbba] shadow-xs space-y-4 overflow-hidden">
                  <h3 className="font-serif font-bold text-base text-[#01422e] dark:!text-white border-b border-[#dfcbba] dark:border-emerald-950/60 pb-3">
                    Order Summary ({checkoutItems.length} {checkoutItems.length === 1 ? 'item' : 'items'})
                  </h3>

                  {/* Items Mini List */}
                  <div className="max-h-60 overflow-y-auto space-y-2 pr-1 divide-y divide-[#dfcbba]/40">
                    {checkoutItems.map((item) => (
                      <div key={item.cartItemId || item._id || item.id} className="pt-2 first:pt-0 flex items-center justify-between text-xs">
                        <div className="min-w-0 pr-2">
                          <p className="font-bold text-gray-800 truncate">{item.name}</p>
                          <p className="text-[10px] text-gray-500">Qty: {item.quantity} × ₹{formatRupee(item.price)} {item.unit || item.weight ? `(${item.unit || item.weight})` : ''}</p>
                        </div>
                        <span className="font-bold text-[#01422e] shrink-0">
                          ₹{formatRupee(fromPaise(toPaise(item.price) * (Number(item.quantity) || 1)))}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* AGRIVEDAM WALLET BALANCE TOGGLE */}
                  {userWalletBalance > 0 && (
                    <div className="p-3.5 bg-amber-50/80 dark:bg-[#0c1410] rounded-2xl border border-amber-200 dark:border-emerald-950">
                      <label className="flex items-center justify-between cursor-pointer">
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={applyWallet}
                            onChange={(e) => setApplyWallet(e.target.checked)}
                            className="w-4 h-4 text-[#01422e] dark:text-emerald-500 rounded"
                          />
                          <div>
                            <span className="text-xs font-bold text-[#01422e] dark:text-emerald-300 block">
                              Apply Agrivedam Wallet Credit
                            </span>
                            <span className="text-[11px] text-gray-500 dark:text-gray-400">
                              Available: ₹{userWalletBalance}
                            </span>
                          </div>
                        </div>
                        {applyWallet && (
                          <span className="font-extrabold text-xs text-emerald-700 dark:text-emerald-400">
                            -₹{walletDeduction}
                          </span>
                        )}
                      </label>
                    </div>
                  )}

                  {/* Coupon Code Input / Applied Display */}
                  <div className="p-3 bg-white dark:bg-[#0c1410] rounded-2xl border border-[#dfcbba] dark:border-emerald-950 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#01422e] dark:text-emerald-300">
                      <Tag className="w-3.5 h-3.5 text-agri-gold-dark" />
                      <span>Discount Coupon</span>
                    </div>
                    {activeCoupon ? (
                      <div className="flex items-center justify-between bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-xl px-3 py-2 text-xs text-emerald-800 dark:text-emerald-300">
                        <div>
                          <span className="font-bold block tracking-wider uppercase">{activeCoupon.code}</span>
                          <span className="text-[11px] text-emerald-600 dark:text-emerald-400">
                            -₹{formatRupee(discountAmount)} Savings Applied
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={handleRemoveCheckoutCoupon}
                          className="text-red-500 hover:text-red-700 p-1 cursor-pointer"
                          title="Remove coupon"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 w-full">
                        <input
                          type="text"
                          value={checkoutCouponCode}
                          onChange={(e) => {
                            setCheckoutCouponCode(e.target.value.toUpperCase());
                            setCheckoutCouponError('');
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleApplyCheckoutCoupon(e);
                            }
                          }}
                          placeholder="Enter coupon code"
                          className="min-w-0 flex-1 w-full text-xs px-3 py-2 bg-[#fcfbf9] dark:bg-[#121c17] border border-[#dfcbba] dark:border-emerald-900 rounded-xl uppercase font-semibold focus:outline-none focus:ring-1 focus:ring-agri-gold"
                        />
                        <button
                          type="button"
                          onClick={handleApplyCheckoutCoupon}
                          disabled={checkoutCouponLoading || !checkoutCouponCode.trim()}
                          className="shrink-0 px-3.5 py-2 bg-yellow-400 hover:bg-yellow-500 text-black text-xs font-bold rounded-xl disabled:opacity-50 transition cursor-pointer shadow-2xs"
                        >
                          {checkoutCouponLoading ? '...' : 'Apply'}
                        </button>
                      </div>
                    )}
                    {checkoutCouponError && (
                      <p className="text-[11px] text-red-600 font-medium">{checkoutCouponError}</p>
                    )}
                  </div>

                  {/* Price Breakdown */}
                  <div className="border-t border-[#dfcbba] dark:border-emerald-950/60 pt-3 space-y-2 text-xs">
                    <div className="flex justify-between text-gray-600 dark:text-gray-300">
                      <span>Subtotal:</span>
                      <span className="font-semibold text-gray-900 dark:text-white">₹{formatRupee(checkoutSubtotal)}</span>
                    </div>

                    {activeCoupon && (
                      <div className="flex justify-between text-purple-700 dark:text-purple-400 font-semibold">
                        <span>Coupon ({activeCoupon.code}):</span>
                        <span>-₹{formatRupee(discountAmount)}</span>
                      </div>
                    )}

                    {comboDiscountAmount > 0 && (
                      <div className="flex justify-between text-emerald-700 dark:text-emerald-400 font-semibold">
                        <span>Vedic Combo ({activeCombos?.[0]?.title || 'Bundle Offer'}):</span>
                        <span>-₹{formatRupee(comboDiscountAmount)}</span>
                      </div>
                    )}

                    {applyWallet && walletDeduction > 0 && (
                      <div className="flex justify-between text-amber-700 dark:text-amber-400 font-semibold">
                        <span>Agrivedam Wallet Applied:</span>
                        <span>-₹{formatRupee(walletDeduction)}</span>
                      </div>
                    )}

                    <div className="flex justify-between text-gray-600 dark:text-gray-300">
                      <span>Express Delivery:</span>
                      <span className="font-semibold text-gray-900 dark:text-white">
                        {deliveryCharge === 0 ? (
                          <strong className="text-emerald-700 dark:text-emerald-400 uppercase">FREE</strong>
                        ) : (
                          `₹${formatRupee(deliveryCharge)}`
                        )}
                      </span>
                    </div>

                    <div className="border-t border-[#dfcbba] dark:border-emerald-950/60 pt-2 flex justify-between text-sm font-black text-[#01422e] dark:text-white">
                      <span>Grand Total:</span>
                      <span className="text-base text-[#01422e] dark:text-emerald-300">₹{formatRupee(totalAmount)}</span>
                    </div>
                  </div>

                  {/* Inline Error Banner near Submit Button */}
                  {(error || (cleanPincode(pincode).length === 6 && !isValidJaipurPincode(pincode))) && (
                    <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                      {error || JAIPUR_ONLY_MESSAGE}
                    </div>
                  )}

                  {/* Place Order Button */}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3.5 bg-[#01422e] hover:bg-[#025a3f] text-agri-gold font-bold text-xs uppercase tracking-wider rounded-xl shadow-md transition disabled:opacity-50 cursor-pointer"
                  >
                    {loading
                      ? (paymentMethod === 'Online' && totalAmount > 0
                        ? (paymentStage === 'verifying'
                          ? 'Verifying Payment Signature...'
                          : paymentStage === 'saving'
                            ? 'Confirming Your Order...'
                            : paymentStage === 'checkout'
                              ? 'Complete Payment in Razorpay Window...'
                              : 'Securing Razorpay Session...')
                        : 'Confirming Dispatch Order...')
                      : (paymentMethod === 'Online' && totalAmount > 0 ? `Pay Online & Place Order (₹${formatRupee(totalAmount)})` : `Place Consignment Order (₹${formatRupee(totalAmount)})`)}
                  </button>

                  <div className="flex items-center justify-center gap-2 text-[10px] text-gray-500 text-center pt-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Safe & Pure 100% Quality Guaranteed Delivery</span>
                  </div>
                </div>
              </div>
            </form>
          </div>
        )}
        </div>
      </main>

      <Footer />
    </>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex items-center justify-center p-6 text-xs font-bold text-[#01422e]">
          Loading Checkout...
        </div>
      }
    >
      <CheckoutContent />
    </Suspense>
  );
}
