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
    enum: ['standard', 'bestseller', 'new_arrival', 'both'],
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

  rating: {
    type: Number,
    default: 4.8,
  },
  numReviews: {
    type: Number,
    default: 124,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  }
});

// Calculate discounted price before saving if discountPercent provided
productSchema.pre('save', function(next) {
  if (this.originalPrice && this.discountPercent >= 0) {
    if (this.discountPercent > 0) {
      this.price = Math.round(this.originalPrice - (this.originalPrice * this.discountPercent / 100));
    } else if (!this.price) {
      this.price = this.originalPrice;
    }
  }
  this.inStock = this.stock > 0;
  next();
});

module.exports = mongoose.model('Product', productSchema);
