const mongoose = require('mongoose');

const CouponSchema = new mongoose.Schema({
  code: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    trim: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    default: '',
    trim: true
  },
  discountType: {
    type: String,
    enum: ['flat', 'percentage'],
    default: 'flat'
  },
  discountAmount: {
    type: Number,
    required: true,
    min: 1
  },
  minOrderValue: {
    type: Number,
    default: 0
  },
  targetType: {
    type: String,
    enum: ['all', 'specific'],
    default: 'all'
  },
  assignedUsers: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  validityDays: {
    type: Number,
    default: 7
  },
  expiryDate: {
    type: Date,
    required: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  usedCount: {
    type: Number,
    default: 0
  }
}, { timestamps: true });

module.exports = mongoose.models.Coupon || mongoose.model('Coupon', CouponSchema);
