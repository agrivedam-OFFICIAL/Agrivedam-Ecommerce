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
  mobileLayout: {
    heading: { type: String, default: '' },
    description: { type: String, default: '' },
    buttonText: { type: String, default: '' },
    buttonLink: { type: String, default: '' },
    showHeading: { type: Boolean, default: true },
    showDescription: { type: Boolean, default: true },
    showButton: { type: Boolean, default: true },
    headingFontSize: { type: Number, default: 22 },
    descriptionFontSize: { type: Number, default: 13 },
    buttonFontSize: { type: Number, default: 13 },
    textColor: { type: String, default: '#01422E' },
    textAlign: { type: String, enum: ['left', 'center', 'right'], default: 'left' },
    buttonBgColor: { type: String, default: '#01422E' },
    buttonTextColor: { type: String, default: '#FFFFFF' },
    headingLeft: { type: Number, default: 5 },
    headingTop: { type: Number, default: 18 },
    descriptionLeft: { type: Number, default: 5 },
    descriptionTop: { type: Number, default: 44 },
    buttonLeft: { type: Number, default: 5 },
    buttonTop: { type: Number, default: 68 },
    maxWidthPct: { type: Number, default: 58 },
  },
  desktopLayout: {
    showBadge: { type: Boolean, default: true },
    showHeading: { type: Boolean, default: true },
    showDescription: { type: Boolean, default: true },
    showButton: { type: Boolean, default: true },
    badgeLeft: { type: Number, default: 5 },
    badgeTop: { type: Number, default: 14 },
    headingLeft: { type: Number, default: 5 },
    headingTop: { type: Number, default: 23 },
    descriptionLeft: { type: Number, default: 5 },
    descriptionTop: { type: Number, default: 52 },
    buttonLeft: { type: Number, default: 5 },
    buttonTop: { type: Number, default: 72 },
    maxWidthPct: { type: Number, default: 29 },
    textColor: { type: String, default: '#01422E' },
    buttonBgColor: { type: String, default: '#01422E' },
    buttonTextColor: { type: String, default: '#FFFFFF' },
    buttonWidth: { type: Number, default: 150 },
    buttonHeight: { type: Number, default: 44 },
    buttonRadius: { type: Number, default: 10 },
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
