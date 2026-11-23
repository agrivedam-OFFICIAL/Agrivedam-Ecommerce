const mongoose = require('mongoose');

const FeedbackSchema = new mongoose.Schema({
  userName: {
    type: String,
    required: true,
    trim: true
  },
  userEmail: {
    type: String,
    required: true,
    trim: true,
    lowercase: true
  },
  orderId: {
    type: String,
    default: ''
  },
  orderNumber: {
    type: String,
    default: ''
  },
  productId: {
    type: String,
    default: ''
  },
  productName: {
    type: String,
    required: true,
    trim: true
  },
  productImage: {
    type: String,
    default: ''
  },
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5
  },
  comment: {
    type: String,
    required: true,
    trim: true
  },
  status: {
    type: String,
    enum: ['approved', 'hidden'],
    default: 'approved'
  },
  isPinned: {
    type: Boolean,
    default: false
  },
  videoUrl: {
    type: String,
    default: '',
    trim: true
  },
  isVideoReview: {
    type: Boolean,
    default: false
  },
  showOnHome: {
    type: Boolean,
    default: false
  },
  customerCity: {
    type: String,
    default: '',
    trim: true
  },
  thumbnailUrl: {
    type: String,
    default: '',
    trim: true
  }
}, { timestamps: true });

module.exports = mongoose.models.Feedback || mongoose.model('Feedback', FeedbackSchema);
