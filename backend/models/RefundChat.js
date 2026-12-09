const mongoose = require('mongoose');

const refundChatMessageSchema = new mongoose.Schema({
  senderRole: {
    type: String,
    enum: ['customer', 'admin', 'system'],
    required: true,
  },
  senderName: {
    type: String,
    default: 'Customer',
  },
  text: {
    type: String,
    default: '',
    trim: true,
  },
  mediaUrl: {
    type: String,
    default: '',
    trim: true,
  },
  mediaType: {
    type: String,
    enum: ['', 'image', 'video'],
    default: '',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const refundChatSchema = new mongoose.Schema({
  orderId: {
    type: String,
    required: true,
    unique: true,
  },
  orderNumber: {
    type: String,
    required: true,
  },
  returnId: {
    type: String,
    default: '',
  },
  userId: {
    type: String,
    default: '',
  },
  customerName: {
    type: String,
    default: 'Customer',
  },
  customerEmail: {
    type: String,
    default: '',
  },
  customerPhone: {
    type: String,
    default: '',
  },
  productSummary: {
    type: String,
    default: '',
  },
  status: {
    type: String,
    enum: ['open', 'approved', 'rejected', 'closed'],
    default: 'open',
  },
  decisionNote: {
    type: String,
    default: '',
  },
  messages: {
    type: [refundChatMessageSchema],
    default: [],
  },
  lastMessageAt: {
    type: Date,
    default: Date.now,
  },
}, { timestamps: true });

refundChatSchema.index({ userId: 1, lastMessageAt: -1 });
refundChatSchema.index({ status: 1, lastMessageAt: -1 });

module.exports = mongoose.models.RefundChat || mongoose.model('RefundChat', refundChatSchema);
