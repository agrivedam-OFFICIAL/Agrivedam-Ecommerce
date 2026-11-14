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
    name: { type: String, required: true },
    price: { type: Number, required: true },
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
    enum: ['COD', 'UPI', 'Card', 'NetBanking'],
    default: 'COD',
  },
  paymentStatus: {
    type: String,
    enum: ['Pending', 'Completed', 'Refunded', 'Failed'],
    default: 'Pending',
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
