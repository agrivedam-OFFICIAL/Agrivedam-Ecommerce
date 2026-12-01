const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { getIsConnected } = require('../config/db');

// Mongoose Models
const UserModel = require('../models/User');
const CategoryModel = require('../models/Category');
const ProductModel = require('../models/Product');
const NavbarModel = require('../models/NavbarSection');
const OrderModel = require('../models/Order');
const HeroSlideModel = require('../models/HeroSlide');
const AboutContentModel = require('../models/AboutContent');
const OnlyForYouModel = require('../models/OnlyForYou');
const PolicyModel = require('../models/Policy');
const BlogModel = require('../models/Blog');
const DeliverySettingsModel = require('../models/DeliverySettings');
const AdminActivityLogModel = require('../models/AdminActivityLog');
const AlertStateModel = require('../models/AlertState');
const { generateDashboardOverview } = require('./dashboardAnalytics');

const DB_FILE = path.join(__dirname, '..', 'data', 'db_store.json');

// Ensure data dir exists
const dataDir = path.dirname(DB_FILE);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const initialSeedData = require('../data/seedData');

// Load or initialize local file db
function loadLocalDB() {
  if (fs.existsSync(DB_FILE)) {
    try {
      const content = fs.readFileSync(DB_FILE, 'utf-8');
      return JSON.parse(content);
    } catch (err) {
      console.error('Error reading db_store.json, reinitializing...', err);
    }
  }
  const defaultData = initialSeedData();
  saveLocalDB(defaultData);
  return defaultData;
}

function saveLocalDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

// Memory / JSON fallback store instance
let localDB = loadLocalDB();

// Storage Service Wrapper that seamlessly handles Mongoose OR Fallback
const Storage = {
  // ---- USERS ----
  async getUsers() {
    if (getIsConnected()) {
      try {
        return await UserModel.find().select('-password').sort({ createdAt: -1 });
      } catch (e) {
        console.warn('Fallback to local for getUsers:', e.message);
      }
    }
    return localDB.users.map(({ password, ...u }) => u);
  },

  async getUserById(id) {
    if (getIsConnected()) {
      try {
        return await UserModel.findById(id).select('-password');
      } catch (e) {
        console.warn('Fallback to local for getUserById');
      }
    }
    const user = localDB.users.find(u => u._id === id || u.id === id);
    if (!user) return null;
    const { password, ...safeUser } = user;
    return safeUser;
  },

  async toggleBlockUser(id) {
    if (getIsConnected()) {
      try {
        const user = await UserModel.findById(id);
        if (!user) return null;
        if (user.role === 'admin') throw new Error('Cannot block admin account');
        const nextBlocked = !Boolean(user.isBlocked);
        // Direct atomic update without calling save() to ensure password is NEVER touched or modified
        const updated = await UserModel.findByIdAndUpdate(
          id,
          { $set: { isBlocked: nextBlocked } },
          { new: true, runValidators: false }
        ).select('-password');
        return updated ? (updated.toObject ? updated.toObject() : updated) : null;
      } catch (e) {
        console.warn('Fallback to local for toggleBlockUser:', e.message);
      }
    }
    const idx = localDB.users.findIndex(u => u._id === id || u.id === id);
    if (idx !== -1) {
      if (localDB.users[idx].role === 'admin') throw new Error('Cannot block admin account');
      localDB.users[idx].isBlocked = !localDB.users[idx].isBlocked;
      saveLocalDB(localDB);
      const { password, ...safe } = localDB.users[idx];
      return safe;
    }
    return null;
  },

  async deleteUser(id) {
    let deleted = false;
    if (getIsConnected()) {
      try {
        const user = await UserModel.findById(id);
        if (user) {
          if (user.role === 'admin') throw new Error('Cannot delete admin account');
          await UserModel.findByIdAndDelete(id);
          deleted = true;
        }
      } catch (e) {
        console.warn('Fallback or error in deleteUser:', e.message);
      }
    }
    const idx = localDB.users.findIndex(u => String(u._id) === String(id) || String(u.id) === String(id));
    if (idx !== -1) {
      if (localDB.users[idx].role === 'admin') throw new Error('Cannot delete admin account');
      localDB.users.splice(idx, 1);
      saveLocalDB(localDB);
      deleted = true;
    }
    return deleted;
  },

  async getUserByEmail(email) {
    if (!email) return null;
    const cleanEmail = String(email).trim().toLowerCase();
    if (getIsConnected()) {
      try {
        return await UserModel.findOne({ email: cleanEmail });
      } catch (e) {
        console.warn('Fallback to local for getUserByEmail');
      }
    }
    return localDB.users.find(u => u.email.toLowerCase() === cleanEmail);
  },

  async hasAdmin() {
    if (getIsConnected()) {
      try {
        const count = await UserModel.countDocuments({ role: 'admin' });
        return count > 0;
      } catch (e) {
        console.warn('Fallback to local for hasAdmin');
      }
    }
    return (localDB.users || []).some(u => u.role === 'admin');
  },

  async setResetOtp(email) {
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    if (getIsConnected()) {
      try {
        const user = await UserModel.findOne({ email: email.toLowerCase() });
        if (!user) return null;
        user.resetOtp = otp;
        user.resetOtpExpires = expires;
        await user.save();
        return { user, otp };
      } catch (e) {
        console.warn('Fallback to local for setResetOtp');
      }
    }

    const idx = (localDB.users || []).findIndex(u => u.email.toLowerCase() === email.toLowerCase());
    if (idx === -1) return null;
    localDB.users[idx].resetOtp = otp;
    localDB.users[idx].resetOtpExpires = expires.toISOString();
    saveLocalDB(localDB);
    return { user: localDB.users[idx], otp };
  },

  async verifyOtpAndResetPassword(email, otp, newPassword) {
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    if (getIsConnected()) {
      try {
        const user = await UserModel.findOne({ email: email.toLowerCase() });
        if (!user) return { success: false, message: 'User not found' };
        if (!user.resetOtp || user.resetOtp !== otp.trim()) {
          return { success: false, message: 'Invalid OTP entered. Please check and try again.' };
        }
        if (new Date() > new Date(user.resetOtpExpires)) {
          return { success: false, message: 'OTP has expired. Please request a new OTP.' };
        }
        user.password = String(newPassword);
        user.resetOtp = null;
        user.resetOtpExpires = null;
        await user.save();
        return { success: true, message: 'Password reset successful!' };
      } catch (e) {
        console.warn('Fallback to local for reset password');
      }
    }

    const idx = (localDB.users || []).findIndex(u => u.email.toLowerCase() === email.toLowerCase());
    if (idx === -1) return { success: false, message: 'User not found' };
    const user = localDB.users[idx];
    if (!user.resetOtp || user.resetOtp !== otp.trim()) {
      return { success: false, message: 'Invalid OTP entered. Please check and try again.' };
    }
    if (new Date() > new Date(user.resetOtpExpires)) {
      return { success: false, message: 'OTP has expired. Please request a new OTP.' };
    }
    user.password = hashedPassword;
    user.resetOtp = null;
    user.resetOtpExpires = null;
    localDB.users[idx] = user;
    saveLocalDB(localDB);
    return { success: true, message: 'Password reset successful!' };
  },

  async verifyOtpAndGetUser(email, otp) {
    if (!email || !otp) {
      return { success: false, message: 'Email and 6-digit OTP are required.' };
    }

    const cleanOtp = String(otp).trim();

    if (getIsConnected()) {
      try {
        const user = await UserModel.findOne({ email: email.toLowerCase() });
        if (!user) return { success: false, message: 'User not found' };
        if (!user.resetOtp || user.resetOtp !== cleanOtp) {
          return { success: false, message: 'Invalid OTP entered. Please check your Gmail inbox and try again.' };
        }
        if (new Date() > new Date(user.resetOtpExpires)) {
          return { success: false, message: 'OTP has expired. Please request a new OTP.' };
        }
        user.resetOtp = null;
        user.resetOtpExpires = null;
        await user.save();
        return { success: true, user };
      } catch (e) {
        console.warn('Fallback to local for verifyOtpAndGetUser:', e.message);
      }
    }

    const idx = (localDB.users || []).findIndex(u => u.email.toLowerCase() === email.toLowerCase());
    if (idx === -1) return { success: false, message: 'User not found' };
    const user = localDB.users[idx];
    if (!user.resetOtp || user.resetOtp !== cleanOtp) {
      return { success: false, message: 'Invalid OTP entered. Please check your Gmail inbox and try again.' };
    }
    if (new Date() > new Date(user.resetOtpExpires)) {
      return { success: false, message: 'OTP has expired. Please request a new OTP.' };
    }
    user.resetOtp = null;
    user.resetOtpExpires = null;
    localDB.users[idx] = user;
    saveLocalDB(localDB);
    return { success: true, user };
  },

  async createUser(userData) {
    if (getIsConnected()) {
      try {
        const user = new UserModel(userData);
        await user.save();
        const obj = user.toObject();
        delete obj.password;
        return obj;
      } catch (e) {
        console.warn('Fallback to local for createUser');
      }
    }
    const hashedPassword = await bcrypt.hash(userData.password, 10);
    const newUser = {
      _id: 'user_' + Date.now() + Math.random().toString(36).substring(2, 7),
      name: userData.name,
      email: userData.email.toLowerCase(),
      password: hashedPassword,
      phone: userData.phone || '',
      role: userData.role || 'user',
      address: userData.address || { street: '', city: '', state: '', pincode: '', country: 'India' },
      addresses: userData.addresses || [],
      isPhoneVerified: userData.isPhoneVerified !== undefined ? Boolean(userData.isPhoneVerified) : true,
      isEmailVerified: userData.isEmailVerified !== undefined ? Boolean(userData.isEmailVerified) : true,
      wallet: userData.wallet || {
        balance: 250,
        transactions: [
          {
            id: 'wt_' + Date.now() + '_welcome',
            type: 'credit',
            amount: 250,
            description: 'Welcome Store Credit - Agrivedam Pure Living',
            date: new Date().toISOString()
          }
        ]
      },
      gstDetails: userData.gstDetails || { gstin: '', businessName: '', billingAddress: '' },
      privacySettings: userData.privacySettings || {
        emailConsent: true,
        smsConsent: true,
        whatsappConsent: true,
        marketingConsent: false
      },
      themePreference: userData.themePreference || 'light',
      isBlocked: false,
      wishlist: [],
      cart: [],
      loginOtp: null,
      deletionRequested: { status: false, requestedAt: null },
      createdAt: new Date().toISOString()
    };
    localDB.users.push(newUser);
    saveLocalDB(localDB);
    const { password, ...safeUser } = newUser;
    return safeUser;
  },

  async updateUserProfile(userId, { name, email, password, phone, address, addresses, gstDetails, privacySettings, themePreference }) {
    let hashedPassword = null;
    if (password !== undefined && password !== null && String(password).length > 0) {
      hashedPassword = await bcrypt.hash(String(password), 10);
    }

    if (getIsConnected()) {
      try {
        const user = await UserModel.findById(userId);
        if (!user) return null;
        if (name && name.trim()) user.name = name.trim();
        if (email && email.trim()) user.email = email.trim().toLowerCase();
        if (phone !== undefined) user.phone = phone;
        if (gstDetails !== undefined) {
          user.gstDetails = {
            gstin: (gstDetails?.gstin || '').trim().toUpperCase(),
            businessName: (gstDetails?.businessName || '').trim(),
            billingAddress: (gstDetails?.billingAddress || '').trim()
          };
        }
        if (privacySettings !== undefined) {
          user.privacySettings = {
            emailConsent: privacySettings.emailConsent !== undefined ? Boolean(privacySettings.emailConsent) : (user.privacySettings?.emailConsent ?? true),
            smsConsent: privacySettings.smsConsent !== undefined ? Boolean(privacySettings.smsConsent) : (user.privacySettings?.smsConsent ?? true),
            whatsappConsent: privacySettings.whatsappConsent !== undefined ? Boolean(privacySettings.whatsappConsent) : (user.privacySettings?.whatsappConsent ?? true),
            marketingConsent: privacySettings.marketingConsent !== undefined ? Boolean(privacySettings.marketingConsent) : (user.privacySettings?.marketingConsent ?? false)
          };
        }
        if (themePreference && ['light', 'dark', 'system'].includes(themePreference)) {
          user.themePreference = themePreference;
        }
        if (Array.isArray(addresses)) {
          user.addresses = addresses.map(a => ({
            _id: a._id ? String(a._id) : (a.id ? String(a.id) : new mongoose.Types.ObjectId().toString()),
            fullName: a.fullName || user.name || '',
            phone: a.phone || user.phone || '',
            street: a.street || '',
            city: a.city || '',
            state: a.state || '',
            pincode: a.pincode || '',
            country: a.country || 'India',
            tag: a.tag || 'Home',
            isDefault: Boolean(a.isDefault)
          }));
          const defaultAddr = user.addresses.find(a => a.isDefault) || user.addresses[0];
          if (defaultAddr) {
            user.address = {
              street: defaultAddr.street || '',
              city: defaultAddr.city || '',
              state: defaultAddr.state || '',
              pincode: defaultAddr.pincode || '',
              country: defaultAddr.country || 'India',
            };
          } else {
            user.address = {
              street: '',
              city: '',
              state: '',
              pincode: '',
              country: 'India',
            };
          }
        } else if (address) {
          user.address = {
            street: address.street !== undefined ? address.street : (user.address?.street || ''),
            city: address.city !== undefined ? address.city : (user.address?.city || ''),
            state: address.state !== undefined ? address.state : (user.address?.state || ''),
            pincode: address.pincode !== undefined ? address.pincode : (user.address?.pincode || ''),
            country: address.country !== undefined ? address.country : (user.address?.country || 'India'),
          };
        }
        if (password !== undefined && password !== null && String(password).length > 0) {
          user.password = String(password);
        }
        await user.save();
        const obj = user.toObject();
        delete obj.password;
        return obj;
      } catch (e) {
        console.warn('Fallback to local for updateUserProfile:', e.message);
      }
    }

    const idx = (localDB.users || []).findIndex(
      (u) => (u._id && u._id.toString() === userId.toString()) || (u.id && u.id.toString() === userId.toString())
    );
    if (idx === -1) return null;
    if (name && name.trim()) localDB.users[idx].name = name.trim();
    if (email && email.trim()) localDB.users[idx].email = email.trim().toLowerCase();
    if (phone !== undefined) localDB.users[idx].phone = phone;
    if (gstDetails !== undefined) {
      localDB.users[idx].gstDetails = {
        gstin: (gstDetails?.gstin || '').trim().toUpperCase(),
        businessName: (gstDetails?.businessName || '').trim(),
        billingAddress: (gstDetails?.billingAddress || '').trim()
      };
    }
    if (privacySettings !== undefined) {
      localDB.users[idx].privacySettings = {
        emailConsent: privacySettings.emailConsent !== undefined ? Boolean(privacySettings.emailConsent) : (localDB.users[idx].privacySettings?.emailConsent ?? true),
        smsConsent: privacySettings.smsConsent !== undefined ? Boolean(privacySettings.smsConsent) : (localDB.users[idx].privacySettings?.smsConsent ?? true),
        whatsappConsent: privacySettings.whatsappConsent !== undefined ? Boolean(privacySettings.whatsappConsent) : (localDB.users[idx].privacySettings?.whatsappConsent ?? true),
        marketingConsent: privacySettings.marketingConsent !== undefined ? Boolean(privacySettings.marketingConsent) : (localDB.users[idx].privacySettings?.marketingConsent ?? false)
      };
    }
    if (themePreference && ['light', 'dark', 'system'].includes(themePreference)) {
      localDB.users[idx].themePreference = themePreference;
    }
    if (Array.isArray(addresses)) {
      localDB.users[idx].addresses = addresses;
      const defaultAddr = addresses.find(a => a.isDefault) || addresses[0];
      if (defaultAddr) {
        localDB.users[idx].address = {
          street: defaultAddr.street || '',
          city: defaultAddr.city || '',
          state: defaultAddr.state || '',
          pincode: defaultAddr.pincode || '',
          country: defaultAddr.country || 'India',
        };
      } else {
        localDB.users[idx].address = {
          street: '',
          city: '',
          state: '',
          pincode: '',
          country: 'India',
        };
      }
    } else if (address) {
      localDB.users[idx].address = {
        street: address.street !== undefined ? address.street : (localDB.users[idx].address?.street || ''),
        city: address.city !== undefined ? address.city : (localDB.users[idx].address?.city || ''),
        state: address.state !== undefined ? address.state : (localDB.users[idx].address?.state || ''),
        pincode: address.pincode !== undefined ? address.pincode : (localDB.users[idx].address?.pincode || ''),
        country: address.country !== undefined ? address.country : (localDB.users[idx].address?.country || 'India'),
      };
    }
    if (hashedPassword) localDB.users[idx].password = hashedPassword;
    saveLocalDB(localDB);
    const { password: pwd, ...safeUser } = localDB.users[idx];
    return safeUser;
  },

  // ---- CATEGORIES ----
  async getCategories() {
    if (getIsConnected()) {
      try {
        return await CategoryModel.find().sort({ createdAt: -1 });
      } catch (e) {
        console.warn('Fallback to local for getCategories');
      }
    }
    return [...localDB.categories].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  },

  async getCategoryById(id) {
    if (getIsConnected()) {
      try {
        return await CategoryModel.findById(id);
      } catch (e) {}
    }
    return localDB.categories.find(c => c._id === id || c.id === id);
  },

  async createCategory(catData) {
    const slug = catData.slug || (catData.name || 'cat')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    if (getIsConnected()) {
      try {
        const cat = new CategoryModel({
          ...catData,
          slug,
        });
        return await cat.save();
      } catch (e) {
        console.warn('Fallback to local for createCategory:', e.message);
      }
    }
    const newCat = {
      _id: 'cat_' + Date.now() + Math.random().toString(36).substring(2, 6),
      name: catData.name,
      slug,
      description: catData.description || '',
      image: catData.image || '',
      bannerImage: catData.bannerImage || '',
      subcategories: Array.isArray(catData.subcategories) ? catData.subcategories.map(s => String(s).trim()).filter(Boolean) : [],
      isActive: catData.isActive !== false,
      order: Number(catData.order) || 0,
      createdAt: new Date().toISOString()
    };
    localDB.categories.unshift(newCat);
    saveLocalDB(localDB);
    return newCat;
  },

  async updateCategory(id, updateData) {
    if (getIsConnected()) {
      try {
        return await CategoryModel.findByIdAndUpdate(id, updateData, { new: true });
      } catch (e) {}
    }
    const index = localDB.categories.findIndex(c => c._id === id || c.id === id);
    if (index === -1) return null;
    localDB.categories[index] = { ...localDB.categories[index], ...updateData };
    saveLocalDB(localDB);
    return localDB.categories[index];
  },

  async deleteCategory(id) {
    if (getIsConnected()) {
      try {
        return await CategoryModel.findByIdAndDelete(id);
      } catch (e) {}
    }
    const initialLen = localDB.categories.length;
    localDB.categories = localDB.categories.filter(c => c._id !== id && c.id !== id);
    saveLocalDB(localDB);
    return localDB.categories.length < initialLen;
  },

  // ---- PRODUCTS ----
  async getProducts(query = {}) {
    if (getIsConnected()) {
      try {
        const filter = {};
        if (query.category) filter.category = query.category;
        if (query.featured) filter.featured = query.featured === 'true';
        if (query.search) {
          filter.$or = [
            { name: { $regex: query.search, $options: 'i' } },
            { description: { $regex: query.search, $options: 'i' } }
          ];
        }
        return await ProductModel.find(filter).sort({ createdAt: -1 });
      } catch (e) {
        console.warn('Fallback to local for getProducts');
      }
    }
    let list = [...localDB.products];
    if (query.category) {
      list = list.filter(p => p.category.toLowerCase() === query.category.toLowerCase());
    }
    if (query.featured === 'true') {
      list = list.filter(p => p.featured === true);
    }
    if (query.search) {
      const s = query.search.toLowerCase();
      list = list.filter(p => p.name.toLowerCase().includes(s) || (p.description && p.description.toLowerCase().includes(s)));
    }
    return list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  },

  async getProductById(id) {
    if (getIsConnected()) {
      try {
        return await ProductModel.findById(id);
      } catch (e) {}
    }
    return localDB.products.find(p => p._id === id || p.id === id || p.slug === id);
  },

  async createProduct(data) {
    const originalPrice = Number(data.originalPrice) || 0;
    const discountPercent = Number(data.discountPercent) || 0;
    const taxPercent = Number(data.taxPercent) || 0;
    let price = Number(data.price);
    if (!price || isNaN(price) || price <= 0) {
      const discounted = discountPercent > 0 ? (originalPrice - (originalPrice * discountPercent / 100)) : originalPrice;
      price = Math.round(discounted + (discounted * taxPercent / 100));
    }
    const stock = Number(data.stock) || 0;

    // Auto-sync Top Announcement Text when product has discount or sale
    if (discountPercent > 0 || (data.badge && data.badge.toUpperCase().includes('SALE'))) {
      try {
        const SpecialOfferModel = require('../models/SpecialOffer');
        SpecialOfferModel.findOne().then(async (settings) => {
          let s = settings || new SpecialOfferModel();
          const discText = discountPercent > 0 ? `${discountPercent}% OFF` : 'SPECIAL SALE';
          s.topStripText = `🔥 Special Deal: ${data.name || 'Organic Harvest'} at ${discText}! • 100% Traditional Vedic Bilona Ghee, Stone-ground Flour & Spices`;
          await s.save();
        }).catch(() => {});
      } catch (e) {}
    }
    const baseSlug = (data.slug || data.name || 'product')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const slug = `${baseSlug}-${Date.now().toString().slice(-4)}`;

    const images = Array.isArray(data.images) && data.images.length > 0
      ? data.images
      : (data.image ? [data.image] : ['/logo.png']);

    const benefits = Array.isArray(data.benefits)
      ? data.benefits
      : (data.benefits ? data.benefits.split(',').map(s => s.trim()).filter(Boolean) : []);

    const badge = data.badge !== undefined && data.badge !== null
      ? data.badge
      : (discountPercent > 0 ? `${discountPercent}% OFF` : '');

    const unit = data.unit || '1 Unit';
    const origin = data.origin || 'Vedic Organic Certified Farms';
    const ingredients = data.ingredients || '100% Pure, Zero Chemicals, No Preservatives';

    const section = data.section || (data.isBestseller ? 'bestseller' : data.isNewArrival ? 'new_arrival' : 'standard');
    const isBestseller = Boolean(data.isBestseller || section === 'bestseller' || section === 'both');
    const isNewArrival = Boolean(data.isNewArrival || section === 'new_arrival' || section === 'both');
    const featured = Boolean(data.featured || isBestseller);

    if (getIsConnected()) {
      try {
        const prod = new ProductModel({
          ...data,
          slug,
          originalPrice,
          discountPercent,
          price,
          unit,
          stock,
          inStock: stock > 0,
          images,
          benefits,
          badge,
          origin,
          ingredients,
          section,
          isBestseller,
          isNewArrival,
          featured,
        });
        return await prod.save();
      } catch (e) {
        console.warn('Fallback to local for createProduct:', e.message);
      }
    }

    const newProd = {
      ...data,
      _id: 'prod_' + Date.now() + Math.random().toString(36).substring(2, 6),
      name: data.name,
      slug,
      category: data.category,
      description: data.description || '',
      benefits,
      origin,
      ingredients,
      originalPrice,
      discountPercent,
      price,
      unit,
      stock,
      inStock: stock > 0,
      stockStatus: (data.stockStatus || (stock > 0 ? 'In Stock' : 'Out of Stock')),
      images,
      section,
      isBestseller,
      isNewArrival,
      featured,
      badge,
      rating: Number(data.rating) || 4.9,
      numReviews: Number(data.numReviews) || 120,
      createdAt: new Date().toISOString()
    };
    localDB.products.unshift(newProd);
    saveLocalDB(localDB);
    return newProd;
  },

  async updateProduct(id, data) {
    if (data.price !== undefined && data.price !== null && !isNaN(Number(data.price)) && Number(data.price) > 0) {
      data.price = Number(data.price);
    } else if (data.originalPrice !== undefined || data.discountPercent !== undefined) {
      const orig = Number(data.originalPrice);
      const disc = Number(data.discountPercent) || 0;
      const tax = Number(data.taxPercent) || 0;
      if (orig) {
        const discounted = disc > 0 ? (orig - (orig * disc / 100)) : orig;
        data.price = Math.round(discounted + (discounted * tax / 100));
      }
    }

    // Auto-sync Top Announcement Text when updated product has discount or sale
    if (Number(data.discountPercent) > 0 || (data.badge && data.badge.toUpperCase().includes('SALE'))) {
      try {
        const SpecialOfferModel = require('../models/SpecialOffer');
        SpecialOfferModel.findOne().then(async (settings) => {
          let s = settings || new SpecialOfferModel();
          const discText = Number(data.discountPercent) > 0 ? `${data.discountPercent}% OFF` : 'SPECIAL SALE';
          const prodName = data.name || 'Organic Harvest';
          s.topStripText = `🔥 Special Deal: ${prodName} at ${discText}! • 100% Traditional Vedic Bilona Ghee, Stone-ground Flour & Spices`;
          await s.save();
        }).catch(() => {});
      } catch (e) {}
    }
    if (data.stock !== undefined) {
      data.inStock = Number(data.stock) > 0;
    }
    if (data.section !== undefined || data.isBestseller !== undefined || data.isNewArrival !== undefined) {
      const section = data.section || (data.isBestseller ? 'bestseller' : data.isNewArrival ? 'new_arrival' : 'standard');
      data.section = section;
      data.isBestseller = Boolean(data.isBestseller || section === 'bestseller' || section === 'both');
      data.isNewArrival = Boolean(data.isNewArrival || section === 'new_arrival' || section === 'both');
      if (data.isBestseller) data.featured = true;
    }
    if (data.benefits && typeof data.benefits === 'string') {
      data.benefits = data.benefits.split(',').map(s => s.trim()).filter(Boolean);
    }
    if (data.images && !Array.isArray(data.images)) {
      data.images = [data.images];
    }

    if (getIsConnected()) {
      try {
        return await ProductModel.findByIdAndUpdate(id, data, { new: true });
      } catch (e) {
        console.warn('Fallback to local for updateProduct:', e.message);
      }
    }
    const index = localDB.products.findIndex(p => p._id === id || p.id === id);
    if (index === -1) return null;
    localDB.products[index] = { ...localDB.products[index], ...data };
    saveLocalDB(localDB);
    return localDB.products[index];
  },

  async deleteProduct(id) {
    if (getIsConnected()) {
      try {
        return await ProductModel.findByIdAndDelete(id);
      } catch (e) {}
    }
    const initialLen = localDB.products.length;
    localDB.products = localDB.products.filter(p => p._id !== id && p.id !== id);
    saveLocalDB(localDB);
    return localDB.products.length < initialLen;
  },

  // ---- NAVBAR SECTIONS ----
  async getNavbarSections() {
    if (getIsConnected()) {
      try {
        return await NavbarModel.find().sort({ order: 1 });
      } catch (e) {}
    }
    return (localDB.navbarSections || []).sort((a, b) => (a.order || 0) - (b.order || 0));
  },

  async createNavbarSection(data) {
    if (getIsConnected()) {
      try {
        const item = new NavbarModel(data);
        return await item.save();
      } catch (e) {}
    }
    const newItem = {
      _id: 'nav_' + Date.now() + Math.random().toString(36).substring(2, 6),
      title: data.title,
      url: data.url,
      badge: data.badge || '',
      order: Number(data.order) || (localDB.navbarSections ? localDB.navbarSections.length : 0),
      isActive: data.isActive !== false,
      highlight: Boolean(data.highlight),
      createdAt: new Date().toISOString()
    };
    if (!localDB.navbarSections) localDB.navbarSections = [];
    localDB.navbarSections.push(newItem);
    saveLocalDB(localDB);
    return newItem;
  },

  async updateNavbarSection(id, data) {
    if (getIsConnected()) {
      try {
        return await NavbarModel.findByIdAndUpdate(id, data, { new: true });
      } catch (e) {}
    }
    const index = (localDB.navbarSections || []).findIndex(n => n._id === id || n.id === id);
    if (index === -1) return null;
    localDB.navbarSections[index] = { ...localDB.navbarSections[index], ...data };
    saveLocalDB(localDB);
    return localDB.navbarSections[index];
  },

  async deleteNavbarSection(id) {
    if (getIsConnected()) {
      try {
        return await NavbarModel.findByIdAndDelete(id);
      } catch (e) {}
    }
    if (!localDB.navbarSections) return false;
    const initialLen = localDB.navbarSections.length;
    localDB.navbarSections = localDB.navbarSections.filter(n => n._id !== id && n.id !== id);
    saveLocalDB(localDB);
    return localDB.navbarSections.length < initialLen;
  },

  // ---- ORDERS & TRACKING ----
  async getOrders(filter = {}) {
    const normalizePhone = (p) => {
      const digits = String(p || '').replace(/\D/g, '');
      return digits.length >= 10 ? digits.slice(-10) : '';
    };
    const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    const hasUserFilter = Boolean(filter.userId || filter.userEmail || filter.userPhone);
    const cleanEmail = filter.userEmail ? String(filter.userEmail).trim().toLowerCase() : '';
    let cleanPhone = normalizePhone(filter.userPhone);
    if (!cleanPhone && cleanEmail && cleanEmail.endsWith('@customer.agrivedam.com')) {
      cleanPhone = normalizePhone(cleanEmail.split('@')[0]);
    }

    const matchesLocalOrder = (o) => {
      if (!hasUserFilter) return true;
      if (filter.userId && o.user && String(o.user) === String(filter.userId)) return true;
      if (cleanEmail && o.customerDetails && o.customerDetails.email) {
        if (String(o.customerDetails.email).trim().toLowerCase() === cleanEmail) return true;
      }
      if (cleanPhone && o.customerDetails && o.customerDetails.phone) {
        const orderEmail = String(o.customerDetails.email || '').trim().toLowerCase();
        if (orderEmail !== 'test@agrivedam.com' && normalizePhone(o.customerDetails.phone) === cleanPhone) return true;
      }
      return false;
    };

    if (getIsConnected()) {
      try {
        if (!hasUserFilter) {
          return await OrderModel.find({}).sort({ createdAt: -1 });
        }
        const orConditions = [];
        if (filter.userId && mongoose.isValidObjectId(filter.userId)) {
          orConditions.push({ user: filter.userId });
        }
        if (cleanEmail) {
          orConditions.push({ 'customerDetails.email': new RegExp(`^${escapeRegex(cleanEmail)}$`, 'i') });
        }
        if (cleanPhone) {
          orConditions.push({
            'customerDetails.phone': new RegExp(`${cleanPhone}$`),
            'customerDetails.email': { $ne: 'test@agrivedam.com' }
          });
        }
        if (orConditions.length > 0) {
          return await OrderModel.find({ $or: orConditions }).sort({ createdAt: -1 });
        }
        return [];
      } catch (e) {
        console.warn('Error querying orders from MongoDB, using local fallback:', e.message);
      }
    }

    return (localDB.orders || []).filter(matchesLocalOrder).sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  },

  async getOrderByNumber(orderNumber) {
    if (!orderNumber) return null;
    const clean = String(orderNumber).trim();
    if (getIsConnected()) {
      try {
        const query = {
          $or: [
            { orderNumber: clean },
            { orderNumber: `#${clean}` },
            { orderNumber: clean.replace(/^#/, '') },
            { trackingNumber: clean },
            { trackingNumber: new RegExp(`^${clean}$`, 'i') }
          ]
        };
        if (mongoose.isValidObjectId(clean)) {
          query.$or.push({ _id: clean });
        }
        return await OrderModel.findOne(query);
      } catch (e) {}
    }
    const cleanLower = clean.toLowerCase();
    return (localDB.orders || []).find(o => 
      (o.orderNumber && (o.orderNumber.toLowerCase() === cleanLower || o.orderNumber.replace(/^#/, '').toLowerCase() === cleanLower)) ||
      (o.trackingNumber && o.trackingNumber.toLowerCase() === cleanLower) ||
      (o._id && String(o._id) === clean)
    );
  },

  async generateUniqueOrderNumber() {
    while (true) {
      const rand = Math.floor(1000 + Math.random() * 9000);
      const timePart = Date.now().toString().slice(-6);
      const candidate = `AGRI-${timePart}${rand}`;
      let exists = false;
      if (getIsConnected()) {
        try {
          const found = await OrderModel.findOne({ orderNumber: candidate });
          if (found) exists = true;
        } catch (e) {}
      }
      if (!exists && Array.isArray(localDB.orders)) {
        exists = localDB.orders.some(o => o.orderNumber === candidate);
      }
      if (!exists) return candidate;
    }
  },

  async generateUniqueTrackingNumber() {
    while (true) {
      const rand = Math.floor(1000 + Math.random() * 9000);
      const timePart = Date.now().toString().slice(-6);
      const candidate = `AGRITRK${timePart}${rand}`;
      let exists = false;
      if (getIsConnected()) {
        try {
          const found = await OrderModel.findOne({ trackingNumber: candidate });
          if (found) exists = true;
        } catch (e) {}
      }
      if (!exists && Array.isArray(localDB.orders)) {
        exists = localDB.orders.some(o => o.trackingNumber === candidate);
      }
      if (!exists) return candidate;
    }
  },

  async createOrder(data) {
    const orderNumber = data.orderNumber || await this.generateUniqueOrderNumber();
    const trackingNumber = data.trackingNumber || await this.generateUniqueTrackingNumber();
    
    const initialTracking = [
      {
        status: 'Order Placed',
        location: 'Agrivedam Quality Assurance Center, Jaipur',
        note: 'Order confirmed and sent to packaging department.',
        timestamp: new Date().toISOString(),
        updatedBy: 'System'
      }
    ];

    if (getIsConnected()) {
      try {
        const order = new OrderModel({
          ...data,
          orderNumber,
          trackingNumber,
          walletAmountApplied: Number(data.walletAmountApplied || 0),
          gstDetails: data.gstDetails || { gstin: '', businessName: '', billingAddress: '' },
          currentStatus: 'Order Placed',
          trackingHistory: initialTracking,
        });
        const savedOrder = await order.save();

        if (Number(data.walletAmountApplied || 0) > 0 && data.user && data.user !== 'guest') {
          await this.debitWallet(data.user, Number(data.walletAmountApplied), `Applied to Order #${orderNumber}`, orderNumber);
        }

        // Decrement product stock quantities & mark Out of Stock if 0
        if (Array.isArray(data.items)) {
          for (const item of data.items) {
            const pid = item.productId || item.product || item._id || item.id;
            const qty = Math.max(1, Number(item.quantity) || 1);
            if (!pid) continue;
            try {
              const prod = await ProductModel.findById(pid);
              if (prod) {
                const newStock = Math.max(0, Number(prod.stock || 0) - qty);
                prod.stock = newStock;
                if (newStock <= 0) {
                  prod.inStock = false;
                  prod.stockStatus = 'Out of Stock';
                }
                await prod.save();
              }
            } catch (stockErr) {
              console.warn('Stock decrement warning:', stockErr.message);
            }
          }
        }

        return savedOrder;
      } catch (e) {}
    }

    const newOrder = {
      _id: 'ord_' + Date.now() + Math.random().toString(36).substring(2, 6),
      orderNumber,
      trackingNumber,
      user: data.user || 'guest',
      customerDetails: data.customerDetails,
      items: data.items,
      subtotal: data.subtotal,
      deliveryCharge: data.deliveryCharge || 0,
      discountAmount: data.discountAmount || 0,
      walletAmountApplied: Number(data.walletAmountApplied || 0),
      gstDetails: data.gstDetails || { gstin: '', businessName: '', billingAddress: '' },
      totalAmount: data.totalAmount,
      paymentMethod: data.paymentMethod || 'COD',
      paymentStatus: data.paymentStatus || (data.paymentMethod === 'COD' ? 'Pending' : 'Completed'),
      refundStatus: 'None',
      refundMethod: 'none',
      refundAmount: 0,
      currentStatus: 'Order Placed',
      courierPartner: data.courierPartner || 'Agrivedam Express & Cold Chain',
      estimatedDelivery: 'Within 3 - 5 Business Days',
      trackingHistory: initialTracking,
      createdAt: new Date().toISOString()
    };
    if (!localDB.orders) localDB.orders = [];
    localDB.orders.unshift(newOrder);

    if (Number(data.walletAmountApplied || 0) > 0 && data.user && data.user !== 'guest') {
      await this.debitWallet(data.user, Number(data.walletAmountApplied), `Applied to Order #${orderNumber}`, orderNumber);
    }

    if (Array.isArray(data.items) && Array.isArray(localDB.products)) {
      for (const item of data.items) {
        const pid = item.productId || item.product || item._id || item.id;
        const qty = Math.max(1, Number(item.quantity) || 1);
        if (!pid) continue;
        const pIdx = localDB.products.findIndex(
          (p) => (p._id && p._id.toString() === pid.toString()) || (p.id && p.id.toString() === pid.toString())
        );
        if (pIdx !== -1) {
          const newStock = Math.max(0, Number(localDB.products[pIdx].stock || 0) - qty);
          localDB.products[pIdx].stock = newStock;
          if (newStock <= 0) {
            localDB.products[pIdx].inStock = false;
            localDB.products[pIdx].stockStatus = 'Out of Stock';
          }
        }
      }
    }

    saveLocalDB(localDB);
    return newOrder;
  },

  async updateOrderTracking(orderIdOrNumber, updateInfo) {
    // updateInfo: { status, location, note, courierPartner, estimatedDelivery, paymentStatus, trackingNumber, cancellationReason, initiatorType, actorId, actorName, actorRole, refundStatus, refundMethod, refundAmount, refundReference, returnStatus, returnAmount, returnReason }
    const statusNote = updateInfo.note || `Status updated to ${updateInfo.status}`;
    const location = updateInfo.location || 'Hub';
    const timestamp = new Date().toISOString();

    const newHistoryEntry = {
      status: updateInfo.status,
      location,
      note: statusNote,
      timestamp,
      updatedBy: updateInfo.updatedBy || updateInfo.actorName || 'Admin'
    };

    const applyOrderUpdates = (order) => {
      const prevStatus = order.currentStatus || 'Order Placed';
      order.currentStatus = updateInfo.status || prevStatus;
      if (updateInfo.courierPartner !== undefined) order.courierPartner = updateInfo.courierPartner;
      if (updateInfo.estimatedDelivery !== undefined) order.estimatedDelivery = updateInfo.estimatedDelivery;
      if (updateInfo.paymentStatus !== undefined) order.paymentStatus = updateInfo.paymentStatus;
      if (updateInfo.trackingNumber !== undefined) order.trackingNumber = String(updateInfo.trackingNumber).trim();

      if (updateInfo.status === 'Shipped' && !order.dispatchedAt) {
        order.dispatchedAt = new Date();
      }

      if (updateInfo.status === 'Cancelled' && prevStatus !== 'Cancelled') {
        order.cancelledAt = new Date();
        const roleNorm = String(updateInfo.actorRole || '').toLowerCase();
        const resolvedInitiator = updateInfo.initiatorType && ['Manager', 'Head', 'Customer', 'System', 'Other'].includes(updateInfo.initiatorType)
          ? updateInfo.initiatorType
          : (roleNorm === 'manager' ? 'Manager' : 'Head');
        const reasonText = updateInfo.cancellationReason || updateInfo.note || 'Cancelled from admin panel';
        order.cancellationReason = reasonText;
        order.cancellationDetails = {
          initiatorType: resolvedInitiator,
          actorId: String(updateInfo.actorId || ''),
          actorName: updateInfo.actorName || updateInfo.updatedBy || 'Admin',
          reason: reasonText,
          previousStatus: prevStatus,
        };
      }

      if (updateInfo.refundStatus) {
        order.refundStatus = updateInfo.refundStatus;
        if (updateInfo.refundMethod) order.refundMethod = updateInfo.refundMethod;
        if (updateInfo.refundAmount !== undefined) order.refundAmount = Number(updateInfo.refundAmount) || 0;
        if (updateInfo.refundReference !== undefined) order.refundReference = updateInfo.refundReference;
        if (['Requested', 'Approved'].includes(updateInfo.refundStatus) && !order.refundRequestedAt) {
          order.refundRequestedAt = new Date();
        }
        if (updateInfo.refundStatus === 'Refunded' && !order.refundedAt) {
          order.refundedAt = new Date();
        }
      }

      if (updateInfo.returnStatus) {
        order.returnStatus = updateInfo.returnStatus;
        if (updateInfo.returnAmount !== undefined) order.returnAmount = Number(updateInfo.returnAmount) || 0;
        if (updateInfo.returnReason !== undefined) order.returnReason = updateInfo.returnReason;
        if (['Requested', 'Approved'].includes(updateInfo.returnStatus) && !order.returnRequestedAt) {
          order.returnRequestedAt = new Date();
        }
        if (updateInfo.returnStatus === 'Completed' && !order.returnedAt) {
          order.returnedAt = new Date();
        }
      }

      if (!Array.isArray(order.trackingHistory)) order.trackingHistory = [];
      order.trackingHistory.push(newHistoryEntry);
      return prevStatus;
    };

    if (getIsConnected()) {
      try {
        const order = await OrderModel.findOne({
          $or: [{ _id: mongoose.isValidObjectId(orderIdOrNumber) ? orderIdOrNumber : null }, { orderNumber: orderIdOrNumber }]
        });
        if (order) {
          const prevStatus = applyOrderUpdates(order);
          const saved = await order.save();
          await this.logAdminActivity({
            actionType: saved.currentStatus === 'Cancelled' && prevStatus !== 'Cancelled' ? 'ORDER_CANCELLED' : 'TRACKING_UPDATED',
            actorId: String(updateInfo.actorId || ''),
            actorName: updateInfo.actorName || updateInfo.updatedBy || 'Admin',
            actorRole: updateInfo.actorRole || 'admin',
            entityType: 'Order',
            entityId: String(saved._id),
            entityRef: saved.orderNumber,
            summary: `Order #${saved.orderNumber}: ${prevStatus} → ${saved.currentStatus}${updateInfo.trackingNumber ? ` (AWB: ${updateInfo.trackingNumber})` : ''}`,
            details: {
              previousStatus: prevStatus,
              newStatus: saved.currentStatus,
              paymentStatus: saved.paymentStatus,
              refundStatus: saved.refundStatus,
              returnStatus: saved.returnStatus,
              reason: saved.cancellationReason || updateInfo.note || '',
            }
          });
          return saved;
        }
      } catch (e) {}
    }

    const index = (localDB.orders || []).findIndex(o => o._id === orderIdOrNumber || o.orderNumber === orderIdOrNumber);
    if (index === -1) return null;

    const order = localDB.orders[index];
    const prevStatus = applyOrderUpdates(order);

    localDB.orders[index] = order;
    saveLocalDB(localDB);
    await this.logAdminActivity({
      actionType: order.currentStatus === 'Cancelled' && prevStatus !== 'Cancelled' ? 'ORDER_CANCELLED' : 'TRACKING_UPDATED',
      actorId: String(updateInfo.actorId || ''),
      actorName: updateInfo.actorName || updateInfo.updatedBy || 'Admin',
      actorRole: updateInfo.actorRole || 'admin',
      entityType: 'Order',
      entityId: String(order._id),
      entityRef: order.orderNumber,
      summary: `Order #${order.orderNumber}: ${prevStatus} → ${order.currentStatus}`,
      details: { previousStatus: prevStatus, newStatus: order.currentStatus }
    });
    return order;
  },

  async deleteOrder(id) {
    let deleted = false;
    if (getIsConnected()) {
      try {
        const query = mongoose.Types.ObjectId.isValid(id) ? { _id: id } : { orderNumber: id };
        const res = await OrderModel.findOneAndDelete(query);
        if (res) deleted = true;
      } catch (e) {
        console.warn('Error deleting order in DB:', e.message);
      }
    }
    const idx = (localDB.orders || []).findIndex(o => String(o._id) === String(id) || String(o.orderNumber) === String(id));
    if (idx !== -1) {
      localDB.orders.splice(idx, 1);
      saveLocalDB(localDB);
      deleted = true;
    }
    return deleted;
  },

  // ---- HERO SLIDES (CONFIGURED IN ADMIN) ----
  async getHeroSlides() {
    if (getIsConnected()) {
      try {
        const slides = await HeroSlideModel.find().sort({ slideNumber: 1 });
        return slides || [];
      } catch (e) {
        console.warn('Hero slides DB error, falling back:', e.message);
      }
    }
    return localDB.heroSlides || [];
  },

  async updateHeroSlide(slideNumber, updateData) {
    const num = Number(slideNumber);
    if (getIsConnected()) {
      try {
        const updated = await HeroSlideModel.findOneAndUpdate(
          { slideNumber: num },
          { $set: updateData },
          { new: true, upsert: true }
        );
        return updated;
      } catch (e) {
        console.warn('Update hero slide DB error:', e.message);
      }
    }

    if (!localDB.heroSlides) {
      await this.getHeroSlides();
    }
    const idx = localDB.heroSlides.findIndex(s => s.slideNumber === num);
    if (idx !== -1) {
      localDB.heroSlides[idx] = { ...localDB.heroSlides[idx], ...updateData, slideNumber: num };
    } else {
      localDB.heroSlides.push({ ...updateData, slideNumber: num });
    }
    saveLocalDB(localDB);
    return localDB.heroSlides.find(s => s.slideNumber === num);
  },

  // ---- ABOUT PAGE CONTENT ----
  async getAboutContent() {
    const defaultAbout = {
      // Section 1: About Us (Company)
      aboutTag: 'ABOUT AGRIVEDAM',
      aboutTitle: 'Pure Farm-to-Kitchen Vedic Staples',
      aboutSubtitle: 'Reviving traditional unadulterated staples, prepared with sacred integrity and delivered fresh to conscious homes.',
      aboutStory: 'Agrivedam was born with a single mission: to eliminate industrial shortcuts, chemical preservatives, and adulterants from everyday Indian kitchens. We bring back authentic single-origin Vedic Bilona Ghee, natural stone-ground chakki flours, and cold-pounded aromatic spices, directly connecting conscious families with certified organic farms.',
      aboutValues: [
        '100% Unadulterated & Natural Purity',
        'Direct Sourcing from Organic Farms',
        'Zero Synthetic Additives & Preservatives',
        'Traditional Vedic Preparation Methods'
      ],
      aboutGallery: [
        {
          url: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80',
          caption: 'Farm-Fresh Harvest'
        },
        {
          url: 'https://images.unsplash.com/photo-1589923188900-85dae523342b?auto=format&fit=crop&w=800&q=80',
          caption: 'Pure Organic Farming'
        },
        {
          url: 'https://images.unsplash.com/photo-1628088062854-d1870b4553da?auto=format&fit=crop&w=800&q=80',
          caption: 'Handcrafted Packaging'
        },
        {
          url: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=800&q=80',
          caption: 'Natural Indian Spices'
        }
      ],

      // Section 2: Farm Life (Farm Life & Processing with Images and Videos)
      farmLifeTag: 'OUR SACRED FARMS',
      farmLifeTitle: 'Farm Life & Traditional Processing',
      farmLifeSubtitle: 'Step into our natural gaushalas and organic fields where traditional Indian wisdom comes alive daily.',
      farmLifeStory: 'Our farm life is rooted in reverence for nature. Native Gir cows graze freely on lush green herb-rich pastures with calves fed first. Milk is naturally cultured in earthen clay pots and churned with wooden bilonas at sunrise. Grains are cold-milled on slow emery stones below 35°C to preserve vital nutrition, and sun-dried spices are hand-pounded without losing essential volatile oils.',
      farmLifeMedia: [
        {
          type: 'image',
          url: 'https://images.unsplash.com/photo-1500595046743-cd271d694d30?auto=format&fit=crop&w=800&q=80',
          title: 'Free-Range Indigenous Grazing'
        },
        {
          type: 'video',
          url: 'https://assets.mixkit.co/videos/preview/mixkit-pouring-fresh-milk-into-a-glass-42994-large.mp4',
          title: 'Traditional Pure Milk Processing'
        },
        {
          type: 'image',
          url: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=800&q=80',
          title: 'Stone Ground Emery Chakki Milling'
        },
        {
          type: 'video',
          url: 'https://assets.mixkit.co/videos/preview/mixkit-hands-of-a-baker-kneading-dough-42993-large.mp4',
          title: 'Fresh Traditional Farm Life'
        }
      ],
      farmLifeRoutine: [
        {
          badge: 'Ahimsa Care',
          title: 'Native Gir Pasture Grazing & Gaushala Care',
          description: 'Our indigenous Gir cows graze freely on lush green herb-rich pastures with calves drinking their fill first. Treated with sacred love and herbal nutrition.'
        },
        {
          badge: 'Sunrise Churning',
          title: 'Clay Pot Culturing & Wooden Bilona',
          description: 'A2 milk is naturally set into curd in earthen handis overnight. Churned bi-directionally with wooden bilonas at dawn to extract fresh, aromatic makkhan.'
        },
        {
          badge: 'Cold Milling',
          title: 'Slow Emery Stone Chakki Milling (<35°C)',
          description: 'Whole wheat and heritage grains are milled on natural stone wheels at ultra-low RPM. Low temperatures ensure the germ, fiber, and vital vitamins stay intact.'
        },
        {
          badge: 'Pure Masale',
          title: 'Natural Sun-Drying & Gentle Masala Pounding',
          description: 'Organic whole spices are solar-dried naturally and pounded in slow pestle mortars, locking in pure volatile essential oils and rich culinary aromas.'
        }
      ],
      farmLifeHighlights: [
        '100% Free-Range Indigenous Cows',
        'Zero Synthetic Fertilizers or Pesticides',
        'Slow Wooden Bilona Churned Butterfat',
        'Direct Doorstep Consignment from Organic Farms'
      ],
      farmCertificates: [
        {
          id: 'cert_jaivik',
          title: 'Jaivik Bharat & NPOP Organic Certification',
          issuer: 'Ministry of Commerce & Industry, Govt. of India',
          certNumber: 'NPOP/NAB/0014/IND-2024',
          description: 'Official national certification guaranteeing 100% chemical-free organic farming practices without synthetic pesticides or GM seeds.',
          image: 'https://images.unsplash.com/photo-1589365278144-c9e705f843ba?auto=format&fit=crop&w=800&q=80',
          issuedYear: '2026'
        },
        {
          id: 'cert_fssai',
          title: 'FSSAI Central Food Safety & Hygiene License',
          issuer: 'Food Safety and Standards Authority of India',
          certNumber: 'FSSAI Lic. No. 10022011000452',
          description: 'Government certified food standard ensuring hygienic handling, pure processing, and strict adherence to natural food safety standards.',
          image: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?auto=format&fit=crop&w=800&q=80',
          issuedYear: '2026'
        },
        {
          id: 'cert_nabl',
          title: 'NABL Accredited Chemical & Heavy Metal Lab Analysis',
          issuer: 'National Accreditation Board for Testing Laboratories',
          certNumber: 'NABL/TC-7892/LAB-2026',
          description: 'Independent laboratory test report confirming zero synthetic preservatives, no pesticide residue, and zero heavy metal contamination (<0.001 ppm).',
          image: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=800&q=80',
          issuedYear: '2026'
        },
        {
          id: 'cert_gir',
          title: 'A2 Gir Cow Indigenous Breed & Ahimsa Dairy Certification',
          issuer: 'National Bureau of Animal Genetic Resources & Vedic Council',
          certNumber: 'NBAGR-A2-DESI-9921',
          description: 'Certified 100% pure indigenous Bos Indicus Gir cow lineage, cruelty-free pasture grazing, and traditional Ahimsa calves-first dairy protocol.',
          image: 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=800&q=80',
          issuedYear: '2026'
        }
      ],

      // Know Your Farms Specification (PDF Design & Controls)
      knowYourFarmsHero: {
        tag: 'FROM OUR FARMS TO YOUR PLATE',
        title: 'Know Your Farms',
        subtitle: 'Discover the journey behind your everyday food.',
        ctaText: 'Explore our journey',
        ctaLink: '#journey',
        image: 'https://images.unsplash.com/photo-1500595046743-cd271d694d30?auto=format&fit=crop&w=1600&q=80'
      },
      rootsAndResponsibility: {
        tag: 'WHERE GOODNESS BEGINS',
        title: 'Where Goodness Begins',
        heading: 'Our Roots, Our Responsibility',
        text: 'At Agrivedam, our farms are not commercial factories — they are sacred living sanctuaries. We partner exclusively with certified organic generational farmers who treat the soil as mother earth. From ethical Ahimsa cow care where calves drink their fill first, to heritage seed preservation and chemical-free hand harvesting, every grain and drop of ghee carries pure life energy.',
        image: 'https://images.unsplash.com/photo-1595974482597-4b8da8879bc5?auto=format&fit=crop&w=1000&q=80'
      },
      farmToPlateJourney: [
        {
          step: '01',
          title: 'Farm selection',
          description: 'Fertile chemical-free soil tested for zero pesticide residue and pure groundwater.'
        },
        {
          step: '02',
          title: 'Cultivation',
          description: 'Indigenous non-GMO heritage seeds nurtured with organic compost and solar warmth.'
        },
        {
          step: '03',
          title: 'Harvesting',
          description: 'Hand-picked at peak natural maturity with sacred Vedic rituals and care.'
        },
        {
          step: '04',
          title: 'Processing',
          description: 'Cold stone-milling below 35°C and wooden bilona churning in earthen clay pots.'
        },
        {
          step: '05',
          title: 'Quality checks',
          description: 'Strict batch-wise NABL accredited laboratory testing for 100% chemical-free purity.'
        },
        {
          step: '06',
          title: 'Packaging & delivery',
          description: 'Aroma-sealed food-grade packaging delivered fresh direct to conscious families.'
        }
      ],
      farmersStories: {
        title: 'Meet the People Behind Your Food',
        heading: 'Guardians of Natural Wisdom',
        description: 'Behind every harvest is a dedicated farming family preserving sustainable natural agriculture across Rajasthan, Gujarat, and Madhya Pradesh.',
        image: 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=1000&q=80',
        farmers: [
          {
            name: 'Ramkishan Ji & Family',
            location: 'Shekhawati, Rajasthan',
            role: 'Desi Gir Cow Ahimsa Gaushala & Bilona Ghee',
            story: 'Caring for 80+ indigenous Gir cows in free-grazing natural pastures, practicing traditional sunrise clay pot bilona churning.'
          },
          {
            name: 'Devendra Patel',
            location: 'Sehore, Madhya Pradesh',
            role: 'Certified Sharbati & Khapli Wheat Cultivator',
            story: '3rd generation organic farmer cultivating unpolished ancient grains with zero synthetic chemical fertilizers or pesticides.'
          }
        ]
      },
      productJourneys: [
        {
          category: 'Atta',
          title: 'Grain selection, milling and packing.',
          image: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=800&q=80',
          details: 'Heritage Sharbati and Khapli wheat grains are solar-dried, triple-sieved, and milled on slow emery stones below 35°C to preserve vital bran and wheat germ.'
        },
        {
          category: 'Ghee',
          title: 'Milk sourcing and preparation process.',
          image: 'https://images.unsplash.com/photo-1628088062854-d1870b4553da?auto=format&fit=crop&w=800&q=80',
          details: 'Pure A2 milk is boiled over cow-dung embers, cultured into curd in clay handis, and churned bi-directionally with wooden bilonas at dawn.'
        },
        {
          category: 'Oils',
          title: 'Seed sourcing and extraction process.',
          image: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=800&q=80',
          details: 'Certified organic mustard, groundnut, and sesame seeds are slowly crushed in traditional wooden kohlus (lakdi ghani) without friction heat.'
        },
        {
          category: 'Pulses & Spices',
          title: 'Cleaning, sorting and preparation.',
          image: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=800&q=80',
          details: 'Native lentils and sun-dried spices are graded by hand, unpolished, and stone pounded in gentle mortar cycles to retain natural essential oils.'
        }
      ],
      qualityTransparency: [
        {
          title: 'Ingredient sourcing',
          description: 'Direct procurement from certified organic farmer clusters with complete soil and seed traceability.'
        },
        {
          title: 'Quality checks',
          description: 'Every consignment undergoes multi-parameter NABL lab analysis testing for zero pesticide residue.'
        },
        {
          title: 'Responsible packaging',
          description: 'Aroma-lock airtight glass jars and eco-friendly moisture-proof kraft liners.'
        }
      ],
      farmCloserLook: {
        title: 'A Closer Look at Our Farms',
        subtitle: 'Experience the daily rhythm of our organic Gaushalas and sun-drenched harvest fields.',
        videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-pouring-fresh-milk-into-a-glass-42994-large.mp4',
        coverImage: 'https://images.unsplash.com/photo-1500595046743-cd271d694d30?auto=format&fit=crop&w=1200&q=80',
        gallery: [
          {
            url: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80',
            title: 'Farm Harvest'
          },
          {
            url: 'https://images.unsplash.com/photo-1589923188900-85dae523342b?auto=format&fit=crop&w=800&q=80',
            title: 'Natural Fields'
          },
          {
            url: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=800&q=80',
            title: 'Organic Purity'
          }
        ]
      },
      farmConversion: {
        heading: 'Good Food Starts at the Source.',
        buttonText: 'Explore Our Products',
        buttonUrl: '/products'
      }
    };

    if (getIsConnected()) {
      try {
        const content = await AboutContentModel.findOne();
        return content || defaultAbout;
      } catch (e) {
        console.warn('About content DB error:', e.message);
      }
    }

    if (!localDB.aboutContent) {
      localDB.aboutContent = defaultAbout;
      saveLocalDB(localDB);
    }
    return localDB.aboutContent;
  },

  async updateAboutContent(updateData) {
    if (getIsConnected()) {
      try {
        let content = await AboutContentModel.findOne();
        if (!content) {
          content = await AboutContentModel.create(updateData);
        } else {
          content = await AboutContentModel.findOneAndUpdate({}, { $set: updateData }, { new: true });
        }
        return content;
      } catch (e) {
        console.warn('Update about content DB error:', e.message);
      }
    }

    localDB.aboutContent = { ...(localDB.aboutContent || {}), ...updateData };
    saveLocalDB(localDB);
    return localDB.aboutContent;
  },

  // ---- ONLY FOR YOU (CONTROLLED BY ADMIN) ----
  async getOnlyForYouItems() {
    if (getIsConnected()) {
      try {
        const items = await OnlyForYouModel.find().sort({ order: 1, createdAt: -1 });
        return items || [];
      } catch (e) {
        console.warn('Fallback to local for getOnlyForYouItems:', e.message);
      }
    }
    return localDB.onlyForYou || [];
  },

  async createOnlyForYouItem(itemData) {
    if (getIsConnected()) {
      try {
        return await OnlyForYouModel.create(itemData);
      } catch (e) {
        console.warn('Create only-for-you DB error:', e.message);
      }
    }

    if (!localDB.onlyForYou) localDB.onlyForYou = [];
    const newItem = {
      _id: 'ofy_' + Date.now(),
      ...itemData,
      createdAt: new Date().toISOString()
    };
    localDB.onlyForYou.push(newItem);
    saveLocalDB(localDB);
    return newItem;
  },

  async updateOnlyForYouItem(id, updateData) {
    if (getIsConnected()) {
      try {
        return await OnlyForYouModel.findByIdAndUpdate(id, { $set: updateData }, { new: true });
      } catch (e) {
        console.warn('Update only-for-you DB error:', e.message);
      }
    }

    if (!localDB.onlyForYou) localDB.onlyForYou = [];
    const index = localDB.onlyForYou.findIndex(i => i._id === id || i.id === id);
    if (index === -1) return null;
    localDB.onlyForYou[index] = { ...localDB.onlyForYou[index], ...updateData };
    saveLocalDB(localDB);
    return localDB.onlyForYou[index];
  },

  async deleteOnlyForYouItem(id) {
    if (getIsConnected()) {
      try {
        await OnlyForYouModel.findByIdAndDelete(id);
        return true;
      } catch (e) {
        console.warn('Delete only-for-you DB error:', e.message);
      }
    }

    if (!localDB.onlyForYou) return true;
    localDB.onlyForYou = localDB.onlyForYou.filter(i => i._id !== id && i.id !== id);
    saveLocalDB(localDB);
    return true;
  },

  // ---- POLICY MANAGEMENT (PRIVACY, TERMS, SHIPPING) ----
  async getPolicies() {
    const defaultPolicies = {
      privacyPolicy: `At Agrivedam, we respect your privacy and are committed to protecting your personal information. When you place an order or create an account, we collect your name, phone number, email address, and delivery destination solely to process your orders and communicate delivery updates. We never sell, rent, or trade your personal details with third-party marketers. All payment transactions are encrypted using industry-standard SSL technology.`,
      termsOfService: `Welcome to Agrivedam. By accessing or using our website, you agree to comply with our Terms of Service. All product descriptions, pricing, and availability are subject to change without notice. We reserve the right to refuse service or cancel orders in cases of pricing inaccuracies or suspected fraudulent activity. All proprietary content, trademarks, and imagery belong strictly to Agrivedam.`,
      shippingPolicy: `Agrivedam delivers authentic farm-fresh Vedic staples across India. Orders are processed within 24 to 48 hours of confirmation. Standard delivery takes 3 to 6 business days depending on your pin code. We use tamper-evident, food-grade packaging to preserve the natural freshness and purity of your ghee, flours, and spices during transit. Free delivery is available on qualifying order values.`
    };

    if (getIsConnected()) {
      try {
        const policyDoc = await PolicyModel.findOne();
        return policyDoc || defaultPolicies;
      } catch (e) {
        console.warn('Fallback to local for getPolicies:', e.message);
      }
    }

    if (!localDB.policies) {
      localDB.policies = defaultPolicies;
      saveLocalDB(localDB);
    }
    return localDB.policies;
  },

  async updatePolicies(updateData) {
    if (getIsConnected()) {
      try {
        let policyDoc = await PolicyModel.findOne();
        if (!policyDoc) {
          policyDoc = await PolicyModel.create(updateData);
        } else {
          policyDoc = await PolicyModel.findOneAndUpdate({}, { $set: updateData }, { new: true });
        }
        return policyDoc;
      } catch (e) {
        console.warn('Update policies DB error:', e.message);
      }
    }

    localDB.policies = { ...(localDB.policies || {}), ...updateData };
    saveLocalDB(localDB);
    return localDB.policies;
  },

  // ---- ADMIN STATS ----
  async getAdminStats() {
    const products = await this.getProducts();
    const categories = await this.getCategories();
    const orders = await this.getOrders();
    const users = await this.getUsers();

    // Only count registered customers, never count Admin
    const customerUsers = users.filter(u => u.role !== 'admin');

    const totalSales = orders.reduce((sum, o) => sum + (o.paymentStatus === 'Completed' || o.paymentMethod === 'COD' ? Number(o.totalAmount || 0) : 0), 0);
    const pendingOrders = orders.filter(o => o.currentStatus !== 'Delivered' && o.currentStatus !== 'Cancelled').length;
    const deliveredOrders = orders.filter(o => o.currentStatus === 'Delivered').length;
    const lowStockProducts = products.filter(p => Number(p.stock) > 0 && Number(p.stock) <= Number(p.minStockAlert ?? 10)).length;
    const outOfStockProducts = products.filter(p => Number(p.stock) <= 0 || p.inStock === false || p.stockStatus === 'Out of Stock').length;

    return {
      totalProducts: products.length,
      totalCategories: categories.length,
      totalOrders: orders.length,
      totalUsers: customerUsers.length,
      totalSales,
      pendingOrders,
      deliveredOrders,
      lowStockProducts,
      outOfStockProducts,
    };
  },

  // ---- DELIVERY SETTINGS ----
  async getDeliverySettings() {
    if (getIsConnected()) {
      try {
        let settings = await DeliverySettingsModel.findOne();
        if (!settings) {
          const initial = localDB.deliverySettings || {
            freeDeliveryThreshold: 999,
            standardDeliveryCharge: 70
          };
          settings = await DeliverySettingsModel.create({
            freeDeliveryThreshold: Number(initial.freeDeliveryThreshold) || 999,
            standardDeliveryCharge: Number(initial.standardDeliveryCharge) || 70
          });
        }
        return settings;
      } catch (e) {
        console.warn('Fallback to local for getDeliverySettings:', e.message);
      }
    }
    if (!localDB.deliverySettings) {
      localDB.deliverySettings = {
        freeDeliveryThreshold: 999,
        standardDeliveryCharge: 70
      };
      saveLocalDB(localDB);
    }
    return localDB.deliverySettings;
  },

  async updateDeliverySettings(data) {
    if (getIsConnected()) {
      try {
        let settings = await DeliverySettingsModel.findOne();
        if (!settings) {
          settings = new DeliverySettingsModel({
            freeDeliveryThreshold: 999,
            standardDeliveryCharge: 70
          });
        }
        if (data.freeDeliveryThreshold !== undefined) {
          settings.freeDeliveryThreshold = Number(data.freeDeliveryThreshold) || 0;
        }
        if (data.standardDeliveryCharge !== undefined) {
          settings.standardDeliveryCharge = Number(data.standardDeliveryCharge) || 0;
        }
        await settings.save();
        return settings;
      } catch (e) {
        console.warn('Fallback to local for updateDeliverySettings:', e.message);
      }
    }
    if (!localDB.deliverySettings) {
      localDB.deliverySettings = {
        freeDeliveryThreshold: 999,
        standardDeliveryCharge: 70
      };
    }
    if (data.freeDeliveryThreshold !== undefined) {
      localDB.deliverySettings.freeDeliveryThreshold = Number(data.freeDeliveryThreshold) || 0;
    }
    if (data.standardDeliveryCharge !== undefined) {
      localDB.deliverySettings.standardDeliveryCharge = Number(data.standardDeliveryCharge) || 0;
    }
    saveLocalDB(localDB);
    return localDB.deliverySettings;
  },

  // ---- OFFER & SECTION HEADINGS SETTINGS ----
  async getOfferSettings() {
    if (getIsConnected()) {
      try {
        const SpecialOfferModel = require('../models/SpecialOffer');
        const settings = await SpecialOfferModel.findOne();
        if (settings) return settings;
      } catch (e) {
        console.warn('Fallback to local for getOfferSettings:', e.message);
      }
    }
    return localDB.offerSettings || null;
  },

  async updateOfferSettings(data) {
    const allowedKeys = [
      'topStripText', 'freeDeliveryText', 'freeDeliveryThreshold', 'promoBadge',
      'feedbackSectionVisible', 'feedbackMode',
      'homeIntroTag', 'homeIntroTitle', 'homeIntroSubtitle',
      'categoriesTag', 'categoriesTitle', 'categoriesSubtitle',
      'bestsellersTag', 'bestsellersTitle', 'bestsellersSubtitle',
      'bestSellingTag', 'bestSellingTitle', 'bestSellingSubtitle',
      'usp1Title', 'usp1Subtitle', 'usp2Title', 'usp2Subtitle',
      'usp3Title', 'usp3Subtitle', 'usp4Title', 'usp4Subtitle',
      'videoReviewsTag', 'videoReviewsTitle', 'videoReviewsSubtitle',
      'newArrivalsTag', 'newArrivalsTitle', 'newArrivalsSubtitle',
      'comboOffersTag', 'comboOffersTitle', 'comboOffersSubtitle',
      'onlyForYouTag', 'onlyForYouTitle', 'onlyForYouSubtitle',
      'knowYourFarmsTag', 'knowYourFarmsTitle', 'knowYourFarmsSubtitle',
      'customerReviewsTag', 'customerReviewsTitle', 'customerReviewsSubtitle',
      'productsPageTag', 'productsPageTitle',
      'categoriesPageTag', 'categoriesPageTitle',
      'footerBgImage', 'footerDescription', 'footerCopyright'
    ];

    if (getIsConnected()) {
      try {
        const SpecialOfferModel = require('../models/SpecialOffer');
        let settings = await SpecialOfferModel.findOne();
        if (!settings) {
          settings = new SpecialOfferModel();
        }
        for (const key of allowedKeys) {
          if (data[key] !== undefined) {
            if (key === 'freeDeliveryThreshold') {
              settings[key] = Number(data[key]);
            } else if (key === 'feedbackSectionVisible') {
              settings[key] = Boolean(data[key]);
            } else {
              settings[key] = data[key];
            }
          }
        }
        await settings.save();
        return settings;
      } catch (e) {
        console.warn('Fallback to local for updateOfferSettings:', e.message);
      }
    }

    if (!localDB.offerSettings) {
      localDB.offerSettings = {};
    }
    for (const key of allowedKeys) {
      if (data[key] !== undefined) {
        if (key === 'freeDeliveryThreshold') {
          localDB.offerSettings[key] = Number(data[key]);
        } else if (key === 'feedbackSectionVisible') {
          localDB.offerSettings[key] = Boolean(data[key]);
        } else {
          localDB.offerSettings[key] = data[key];
        }
      }
    }
    saveLocalDB(localDB);
    return localDB.offerSettings;
  },

  // ---- USER CART, WISHLIST & COUPON (DIRECT DATABASE PERSISTENCE) ----
  async getUserCart(userId) {
    if (getIsConnected()) {
      try {
        const user = await UserModel.findById(userId).select('cart');
        return user ? (user.cart || []) : [];
      } catch (e) {}
    }
    const user = (localDB.users || []).find(u => u._id === userId || u.id === userId);
    return user ? (user.cart || []) : [];
  },

  async updateUserCart(userId, cart) {
    if (getIsConnected()) {
      try {
        const user = await UserModel.findByIdAndUpdate(userId, { cart: Array.isArray(cart) ? cart : [] }, { new: true }).select('cart');
        return user ? user.cart : [];
      } catch (e) {}
    }
    const index = (localDB.users || []).findIndex(u => u._id === userId || u.id === userId);
    if (index !== -1) {
      localDB.users[index].cart = Array.isArray(cart) ? cart : [];
      saveLocalDB(localDB);
      return localDB.users[index].cart;
    }
    return [];
  },

  async getUserWishlist(userId) {
    if (getIsConnected()) {
      try {
        const user = await UserModel.findById(userId).select('wishlist');
        return user ? (user.wishlist || []) : [];
      } catch (e) {}
    }
    const user = (localDB.users || []).find(u => u._id === userId || u.id === userId);
    return user ? (user.wishlist || []) : [];
  },

  async updateUserWishlist(userId, wishlist) {
    if (getIsConnected()) {
      try {
        const user = await UserModel.findByIdAndUpdate(userId, { wishlist: Array.isArray(wishlist) ? wishlist : [] }, { new: true }).select('wishlist');
        return user ? user.wishlist : [];
      } catch (e) {}
    }
    const index = (localDB.users || []).findIndex(u => u._id === userId || u.id === userId);
    if (index !== -1) {
      localDB.users[index].wishlist = Array.isArray(wishlist) ? wishlist : [];
      saveLocalDB(localDB);
      return localDB.users[index].wishlist;
    }
    return [];
  },

  async updateUserCoupon(userId, coupon) {
    if (getIsConnected()) {
      try {
        const user = await UserModel.findByIdAndUpdate(userId, { appliedCoupon: coupon || null }, { new: true }).select('appliedCoupon');
        return user ? user.appliedCoupon : null;
      } catch (e) {}
    }
    const index = (localDB.users || []).findIndex(u => u._id === userId || u.id === userId);
    if (index !== -1) {
      localDB.users[index].appliedCoupon = coupon || null;
      saveLocalDB(localDB);
      return localDB.users[index].appliedCoupon;
    }
    return null;
  },

  // ---- BLOGS ----
  async getBlogs({ publishedOnly = false } = {}) {
    if (getIsConnected()) {
      try {
        const query = publishedOnly ? { isPublished: true } : {};
        return await BlogModel.find(query).sort({ createdAt: -1 });
      } catch (e) {
        console.warn('Fallback to local for getBlogs:', e.message);
      }
    }
    const list = localDB.blogs || [];
    const filtered = publishedOnly ? list.filter(b => b.isPublished !== false) : list;
    return filtered.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  },

  async getBlogById(idOrSlug) {
    if (getIsConnected()) {
      try {
        if (mongoose.Types.ObjectId.isValid(idOrSlug)) {
          const blog = await BlogModel.findById(idOrSlug);
          if (blog) return blog;
        }
        return await BlogModel.findOne({ slug: idOrSlug });
      } catch (e) {
        console.warn('Fallback to local for getBlogById:', e.message);
      }
    }
    return (localDB.blogs || []).find(b => b._id === idOrSlug || b.id === idOrSlug || b.slug === idOrSlug) || null;
  },

  async createBlog(data) {
    let slug = (data.title || 'blog')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    const uniqueSuffix = Date.now().toString().slice(-4);
    slug = `${slug}-${uniqueSuffix}`;

    const blogData = {
      ...data,
      slug: data.slug || slug,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    if (getIsConnected()) {
      try {
        const blog = new BlogModel(blogData);
        return await blog.save();
      } catch (e) {
        console.warn('Fallback to local for createBlog:', e.message);
      }
    }

    if (!localDB.blogs) localDB.blogs = [];
    const newBlog = { _id: 'blog_' + Date.now(), ...blogData };
    localDB.blogs.unshift(newBlog);
    saveLocalDB(localDB);
    return newBlog;
  },

  async updateBlog(id, data) {
    if (getIsConnected()) {
      try {
        const updated = await BlogModel.findByIdAndUpdate(
          id,
          { ...data, updatedAt: Date.now() },
          { new: true }
        );
        if (updated) return updated;
      } catch (e) {
        console.warn('Fallback to local for updateBlog:', e.message);
      }
    }
    if (!localDB.blogs) localDB.blogs = [];
    const idx = localDB.blogs.findIndex(b => b._id === id || b.id === id);
    if (idx !== -1) {
      localDB.blogs[idx] = {
        ...localDB.blogs[idx],
        ...data,
        updatedAt: new Date().toISOString()
      };
      saveLocalDB(localDB);
      return localDB.blogs[idx];
    }
    return null;
  },

  async deleteBlog(id) {
    if (getIsConnected()) {
      try {
        const res = await BlogModel.findByIdAndDelete(id);
        if (res) return true;
      } catch (e) {
        console.warn('Fallback to local for deleteBlog:', e.message);
      }
    }
    if (!localDB.blogs) localDB.blogs = [];
    const initialLen = localDB.blogs.length;
    localDB.blogs = localDB.blogs.filter(b => b._id !== id && b.id !== id);
    if (localDB.blogs.length !== initialLen) {
      saveLocalDB(localDB);
      return true;
    }
    return false;
  },

  // ==========================================
  // UNIFIED CUSTOMER AUTH & DUAL IDENTIFIERS
  // ==========================================
  normalizePhone(phone) {
    if (!phone) return '';
    const digits = String(phone).replace(/\D/g, '');
    return digits.length >= 10 ? digits.slice(-10) : digits;
  },

  maskIdentifier(identifier, type = 'mobile') {
    if (!identifier) return '';
    const str = String(identifier).trim();
    if (type === 'mobile' || /^\+?\d{8,15}$/.test(str.replace(/[\s-]/g, ''))) {
      const clean = this.normalizePhone(str);
      if (clean.length === 10) {
        return `+91 ${clean.slice(0, 2)}*** ***${clean.slice(-2)}`;
      }
      return `+91 ${clean.slice(0, 2)}***${clean.slice(-2)}`;
    }
    const parts = str.split('@');
    if (parts.length === 2) {
      const name = parts[0];
      const domain = parts[1];
      const maskedName = name.length > 2 ? `${name.slice(0, 2)}***` : `${name.slice(0, 1)}***`;
      return `${maskedName}@${domain}`;
    }
    return str;
  },

  async findUserByIdentifier(identifier) {
    if (!identifier) return null;
    const cleanId = String(identifier).trim();
    const cleanPhone = this.normalizePhone(cleanId);
    const cleanEmail = cleanId.toLowerCase();

    if (getIsConnected()) {
      try {
        const query = [
          { email: cleanEmail }
        ];
        if (cleanPhone && cleanPhone.length === 10) {
          query.push({ phone: { $regex: new RegExp(`${cleanPhone}$`) } });
        }
        return await UserModel.findOne({ $or: query });
      } catch (e) {
        console.warn('Fallback to local for findUserByIdentifier:', e.message);
      }
    }

    return (localDB.users || []).find(u => {
      if (u.email && u.email.toLowerCase() === cleanEmail) return true;
      if (cleanPhone && cleanPhone.length === 10 && u.phone) {
        return this.normalizePhone(u.phone) === cleanPhone;
      }
      return false;
    }) || null;
  },

  async sendCustomerLoginOtp({ identifier, type = 'mobile' }) {
    if (!identifier) {
      return { success: false, message: 'Please provide registered Mobile Number or Email.' };
    }
    const cleanId = String(identifier).trim();
    const cleanPhone = this.normalizePhone(cleanId);
    const targetType = type === 'email' || cleanId.includes('@') ? 'email' : 'mobile';
    const targetDestination = targetType === 'email' ? cleanId.toLowerCase() : cleanPhone;
    const masked = this.maskIdentifier(cleanId, targetType);

    const user = await this.findUserByIdentifier(cleanId);

    if (user && user.role === 'admin') {
      return {
        success: false,
        message: 'Admin accounts must sign in via the Admin Dashboard.'
      };
    }

    if (user && user.isBlocked) {
      return { success: false, message: 'Your account is temporary blocked' };
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    if (user) {
      if (getIsConnected()) {
        try {
          const u = await UserModel.findById(user._id);
          if (u) {
            u.loginOtp = {
              code: otp,
              expiresAt,
              identifier: targetDestination,
              type: targetType
            };
            await u.save();
          }
        } catch (e) {
          console.warn('Fallback to local for sendCustomerLoginOtp:', e.message);
        }
      }

      const idx = (localDB.users || []).findIndex(u => String(u._id) === String(user._id) || String(u.id) === String(user._id));
      if (idx !== -1) {
        localDB.users[idx].loginOtp = {
          code: otp,
          expiresAt: expiresAt.toISOString(),
          identifier: targetDestination,
          type: targetType
        };
        saveLocalDB(localDB);
      }
    } else {
      // Store pending OTP in regOtpStore for seamless onboarding (Blinkit style)
      Storage.regOtpStore.set(targetDestination, {
        code: otp,
        expiresAt: expiresAt.getTime(),
        type: targetType,
        identifier: cleanId
      });
    }

    // Send real OTP email to registered email address asynchronously (non-blocking)
    const recipientEmail = targetType === 'email'
      ? cleanId.toLowerCase()
      : (user?.email && user.email.includes('@') && !user.email.includes('@customer.agrivedam.com') ? user.email : null);

    if (recipientEmail) {
      try {
        const { sendVerificationOtpEmail } = require('./emailService');
        sendVerificationOtpEmail(recipientEmail, otp, 'Login', user?.name || 'Valued Customer')
          .then(r => console.log(`[Storage] Login OTP email dispatched to ${recipientEmail}:`, r?.success))
          .catch(e => console.warn('[Storage] Email dispatch warning:', e.message));
      } catch (e) {
        console.warn('[Storage] Email dispatch warning:', e.message);
      }
    }

    return {
      success: true,
      message: `OTP sent successfully to ${masked}`,
      maskedDestination: masked,
      type: targetType,
      expiresInSeconds: 600
    };
  },

  async verifyCustomerLoginOtp({ identifier, otp, type = 'mobile' }) {
    if (!identifier || !otp) {
      return { success: false, message: 'Identifier and 6-digit OTP are required.' };
    }
    const cleanOtp = String(otp).trim();
    const cleanId = String(identifier).trim();
    const cleanPhone = this.normalizePhone(cleanId);
    const targetType = type === 'email' || cleanId.includes('@') ? 'email' : 'mobile';
    const targetDestination = targetType === 'email' ? cleanId.toLowerCase() : cleanPhone;

    let user = await this.findUserByIdentifier(cleanId);

    if (user) {
      const storedOtp = user.loginOtp;
      if (!storedOtp || !storedOtp.code) {
        return { success: false, message: 'No pending OTP found. Please request a new OTP.' };
      }

      if (storedOtp.code !== cleanOtp) {
        return { success: false, message: 'Invalid OTP entered. Please check and try again.' };
      }

      if (new Date() > new Date(storedOtp.expiresAt)) {
        return { success: false, message: 'OTP has expired. Please request a new OTP.' };
      }

      if (getIsConnected()) {
        try {
          const u = await UserModel.findById(user._id);
          if (u) {
            u.loginOtp = { code: null, expiresAt: null, identifier: null, type: null };
            if (targetType === 'mobile') {
              u.isPhoneVerified = true;
            } else {
              u.isEmailVerified = true;
            }
            await u.save();
            const safe = u.toObject();
            delete safe.password;
            delete safe.loginOtp;
            return { success: true, user: safe };
          }
        } catch (e) {
          console.warn('Fallback to local for verifyCustomerLoginOtp:', e.message);
        }
      }

      const idx = (localDB.users || []).findIndex(u => String(u._id) === String(user._id) || String(u.id) === String(user._id));
      if (idx !== -1) {
        localDB.users[idx].loginOtp = { code: null, expiresAt: null, identifier: null, type: null };
        if (targetType === 'mobile') {
          localDB.users[idx].isPhoneVerified = true;
        } else {
          localDB.users[idx].isEmailVerified = true;
        }
        saveLocalDB(localDB);
        const { password, loginOtp, ...safe } = localDB.users[idx];
        return { success: true, user: safe };
      }
    } else {
      // Check pending OTP in regOtpStore for seamless instant onboarding
      const pending = Storage.regOtpStore.get(targetDestination);
      if (!pending) {
        return { success: false, message: 'Invalid or expired OTP. Please request a new code.' };
      }
      if (pending.code !== cleanOtp) {
        return { success: false, message: 'Invalid OTP entered. Please try again.' };
      }
      if (Date.now() > pending.expiresAt) {
        return { success: false, message: 'OTP has expired. Please request a new code.' };
      }

      Storage.regOtpStore.delete(targetDestination);

      // Create new customer account with ₹250 welcome store credit!
      const newName = targetType === 'mobile' ? `Customer ${cleanPhone.slice(-4)}` : cleanId.split('@')[0];
      const newUserObj = {
        name: newName,
        phone: targetType === 'mobile' ? cleanPhone : '',
        email: targetType === 'email' ? cleanId.toLowerCase() : `${cleanPhone}@customer.agrivedam.com`,
        password: 'User@' + Math.random().toString(36).substring(2, 8),
        isPhoneVerified: targetType === 'mobile',
        isEmailVerified: targetType === 'email',
        wallet: {
          balance: 250,
          transactions: [
            {
              id: 'wt_' + Date.now() + '_welcome',
              type: 'credit',
              amount: 250,
              description: 'Welcome Store Credit - Agrivedam Pure Living',
              date: new Date().toISOString()
            }
          ]
        },
        gstDetails: { gstin: '', businessName: '', billingAddress: '' },
        privacySettings: {
          emailConsent: true,
          smsConsent: true,
          whatsappConsent: true,
          marketingConsent: false
        },
        themePreference: 'light',
        role: 'user',
        createdAt: new Date().toISOString()
      };

      const created = await this.createUser(newUserObj);
      return { success: true, user: created };
    }

    return { success: false, message: 'Failed to complete OTP verification.' };
  },

  regOtpStore: new Map(),

  async sendRegisterOtp({ identifier, type = 'mobile' }) {
    if (!identifier) {
      return { success: false, message: 'Mobile Number or Email is required.' };
    }
    const cleanId = String(identifier).trim();
    const existing = await this.findUserByIdentifier(cleanId);
    if (existing) {
      return {
        success: false,
        message: 'An account with this mobile number or email already exists. Please log in.'
      };
    }

    const targetType = type === 'email' || cleanId.includes('@') ? 'email' : 'mobile';
    const cleanKey = targetType === 'mobile' ? this.normalizePhone(cleanId) : cleanId.toLowerCase();
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = Date.now() + 10 * 60 * 1000;

    Storage.regOtpStore.set(cleanKey, { code: otp, expiresAt, type: targetType });

    // Send real OTP email if registering with email (non-blocking)
    if (targetType === 'email' || cleanId.includes('@')) {
      try {
        const { sendVerificationOtpEmail } = require('./emailService');
        sendVerificationOtpEmail(cleanId.toLowerCase(), otp, 'Registration', 'Customer')
          .then(r => console.log(`[Storage] Register OTP email dispatched to ${cleanId}:`, r?.success))
          .catch(e => console.warn('[Storage] Register email dispatch warning:', e.message));
      } catch (e) {
        console.warn('[Storage] Register email dispatch warning:', e.message);
      }
    }

    const masked = this.maskIdentifier(cleanId, targetType);
    return {
      success: true,
      message: `Verification OTP sent to ${masked}`,
      maskedDestination: masked,
      type: targetType
    };
  },

  async verifyRegisterOtpAndCreateUser({ name, phone, email, password, address, acceptedTerms, marketingConsent, otp }) {
    if (!name || !phone || !email || !password) {
      return { success: false, message: 'Full Name, Mobile Number, Email, and Password are all required.' };
    }

    if (String(password).length < 6) {
      return { success: false, message: 'Password must be at least 6 characters long.' };
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const cleanPhone = this.normalizePhone(phone);

    const existingByEmail = await this.getUserByEmail(cleanEmail);
    if (existingByEmail) {
      return { success: false, message: 'An account with this email address already exists. Please log in.' };
    }

    const existingByPhone = await this.findUserByIdentifier(cleanPhone);
    if (existingByPhone) {
      return { success: false, message: 'An account with this mobile number already exists. Please log in.' };
    }

    if (otp) {
      const cleanOtp = String(otp).trim();
      const phoneEntry = Storage.regOtpStore.get(cleanPhone);
      const emailEntry = Storage.regOtpStore.get(cleanEmail);
      const activeEntry = phoneEntry || emailEntry;

      if (activeEntry) {
        if (activeEntry.code !== cleanOtp) {
          return { success: false, message: 'Invalid 6-digit verification OTP. Please try again.' };
        }
        if (Date.now() > activeEntry.expiresAt) {
          return { success: false, message: 'Verification OTP has expired. Please request a new one.' };
        }
        Storage.regOtpStore.delete(cleanPhone);
        Storage.regOtpStore.delete(cleanEmail);
      }
    }

    const userData = {
      name: name.trim(),
      phone: phone.trim(),
      email: cleanEmail,
      password: String(password),
      address: address || { street: '', city: '', state: '', pincode: '', country: 'India' },
      addresses: [],
      isPhoneVerified: true,
      isEmailVerified: true,
      wallet: {
        balance: 250,
        transactions: [
          {
            id: 'wt_' + Date.now() + '_welcome',
            type: 'credit',
            amount: 250,
            description: 'Welcome Store Credit - Agrivedam Pure Living',
            date: new Date().toISOString()
          }
        ]
      },
      gstDetails: { gstin: '', businessName: '', billingAddress: '' },
      privacySettings: {
        emailConsent: true,
        smsConsent: true,
        whatsappConsent: true,
        marketingConsent: Boolean(marketingConsent)
      },
      themePreference: 'light',
      role: 'user',
      createdAt: new Date().toISOString()
    };

    const created = await this.createUser(userData);
    return { success: true, user: created };
  },

  // ==========================================
  // WALLET MANAGEMENT (Agrivedam Wallet)
  // ==========================================
  async creditWallet(userId, amount, description = 'Store Credit', referenceId = '') {
    const creditAmt = Math.max(0, Number(amount) || 0);
    if (!creditAmt) return null;

    const newTx = {
      id: 'wt_' + Date.now() + Math.random().toString(36).substring(2, 6),
      type: 'credit',
      amount: creditAmt,
      description,
      referenceId,
      date: new Date().toISOString()
    };

    if (getIsConnected()) {
      try {
        const u = await UserModel.findById(userId);
        if (u) {
          if (!u.wallet) u.wallet = { balance: 0, transactions: [] };
          u.wallet.balance = Math.round(((Number(u.wallet.balance) || 0) + creditAmt) * 100) / 100;
          if (!Array.isArray(u.wallet.transactions)) u.wallet.transactions = [];
          u.wallet.transactions.unshift(newTx);
          await u.save();
          return u.wallet;
        }
      } catch (e) {
        console.warn('Fallback to local for creditWallet:', e.message);
      }
    }

    const idx = (localDB.users || []).findIndex(u => String(u._id) === String(userId) || String(u.id) === String(userId));
    if (idx !== -1) {
      if (!localDB.users[idx].wallet) localDB.users[idx].wallet = { balance: 0, transactions: [] };
      localDB.users[idx].wallet.balance = Math.round(((Number(localDB.users[idx].wallet.balance) || 0) + creditAmt) * 100) / 100;
      if (!Array.isArray(localDB.users[idx].wallet.transactions)) localDB.users[idx].wallet.transactions = [];
      localDB.users[idx].wallet.transactions.unshift(newTx);
      saveLocalDB(localDB);
      return localDB.users[idx].wallet;
    }
    return null;
  },

  async debitWallet(userId, amount, description = 'Applied to Order', referenceId = '') {
    const debitAmt = Math.max(0, Number(amount) || 0);
    if (!debitAmt) return null;

    const newTx = {
      id: 'wt_' + Date.now() + Math.random().toString(36).substring(2, 6),
      type: 'debit',
      amount: debitAmt,
      description,
      referenceId,
      date: new Date().toISOString()
    };

    if (getIsConnected()) {
      try {
        const u = await UserModel.findById(userId);
        if (u && u.wallet) {
          u.wallet.balance = Math.max(0, Math.round(((Number(u.wallet.balance) || 0) - debitAmt) * 100) / 100);
          if (!Array.isArray(u.wallet.transactions)) u.wallet.transactions = [];
          u.wallet.transactions.unshift(newTx);
          await u.save();
          return u.wallet;
        }
      } catch (e) {
        console.warn('Fallback to local for debitWallet:', e.message);
      }
    }

    const idx = (localDB.users || []).findIndex(u => String(u._id) === String(userId) || String(u.id) === String(userId));
    if (idx !== -1 && localDB.users[idx].wallet) {
      localDB.users[idx].wallet.balance = Math.max(0, Math.round(((Number(localDB.users[idx].wallet.balance) || 0) - debitAmt) * 100) / 100);
      if (!Array.isArray(localDB.users[idx].wallet.transactions)) localDB.users[idx].wallet.transactions = [];
      localDB.users[idx].wallet.transactions.unshift(newTx);
      saveLocalDB(localDB);
      return localDB.users[idx].wallet;
    }
    return null;
  },

  // ==========================================
  // ORDER CANCELLATION & REFUNDS
  // ==========================================
  async cancelOrderWithRefund(userId, orderId, { reason = '', refundMethod = 'wallet' }) {
    let order = null;

    if (getIsConnected()) {
      try {
        order = await OrderModel.findOne({
          _id: orderId,
          user: userId
        });
        if (!order) return { success: false, message: 'Order not found or does not belong to your account.' };
        if (['Delivered', 'Cancelled'].includes(order.currentStatus)) {
          return { success: false, message: `Order is already ${order.currentStatus} and cannot be cancelled.` };
        }

        const prevStatus = order.currentStatus || 'Order Placed';
        order.currentStatus = 'Cancelled';
        order.cancelledAt = new Date();
        order.cancellationReason = reason || 'Customer requested cancellation';
        order.cancellationDetails = {
          initiatorType: 'Customer',
          actorId: String(userId || ''),
          actorName: order.customerDetails?.name || 'Customer',
          reason: order.cancellationReason,
          previousStatus: prevStatus,
        };
        order.refundMethod = refundMethod;
        order.refundRequestedAt = new Date();

        if (refundMethod === 'wallet') {
          order.refundStatus = 'Refunded';
          order.refundedAt = new Date();
          order.refundAmount = order.totalAmount;
          order.refundReference = `wt_refund_${order.orderNumber}`;
          await this.creditWallet(userId, order.totalAmount, `Refund for Cancelled Order #${order.orderNumber}`, order._id);
        } else {
          order.refundStatus = 'Requested';
          order.refundAmount = order.totalAmount;
          order.refundReference = `ref_orig_${order.orderNumber}`;
        }

        order.trackingHistory.push({
          status: 'Cancelled',
          location: 'Customer Self-Service Portal',
          note: `Order cancelled by customer. Reason: ${reason || 'Customer request'}. Refund (${refundMethod === 'wallet' ? 'Instant Wallet Credit' : 'Original Payment'}) status: ${order.refundStatus}.`,
          timestamp: new Date().toISOString(),
          updatedBy: 'Customer'
        });

        await order.save();
        await this.logAdminActivity({
          actionType: 'ORDER_CANCELLED',
          actorId: String(userId || ''),
          actorName: order.customerDetails?.name || 'Customer',
          actorRole: 'customer',
          entityType: 'Order',
          entityId: String(order._id),
          entityRef: order.orderNumber,
          summary: `Order #${order.orderNumber} cancelled by customer (${refundMethod})`,
          details: { previousStatus: prevStatus, newStatus: 'Cancelled', initiatorType: 'Customer', reason: order.cancellationReason, refundStatus: order.refundStatus }
        });
        return { success: true, message: `Order #${order.orderNumber} cancelled successfully.`, order };
      } catch (e) {
        console.warn('Fallback to local for cancelOrderWithRefund:', e.message);
      }
    }

    if (!localDB.orders) localDB.orders = [];
    const idx = localDB.orders.findIndex(o => (String(o._id) === String(orderId) || String(o.id) === String(orderId)) && (String(o.user) === String(userId) || (o.customerDetails && o.customerDetails.email === userId)));
    if (idx === -1) {
      return { success: false, message: 'Order not found or does not belong to your account.' };
    }

    order = localDB.orders[idx];
    if (['Delivered', 'Cancelled'].includes(order.currentStatus)) {
      return { success: false, message: `Order is already ${order.currentStatus} and cannot be cancelled.` };
    }

    const prevStatus = order.currentStatus || 'Order Placed';
    order.currentStatus = 'Cancelled';
    order.cancelledAt = new Date().toISOString();
    order.cancellationReason = reason || 'Customer requested cancellation';
    order.cancellationDetails = {
      initiatorType: 'Customer',
      actorId: String(userId || ''),
      actorName: order.customerDetails?.name || 'Customer',
      reason: order.cancellationReason,
      previousStatus: prevStatus,
    };
    order.refundMethod = refundMethod;
    order.refundRequestedAt = new Date().toISOString();

    if (refundMethod === 'wallet') {
      order.refundStatus = 'Refunded';
      order.refundedAt = new Date().toISOString();
      order.refundAmount = order.totalAmount;
      order.refundReference = `wt_refund_${order.orderNumber}`;
      await this.creditWallet(userId, order.totalAmount, `Refund for Cancelled Order #${order.orderNumber}`, order._id);
    } else {
      order.refundStatus = 'Requested';
      order.refundAmount = order.totalAmount;
      order.refundReference = `ref_orig_${order.orderNumber}`;
    }

    if (!Array.isArray(order.trackingHistory)) order.trackingHistory = [];
    order.trackingHistory.push({
      status: 'Cancelled',
      location: 'Customer Self-Service Portal',
      note: `Order cancelled by customer. Reason: ${reason || 'Customer request'}. Refund (${refundMethod === 'wallet' ? 'Instant Wallet Credit' : 'Original Payment'}) status: ${order.refundStatus}.`,
      timestamp: new Date().toISOString(),
      updatedBy: 'Customer'
    });

    localDB.orders[idx] = order;
    saveLocalDB(localDB);
    return { success: true, message: `Order #${order.orderNumber} cancelled successfully.`, order };
  },

  // ==========================================
  // ACCOUNT PRIVACY & DELETION
  // ==========================================
  async sendDeleteOtp(userId) {
    const user = await this.getUserById(userId);
    if (!user) return { success: false, message: 'User not found' };

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    if (getIsConnected()) {
      try {
        const u = await UserModel.findById(userId);
        if (u) {
          u.resetOtp = otp;
          u.resetOtpExpires = expiresAt;
          await u.save();
        }
      } catch (e) {}
    }

    const idx = (localDB.users || []).findIndex(u => String(u._id) === String(userId) || String(u.id) === String(userId));
    if (idx !== -1) {
      localDB.users[idx].resetOtp = otp;
      localDB.users[idx].resetOtpExpires = expiresAt.toISOString();
      saveLocalDB(localDB);
    }

    // Send real OTP email to registered email
    if (user.email && user.email.includes('@') && !user.email.includes('@customer.agrivedam.com')) {
      try {
        const { sendVerificationOtpEmail } = require('./emailService');
        await sendVerificationOtpEmail(user.email, otp, 'Account Deletion', user.name || 'Valued Customer');
      } catch (e) {
        console.warn('[Storage] Delete OTP email dispatch warning:', e.message);
      }
    }

    const masked = this.maskIdentifier(user.email || user.phone, user.email ? 'email' : 'mobile');
    return {
      success: true,
      message: `Account deletion confirmation code sent to ${masked}`,
      maskedDestination: masked
    };
  },

  async confirmDeleteAccount(userId, otp) {
    if (!otp) return { success: false, message: 'OTP is required to confirm account deletion.' };
    const user = await this.getUserById(userId);
    if (!user) return { success: false, message: 'User not found' };

    if (!user.resetOtp || String(user.resetOtp).trim() !== String(otp).trim()) {
      return { success: false, message: 'Invalid confirmation OTP entered.' };
    }

    if (new Date() > new Date(user.resetOtpExpires)) {
      return { success: false, message: 'Confirmation OTP has expired. Please request a fresh code.' };
    }

    if (getIsConnected()) {
      try {
        const u = await UserModel.findById(userId);
        if (u) {
          u.deletionRequested = {
            status: true,
            requestedAt: new Date()
          };
          u.resetOtp = null;
          u.resetOtpExpires = null;
          await u.save();
          return { success: true, message: 'Your account deletion request has been registered and verified.' };
        }
      } catch (e) {}
    }

    const idx = (localDB.users || []).findIndex(u => String(u._id) === String(userId) || String(u.id) === String(userId));
    if (idx !== -1) {
      localDB.users[idx].deletionRequested = {
        status: true,
        requestedAt: new Date().toISOString()
      };
      localDB.users[idx].resetOtp = null;
      localDB.users[idx].resetOtpExpires = null;
      saveLocalDB(localDB);
      return { success: true, message: 'Your account deletion request has been registered and verified.' };
    }

    return { success: false, message: 'Failed to process account deletion request.' };
  },

  // ==========================================
  // DASHBOARD OVERVIEW, ALERTS & ACTIVITY LOGS
  // ==========================================
  async logAdminActivity(entry = {}) {
    const record = {
      actionType: entry.actionType || 'ADMIN_ACTION',
      actorId: String(entry.actorId || ''),
      actorName: entry.actorName || 'Admin',
      actorRole: entry.actorRole || 'admin',
      entityType: entry.entityType || 'Order',
      entityId: String(entry.entityId || ''),
      entityRef: String(entry.entityRef || ''),
      summary: entry.summary || 'Admin action recorded',
      details: entry.details || {},
      createdAt: new Date(),
    };

    if (getIsConnected()) {
      try {
        return await AdminActivityLogModel.create(record);
      } catch (e) {
        console.warn('AdminActivityLog DB save warning:', e.message);
      }
    }

    if (!Array.isArray(localDB.activityLogs)) localDB.activityLogs = [];
    const localRec = { _id: 'log_' + Date.now(), ...record, createdAt: new Date().toISOString() };
    localDB.activityLogs.unshift(localRec);
    localDB.activityLogs = localDB.activityLogs.slice(0, 500);
    saveLocalDB(localDB);
    return localRec;
  },

  async getAdminActivityLogs({ actionType, limit = 100 } = {}) {
    const safeLimit = Math.min(500, Math.max(1, Number(limit) || 100));
    if (getIsConnected()) {
      try {
        const query = {};
        if (actionType && actionType !== 'all') {
          query.actionType = actionType;
        }
        return await AdminActivityLogModel.find(query).sort({ createdAt: -1 }).limit(safeLimit);
      } catch (e) {
        console.warn('getAdminActivityLogs DB warning:', e.message);
      }
    }
    let logs = localDB.activityLogs || [];
    if (actionType && actionType !== 'all') {
      logs = logs.filter((l) => l.actionType === actionType);
    }
    return logs.slice(0, safeLimit);
  },

  async getAlertStates() {
    if (getIsConnected()) {
      try {
        return await AlertStateModel.find();
      } catch (e) {
        console.warn('getAlertStates DB warning:', e.message);
      }
    }
    return localDB.alertStates || [];
  },

  async markAlertRead(alertKey, category = '', actor = {}) {
    const now = new Date();
    const actorName = actor.name || 'Admin';
    if (getIsConnected()) {
      try {
        const updated = await AlertStateModel.findOneAndUpdate(
          { alertKey },
          {
            $set: {
              category,
              isRead: true,
              readAt: now,
              readBy: actorName,
              updatedAt: now,
            },
          },
          { new: true, upsert: true }
        );
        return { success: true, alertState: updated };
      } catch (e) {
        console.warn('markAlertRead DB warning:', e.message);
      }
    }

    if (!Array.isArray(localDB.alertStates)) localDB.alertStates = [];
    const idx = localDB.alertStates.findIndex((s) => s.alertKey === alertKey);
    const payload = {
      alertKey,
      category,
      isRead: true,
      readAt: now.toISOString(),
      readBy: actorName,
      isResolved: idx !== -1 ? Boolean(localDB.alertStates[idx].isResolved) : false,
      updatedAt: now.toISOString(),
    };
    if (idx !== -1) localDB.alertStates[idx] = { ...localDB.alertStates[idx], ...payload };
    else localDB.alertStates.push(payload);
    saveLocalDB(localDB);
    return { success: true, alertState: payload };
  },

  async verifyAlertIssueResolved(alertKey) {
    const parts = String(alertKey || '').split('_');
    const prefix = parts[0];
    const entityId = parts.slice(1).join('_');
    if (!entityId) return { resolved: true, reason: '' };

    if (['new', 'pending', 'shipping', 'dispatch'].includes(prefix)) {
      const orders = await this.getOrders();
      const ord = orders.find((o) => String(o._id) === entityId || String(o.orderNumber) === entityId);
      if (!ord) return { resolved: true, reason: '' };

      if (prefix === 'new' && ord.currentStatus === 'Order Placed') {
        return { resolved: false, reason: `Order #${ord.orderNumber} is still at "Order Placed". Confirm or process it first.` };
      }
      if (prefix === 'pending' && !['Delivered', 'Cancelled'].includes(ord.currentStatus)) {
        return { resolved: false, reason: `Order #${ord.orderNumber} is still "${ord.currentStatus}". Mark it Delivered or Cancelled to clear pending status.` };
      }
      if (prefix === 'shipping' && ['Confirmed', 'Packed'].includes(ord.currentStatus) && !String(ord.trackingNumber || '').trim()) {
        return { resolved: false, reason: `Order #${ord.orderNumber} still lacks an AWB / tracking number.` };
      }
      if (prefix === 'dispatch' && ord.currentStatus === 'Packed') {
        return { resolved: false, reason: `Order #${ord.orderNumber} is still "Packed". Transition status to "Shipped" once handed to courier.` };
      }
      return { resolved: true, reason: '' };
    }

    if (['lowstock', 'outofstock'].includes(prefix)) {
      const products = await this.getProducts();
      const prod = products.find((p) => String(p._id) === entityId || String(p.id) === entityId || String(p.slug) === entityId);
      if (!prod) return { resolved: true, reason: '' };
      const stock = Number(prod.stock || 0);
      const minAlert = Number(prod.minStockAlert ?? 10);

      if (prefix === 'outofstock' && (stock <= 0 || prod.inStock === false || prod.stockStatus === 'Out of Stock')) {
        return { resolved: false, reason: `"${prod.name}" is still out of stock. Replenish stock quantity first.` };
      }
      if (prefix === 'lowstock' && stock <= minAlert) {
        return { resolved: false, reason: `"${prod.name}" still has low stock (${stock} <= ${minAlert}). Update stock above ${minAlert} first.` };
      }
      return { resolved: true, reason: '' };
    }

    return { resolved: true, reason: '' };
  },

  async resolveAlert(alertKey, category = '', actor = {}) {
    const check = await this.verifyAlertIssueResolved(alertKey);
    if (!check.resolved) {
      return {
        success: false,
        needsAction: true,
        message: check.reason,
      };
    }

    const now = new Date();
    const actorName = actor.name || 'Admin';
    if (getIsConnected()) {
      try {
        const updated = await AlertStateModel.findOneAndUpdate(
          { alertKey },
          {
            $set: {
              category,
              isRead: true,
              isResolved: true,
              resolvedAt: now,
              resolvedBy: actorName,
              updatedAt: now,
            },
          },
          { new: true, upsert: true }
        );
        await this.logAdminActivity({
          actionType: 'ALERT_RESOLVED',
          actorId: String(actor._id || actor.id || ''),
          actorName,
          actorRole: actor.role || 'admin',
          entityType: 'Alert',
          entityId: alertKey,
          entityRef: category || alertKey,
          summary: `Verified & resolved alert [${category || alertKey}]`,
          details: { alertKey, category },
        });
        return { success: true, alertState: updated };
      } catch (e) {
        console.warn('resolveAlert DB warning:', e.message);
      }
    }

    if (!Array.isArray(localDB.alertStates)) localDB.alertStates = [];
    const idx = localDB.alertStates.findIndex((s) => s.alertKey === alertKey);
    const payload = {
      alertKey,
      category,
      isRead: true,
      isResolved: true,
      resolvedAt: now.toISOString(),
      resolvedBy: actorName,
      updatedAt: now.toISOString(),
    };
    if (idx !== -1) localDB.alertStates[idx] = { ...localDB.alertStates[idx], ...payload };
    else localDB.alertStates.push(payload);
    saveLocalDB(localDB);
    return { success: true, alertState: payload };
  },

  async getDashboardOverview({ queryParams = {}, user = {} } = {}) {
    const [orders, products, categories, users, alertStates, activityLogs] = await Promise.all([
      this.getOrders(),
      this.getProducts(),
      this.getCategories(),
      this.getUsers(),
      this.getAlertStates(),
      this.getAdminActivityLogs({ limit: 25 }),
    ]);

    return generateDashboardOverview({
      orders,
      products,
      categories,
      users,
      alertStates,
      activityLogs,
      queryParams,
      userRole: user.role || 'head',
      assignedModules: user.assignedModules || [],
    });
  }
};

module.exports = Storage;
