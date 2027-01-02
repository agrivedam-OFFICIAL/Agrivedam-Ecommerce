const mongoose = require('mongoose');

const blogConfigSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'default',
      unique: true,
      trim: true,
    },
    hero: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({
        badge: '',
        heading: '',
        description: '',
        desktopImageUrl: '',
        mobileImageUrl: '',
        imageAlt: '',
        ctaText: '',
        ctaLink: '',
      }),
    },
    farmBanner: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({
        visible: false,
        heading: '',
        description: '',
        desktopImageUrl: '',
        mobileImageUrl: '',
        imageAlt: '',
        ctaText: '',
        ctaLink: '/farm-life',
      }),
    },
    seo: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({
        metaTitle: '',
        metaDescription: '',
        canonicalUrl: '',
        ogImageUrl: '',
      }),
    },
    categories: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
    sections: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
    featuredBlogIds: {
      type: [String],
      default: [],
    },
    layoutDraft: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    layoutPublished: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    layoutPublishedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('BlogConfig', blogConfigSchema);
