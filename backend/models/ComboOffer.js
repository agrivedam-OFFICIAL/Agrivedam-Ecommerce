const mongoose = require('mongoose');

const comboOfferSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
  },
  subtitle: {
    type: String,
    default: '',
    trim: true,
  },
  badge: {
    type: String,
    default: 'COMBO SAVER',
    trim: true,
  },
  offerType: {
    type: String,
    enum: ['combo_bundle', 'multi_buy_discount', 'special_discount'],
    default: 'combo_bundle',
  },
  productIds: [{
    type: String,
    required: true,
  }],
  discountType: {
    type: String,
    enum: ['fixed_price', 'percent', 'flat'],
    default: 'fixed_price',
  },
  discountValue: {
    type: Number,
    required: true,
    min: 0,
  },
  minProducts: {
    type: Number,
    default: 2,
    min: 1,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  showOnHome: {
    type: Boolean,
    default: true,
  },
  validUntil: {
    type: Date,
    default: null,
  },
  order: {
    type: Number,
    default: 0,
  },
  createdBy: {
    id: { type: String, default: '' },
    name: { type: String, default: 'Admin' },
    role: { type: String, default: 'admin' },
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('ComboOffer', comboOfferSchema);
