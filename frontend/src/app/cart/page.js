"use client";

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import FireworksCelebration from '../../components/FireworksCelebration';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { toPaise, fromPaise, formatRupee, computeShippingCharge } from '../../lib/pricing';
import {
  Trash2,
  ArrowRight,
  ShieldCheck,
  Truck,
  ShoppingBag,
  Sparkles,
  ChevronLeft,
  CheckCircle2,
  Lock,
  Tag,
  X
} from 'lucide-react';

export default function CartPage() {
  const {
    cart,
    removeFromCart,
    updateQuantity,
    cartCount,
    cartSubtotal,
    clearCart,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
    comboDiscount,
    appliedCombos
  } = useCart();
  const router = useRouter();
  const { user, setAuthModalOpen, setAuthModalMessage } = useAuth();

  // Dynamic delivery settings loaded from Admin panel
  const [deliverySettings, setDeliverySettings] = useState({
    freeDeliveryThreshold: 999,
    standardDeliveryCharge: 70
  });
  const [productShippingMap, setProductShippingMap] = useState({});

  const [couponCode, setCouponCode] = useState('');
  const [couponError, setCouponError] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);

  useEffect(() => {
    if (!couponError) return;
    const t = setTimeout(() => setCouponError(''), 5000);
    return () => clearTimeout(t);
  }, [couponError]);

  useEffect(() => {
    api.getDeliverySettings().then((res) => {
      if (res && res.success && res.settings) {
        setDeliverySettings(res.settings);
      }
    }).catch((err) => console.error('Failed to load delivery settings:', err));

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
    }).catch((err) => console.error('Failed to load product shipping metadata:', err));
  }, []);

  const deliveryThreshold = deliverySettings.freeDeliveryThreshold !== undefined && deliverySettings.freeDeliveryThreshold !== null
    ? Number(deliverySettings.freeDeliveryThreshold)
    : 999;
  const standardCharge = deliverySettings.standardDeliveryCharge !== undefined && deliverySettings.standardDeliveryCharge !== null
    ? Number(deliverySettings.standardDeliveryCharge)
    : 70;
  const subtotalPaise = toPaise(cartSubtotal);
  const shippingSummary = computeShippingCharge({
    items: cart,
    subtotal: cartSubtotal,
    freeDeliveryThreshold: deliveryThreshold,
    standardDeliveryCharge: standardCharge,
    productMap: productShippingMap
  });
  const deliveryCharge = shippingSummary.deliveryCharge;
  const isFreeDelivery = shippingSummary.isFreeDelivery || cartSubtotal === 0;
  const discountPaise = appliedCoupon ? Math.min(subtotalPaise, toPaise(appliedCoupon.appliedDiscount)) : 0;
  const comboDiscountPaise = Math.min(Math.max(0, subtotalPaise - discountPaise), toPaise(comboDiscount || 0));
  const discountAmount = fromPaise(discountPaise);
  const comboDiscountAmount = fromPaise(comboDiscountPaise);
  const discountedSubtotal = fromPaise(Math.max(0, subtotalPaise - discountPaise - comboDiscountPaise));
  const finalTotal = fromPaise(Math.max(0, subtotalPaise - discountPaise - comboDiscountPaise) + shippingSummary.deliveryPaise);
  const amountNeededForFreeDelivery = Math.max(0, deliveryThreshold - cartSubtotal);

  const totalDirectSavings = fromPaise(
    cart.reduce((accPaise, item) => {
      const origP = toPaise(item.originalPrice) || toPaise(item.price);
      const curP = toPaise(item.price);
      const qty = Math.max(1, Number(item.quantity) || 1);
      return accPaise + (origP > curP ? (origP - curP) * qty : 0);
    }, 0)
  );

  // Fireworks Patakha celebration when free delivery unlocks!
  const [showCelebration, setShowCelebration] = useState(false);
  const prevFreeDeliveryRef = useRef(null);

  useEffect(() => {
    // Only fire when cart has items and free delivery switches from false to true
    if (cart.length > 0 && isFreeDelivery) {
      if (prevFreeDeliveryRef.current === false) {
        setShowCelebration(true);
      }
    }
    prevFreeDeliveryRef.current = Boolean(isFreeDelivery && cart.length > 0);
  }, [isFreeDelivery, cart.length]);

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    setCouponError('');
    setCouponLoading(true);
    try {
      const res = await api.applyCoupon({
        code: couponCode.trim(),
        subtotal: cartSubtotal,
        email: user?.email || ''
      });
      if (res.success && res.coupon) {
        await applyCoupon(res.coupon);
        setCouponCode('');
      } else {
        setCouponError(res.message || 'Invalid or expired coupon code');
      }
    } catch (err) {
      setCouponError('Failed to apply coupon');
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = async () => {
    await removeCoupon();
    setCouponCode('');
    setCouponError('');
  };

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-[#fcfbf9] relative">
        {/* Celebration Fireworks & Crackers Burst on Free Delivery Unlock */}
        <FireworksCelebration
          active={showCelebration}
          onComplete={() => setShowCelebration(false)}
        />

        {/* HERO BANNER */}
        <div className="cart-heading-banner bg-[#f7f2ea] dark:bg-[#0b130f] border-b border-[#dfcbba] dark:border-emerald-950/60 py-3 sm:py-4">
          <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 flex items-center justify-between gap-3">
            <h1 className="font-serif text-lg sm:text-2xl font-bold text-[#01422e] dark:!text-white">
              Your Cart ({cartCount} {cartCount === 1 ? 'item' : 'items'})
            </h1>

            {cart.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Are you sure you want to remove all items from your cart?')) {
                    clearCart();
                  }
                }}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-red-600 hover:text-red-700 font-bold hover:underline cursor-pointer group whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-5 h-5 text-red-600 group-hover:scale-110 transition-transform" />
                <span>Clear Cart</span>
              </button>
            )}
          </div>
        </div>

        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 sm:py-12">

        {cart.length === 0 ? (
          <div className="bg-white rounded-3xl border border-[#dfcbba] p-8 sm:p-12 text-center max-w-xl mx-auto shadow-xs my-8 sm:my-12 flex flex-col items-center justify-center">
            <div className="w-16 h-16 rounded-2xl bg-[#f5efe6] flex items-center justify-center text-[#01422e] mb-4 border border-[#dfcbba]">
              <ShoppingBag className="w-8 h-8 text-agri-gold-dark" />
            </div>
            <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#01422e] mb-2 text-center">
              Your Cart is Empty!
            </h3>
            <p className="text-xs sm:text-sm text-gray-600 mb-6 leading-relaxed max-w-md text-center">
              Explore our fresh batches of A2 Gir cow bilona ghee, cold stone-milled flours, and organic spices. Click &quot;Add to Cart&quot; on any product to start filling your consignment.
            </p>
            <Link
              href="/products"
              className="inline-flex items-center gap-2 px-7 py-3 bg-agri-gold hover:bg-agri-gold-dark text-[#01422e] text-xs sm:text-sm font-bold rounded-full shadow-md hover:shadow-lg transition cursor-pointer"
            >
              <span>Explore Pure Store</span>
              <ArrowRight className="w-4 h-4 text-[#01422e]" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-8 items-start w-full">
            
            {/* Left Column: Cart items table (8 cols) */}
            <div className="lg:col-span-8 space-y-4">
              {/* Items List */}
              <div className="bg-white rounded-3xl border border-[#dfcbba] overflow-hidden shadow-xs divide-y divide-gray-100">
                {cart.map((item) => {
                  const itemId = item._id || item.id;
                  const cartKey = item.cartItemId || item._id || item.id;
                  const itemImg = item.images?.[0] || item.image || '/logo.png';
                  const origPaise = toPaise(item.originalPrice) || toPaise(item.price);
                  const currPaise = toPaise(item.price) || origPaise;
                  const qty = Math.max(1, Number(item.quantity) || 1);
                  const origPrice = fromPaise(origPaise);
                  const currPrice = fromPaise(currPaise);
                  const savingsPerUnitPaise = origPaise > currPaise ? (origPaise - currPaise) : 0;
                  const discountPct = Number(item.discountPercent) || (origPaise > currPaise ? Math.round((savingsPerUnitPaise / origPaise) * 100) : 0);
                  const savingsPerUnit = fromPaise(savingsPerUnitPaise);
                  const itemLineTotal = fromPaise(currPaise * qty);
                  const itemTotalSavings = fromPaise(savingsPerUnitPaise * qty);
                  const hasSaleBadge = item.isSale || (item.badge && item.badge.toUpperCase().includes('SALE')) || discountPct >= 15;

                  return (
                    <div
                      key={cartKey}
                      className="cart-item-row p-3.5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6 hover:bg-[#fcfbf9] dark:hover:bg-transparent transition"
                    >
                      {/* Thumbnail + Details side-by-side on all screens */}
                      <div className="flex items-start gap-3 sm:gap-5 flex-1 min-w-0 w-full">
                        <Link
                          href={`/products/${itemId}`}
                          className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden bg-[#f5efe6] border border-gray-100 flex-shrink-0"
                        >
                          <Image
                            src={itemImg}
                            alt={item.name}
                            fill
                            className="object-cover"
                          />
                          {discountPct > 0 && (
                            <span className="absolute top-1 left-1 z-10 bg-emerald-600 text-white text-[8px] sm:text-[9px] font-bold px-1.5 py-0.5 rounded shadow-xs uppercase">
                              {discountPct}% OFF
                            </span>
                          )}
                          {hasSaleBadge && (
                            <span className="absolute bottom-1 left-1 z-10 bg-yellow-400 text-slate-950 text-[8px] sm:text-[9px] font-black px-1.5 py-0.5 rounded shadow-xs uppercase">
                              ⚡ SALE
                            </span>
                          )}
                        </Link>

                        {/* Info */}
                        <div className="flex-1 text-left min-w-0">
                          <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                            {item.category && (
                              <span className="text-[10px] font-bold uppercase tracking-wider text-agri-gold-dark truncate">
                                {item.category}
                              </span>
                            )}
                            {discountPct > 0 && savingsPerUnit > 0 && (
                              <span className="hidden sm:inline-block bg-emerald-50 text-emerald-800 border border-emerald-200 text-[9px] font-bold px-1.5 py-0.2 rounded uppercase">
                                Save ₹{formatRupee(savingsPerUnit)}/unit
                              </span>
                            )}
                          </div>
                          <Link
                            href={`/products/${itemId}`}
                            className="font-serif font-bold text-sm sm:text-base text-gray-900 hover:text-[#01422e] transition block leading-snug break-words"
                          >
                            {item.name}
                          </Link>
                          {(item.weight || item.unit) && (
                            <span className="text-[11px] sm:text-xs text-gray-500 block mt-0.5 font-medium">
                              Pack: {item.weight || item.unit}
                            </span>
                          )}
                          <div className="flex items-baseline gap-1.5 sm:gap-2 mt-1 flex-wrap">
                            <span className="text-sm sm:text-base font-bold text-[#01422e]">
                              ₹{formatRupee(currPrice)}
                            </span>
                            {origPrice > currPrice && (
                              <span className="text-gray-400 line-through text-[11px] sm:text-xs font-normal">
                                ₹{formatRupee(origPrice)}
                              </span>
                            )}
                            {savingsPerUnit > 0 && (
                              <span className="text-[10px] sm:text-[11px] font-semibold text-emerald-700">
                                Save ₹{formatRupee(savingsPerUnit)} ({discountPct}% OFF)
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Quantity Selector, Item Total & Red Remove Button */}
                      <div className="flex items-center justify-between w-full sm:w-auto gap-3 sm:gap-6 pt-2.5 sm:pt-0 border-t border-gray-100 sm:border-t-0">
                        <div className="quantity-stepper flex items-center border border-[#dfcbba] dark:border-emerald-950 rounded-full overflow-hidden bg-white dark:bg-[#121c17]">
                          <button
                            type="button"
                            onClick={() => updateQuantity(cartKey, Math.max(1, item.quantity - 1))}
                            className="quantity-btn px-3 py-1.5 text-gray-700 dark:text-gray-200 hover:bg-[#f5efe6] dark:hover:bg-transparent font-bold cursor-pointer transition"
                          >
                            -
                          </button>
                          <span className="px-3 py-1.5 text-xs font-bold text-[#01422e] dark:text-emerald-400 min-w-[30px] text-center">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(cartKey, item.quantity + 1)}
                            className="quantity-btn px-3 py-1.5 text-gray-700 dark:text-gray-200 hover:bg-[#f5efe6] dark:hover:bg-transparent font-bold cursor-pointer transition"
                          >
                            +
                          </button>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <span className="text-sm font-bold text-gray-900 block">
                              ₹{formatRupee(itemLineTotal)}
                            </span>
                            {itemTotalSavings > 0 && (
                              <span className="text-[10px] text-emerald-700 font-semibold block">
                                Saved ₹{formatRupee(itemTotalSavings)}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFromCart(cartKey)}
                            className="p-2 text-red-600 hover:text-red-700 bg-red-50/80 hover:bg-red-100 border border-red-200 transition cursor-pointer rounded-xl"
                            title="Remove item"
                          >
                            <Trash2 className="w-4 h-4 text-red-600" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-between items-center pt-2">
                <Link
                  href="/products"
                  className="inline-flex items-center gap-2 text-xs font-bold text-[#01422e] hover:underline"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Continue Exploring Pure Staples</span>
                </Link>
              </div>
            </div>

            {/* Right Column: Order Summary Card (4 cols) */}
            <div className="lg:col-span-4">
              <div className="bg-white rounded-3xl border border-[#dfcbba] p-6 shadow-sm sticky top-24 space-y-4">
                <h3 className="font-serif font-bold text-lg text-[#01422e] border-b border-gray-100 pb-3">
                  Consignment Summary
                </h3>

                {/* Free Delivery Threshold Progress Section (Integrated into Consignment Summary) */}
                <div className="bg-[#f5efe6] border border-[#dfcbba] p-3.5 sm:p-4 rounded-2xl">
                  <div className="flex items-center justify-between text-xs font-bold mb-2">
                    <span className="flex items-center gap-1.5 text-[#01422e] text-[11px] sm:text-xs">
                      <Truck className="w-4 h-4 text-agri-gold-dark flex-shrink-0" />
                      {isFreeDelivery ? (
                        <span className="text-emerald-800 dark:text-emerald-400 font-bold flex items-center gap-1">
                          🎉 Free Delivery Unlocked
                        </span>
                      ) : !shippingSummary.hasGlobalShippingItems && shippingSummary.customShippingPaise > 0 ? (
                        <span>
                          Product Shipping Applied: <strong>₹{formatRupee(deliveryCharge)}</strong>
                        </span>
                      ) : (
                        <span>
                          Add <strong>₹{formatRupee(amountNeededForFreeDelivery)}</strong> for <strong>Free Delivery</strong>
                        </span>
                      )}
                    </span>
                    <span className="text-[11px] font-mono text-gray-700 font-bold ml-1">
                      {isFreeDelivery
                        ? '100%'
                        : (!shippingSummary.hasGlobalShippingItems && shippingSummary.customShippingPaise > 0)
                          ? 'Fixed'
                          : `${deliveryThreshold > 0 ? Math.min(100, Math.round((cartSubtotal / deliveryThreshold) * 100)) : 100}%`}
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div className="w-full bg-[#dfcbba] h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isFreeDelivery ? 'bg-emerald-600' : 'bg-[#01422e]'
                      }`}
                      style={{
                        width: `${isFreeDelivery ? 100 : (deliveryThreshold > 0 ? Math.min(100, (cartSubtotal / deliveryThreshold) * 100) : 100)}%`
                      }}
                    />
                  </div>

                  <div className="flex justify-between items-center text-[10px] text-gray-500 mt-2 font-medium">
                    <span>Subtotal: ₹{formatRupee(cartSubtotal)}</span>
                    <span>Free Threshold: ₹{formatRupee(deliveryThreshold)}</span>
                  </div>
                </div>

                {/* Coupon Code Section */}
                <div className="bg-[#fcfbf9] border border-[#dfcbba] rounded-2xl p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-[#01422e]">
                    <span className="flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5 text-agri-gold-dark" />
                      <span>Discount Coupon</span>
                    </span>
                  </div>

                  {appliedCoupon ? (
                    <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 text-xs text-emerald-800">
                      <div>
                        <span className="font-bold block tracking-wider uppercase">{appliedCoupon.code}</span>
                        <span className="text-[11px] text-emerald-600">₹{appliedCoupon.appliedDiscount} OFF Applied</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleRemoveCoupon}
                        className="text-red-500 hover:text-red-700 p-1 cursor-pointer"
                        title="Remove coupon"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleApplyCoupon} className="flex items-center gap-2 w-full">
                      <input
                        type="text"
                        value={couponCode}
                        onChange={(e) => {
                          setCouponCode(e.target.value.toUpperCase());
                          setCouponError('');
                        }}
                        placeholder="Enter coupon code"
                        className="min-w-0 flex-1 w-full text-xs px-3 py-2 bg-white border border-[#dfcbba] rounded-xl uppercase font-semibold focus:outline-none focus:ring-1 focus:ring-agri-gold"
                      />
                      <button
                        type="submit"
                        disabled={couponLoading || !couponCode.trim()}
                        className="coupon-apply-btn shrink-0 px-3.5 sm:px-4 py-2 bg-yellow-400 hover:bg-yellow-500 text-black dark:bg-yellow-400 dark:hover:bg-yellow-500 dark:text-black text-xs font-bold rounded-xl disabled:opacity-50 transition cursor-pointer shadow-xs whitespace-nowrap"
                      >
                        {couponLoading ? '...' : 'Apply'}
                      </button>
                    </form>
                  )}

                  {couponError && (
                    <p className="text-[11px] text-red-600 font-medium">{couponError}</p>
                  )}
                </div>

                <div className="space-y-2.5 sm:space-y-3 text-[11px] sm:text-xs">
                  <div className="flex items-center justify-between gap-2 text-gray-600">
                    <span>Items Subtotal</span>
                    <span className="font-semibold text-gray-900 whitespace-nowrap shrink-0">₹{formatRupee(cartSubtotal)}</span>
                  </div>

                  {totalDirectSavings > 0 && (
                    <div className="flex items-center justify-between gap-2 text-emerald-700 font-bold">
                      <span>Total Product Savings</span>
                      <span className="whitespace-nowrap shrink-0">Save ₹{formatRupee(totalDirectSavings)}</span>
                    </div>
                  )}

                  {appliedCoupon && (
                    <div className="flex items-center justify-between gap-2 text-emerald-700 font-bold">
                      <span className="truncate">Coupon ({appliedCoupon.code})</span>
                      <span className="whitespace-nowrap shrink-0">- ₹{formatRupee(discountAmount)}</span>
                    </div>
                  )}

                  {comboDiscountAmount > 0 && (
                    <div className="flex justify-between items-center gap-2 text-emerald-700 font-bold bg-emerald-50/80 px-2.5 py-1.5 rounded-xl border border-emerald-200">
                      <span className="flex items-center gap-1 min-w-0">
                        <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span className="truncate">{appliedCombos?.[0]?.title || 'Vedic Combo Offer'}</span>
                      </span>
                      <span className="whitespace-nowrap shrink-0">- ₹{formatRupee(comboDiscountAmount)}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 text-gray-600">
                    <span>Express Delivery</span>
                    <span className="font-semibold text-gray-900 shrink-0">
                      {deliveryCharge === 0 ? (
                        <span className="text-emerald-700 font-bold uppercase text-[10px] sm:text-[11px] bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 whitespace-nowrap">
                          FREE DELIVERY
                        </span>
                      ) : (
                        <span className="whitespace-nowrap">₹{formatRupee(deliveryCharge)}</span>
                      )}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-gray-500 text-[11px]">
                    <span>Taxes (GST Included)</span>
                    <span className="font-medium text-emerald-700 whitespace-nowrap shrink-0">All Taxes Included</span>
                  </div>

                  <div className="border-t border-gray-100 pt-3 flex items-center justify-between gap-2 text-sm sm:text-base font-bold text-[#01422e]">
                    <span>Total Amount</span>
                    <span className="font-sans text-lg sm:text-xl font-extrabold tabular-nums whitespace-nowrap shrink-0">₹{formatRupee(finalTotal)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (!user) {
                      if (typeof window !== 'undefined') {
                        sessionStorage.setItem('agrivedam_post_auth_redirect', '/checkout');
                      }
                      if (setAuthModalMessage) {
                        setAuthModalMessage('Please sign up or verify your Mobile Number via OTP to proceed to checkout.');
                      }
                      setAuthModalOpen(true);
                      return;
                    }
                    router.push('/checkout');
                  }}
                  className="w-full py-3 sm:py-3.5 px-3 sm:px-4 bg-[#01422e] hover:bg-[#025a3f] active:scale-[0.98] text-agri-gold font-bold text-xs sm:text-sm rounded-2xl shadow-md transition flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer whitespace-nowrap"
                >
                  <span>Proceed to Safe Checkout</span>
                  <ArrowRight className="w-4 h-4 text-agri-gold flex-shrink-0" />
                </button>

                <div className="space-y-2 pt-3 border-t border-gray-100 text-[11px] text-gray-500">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <span>256-bit SSL encrypted tamper-proof checkout</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <span>100% Purity Certified Guarantee</span>
                  </div>
                </div>
              </div>
            </div>

          </div>
        )}
        </div>
      </main>

      <Footer />
    </>
  );
}
