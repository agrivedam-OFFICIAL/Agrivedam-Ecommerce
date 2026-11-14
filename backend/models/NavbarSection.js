const mongoose = require('mongoose');

const navbarSectionSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
  },
  url: {
    type: String,
    required: true,
    trim: true,
  },
  badge: {
    type: String,
    default: '', // e.g. "Hot", "Pure A2", "Organic", "New"
  },
  order: {
    type: Number,
    default: 0,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  highlight: {
    type: Boolean,
    default: false,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  }
});

module.exports = mongoose.model('NavbarSection', navbarSectionSchema);
