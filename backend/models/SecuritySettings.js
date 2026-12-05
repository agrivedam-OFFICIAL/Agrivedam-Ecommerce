const mongoose = require('mongoose');

const securitySettingsSchema = new mongoose.Schema({
  key: {
    type: String,
    default: 'primary',
    unique: true,
  },
  officialCompanyEmail: {
    type: String,
    default: '',
    trim: true,
    lowercase: true,
  },
  // Stored hashed only; never persisted or returned as plaintext
  officialOtpHash: {
    type: String,
    default: '',
  },
  officialOtpPurpose: {
    type: String,
    default: '',
  },
  officialOtpExpiresAt: {
    type: Date,
    default: null,
  },
  officialOtpAttempts: {
    type: Number,
    default: 0,
  },
  officialOtpLastSentAt: {
    type: Date,
    default: null,
  },
  headAlertPrefs: {
    inAppEnabled: { type: Boolean, default: true },
    emailEnabled: { type: Boolean, default: true },
    alertOnRoleChange: { type: Boolean, default: true },
    alertOnBlockOrDelete: { type: Boolean, default: true },
    alertOnPriceOrTax: { type: Boolean, default: true },
    alertOnRefunds: { type: Boolean, default: true },
    alertOnExports: { type: Boolean, default: true },
    alertOnFailedAuth: { type: Boolean, default: true },
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.models.SecuritySettings || mongoose.model('SecuritySettings', securitySettingsSchema);
