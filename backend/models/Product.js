const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: {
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
  category: {
    type: String,
    required: true,
  },
  categoryId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
  },
  description: {
    type: String,
    required: true,
  },
  benefits: {
    type: [String],
    default: [],
  },
  origin: {
    type: String,
    default: 'Organic Farms of India',
  },
  ingredients: {
    type: String,
    default: '100% Pure & Natural',
  },
  originalPrice: {
    type: Number,
    required: true,
    min: 0,
  },
  discountPercent: {
    type: Number,
    default: 0,
    min: 0,
    max: 100,
  },
  price: {
    type: Number,
    required: true,
    min: 0,
  },
  unit: {
    type: String,
    default: '1 Unit',
  },
  stock: {
    type: Number,
    required: true,
    default: 50,
    min: 0,
  },
  inStock: {
    type: Boolean,
    default: true,
  },
  images: [{
    type: String,
    required: true,
  }],
  featured: {
    type: Boolean,
    default: false,
  },
  section: {
    type: String,
    enum: ['standard', 'featured', 'bestseller', 'new_arrival', 'trending', 'high_demand', 'both'],
    default: 'standard',
  },
  isBestseller: {
    type: Boolean,
    default: false,
  },
  isNewArrival: {
    type: Boolean,
    default: false,
  },
  isTrending: {
    type: Boolean,
    default: false,
  },
  isHighDemand: {
    type: Boolean,
    default: false,
  },
  badge: {
    type: String,
    default: '', // e.g. "Bestseller", "Vedic Purity", "Flat 20% Off", "Organic"
  },
  // 1. Basic Product Information
  sku: { type: String, default: '', trim: true },
  brand: { type: String, default: 'Agrivedam', trim: true },
  subCategory: { type: String, default: '', trim: true },
  tags: { type: [String], default: [] },

  // 2. Pricing Information
  taxPercent: { type: Number, default: 5, min: 0 },
  hsnCode: { type: String, default: '', trim: true },
  costPrice: { type: Number, default: 0, min: 0 },
  isCodAvailable: { type: Boolean, default: true },

  // 3. Product Specifications & Pack Variants
  netQuantity: { type: String, default: '', trim: true },
  quantityUnit: { type: String, default: 'Gram (g)', trim: true },
  variants: [{
    weight: { type: String, default: '', trim: true }, // e.g. "100", "200", "500", "1"
    unit: { type: String, default: 'Gram (g)', trim: true }, // e.g. "Gram (g)", "Kilogram (kg)"
    label: { type: String, default: '', trim: true }, // e.g. "100 Gram (g)"
    price: { type: Number, required: true },
    originalPrice: { type: Number, default: 0 },
    discountPercent: { type: Number, default: 0 },
    sku: { type: String, default: '', trim: true },
    stock: { type: Number, default: 50 },
    pendingReturnStock: { type: Number, default: 0, min: 0 },
    nonSellableStock: { type: Number, default: 0, min: 0 },
    isDefault: { type: Boolean, default: false }
  }],
  productType: { type: String, default: 'Premium', trim: true },
  productForm: { type: String, default: 'Solid', trim: true }, // Powder / Liquid / Solid / Paste
  packagingType: { type: String, default: 'Jar', trim: true }, // Pouch / Bottle / Jar / Box / Glass Jar
  countryOfOrigin: { type: String, default: 'India', trim: true },
  manufacturerName: { type: String, default: 'Agrivedam Organics Pvt Ltd', trim: true },
  shelfLife: { type: String, default: '12 Months', trim: true },
  storageInstructions: { type: String, default: 'Store in a cool, dry place away from direct sunlight', trim: true },

  // 4. Inventory Information
  stockStatus: { type: String, enum: ['In Stock', 'Out of Stock'], default: 'In Stock' },
  minStockAlert: { type: Number, default: 10, min: 0 },
  pendingReturnStock: { type: Number, default: 0, min: 0 },
  nonSellableStock: { type: Number, default: 0, min: 0 },
  returnable: { type: Boolean, default: true },
  barcode: { type: String, default: '', trim: true },
  batchNumber: { type: String, default: '', trim: true },

  // 5. Manufacturing & Expiry Information
  manufacturingDate: { type: String, default: '', trim: true },
  expiryDate: { type: String, default: '', trim: true },
  bestBefore: { type: String, default: '12 Months', trim: true },
  fssaiLicense: { type: String, default: '', trim: true },

  // 6. Shipping Information
  productWeight: { type: String, default: '', trim: true },
  packageLength: { type: String, default: '', trim: true },
  packageWidth: { type: String, default: '', trim: true },
  packageHeight: { type: String, default: '', trim: true },
  shippingClass: { type: String, default: 'Standard', trim: true },
  freeShipping: { type: Boolean, default: false },
  shippingCharge: { type: Number, default: 0, min: 0 },

  // 7. Ingredient Certificates & Lab Test Report (PDF, JPG, PNG)
  ingredientCertificates: [{
    id: { type: String, default: '' },
    ingredientName: { type: String, default: '', trim: true },
    documentUrl: { type: String, default: '', trim: true },
    fileName: { type: String, default: '', trim: true },
    fileType: { type: String, default: '', trim: true },
    sizeBytes: { type: Number, default: 0 },
    uploadedAt: { type: String, default: '' },
  }],
  labTestReport: {
    documentUrl: { type: String, default: '', trim: true },
    fileName: { type: String, default: '', trim: true },
    fileType: { type: String, default: '', trim: true },
    sizeBytes: { type: Number, default: 0 },
    uploadedAt: { type: String, default: '' },
  },

  // Publishing status & Draft saving (Module 03)
  status: {
    type: String,
    enum: ['draft', 'published'],
    default: 'published',
  },
  publishedAt: {
    type: Date,
    default: null,
  },

  // SEO Settings & Permanent Slug Redirects (Module 03)
  previousSlugs: {
    type: [String],
    default: [],
  },
  seo: {
    title: { type: String, default: '', trim: true },
    metaDescription: { type: String, default: '', trim: true },
    canonicalUrl: { type: String, default: '', trim: true },
    imageAlt: { type: String, default: '', trim: true },
    socialTitle: { type: String, default: '', trim: true },
    socialDescription: { type: String, default: '', trim: true },
    socialImage: { type: String, default: '', trim: true },
  },

  // Structured Product Media (Primary, Hover, Gallery, Video) (Module 03)
  primaryImage: {
    url: { type: String, default: '' },
    originalUrl: { type: String, default: '' },
    webpUrl: { type: String, default: '' },
    avifUrl: { type: String, default: '' },
    responsiveUrls: { type: mongoose.Schema.Types.Mixed, default: {} },
    width: { type: Number, default: 0 },
    height: { type: Number, default: 0 },
    sizeBytes: { type: Number, default: 0 },
    aspectRatio: { type: String, default: '' },
    fitMode: { type: String, enum: ['cover', 'contain'], default: 'contain' },
    alt: { type: String, default: '' },
  },
  hoverImage: {
    url: { type: String, default: '' },
    originalUrl: { type: String, default: '' },
    webpUrl: { type: String, default: '' },
    avifUrl: { type: String, default: '' },
    responsiveUrls: { type: mongoose.Schema.Types.Mixed, default: {} },
    width: { type: Number, default: 0 },
    height: { type: Number, default: 0 },
    sizeBytes: { type: Number, default: 0 },
    aspectRatio: { type: String, default: '' },
    fitMode: { type: String, enum: ['cover', 'contain'], default: 'contain' },
    alt: { type: String, default: '' },
  },
  galleryImages: [{
    url: { type: String, default: '' },
    originalUrl: { type: String, default: '' },
    webpUrl: { type: String, default: '' },
    avifUrl: { type: String, default: '' },
    responsiveUrls: { type: mongoose.Schema.Types.Mixed, default: {} },
    width: { type: Number, default: 0 },
    height: { type: Number, default: 0 },
    sizeBytes: { type: Number, default: 0 },
    aspectRatio: { type: String, default: '' },
    fitMode: { type: String, enum: ['cover', 'contain'], default: 'contain' },
    alt: { type: String, default: '' },
    order: { type: Number, default: 0 },
  }],
  productVideo: {
    sourceType: { type: String, enum: ['none', 'upload', 'url'], default: 'none' },
    url: { type: String, default: '' },
    embedUrl: { type: String, default: '' },
    thumbnailUrl: { type: String, default: '' },
    width: { type: Number, default: 0 },
    height: { type: Number, default: 0 },
    durationSeconds: { type: Number, default: 0 },
    sizeBytes: { type: Number, default: 0 },
    format: { type: String, default: '' },
  },

  rating: {
    type: Number,
    default: 0,
  },
  numReviews: {
    type: Number,
    default: 0,
  },
  writtenReviewCount: {
    type: Number,
    default: 0,
  },
  ratingDistribution: {
    type: mongoose.Schema.Types.Mixed,
    default: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
  },
  lastModifiedBy: {
    id: { type: String, default: '' },
    name: { type: String, default: '' },
    role: { type: String, default: '' },
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  }
});

// Calculate discounted price in exact integer paise when price is omitted, and clear stale discountPercent
productSchema.pre('save', function(next) {
  if (this.originalPrice > 0) {
    if (!this.price && this.discountPercent > 0) {
      const origPaise = Math.round(this.originalPrice * 100);
      const discPaise = Math.round((origPaise * this.discountPercent) / 100);
      this.price = (origPaise - discPaise) / 100;
    } else if (!this.price) {
      this.price = this.originalPrice;
    }
  }
  if (this.originalPrice > 0 && this.price > 0) {
    const origPaise = Math.round(this.originalPrice * 100);
    const sellPaise = Math.round(this.price * 100);
    this.discountPercent = origPaise > sellPaise ? Math.round(((origPaise - sellPaise) / origPaise) * 100) : 0;
  }
  if (Array.isArray(this.variants)) {
    this.variants.forEach((v) => {
      const origVPaise = Math.round((Number(v.originalPrice) || 0) * 100);
      const sellVPaise = Math.round((Number(v.price) || 0) * 100);
      if (origVPaise > 0 && sellVPaise > 0) {
        v.discountPercent = origVPaise > sellVPaise ? Math.round(((origVPaise - sellVPaise) / origVPaise) * 100) : 0;
      } else {
        v.discountPercent = 0;
      }
    });
  }
  this.inStock = this.stock > 0;
  next();
});

module.exports = mongoose.model('Product', productSchema);
