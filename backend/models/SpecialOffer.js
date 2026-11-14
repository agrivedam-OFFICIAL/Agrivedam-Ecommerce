const mongoose = require('mongoose');

const SpecialOfferSchema = new mongoose.Schema({
  topStripText: {
    type: String,
    default: '100% Traditional Vedic Bilona Ghee, Stone-ground Flour & Spices'
  },
  freeDeliveryText: {
    type: String,
    default: 'Free Delivery over ₹999'
  },
  freeDeliveryThreshold: {
    type: Number,
    default: 999
  },
  promoBadge: {
    type: String,
    default: 'SPECIAL VEDIC OFFER'
  },
  feedbackSectionVisible: {
    type: Boolean,
    default: true
  },
  feedbackMode: {
    type: String,
    enum: ['auto', 'fixed'],
    default: 'auto'
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, { timestamps: true });

module.exports = mongoose.models.SpecialOffer || mongoose.model('SpecialOffer', SpecialOfferSchema);
