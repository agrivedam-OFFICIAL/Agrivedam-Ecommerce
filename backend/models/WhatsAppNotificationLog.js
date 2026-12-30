const mongoose = require('mongoose');

const whatsAppNotificationLogSchema = new mongoose.Schema({
  orderId: {
    type: String,
    default: '',
    index: true,
  },
  orderNumber: {
    type: String,
    default: '',
    index: true,
  },
  eventType: {
    type: String,
    enum: ['new_order', 'manual_resend', 'cancellation', 'failed_payment', 'test'],
    default: 'new_order',
  },
  recipientNumber: {
    type: String,
    default: '',
  },
  senderNumber: {
    type: String,
    default: '',
  },
  templateName: {
    type: String,
    default: 'agrivedam_admin_new_order',
  },
  provider: {
    type: String,
    default: 'msg91',
  },
  messageId: {
    type: String,
    default: '',
    index: true,
  },
  status: {
    type: String,
    enum: ['Pending', 'Sent', 'Delivered', 'Read', 'Failed', 'Skipped'],
    default: 'Pending',
  },
  attempts: {
    type: Number,
    default: 0,
  },
  failureReason: {
    type: String,
    default: '',
  },
  payloadPreview: {
    type: String,
    default: '',
  },
  webhookPayload: {
    type: mongoose.Schema.Types.Mixed,
    default: null,
  },
  sentAt: {
    type: Date,
    default: null,
  },
  deliveredAt: {
    type: Date,
    default: null,
  },
  readAt: {
    type: Date,
    default: null,
  },
}, { timestamps: true });

module.exports = mongoose.models.WhatsAppNotificationLog || mongoose.model('WhatsAppNotificationLog', whatsAppNotificationLogSchema);
