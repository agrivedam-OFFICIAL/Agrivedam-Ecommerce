const mongoose = require('mongoose');

const heroSlideSchema = new mongoose.Schema({
  slideNumber: {
    type: Number,
    required: true,
    unique: true
  },
  mediaType: {
    type: String,
    enum: ['image', 'video'],
    default: 'image'
  },
  mediaUrl: {
    type: String,
    default: ''
  },
  mobileMediaType: {
    type: String,
    enum: ['image', 'video', ''],
    default: ''
  },
  mobileMediaUrl: {
    type: String,
    default: ''
  },
  mobileImageAlt: {
    type: String,
    default: ''
  },
  mobileHotspot: {
    enabled: { type: Boolean, default: true },
    left: { type: Number, default: 3.8 },
    top: { type: Number, default: 60.7 },
    width: { type: Number, default: 16.8 },
    height: { type: Number, default: 7 },
    link: { type: String, default: '/products' },
    ariaLabel: { type: String, default: 'Shop Now' }
  },
  subheading: {
    type: String,
    default: ''
  },
  heading: {
    type: String,
    default: ''
  },
  description: {
    type: String,
    default: ''
  },
  buttonText: {
    type: String,
    default: ''
  },
  buttonLink: {
    type: String,
    default: ''
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('HeroSlide', heroSlideSchema);
