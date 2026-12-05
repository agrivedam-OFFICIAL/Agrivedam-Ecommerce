const mongoose = require('mongoose');

const blogSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
  },
  slug: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  mediaType: {
    type: String,
    enum: ['image', 'video'],
    default: 'image',
  },
  mediaUrl: {
    type: String,
    required: true,
    trim: true,
  },
  imageAlt: {
    type: String,
    default: '',
    trim: true,
  },
  headingLine: {
    type: String,
    default: '',
    trim: true,
  },
  excerpt: {
    type: String,
    default: '',
    trim: true,
  },
  description: {
    type: String,
    required: true,
  },
  seoDescription: {
    type: String,
    default: '',
    trim: true,
  },
  category: {
    type: String,
    default: 'Organic & Ayurveda',
    trim: true,
  },
  author: {
    type: String,
    default: 'Agrivedam Team',
    trim: true,
  },
  readTime: {
    type: String,
    default: '3 min read',
  },
  publishDate: {
    type: Date,
    default: Date.now,
  },
  status: {
    type: String,
    enum: ['draft', 'scheduled', 'published', 'unpublished'],
    default: 'published',
  },
  scheduledAt: {
    type: Date,
    default: null,
  },
  isPublished: {
    type: Boolean,
    default: true,
  },
  isFeatured: {
    type: Boolean,
    default: false,
  },
  displayOrder: {
    type: Number,
    default: 0,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  }
});

// Keep updatedAt and isPublished synchronized
blogSchema.pre('save', function (next) {
  this.updatedAt = Date.now();
  if (this.status === 'published') this.isPublished = true;
  else if (this.status === 'draft' || this.status === 'unpublished') this.isPublished = false;
  next();
});

module.exports = mongoose.model('Blog', blogSchema);
