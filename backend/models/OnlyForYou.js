const mongoose = require('mongoose');

const OnlyForYouSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  category: {
    type: String,
    default: '',
    trim: true
  },
  description: {
    type: String,
    required: true,
    trim: true
  },
  image: {
    type: String,
    required: true,
    trim: true
  },
  price: {
    type: Number,
    default: 0
  },
  originalPrice: {
    type: Number,
    default: 0
  },
  discountPercent: {
    type: Number,
    default: 0
  },
  weight: {
    type: String,
    default: ''
  },
  badge: {
    type: String,
    default: ''
  },
  features: {
    type: [String],
    default: ['100% Purity Certified', 'Zero Chemical Preservatives', 'Fresh Direct Farm Batch', 'Lab Tested Quality']
  },
  buttonText: {
    type: String,
    default: 'Buy Now'
  },
  buttonLink: {
    type: String,
    default: '/products'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  order: {
    type: Number,
    default: 0
  }
}, { timestamps: true });

module.exports = mongoose.model('OnlyForYou', OnlyForYouSchema);
