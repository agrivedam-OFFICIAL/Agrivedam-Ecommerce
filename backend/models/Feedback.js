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
  productSlug: {
    type: String,
    default: '',
    trim: true,
    lowercase: true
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
  userId: {
    type: String,
    default: ''
  },
  isVerifiedPurchase: {
    type: Boolean,
    default: false
  },
  rating: {
    type: Number,
    default: 0,
    min: 0,
    max: 5
  },
  comment: {
    type: String,
    default: '',
    trim: true
  },
  media: [{
    type: {
      type: String,
      enum: ['image', 'video'],
      default: 'image'
    },
    url: { type: String, default: '' },
    thumbnailUrl: { type: String, default: '' }
  }],
  status: {
    type: String,
    enum: ['approved', 'pending', 'flagged', 'rejected', 'hidden'],
    default: 'approved'
  },
  moderationReason: {
    type: String,
    default: '',
    trim: true
  },
  moderatedBy: {
    id: { type: String, default: '' },
    name: { type: String, default: '' },
    role: { type: String, default: '' }
  },
  moderatedAt: {
    type: Date,
    default: null
  },
  adminReply: {
    text: { type: String, default: '', trim: true },
    repliedBy: { type: String, default: '' },
    repliedByRole: { type: String, default: '' },
    repliedAt: { type: Date, default: null }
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
