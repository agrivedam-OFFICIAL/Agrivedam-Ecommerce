"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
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
    removeCoupon
  } = useCart();
  const { user, setAuthModalOpen } = useAuth();

  // Dynamic delivery settings loaded from Admin panel
  const [deliverySettings, setDeliverySettings] = useState({
    freeDeliveryThreshold: 999,
    standardDeliveryCharge: 70
  });

  const [couponCode, setCouponCode] = useState('');
  const [couponError, setCouponError] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);

  useEffect(() => {
    api.getDeliverySettings().then((res) => {
      if (res && res.success && res.settings) {
        setDeliverySettings(res.settings);
      }
    }).catch((err) => console.error('Failed to load delivery settings:', err));
  }, []);

  const deliveryThreshold = Number(deliverySettings.freeDeliveryThreshold) || 999;
  const standardCharge = Number(deliverySettings.standardDeliveryCharge) || 70;
  const isFreeDelivery = cartSubtotal >= deliveryThreshold || cartSubtotal === 0;
  const deliveryCharge = isFreeDelivery ? 0 : standardCharge;
  const discountAmount = appliedCoupon ? Number(appliedCoupon.appliedDiscount) || 0 : 0;
  const discountedSubtotal = Math.max(0, cartSubtotal - discountAmount);
  const finalTotal = discountedSubtotal + deliveryCharge;
  const amountNeededForFreeDelivery = Math.max(0, deliveryThreshold - cartSubtotal);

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

      <main className="min-h-[70vh] max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 sm:py-14">
        {/* Cart Header - aligned left matching Home page heading style */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 sm:mb-12 gap-4 pb-6 border-b border-[#dfcbba]">
          <div className="text-left">
            <span className="inline-block text-[11px] sm:text-xs font-bold text-emerald-900 uppercase tracking-widest bg-emerald-100 px-4 py-1 rounded-full border border-emerald-200">
              Doorstep Consignment Cart
            </span>
            <h1 className="font-serif text-2xl sm:text-4xl font-bold text-[#01422e] mt-3">
              Your Shopping Cart ({cartCount} {cartCount === 1 ? 'item' : 'items'})
            </h1>
            <p className="text-xs sm:text-sm text-gray-600 mt-1">
              Review your fresh, unadulterated organic farm staples before safe checkout.
            </p>
          </div>

          <div className="flex items-center gap-4 self-start sm:self-auto">
            {cart.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Are you sure you want to remove all items from your cart?')) {
                    clearCart();
                  }
                }}
                className="inline-flex items-center gap-1.5 text-xs text-red-600 hover:text-red-700 font-bold hover:underline cursor-pointer group"
              >
                <Trash2 className="w-4 h-4 text-red-600 group-hover:scale-110 transition-transform" />
                <span>Clear Entire Cart</span>
              </button>
            )}

            <Link
              href="/products"
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-agri-gold-dark hover:text-[#01422e] transition underline underline-offset-4"
            >
              <span>Continue Shopping</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {cart.length === 0 ? (
          <div className="bg-white rounded-3xl border border-[#dfcbba] p-10 sm:p-16 text-center max-w-2xl mx-auto shadow-sm my-8">
            <div className="w-20 h-20 mx-auto rounded-full bg-[#f5efe6] flex items-center justify-center text-[#01422e] mb-4 border border-[#dfcbba]">
              <ShoppingBag className="w-10 h-10 text-agri-gold-dark" />
            </div>
            <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#01422e] mb-2">
              Your Cart is Empty!
            </h3>
            <p className="text-xs sm:text-sm text-gray-600 mb-6 leading-relaxed max-w-md mx-auto">
              Explore our fresh batches of A2 Gir cow bilona ghee, cold stone-milled flours, and organic spices. Click &quot;Add to Cart&quot; on any product to start filling your consignment.
            </p>
            <Link
              href="/products"
              className="inline-flex items-center gap-2 px-8 py-3.5 bg-agri-gold hover:bg-agri-gold-dark text-[#01422e] text-xs sm:text-sm font-bold rounded-full shadow-md hover:shadow-lg transition cursor-pointer"
            >
              <span>Explore Pure Store</span>
              <ArrowRight className="w-4 h-4 text-[#01422e]" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-8 items-start w-full">
            
            {/* Left Column: Cart items table (8 cols) */}
            <div className="lg:col-span-8 space-y-4">
              
              {/* Dynamic Free Delivery Threshold Progress Banner */}
              <div className="bg-[#f5efe6] border border-[#dfcbba] p-4 sm:p-5 rounded-2xl">
                <div className="flex items-center justify-between text-xs font-bold mb-2">
                  <span className="flex items-center gap-2 text-[#01422e]">
                    <Truck className="w-4 h-4 text-agri-gold-dark" />
                    {isFreeDelivery ? (
                      <span>Congratulations! You qualify for <strong>FREE EXPRESS DELIVERY</strong></span>
                    ) : (
                      <span>Add ₹{amountNeededForFreeDelivery} more of pure staples to qualify for <strong>FREE DELIVERY!</strong></span>
                    )}
                  </span>
                  <span className="text-[11px] text-gray-600">
                    {Math.min(100, Math.round((cartSubtotal / deliveryThreshold) * 100))}%
                  </span>
                </div>
                
                {/* Progress bar */}
                <div className="w-full bg-[#dfcbba] h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-[#01422e] h-full rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, (cartSubtotal / deliveryThreshold) * 100)}%` }}
                  />
                </div>
                
                <div className="flex justify-between items-center text-[10px] text-gray-500 mt-2 font-medium">
                  <span>Current Subtotal: ₹{cartSubtotal}</span>
                  <span>Free Delivery Threshold: ₹{deliveryThreshold}</span>
                </div>
              </div>

              {/* Items List */}
              <div className="bg-white rounded-3xl border border-[#dfcbba] overflow-hidden shadow-xs divide-y divide-gray-100">
                {cart.map((item) => {
                  const itemId = item._id || item.id;
                  const itemImg = item.images?.[0] || item.image || '/logo.png';

                  return (
                    <div
                      key={itemId}
                      className="p-4 sm:p-6 flex flex-col sm:flex-row items-center gap-4 sm:gap-6 hover:bg-[#fcfbf9] transition"
                    >
                      {/* Product Thumbnail */}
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
                      </Link>

                      {/* Info */}
                      <div className="flex-1 text-center sm:text-left min-w-0">
                        {item.category && (
                          <span className="text-[10px] font-bold uppercase tracking-wider text-agri-gold-dark block mb-0.5">
                            {item.category}
                          </span>
                        )}
                        <Link
                          href={`/products/${itemId}`}
                          className="font-serif font-bold text-sm sm:text-base text-gray-900 hover:text-[#01422e] transition block truncate"
                        >
                          {item.name}
                        </Link>
                        {item.weight && (
                          <span className="text-xs text-gray-500 block mt-0.5">
                            {item.weight}
                          </span>
                        )}
                        <div className="text-xs text-gray-700 font-bold mt-1">
                          ₹{item.price}
                          {item.originalPrice && item.originalPrice > item.price && (
                            <span className="text-gray-400 line-through text-[11px] ml-2 font-normal">
                              ₹{item.originalPrice}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Quantity Selector & Item Total */}
                      <div className="flex items-center justify-between w-full sm:w-auto gap-4 sm:gap-6">
                        <div className="flex items-center border border-[#dfcbba] rounded-full overflow-hidden bg-white">
                          <button
                            type="button"
                            onClick={() => updateQuantity(itemId, Math.max(1, item.quantity - 1))}
                            className="px-3 py-1.5 text-gray-700 hover:bg-[#f5efe6] font-bold cursor-pointer transition"
                          >
                            -
                          </button>
                          <span className="px-3 py-1.5 text-xs font-bold text-[#01422e] min-w-[32px] text-center">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(itemId, item.quantity + 1)}
                            className="px-3 py-1.5 text-gray-700 hover:bg-[#f5efe6] font-bold cursor-pointer transition"
                          >
                            +
                          </button>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="text-sm font-bold text-gray-900">
                            ₹{item.price * item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeFromCart(itemId)}
                            className="p-1.5 text-gray-400 hover:text-red-600 transition cursor-pointer rounded-lg hover:bg-red-50"
                            title="Remove item"
                          >
                            <Trash2 className="w-4 h-4" />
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
              <div className="bg-white rounded-3xl border border-[#dfcbba] p-6 shadow-sm sticky top-24 space-y-5">
                <h3 className="font-serif font-bold text-lg text-[#01422e] border-b border-gray-100 pb-3">
                  Consignment Summary
                </h3>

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
                    <form onSubmit={handleApplyCoupon} className="flex gap-2">
                      <input
                        type="text"
                        value={couponCode}
                        onChange={(e) => {
                          setCouponCode(e.target.value.toUpperCase());
                          setCouponError('');
                        }}
                        placeholder="Enter coupon code"
                        className="flex-1 text-xs px-3 py-2 bg-white border border-[#dfcbba] rounded-xl uppercase font-semibold focus:outline-none focus:ring-1 focus:ring-agri-gold"
                      />
                      <button
                        type="submit"
                        disabled={couponLoading || !couponCode.trim()}
                        className="px-4 py-2 bg-agri-gold hover:bg-agri-gold-dark text-[#01422e] text-xs font-bold rounded-xl disabled:opacity-50 transition cursor-pointer"
                      >
                        {couponLoading ? '...' : 'Apply'}
                      </button>
                    </form>
                  )}

                  {couponError && (
                    <p className="text-[11px] text-red-600 font-medium">{couponError}</p>
                  )}
                </div>

                <div className="space-y-3 text-xs">
                  <div className="flex justify-between text-gray-600">
                    <span>Items Subtotal</span>
                    <span className="font-semibold text-gray-900">₹{cartSubtotal}</span>
                  </div>

                  {appliedCoupon && (
                    <div className="flex justify-between text-emerald-700 font-bold">
                      <span>Coupon Discount ({appliedCoupon.code})</span>
                      <span>- ₹{discountAmount}</span>
                    </div>
                  )}

                  <div className="flex justify-between text-gray-600">
                    <span>Standard Express Delivery</span>
                    <span className="font-semibold text-gray-900">
                      {deliveryCharge === 0 ? (
                        <span className="text-emerald-700 font-bold uppercase text-[11px] bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          FREE DELIVERY
                        </span>
                      ) : (
                        `₹${deliveryCharge}`
                      )}
                    </span>
                  </div>

                  <div className="flex justify-between text-gray-500 text-[11px]">
                    <span>Applicable Taxes (GST Included)</span>
                    <span className="font-medium text-emerald-700">All Taxes Included</span>
                  </div>

                  <div className="border-t border-gray-100 pt-3 flex justify-between text-base font-bold text-[#01422e]">
                    <span>Total Amount</span>
                    <span className="font-serif text-xl font-black">₹{finalTotal}</span>
                  </div>
                </div>

                <Link
                  href="/checkout"
                  className="w-full py-3 sm:py-3.5 px-3 sm:px-4 bg-[#01422e] hover:bg-[#025a3f] active:scale-[0.98] text-agri-gold font-bold text-xs sm:text-sm rounded-2xl shadow-md transition flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer whitespace-nowrap"
                >
                  <span>Proceed to Safe Checkout</span>
                  <ArrowRight className="w-4 h-4 text-agri-gold flex-shrink-0" />
                </Link>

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
      </main>

      <Footer />
    </>
  );
}
