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
    required: true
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
  subheading: {
    type: String,
    default: ''
  },
  heading: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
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
