const mongoose = require('mongoose');

const whatsAppSettingsSchema = new mongoose.Schema({
  key: {
    type: String,
    default: 'default',
    unique: true,
  },
  enabled: {
    type: Boolean,
    default: true,
  },
  provider: {
    type: String,
    default: 'msg91',
  },
  receiverNumber: {
    type: String,
    default: '+919610058300',
    trim: true,
  },
  senderNumber: {
    type: String,
    default: '',
    trim: true,
  },
  templateName: {
    type: String,
    default: 'agrivedam_admin_new_order',
    trim: true,
  },
  templateLanguage: {
    type: String,
    default: 'en',
    trim: true,
  },
  newOrderEnabled: {
    type: Boolean,
    default: true,
  },
  codOrderEnabled: {
    type: Boolean,
    default: true,
  },
  onlinePaidEnabled: {
    type: Boolean,
    default: true,
  },
  failedPaymentEnabled: {
    type: Boolean,
    default: false,
  },
  cancellationEnabled: {
    type: Boolean,
    default: false,
  },
  autoRetry: {
    type: Boolean,
    default: true,
  },
  maxRetries: {
    type: Number,
    default: 3,
    min: 1,
    max: 5,
  },
  updatedBy: {
    type: String,
    default: 'System',
  },
}, { timestamps: true });

module.exports = mongoose.models.WhatsAppSettings || mongoose.model('WhatsAppSettings', whatsAppSettingsSchema);
