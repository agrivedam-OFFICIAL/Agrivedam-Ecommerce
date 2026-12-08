const Coupon = require('../models/Coupon');

function toPaise(amount) {
  return Math.max(0, Math.round((Number(amount || 0) + Number.EPSILON) * 100));
}

/**
 * Validate a coupon code from MongoDB and compute exact integer-paise discount.
 */
async function validateAndCalculateCoupon({ code, subtotal, subtotalPaise, email }) {
  const cleanCode = String(code || '').trim().toUpperCase();
  if (!cleanCode) {
    return { valid: false, status: 400, message: 'Coupon code is required' };
  }

  const coupon = await Coupon.findOne({ code: cleanCode });
  if (!coupon) {
    return { valid: false, status: 404, message: 'Invalid or expired coupon code' };
  }

  if (!coupon.isActive) {
    return { valid: false, status: 400, message: 'This coupon is currently inactive' };
  }

  const now = new Date();
  if (!coupon.expiryDate || new Date(coupon.expiryDate).getTime() <= now.getTime()) {
    return { valid: false, status: 400, message: 'This coupon has expired' };
  }

  const resolvedSubtotalPaise =
    subtotalPaise !== undefined && subtotalPaise !== null
      ? Math.max(0, Math.round(Number(subtotalPaise) || 0))
      : toPaise(subtotal);

  const minOrderValue = Number(coupon.minOrderValue) || 0;
  const minOrderPaise = toPaise(minOrderValue);
  if (resolvedSubtotalPaise < minOrderPaise) {
    return {
      valid: false,
      status: 400,
      message: `Minimum order value of ₹${minOrderValue} required for this coupon`,
    };
  }

  if (coupon.targetType === 'specific') {
    const userEmail = String(email || '').trim().toLowerCase();
    const allowedEmails = Array.isArray(coupon.assignedUsers)
      ? coupon.assignedUsers.map((u) => String(u || '').trim().toLowerCase()).filter(Boolean)
      : [];
    if (!userEmail || !allowedEmails.includes(userEmail)) {
      return {
        valid: false,
        status: 403,
        message: 'This exclusive coupon is not assigned to your account',
      };
    }
  }

  let discountPaise = 0;
  if (coupon.discountType === 'percentage') {
    const pct = Math.min(100, Math.max(0, Number(coupon.discountAmount || 0)));
    discountPaise = Math.round((resolvedSubtotalPaise * pct) / 100);
  } else {
    discountPaise = toPaise(coupon.discountAmount || 0);
  }

  // Cannot discount more than cart/order subtotal
  discountPaise = Math.max(0, Math.min(discountPaise, resolvedSubtotalPaise));
  const discount = Math.round(discountPaise) / 100;

  return {
    valid: true,
    couponDoc: coupon,
    discountPaise,
    coupon: {
      code: coupon.code,
      title: coupon.title,
      description: coupon.description || '',
      discountType: coupon.discountType,
      discountAmount: coupon.discountAmount,
      minOrderValue,
      expiryDate: coupon.expiryDate,
      appliedDiscount: discount,
    },
  };
}

async function incrementCouponUsage(couponId) {
  if (!couponId) return;
  try {
    await Coupon.updateOne({ _id: couponId }, { $inc: { usedCount: 1 } });
  } catch (err) {
    console.warn('Could not increment coupon usage:', err.message);
  }
}

module.exports = {
  validateAndCalculateCoupon,
  incrementCouponUsage,
  toPaise,
};
