const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const addressSchema = new mongoose.Schema({
  _id: {
    type: String,
    default: () => new mongoose.Types.ObjectId().toString()
  },
  fullName: { type: String, default: '' },
  phone: { type: String, default: '' },
  street: { type: String, default: '' },
  city: { type: String, default: '' },
  state: { type: String, default: '' },
  pincode: { type: String, default: '' },
  country: { type: String, default: 'India' },
  tag: { type: String, default: 'Home' },
  isDefault: { type: Boolean, default: false }
}, { _id: false });

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    default: '',
    trim: true,
  },
  email: {
    type: String,
    required: false,
    unique: true,
    sparse: true,
    lowercase: true,
    trim: true,
  },
  password: {
    type: String,
    default: '',
  },
  phone: {
    type: String,
    default: '',
  },
  phoneNormalized: {
    type: String,
    default: undefined,
    trim: true,
  },
  phoneVerifiedAt: {
    type: Date,
    default: null,
  },
  lastLoginAt: {
    type: Date,
    default: null,
  },
  role: {
    type: String,
    enum: ['user', 'admin', 'head', 'manager'],
    default: 'user',
  },
  employeeId: {
    type: String,
    default: '',
    trim: true,
  },
  accountStatus: {
    type: String,
    enum: ['active', 'suspended', 'blocked', 'deactivated', 'deletion_requested'],
    default: 'active',
  },
  tokenVersion: {
    type: Number,
    default: 0,
  },
  roleCategories: {
    type: [String],
    default: [],
  },
  // Granular action-level permission overrides: { [moduleKey]: { view, add, edit, delete, export, approve } }
  modulePermissions: {
    type: mongoose.Schema.Types.Mixed,
    default: {},
  },
  assignedModules: {
    type: [String],
    default: [],
  },
  returnDuties: {
    type: [String],
    default: ['view', 'review', 'pickup', 'inspection'],
  },
  refundApprovalLimit: {
    type: Number,
    default: 2500,
  },
  accessExpiresAt: {
    type: Date,
    default: null,
  },
  createdBy: {
    type: String,
    default: '',
  },
  createdByName: {
    type: String,
    default: '',
  },
  invitationTokenHash: {
    type: String,
    default: '',
  },
  invitationExpiresAt: {
    type: Date,
    default: null,
  },
  resetRequest: {
    requested: { type: Boolean, default: false },
    requestedAt: { type: Date, default: null },
    reason: { type: String, default: '' },
    approvedTokenHash: { type: String, default: '' },
    approvedExpiresAt: { type: Date, default: null },
    approvedBy: { type: String, default: '' },
    approvedByName: { type: String, default: '' },
  },
  mfaEnabled: {
    type: Boolean,
    default: false,
  },
  mfaSecret: {
    type: String,
    default: '',
  },
  isBlocked: {
    type: Boolean,
    default: false,
  },
  address: {
    street: { type: String, default: '' },
    city: { type: String, default: '' },
    state: { type: String, default: '' },
    pincode: { type: String, default: '' },
    country: { type: String, default: 'India' },
  },
  addresses: [addressSchema],
  wishlist: {
    type: Array,
    default: []
  },
  cart: {
    type: Array,
    default: []
  },
  appliedCoupon: {
    type: Object,
    default: null
  },
  isPhoneVerified: {
    type: Boolean,
    default: true
  },
  isEmailVerified: {
    type: Boolean,
    default: true
  },
  wallet: {
    balance: {
      type: Number,
      default: 250
    },
    transactions: {
      type: Array,
      default: [
        {
          id: 'wt_welcome_01',
          type: 'credit',
          amount: 250,
          description: 'Welcome Vedic Purity Store Credit',
          date: new Date().toISOString()
        }
      ]
    }
  },
  gstDetails: {
    gstin: { type: String, default: '' },
    businessName: { type: String, default: '' },
    billingAddress: { type: String, default: '' }
  },
  privacySettings: {
    emailConsent: { type: Boolean, default: true },
    smsConsent: { type: Boolean, default: true },
    whatsappConsent: { type: Boolean, default: true },
    marketingConsent: { type: Boolean, default: false }
  },
  themePreference: {
    type: String,
    enum: ['light', 'dark', 'system'],
    default: 'light'
  },
  deletionRequested: {
    status: { type: Boolean, default: false },
    requestedAt: { type: Date, default: null }
  },
  loginOtp: {
    code: { type: String, default: null },
    expiresAt: { type: Date, default: null },
    identifier: { type: String, default: null },
    type: { type: String, default: 'mobile' }
  },
  resetOtp: {
    type: String,
    default: null,
  },
  resetOtpExpires: {
    type: Date,
    default: null,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  }
});

userSchema.index(
  { phoneNormalized: 1 },
  {
    unique: true,
    partialFilterExpression: {
      role: 'user',
      phoneNormalized: { $type: 'string', $gt: '' },
    },
    name: 'unique_verified_phone_normalized',
  }
);

userSchema.pre('save', async function(next) {
  const roleLower = String(this.role || '').toLowerCase();
  if (['admin', 'head', 'manager'].includes(roleLower)) {
    // Do not assign phoneNormalized on staff accounts so multiple employees/heads
    // can share an office/company phone without colliding with each other or customers.
    this.phoneNormalized = undefined;
  } else if (this.isModified('phone')) {
    const digits = String(this.phone || '').replace(/\D/g, '');
    this.phoneNormalized = digits.length >= 10 ? digits.slice(-10) : undefined;
  }
  if (!this.password || !this.isModified('password')) return next();
  if (
    typeof this.password === 'string' &&
    (this.password.startsWith('$2a$') ||
     this.password.startsWith('$2b$') ||
     this.password.startsWith('$2y$') ||
     /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(this.password))
  ) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = async function(enteredPassword) {
  if (!this.password) return false;
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
