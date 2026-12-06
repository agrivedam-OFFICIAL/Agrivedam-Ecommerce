const express = require('express');
const router = express.Router();
const Coupon = require('../models/Coupon');
const { protect, adminOnly, requirePermission } = require('../middleware/authMiddleware');

// @route GET /api/coupons
// @desc  Get all coupons (Admin)
router.get('/', protect, adminOnly, requirePermission('content', 'view'), async (req, res) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 });
    return res.json({ success: true, coupons });
  } catch (err) {
    console.error('Error fetching coupons:', err);
    return res.status(500).json({ success: false, message: 'Server error fetching coupons' });
  }
});

// @route GET /api/coupons/my-coupons
// @desc  Get coupons available for a user
router.get('/my-coupons', async (req, res) => {
  try {
    const email = (req.query.email || '').trim().toLowerCase();
    const now = new Date();

    const query = {
      isActive: true,
      expiryDate: { $gte: now },
      $or: [
        { targetType: 'all' },
        ...(email ? [{ assignedUsers: email }] : [])
      ]
    };

    const coupons = await Coupon.find(query).sort({ discountAmount: -1 });
    return res.json({ success: true, coupons });
  } catch (err) {
    console.error('Error fetching my coupons:', err);
    return res.status(500).json({ success: false, message: 'Server error fetching user coupons' });
  }
});

// @route POST /api/coupons/apply
// @desc  Validate and calculate coupon discount for cart / checkout
router.post('/apply', async (req, res) => {
  try {
    const { code, subtotal, email } = req.body;
    if (!code) {
      return res.status(400).json({ success: false, message: 'Coupon code is required' });
    }

    const cleanCode = code.trim().toUpperCase();
    const coupon = await Coupon.findOne({ code: cleanCode, isActive: true });

    if (!coupon) {
      return res.status(404).json({ success: false, message: 'Invalid or expired coupon code' });
    }

    const now = new Date();
    if (new Date(coupon.expiryDate) < now) {
      return res.status(400).json({ success: false, message: 'This coupon has expired' });
    }

    const orderSubtotal = Number(subtotal) || 0;
    if (orderSubtotal < (coupon.minOrderValue || 0)) {
      return res.status(400).json({
        success: false,
        message: `Minimum order value of ₹${coupon.minOrderValue} required for this coupon`
      });
    }

    if (coupon.targetType === 'specific') {
      const userEmail = (email || '').trim().toLowerCase();
      if (!userEmail || !coupon.assignedUsers.includes(userEmail)) {
        return res.status(403).json({
          success: false,
          message: 'This exclusive coupon is not assigned to your account'
        });
      }
    }

    const subtotalPaise = Math.max(0, Math.round((Number(orderSubtotal) + Number.EPSILON) * 100));
    let discountPaise = 0;
    if (coupon.discountType === 'percentage') {
      discountPaise = Math.round((subtotalPaise * Number(coupon.discountAmount || 0)) / 100);
    } else {
      discountPaise = Math.round((Number(coupon.discountAmount || 0) + Number.EPSILON) * 100);
    }
    // Cannot discount more than subtotal
    discountPaise = Math.max(0, Math.min(discountPaise, subtotalPaise));
    const discount = discountPaise / 100;

    return res.json({
      success: true,
      coupon: {
        code: coupon.code,
        title: coupon.title,
        discountType: coupon.discountType,
        discountAmount: coupon.discountAmount,
        minOrderValue: Number(coupon.minOrderValue || 0),
        appliedDiscount: discount
      },
      message: `Coupon ${coupon.code} applied! ₹${discount} savings.`
    });
  } catch (err) {
    console.error('Error applying coupon:', err);
    return res.status(500).json({ success: false, message: 'Error applying coupon' });
  }
});

// @route POST /api/coupons
// @desc  Create coupon (Admin)
router.post('/', protect, adminOnly, requirePermission('content', 'add'), async (req, res) => {
  try {
    const {
      code,
      title,
      description,
      discountType,
      discountAmount,
      minOrderValue,
      targetType,
      assignedUsers,
      validityDays
    } = req.body;

    if (!code || !title || !discountAmount) {
      return res.status(400).json({ success: false, message: 'Code, title, and discount amount are required' });
    }

    const cleanCode = code.trim().toUpperCase();
    const existing = await Coupon.findOne({ code: cleanCode });
    if (existing) {
      return res.status(400).json({ success: false, message: 'A coupon with this code already exists' });
    }

    const days = Number(validityDays) || 7;
    const expiry = new Date();
    expiry.setDate(expiry.getDate() + days);

    const userList = Array.isArray(assignedUsers)
      ? assignedUsers.map(u => String(u).trim().toLowerCase()).filter(Boolean)
      : (assignedUsers ? String(assignedUsers).split(',').map(u => u.trim().toLowerCase()).filter(Boolean) : []);

    const coupon = new Coupon({
      code: cleanCode,
      title,
      description: description || '',
      discountType: discountType || 'flat',
      discountAmount: Number(discountAmount),
      minOrderValue: Number(minOrderValue) || 0,
      targetType: targetType === 'specific' ? 'specific' : 'all',
      assignedUsers: userList,
      validityDays: days,
      expiryDate: expiry,
      isActive: true
    });

    await coupon.save();

    return res.status(201).json({
      success: true,
      message: 'Discount coupon created successfully!',
      coupon
    });
  } catch (err) {
    console.error('Error creating coupon:', err);
    return res.status(500).json({ success: false, message: err.message || 'Server error creating coupon' });
  }
});

// @route PUT /api/coupons/:id
// @desc  Update coupon (Admin)
router.put('/:id', protect, adminOnly, requirePermission('content', 'edit'), async (req, res) => {
  try {
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) {
      return res.status(404).json({ success: false, message: 'Coupon not found' });
    }

    const fields = req.body;
    if (fields.code) coupon.code = fields.code.trim().toUpperCase();
    if (fields.title) coupon.title = fields.title;
    if (fields.description !== undefined) coupon.description = fields.description;
    if (fields.discountType) coupon.discountType = fields.discountType;
    if (fields.discountAmount !== undefined) coupon.discountAmount = Number(fields.discountAmount);
    if (fields.minOrderValue !== undefined) coupon.minOrderValue = Number(fields.minOrderValue);
    if (fields.targetType) coupon.targetType = fields.targetType;
    if (fields.assignedUsers !== undefined) {
      coupon.assignedUsers = Array.isArray(fields.assignedUsers)
        ? fields.assignedUsers.map(u => String(u).trim().toLowerCase()).filter(Boolean)
        : String(fields.assignedUsers).split(',').map(u => u.trim().toLowerCase()).filter(Boolean);
    }
    if (fields.validityDays !== undefined) {
      coupon.validityDays = Number(fields.validityDays);
      const newExpiry = new Date(coupon.createdAt || Date.now());
      newExpiry.setDate(newExpiry.getDate() + coupon.validityDays);
      coupon.expiryDate = newExpiry;
    }
    if (fields.isActive !== undefined) coupon.isActive = Boolean(fields.isActive);

    await coupon.save();

    return res.json({
      success: true,
      message: 'Coupon updated successfully!',
      coupon
    });
  } catch (err) {
    console.error('Error updating coupon:', err);
    return res.status(500).json({ success: false, message: err.message || 'Server error updating coupon' });
  }
});

// @route DELETE /api/coupons/:id
// @desc  Delete coupon (Admin)
router.delete('/:id', protect, adminOnly, requirePermission('content', 'delete'), async (req, res) => {
  try {
    const coupon = await Coupon.findByIdAndDelete(req.params.id);
    if (!coupon) {
      return res.status(404).json({ success: false, message: 'Coupon not found' });
    }
    return res.json({ success: true, message: 'Coupon deleted successfully' });
  } catch (err) {
    console.error('Error deleting coupon:', err);
    return res.status(500).json({ success: false, message: 'Server error deleting coupon' });
  }
});

module.exports = router;
