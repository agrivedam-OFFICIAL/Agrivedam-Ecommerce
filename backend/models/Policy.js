const mongoose = require('mongoose');

const policySchema = new mongoose.Schema({
  privacyPolicy: {
    type: String,
    default: ''
  },
  termsOfService: {
    type: String,
    default: ''
  },
  shippingPolicy: {
    type: String,
    default: ''
  },
  refundPolicy: {
    type: String,
    default: ''
  },
  returnPolicy: {
    type: String,
    default: ''
  },
  cancellationPolicy: {
    type: String,
    default: ''
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

module.exports = mongoose.models.Policy || mongoose.model('Policy', policySchema);
