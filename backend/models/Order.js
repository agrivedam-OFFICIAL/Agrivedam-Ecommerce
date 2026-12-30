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
  reason: {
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

const shipmentHistorySchema = new mongoose.Schema({
  status: {
    type: String,
    required: true,
  },
  location: {
    type: String,
    default: '',
  },
  note: {
    type: String,
    default: '',
  },
  reason: {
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
  },
  actorRole: {
    type: String,
    default: 'admin',
  },
});

const shipmentSchema = new mongoose.Schema({
  shipmentId: {
    type: String,
    required: true,
  },
  courierPartner: {
    type: String,
    required: true,
    trim: true,
  },
  awbNumber: {
    type: String,
    required: true,
    trim: true,
  },
  dispatchDate: {
    type: Date,
    default: null,
  },
  estimatedDelivery: {
    type: String,
    default: '',
  },
  status: {
    type: String,
    enum: ['Order Received', 'Order Placed', 'Confirmed', 'Packed', 'Shipped', 'In Transit', 'Out for Delivery', 'Delivered', 'Failed Delivery', 'RTO', 'Cancelled'],
    default: 'Shipped',
  },
  itemsSummary: {
    type: String,
    default: '',
  },
  reason: {
    type: String,
    default: '',
  },
  createdBy: {
    type: String,
    default: 'Admin',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
  history: [shipmentHistorySchema],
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
    name: { type: String, default: '' },
    email: { type: String, default: '' },
    phone: { type: String, required: true },
    address: {
      street: { type: String, required: true },
      landmark: { type: String, default: '' },
      city: { type: String, required: true },
      state: { type: String, required: true },
      pincode: { type: String, required: true },
    }
  },
  items: [{
    productId: { type: String, required: true },
    sku: { type: String, default: '' },
    batchNumber: { type: String, default: '' },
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
  comboDiscountAmount: {
    type: Number,
    default: 0,
  },
  appliedComboOffers: [{
    offerId: { type: String, default: '' },
    title: { type: String, default: '' },
    savings: { type: Number, default: 0 },
  }],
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
  cancelledAt: {
    type: Date,
    default: null,
  },
  cancellationDetails: {
    initiatorType: {
      type: String,
      enum: ['None', 'Manager', 'Head', 'Customer', 'System', 'Other'],
      default: 'None',
    },
    actorId: { type: String, default: '' },
    actorName: { type: String, default: '' },
    reason: { type: String, default: '' },
    previousStatus: { type: String, default: '' },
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
  refundedAt: {
    type: Date,
    default: null,
  },
  returnStatus: {
    type: String,
    enum: ['None', 'Requested', 'Approved', 'Completed', 'Rejected'],
    default: 'None',
  },
  returnAmount: {
    type: Number,
    default: 0,
  },
  returnReason: {
    type: String,
    default: '',
  },
  returnRequestedAt: {
    type: Date,
    default: null,
  },
  returnedAt: {
    type: Date,
    default: null,
  },
  isRto: {
    type: Boolean,
    default: false,
  },
  rtoReason: {
    type: String,
    default: '',
  },
  rtoAt: {
    type: Date,
    default: null,
  },
  isReplacement: {
    type: Boolean,
    default: false,
  },
  originalOrderId: {
    type: String,
    default: '',
  },
  originalReturnId: {
    type: String,
    default: '',
  },
  gstAmount: {
    type: Number,
    default: 0,
  },
  dispatchedAt: {
    type: Date,
    default: null,
  },
  deliveredAt: {
    type: Date,
    default: null,
  },
  currentStatus: {
    type: String,
    enum: ['Order Placed', 'Order Received', 'New Order', 'Confirmed', 'Processing', 'Packed', 'Shipped', 'In Transit', 'Out for Delivery', 'Delivered', 'Failed Delivery', 'RTO', 'Cancelled', 'Refunded'],
    default: 'Order Placed',
  },
  whatsappNotification: {
    status: {
      type: String,
      enum: ['Not Sent', 'Pending', 'Sent', 'Delivered', 'Read', 'Failed', 'Skipped'],
      default: 'Not Sent',
    },
    recipientNumber: { type: String, default: '' },
    senderNumber: { type: String, default: '' },
    provider: { type: String, default: 'msg91' },
    messageId: { type: String, default: '' },
    templateName: { type: String, default: '' },
    attempts: { type: Number, default: 0 },
    lastAttemptAt: { type: Date, default: null },
    sentAt: { type: Date, default: null },
    deliveredAt: { type: Date, default: null },
    readAt: { type: Date, default: null },
    failureReason: { type: String, default: '' },
    eventType: { type: String, default: 'new_order' },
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
  shipments: [shipmentSchema],
  trackingHistory: [orderTrackingItemSchema],
  customerHidden: {
    type: Boolean,
    default: false,
  },
  customerHiddenAt: {
    type: Date,
    default: null,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  }
});

module.exports = mongoose.model('Order', orderSchema);
