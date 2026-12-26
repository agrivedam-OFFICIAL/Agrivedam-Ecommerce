const mongoose = require('mongoose');

const otpSessionSchema = new mongoose.Schema({
  phone: {
    type: String,
    required: true,
    index: true,
    trim: true,
  },
  provider: {
    type: String,
    default: '2factor',
  },
  providerSessionId: {
    type: String,
    required: true,
  },
  attempts: {
    type: Number,
    default: 0,
  },
  maxAttempts: {
    type: Number,
    default: 5,
  },
  used: {
    type: Boolean,
    default: false,
  },
  invalidated: {
    type: Boolean,
    default: false,
  },
  ipAddress: {
    type: String,
    default: '',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  expiresAt: {
    type: Date,
    required: true,
    index: { expires: 0 }, // MongoDB TTL: auto-deletes expired OTP session docs
  },
});

otpSessionSchema.index({ phone: 1, createdAt: -1 });

module.exports = mongoose.model('OtpSession', otpSessionSchema);
