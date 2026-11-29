const mongoose = require('mongoose');

const orderTrackingItemSchema = new mongoose.Schema({
  status: {
    type: String,
    required: true,
  },
  location: {
    type: String,
    default: 'Agrivedam Central Hub',
  },
  note: {
    type: String,
    default: '',
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
  updatedBy: {
    type: String,
    default: 'Admin',
  }
});

const orderSchema = new mongoose.Schema({
  orderNumber: {
    type: String,
    required: true,
    unique: true,
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  customerDetails: {
    name: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    address: {
      street: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      pincode: { type: String, required: true },
    }
  },
  items: [{
    productId: { type: String, required: true },
    sku: { type: String, default: '' },
    name: { type: String, required: true },
    price: { type: Number, required: true },
    originalPrice: { type: Number, default: 0 },
    discountPercent: { type: Number, default: 0 },
    quantity: { type: Number, required: true },
    unit: { type: String, default: '1 Unit' },
    image: { type: String, default: '' },
    category: { type: String, default: '' },
  }],
  subtotal: {
    type: Number,
    required: true,
  },
  deliveryCharge: {
    type: Number,
    default: 0,
  },
  discountAmount: {
    type: Number,
    default: 0,
  },
  totalAmount: {
    type: Number,
    required: true,
  },
  paymentMethod: {
    type: String,
    default: 'COD',
  },
  paymentStatus: {
    type: String,
    default: 'Pending',
  },
  razorpayOrderId: {
    type: String,
    default: '',
  },
  razorpayPaymentId: {
    type: String,
    default: '',
  },
  razorpaySignature: {
    type: String,
    default: '',
  },
  couponCode: {
    type: String,
    default: '',
  },
  walletAmountApplied: {
    type: Number,
    default: 0,
  },
  gstDetails: {
    gstin: { type: String, default: '' },
    businessName: { type: String, default: '' },
    billingAddress: { type: String, default: '' }
  },
  cancellationReason: {
    type: String,
    default: '',
  },
  refundStatus: {
    type: String,
    enum: ['None', 'Requested', 'Approved', 'Refunded', 'Rejected'],
    default: 'None',
  },
  refundMethod: {
    type: String,
    enum: ['none', 'wallet', 'original_payment'],
    default: 'none',
  },
  refundAmount: {
    type: Number,
    default: 0,
  },
  refundReference: {
    type: String,
    default: '',
  },
  refundRequestedAt: {
    type: Date,
    default: null,
  },
  currentStatus: {
    type: String,
    enum: ['Order Placed', 'Confirmed', 'Packed', 'Shipped', 'In Transit', 'Out for Delivery', 'Delivered', 'Cancelled'],
    default: 'Order Placed',
  },
  courierPartner: {
    type: String,
    default: 'Agrivedam Express / BlueDart',
  },
  trackingNumber: {
    type: String,
    default: '',
  },
  estimatedDelivery: {
    type: String,
    default: '',
  },
  trackingHistory: [orderTrackingItemSchema],
  createdAt: {
    type: Date,
    default: Date.now,
  }
});

module.exports = mongoose.model('Order', orderSchema);
