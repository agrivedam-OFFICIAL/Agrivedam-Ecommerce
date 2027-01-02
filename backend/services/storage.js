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
const BlogConfigModel = require('../models/BlogConfig');
const DeliverySettingsModel = require('../models/DeliverySettings');
const crypto = require('crypto');
const AdminActivityLogModel = require('../models/AdminActivityLog');
const AlertStateModel = require('../models/AlertState');
const FeedbackModel = require('../models/Feedback');
const SpecialOfferModel = require('../models/SpecialOffer');
const ComboOfferModel = require('../models/ComboOffer');
const ReturnRequestModel = require('../models/ReturnRequest');
const AccountTransactionModel = require('../models/AccountTransaction');
const CompanyDocumentModel = require('../models/CompanyDocument');
const RoleCategoryModel = require('../models/RoleCategory');
const SecuritySettingsModel = require('../models/SecuritySettings');
const HeadNotificationModel = require('../models/HeadNotification');
const SubscriberModel = require('../models/Subscriber');
const OrderCounterModel = require('../models/OrderCounter');
const WhatsAppSettingsModel = require('../models/WhatsAppSettings');
const WhatsAppNotificationLogModel = require('../models/WhatsAppNotificationLog');
const { generateDashboardOverview } = require('./dashboardAnalytics');
const {
  sendHeadNotificationEmail,
  sendOfficialCompanyOtpEmail,
  sendStaffInvitationEmail,
} = require('./emailService');
const {
  HEAD_ROLES,
  ADMIN_ROLES,
  LIFECYCLE_STATUSES,
  normalizePermissionMatrix,
  normalizeSparseOverrides,
  computeEffectivePermissions,
  getEffectiveAssignedModules,
  resolveUserStatus,
} = require('../utils/rbac');
const { generateBase32Secret, verifyTotp, buildOtpAuthUri } = require('../utils/totp');

const RESERVED_SLUGS = new Set([
  'new', 'edit', 'admin', 'api', 'sitemap', 'sitemap.xml', 'robots.txt',
  'cart', 'checkout', 'orders', 'products', 'categories', 'login', 'register',
  'profile', 'wishlist', 'track', 'track-order', 'cancel-order', 'about',
  'blogs', 'contact', 'corporate', 'farm-life', 'know-your-farms', 'privacy',
  'refund', 'returns', 'shipping', 'terms', 'uploads'
]);

function normalizeSlug(raw) {
  return String(raw || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function validateSlugString(slug) {
  if (!slug || slug.length < 2) {
    return { valid: false, reason: 'URL slug must be at least 2 characters long.' };
  }
  if (slug.length > 120) {
    return { valid: false, reason: 'URL slug must be 120 characters or fewer.' };
  }
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return { valid: false, reason: 'URL slug can only contain lowercase letters, numbers, and single hyphens.' };
  }
  if (RESERVED_SLUGS.has(slug)) {
    return { valid: false, reason: `"${slug}" is a reserved route slug and cannot be used.` };
  }
  return { valid: true, reason: '' };
}

function normalizeMediaItem(item, fallbackAlt = '') {
  if (!item) return null;
  if (typeof item === 'string') {
    const clean = item.trim();
    if (!clean) return null;
    return {
      url: clean,
      originalUrl: clean,
      webpUrl: clean.endsWith('.webp') ? clean : '',
      avifUrl: clean.endsWith('.avif') ? clean : '',
      responsiveUrls: {},
      width: 0,
      height: 0,
      sizeBytes: 0,
      aspectRatio: '',
      fitMode: 'contain',
      alt: fallbackAlt,
    };
  }
  const url = String(item.url || '').trim();
  if (!url) return null;
  return {
    url,
    originalUrl: String(item.originalUrl || url).trim(),
    webpUrl: String(item.webpUrl || '').trim(),
    avifUrl: String(item.avifUrl || '').trim(),
    responsiveUrls: item.responsiveUrls && typeof item.responsiveUrls === 'object' ? item.responsiveUrls : {},
    width: Number(item.width) || 0,
    height: Number(item.height) || 0,
    sizeBytes: Number(item.sizeBytes) || 0,
    aspectRatio: String(item.aspectRatio || '').trim(),
    fitMode: item.fitMode === 'cover' ? 'cover' : 'contain',
    alt: String(item.alt || fallbackAlt || '').trim(),
  };
}

function sanitizeCertDocUrl(rawUrl) {
  const s = String(rawUrl || '').trim();
  if (!s) return '';
  if (s.startsWith('/uploads/')) return s;
  try {
    const parsed = new URL(s);
    if (['https:', 'http:'].includes(parsed.protocol)) return s;
  } catch {}
  return '';
}

function normalizeCertRecord(raw = {}) {
  const documentUrl = sanitizeCertDocUrl(raw?.documentUrl);
  if (!documentUrl) {
    return {
      documentUrl: '',
      fileName: '',
      fileType: '',
      sizeBytes: 0,
      uploadedAt: '',
    };
  }
  const rawType = String(raw?.fileType || '').trim().toLowerCase();
  const inferredExt = documentUrl.split('?')[0].split('.').pop()?.toLowerCase() || '';
  const fileType = ['pdf', 'jpg', 'jpeg', 'png'].includes(rawType)
    ? (rawType === 'jpeg' ? 'jpg' : rawType)
    : ['pdf', 'jpg', 'jpeg', 'png'].includes(inferredExt)
    ? (inferredExt === 'jpeg' ? 'jpg' : inferredExt)
    : '';
  return {
    documentUrl,
    fileName: String(raw?.fileName || '').trim().slice(0, 180),
    fileType,
    sizeBytes: Math.max(0, Number(raw?.sizeBytes) || 0),
    uploadedAt: String(raw?.uploadedAt || new Date().toISOString()),
  };
}

function normalizeProductCertificates(data = {}, existing = null) {
  const rawIngredients = data.ingredientCertificates !== undefined
    ? data.ingredientCertificates
    : existing?.ingredientCertificates;
  const ingredientCertificates = Array.isArray(rawIngredients)
    ? rawIngredients
        .map((row, idx) => {
          const doc = normalizeCertRecord(row);
          const ingredientName = String(row?.ingredientName || '').trim().slice(0, 140);
          if (!ingredientName && !doc.documentUrl) return null;
          return {
            id: String(row?.id || `ingcert_${Date.now()}_${idx}`),
            ingredientName,
            ...doc,
          };
        })
        .filter(Boolean)
    : [];

  const rawReport = data.labTestReport !== undefined
    ? data.labTestReport
    : existing?.labTestReport;
  const labTestReport = normalizeCertRecord(rawReport || {});

  return { ingredientCertificates, labTestReport };
}

function normalizeProductMediaAndSeo(data = {}, existing = null) {
  const prodName = String(data.name !== undefined ? data.name : (existing?.name || '')).trim();
  const prodDesc = String(data.description !== undefined ? data.description : (existing?.description || '')).trim();

  // Primary Image
  const rawPrimary = data.primaryImage !== undefined
    ? data.primaryImage
    : (existing?.primaryImage?.url ? existing.primaryImage : (Array.isArray(data.images) && data.images[0] ? data.images[0] : (existing?.images?.[0] || '')));
  let primaryImage = normalizeMediaItem(rawPrimary, data.seo?.imageAlt || existing?.seo?.imageAlt || prodName) || {
    url: '/logo.png',
    originalUrl: '/logo.png',
    webpUrl: '',
    avifUrl: '',
    responsiveUrls: {},
    width: 0,
    height: 0,
    sizeBytes: 0,
    aspectRatio: '1:1',
    fitMode: 'contain',
    alt: prodName,
  };

  // Hover Image (strictly separate from primary and gallery)
  const rawHover = data.hoverImage !== undefined ? data.hoverImage : existing?.hoverImage;
  const hoverImage = normalizeMediaItem(rawHover, `${prodName} alternate view`) || {
    url: '',
    originalUrl: '',
    webpUrl: '',
    avifUrl: '',
    responsiveUrls: {},
    width: 0,
    height: 0,
    sizeBytes: 0,
    aspectRatio: '',
    fitMode: 'contain',
    alt: '',
  };

  // Gallery Images (other views, ordered)
  let galleryImages = [];
  if (Array.isArray(data.galleryImages)) {
    galleryImages = data.galleryImages
      .map((g, idx) => {
        const norm = normalizeMediaItem(g, `${prodName} view ${idx + 1}`);
        return norm ? { ...norm, order: g.order !== undefined ? Number(g.order) : idx } : null;
      })
      .filter(Boolean);
  } else if (Array.isArray(existing?.galleryImages) && existing.galleryImages.length > 0) {
    galleryImages = existing.galleryImages;
  } else if (Array.isArray(data.images) && data.images.length > 1) {
    galleryImages = data.images
      .slice(1)
      .map((u, idx) => {
        const norm = normalizeMediaItem(u, `${prodName} view ${idx + 1}`);
        return norm ? { ...norm, order: idx } : null;
      })
      .filter(Boolean);
  }

  // Sync legacy images array cleanly (Primary first, then Gallery; hover stays separate!)
  const legacyImages = [
    primaryImage.url,
    ...galleryImages.map((g) => g.url).filter((u) => u && u !== primaryImage.url),
  ].filter(Boolean);

  // Product Video
  const rawVideo = data.productVideo !== undefined ? data.productVideo : (existing?.productVideo || {});
  const productVideo = {
    sourceType: ['upload', 'url'].includes(rawVideo?.sourceType) ? rawVideo.sourceType : (rawVideo?.url ? 'upload' : rawVideo?.embedUrl ? 'url' : 'none'),
    url: String(rawVideo?.url || '').trim(),
    embedUrl: String(rawVideo?.embedUrl || '').trim(),
    thumbnailUrl: String(rawVideo?.thumbnailUrl || '').trim(),
    width: Number(rawVideo?.width) || 0,
    height: Number(rawVideo?.height) || 0,
    durationSeconds: Number(rawVideo?.durationSeconds) || 0,
    sizeBytes: Number(rawVideo?.sizeBytes) || 0,
    format: String(rawVideo?.format || '').trim(),
  };

  // SEO Metadata with sensible defaults
  const rawSeo = data.seo !== undefined ? data.seo : (existing?.seo || {});
  const defaultTitle = prodName ? `${prodName} | Shop Online - Agrivedam` : '';
  const defaultDesc = prodDesc ? prodDesc.slice(0, 158) : (prodName ? `Discover ${prodName} from Agrivedam.` : '');
  const seo = {
    title: String(rawSeo?.title || existing?.seo?.title || defaultTitle).trim(),
    metaDescription: String(rawSeo?.metaDescription || existing?.seo?.metaDescription || defaultDesc).trim(),
    canonicalUrl: String(rawSeo?.canonicalUrl || existing?.seo?.canonicalUrl || '').trim(),
    imageAlt: String(rawSeo?.imageAlt || primaryImage.alt || existing?.seo?.imageAlt || prodName).trim(),
    socialTitle: String(rawSeo?.socialTitle || existing?.seo?.socialTitle || rawSeo?.title || defaultTitle).trim(),
    socialDescription: String(rawSeo?.socialDescription || existing?.seo?.socialDescription || rawSeo?.metaDescription || defaultDesc).trim(),
    socialImage: String(rawSeo?.socialImage || existing?.seo?.socialImage || primaryImage.url || '').trim(),
  };
  if (seo.imageAlt && !primaryImage.alt) {
    primaryImage.alt = seo.imageAlt;
  }

  return {
    primaryImage,
    hoverImage,
    secondaryImage: hoverImage.url || '',
    galleryImages,
    images: legacyImages.length > 0 ? legacyImages : ['/logo.png'],
    image: primaryImage.url || '/logo.png',
    productVideo,
    seo,
  };
}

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
        if (ADMIN_ROLES.includes(String(user.role || '').toLowerCase())) {
          throw new Error('Cannot block admin/staff account via customer endpoints');
        }
        const nextBlocked = !Boolean(user.isBlocked);
        // Direct atomic update without calling save() to ensure password is NEVER touched or modified
        const updated = await UserModel.findByIdAndUpdate(
          id,
          {
            $set: {
              isBlocked: nextBlocked,
              accountStatus: nextBlocked ? 'blocked' : 'active',
            },
            $inc: { tokenVersion: 1 },
          },
          { new: true, runValidators: false }
        ).select('-password');
        return updated ? (updated.toObject ? updated.toObject() : updated) : null;
      } catch (e) {
        if (e.message && e.message.includes('admin/staff')) throw e;
        console.warn('Fallback to local for toggleBlockUser:', e.message);
      }
    }
    const idx = localDB.users.findIndex(u => String(u._id) === String(id) || String(u.id) === String(id));
    if (idx !== -1) {
      if (ADMIN_ROLES.includes(String(localDB.users[idx].role || '').toLowerCase())) {
        throw new Error('Cannot block admin/staff account via customer endpoints');
      }
      const nextBlocked = !Boolean(localDB.users[idx].isBlocked);
      localDB.users[idx].isBlocked = nextBlocked;
      localDB.users[idx].accountStatus = nextBlocked ? 'blocked' : 'active';
      localDB.users[idx].tokenVersion = Number(localDB.users[idx].tokenVersion || 0) + 1;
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
          if (ADMIN_ROLES.includes(String(user.role || '').toLowerCase())) {
            throw new Error('Cannot delete admin/staff account via customer endpoints');
          }
          await UserModel.findByIdAndDelete(id);
          deleted = true;
        }
      } catch (e) {
        if (e.message && e.message.includes('admin/staff')) throw e;
        console.warn('Fallback or error in deleteUser:', e.message);
      }
    }
    const idx = localDB.users.findIndex(u => String(u._id) === String(id) || String(u.id) === String(id));
    if (idx !== -1) {
      if (ADMIN_ROLES.includes(String(localDB.users[idx].role || '').toLowerCase())) {
        throw new Error('Cannot delete admin/staff account via customer endpoints');
      }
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
    return (localDB.users || []).find(u => String(u.email || '').toLowerCase() === cleanEmail);
  },

  async getUserByEmployeeId(employeeId, excludeUserId = null) {
    const cleanId = String(employeeId || '').trim();
    if (!cleanId) return null;
    const escaped = cleanId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`^${escaped}$`, 'i');
    if (getIsConnected()) {
      try {
        const query = {
          role: { $in: ADMIN_ROLES },
          employeeId: regex,
        };
        if (excludeUserId && mongoose.Types.ObjectId.isValid(String(excludeUserId))) {
          query._id = { $ne: excludeUserId };
        }
        const match = await UserModel.findOne(query).select('-password');
        if (match) return match;
        return null;
      } catch (e) {
        console.warn('Fallback to local for getUserByEmployeeId:', e.message);
      }
    }
    return (localDB.users || []).find((u) => {
      if (!ADMIN_ROLES.includes(String(u.role || '').toLowerCase())) return false;
      if (excludeUserId && (String(u._id) === String(excludeUserId) || String(u.id) === String(excludeUserId))) {
        return false;
      }
      return String(u.employeeId || '').trim().toLowerCase() === cleanId.toLowerCase();
    }) || null;
  },

  async hasAdmin() {
    if (getIsConnected()) {
      try {
        const count = await UserModel.countDocuments({ role: { $in: HEAD_ROLES } });
        return count > 0;
      } catch (e) {
        console.warn('Fallback to local for hasAdmin');
      }
    }
    return (localDB.users || []).some(u => HEAD_ROLES.includes(String(u.role || '').toLowerCase()));
  },

  async setResetOtp(identifier) {
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    const foundUser = await this.findUserByIdentifier(identifier);
    const cleanId = String(identifier || '').trim();

    if (getIsConnected()) {
      try {
        let user = null;
        if (foundUser && foundUser._id) {
          user = await UserModel.findById(foundUser._id);
        } else if (cleanId) {
          user = await UserModel.findOne({ email: cleanId.toLowerCase() });
        }
        if (!user) return null;
        user.resetOtp = otp;
        user.resetOtpExpires = expires;
        await user.save();
        return { user, otp };
      } catch (e) {
        console.warn('Fallback to local for setResetOtp');
      }
    }

    const cleanPhone = this.normalizePhone(cleanId);
    const idx = (localDB.users || []).findIndex(u =>
      (foundUser && (String(u._id) === String(foundUser._id) || String(u.id) === String(foundUser._id))) ||
      (u.email && u.email.toLowerCase() === cleanId.toLowerCase()) ||
      (cleanPhone && cleanPhone.length === 10 && u.phone && this.normalizePhone(u.phone) === cleanPhone)
    );
    if (idx === -1) return null;
    localDB.users[idx].resetOtp = otp;
    localDB.users[idx].resetOtpExpires = expires.toISOString();
    saveLocalDB(localDB);
    return { user: localDB.users[idx], otp };
  },

  async verifyOtpAndResetPassword(identifier, otp, newPassword) {
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);
    const foundUser = await this.findUserByIdentifier(identifier);
    const cleanId = String(identifier || '').trim();

    if (getIsConnected()) {
      try {
        let user = null;
        if (foundUser && foundUser._id) {
          user = await UserModel.findById(foundUser._id);
        } else if (cleanId) {
          user = await UserModel.findOne({ email: cleanId.toLowerCase() });
        }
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

    const cleanPhone = this.normalizePhone(cleanId);
    const idx = (localDB.users || []).findIndex(u =>
      (foundUser && (String(u._id) === String(foundUser._id) || String(u.id) === String(foundUser._id))) ||
      (u.email && u.email.toLowerCase() === cleanId.toLowerCase()) ||
      (cleanPhone && cleanPhone.length === 10 && u.phone && this.normalizePhone(u.phone) === cleanPhone)
    );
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
    const cleanEmail = userData?.email ? String(userData.email).trim().toLowerCase() : '';
    const cleanName = userData?.name ? String(userData.name).trim() : '';
    const rawPassword = userData?.password ? String(userData.password) : '';
    const roleLower = String(userData?.role || 'user').toLowerCase();
    const isStaffRole = ADMIN_ROLES.includes(roleLower);

    if (getIsConnected()) {
      try {
        const docPayload = {
          ...userData,
          name: cleanName,
          password: rawPassword,
          role: roleLower,
        };
        if (cleanEmail) {
          docPayload.email = cleanEmail;
        } else {
          delete docPayload.email;
        }
        if (isStaffRole) {
          delete docPayload.phoneNormalized;
        }
        const user = new UserModel(docPayload);
        await user.save();
        const obj = user.toObject();
        delete obj.password;
        return obj;
      } catch (e) {
        // Never silently fall back to localDB on MongoDB duplicate-key, validation, or staff write errors
        if (e && (e.code === 11000 || e.name === 'ValidationError' || isStaffRole)) {
          if (e.code === 11000) {
            const keyField = Object.keys(e.keyPattern || e.keyValue || {})[0] || 'field';
            const dupErr = new Error(
              keyField === 'email'
                ? `An account with email "${cleanEmail}" already exists.`
                : keyField === 'employeeId'
                  ? `An employee with Employee ID "${userData?.employeeId || ''}" already exists.`
                  : `An account with this ${keyField} already exists.`
            );
            dupErr.statusCode = 409;
            throw dupErr;
          }
          const wrapErr = new Error(e.message || 'Failed to save user account in database.');
          wrapErr.statusCode = e.statusCode || 400;
          throw wrapErr;
        }
        console.warn('Fallback to local for createUser:', e.message);
      }
    }
    if (cleanEmail && (localDB.users || []).some((u) => String(u.email || '').trim().toLowerCase() === cleanEmail)) {
      const dupErr = new Error(`An account with email "${cleanEmail}" already exists.`);
      dupErr.statusCode = 409;
      throw dupErr;
    }
    const hashedPassword = rawPassword ? await bcrypt.hash(rawPassword, 10) : '';
    const resolvedStatus = LIFECYCLE_STATUSES.includes(String(userData.accountStatus || '').toLowerCase())
      ? String(userData.accountStatus).toLowerCase()
      : 'active';
    const newUser = {
      _id: 'user_' + Date.now() + Math.random().toString(36).substring(2, 7),
      name: cleanName,
      ...(cleanEmail ? { email: cleanEmail } : {}),
      password: hashedPassword,
      phone: userData.phone || '',
      role: roleLower,
      employeeId: userData.employeeId || '',
      accountStatus: resolvedStatus,
      tokenVersion: Number(userData.tokenVersion || 0),
      roleCategories: Array.isArray(userData.roleCategories) ? userData.roleCategories : [],
      modulePermissions: userData.modulePermissions || {},
      assignedModules: Array.isArray(userData.assignedModules) ? userData.assignedModules : [],
      returnDuties: Array.isArray(userData.returnDuties) ? userData.returnDuties : ['view', 'review', 'pickup', 'inspection'],
      refundApprovalLimit: userData.refundApprovalLimit !== undefined ? Number(userData.refundApprovalLimit) : 2500,
      accessExpiresAt: userData.accessExpiresAt || null,
      createdBy: userData.createdBy || '',
      createdByName: userData.createdByName || '',
      invitationTokenHash: userData.invitationTokenHash || '',
      invitationExpiresAt: userData.invitationExpiresAt || null,
      resetRequest: userData.resetRequest || {
        requested: false,
        requestedAt: null,
        reason: '',
        approvedTokenHash: '',
        approvedExpiresAt: null,
        approvedBy: '',
        approvedByName: '',
      },
      mfaEnabled: Boolean(userData.mfaEnabled),
      mfaSecret: userData.mfaSecret || '',
      address: userData.address || { street: '', city: '', state: '', pincode: '', country: 'India' },
      addresses: userData.addresses || [],
      isPhoneVerified: userData.isPhoneVerified !== undefined ? Boolean(userData.isPhoneVerified) : true,
      isEmailVerified: userData.isEmailVerified !== undefined ? Boolean(userData.isEmailVerified) : true,
      phoneNormalized: isStaffRole
        ? undefined
        : (userData.phoneNormalized || (userData.phone ? this.normalizePhone(userData.phone) : undefined)),
      phoneVerifiedAt: userData.phoneVerifiedAt || null,
      lastLoginAt: userData.lastLoginAt || null,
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
      isBlocked: resolvedStatus === 'blocked',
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

  async recordOtpLoginMetadata(userId, cleanPhone) {
    const nowIso = new Date().toISOString();
    const idx = (localDB.users || []).findIndex(
      (u) => String(u._id) === String(userId) || String(u.id) === String(userId)
    );
    if (idx !== -1) {
      localDB.users[idx].isPhoneVerified = true;
      localDB.users[idx].phoneNormalized = cleanPhone;
      if (!localDB.users[idx].phoneVerifiedAt) localDB.users[idx].phoneVerifiedAt = nowIso;
      localDB.users[idx].lastLoginAt = nowIso;
      saveLocalDB(localDB);
    }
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
          user.tokenVersion = Number(user.tokenVersion || 0) + 1;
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
    if (hashedPassword) {
      localDB.users[idx].password = hashedPassword;
      localDB.users[idx].tokenVersion = Number(localDB.users[idx].tokenVersion || 0) + 1;
    }
    saveLocalDB(localDB);
    const { password: pwd, ...safeUser } = localDB.users[idx];
    return safeUser;
  },

  // ---- CATEGORIES ----
  async getCategories() {
    const filterVisible = (list) =>
      list.filter((c) => c.slug !== '__all_products__' && c.isAllCard !== true);

    if (getIsConnected()) {
      try {
        return await CategoryModel.find({
          slug: { $ne: '__all_products__' },
          isAllCard: { $ne: true },
        }).sort({ createdAt: -1 });
      } catch (e) {
        console.warn('Fallback to local for getCategories');
      }
    }
    return filterVisible([...localDB.categories]).sort(
      (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
    );
  },

  async getAllCategoryCard() {
    const DEFAULT_ALL_CARD = {
      title: 'All Products',
      image: '',
    };

    if (getIsConnected()) {
      try {
        const cardDoc = await CategoryModel.findOne({
          $or: [{ slug: '__all_products__' }, { isAllCard: true }],
        });
        if (cardDoc) {
          return {
            title: (cardDoc.name || '').trim() || DEFAULT_ALL_CARD.title,
            image: (cardDoc.image || '').trim() || DEFAULT_ALL_CARD.image,
            updatedAt: cardDoc.updatedAt || cardDoc.createdAt || null,
          };
        }
        const offerDoc = await SpecialOfferModel.findOne();
        if (offerDoc && (offerDoc.allCategoryTitle || offerDoc.allCategoryImage)) {
          return {
            title: (offerDoc.allCategoryTitle || '').trim() || DEFAULT_ALL_CARD.title,
            image: (offerDoc.allCategoryImage || '').trim() || DEFAULT_ALL_CARD.image,
            updatedAt: offerDoc.updatedAt || null,
          };
        }
        return DEFAULT_ALL_CARD;
      } catch (e) {
        console.warn('Fallback to local for getAllCategoryCard:', e.message);
      }
    }

    if (localDB.allCategoryCard && (localDB.allCategoryCard.title || localDB.allCategoryCard.image)) {
      return {
        title: (localDB.allCategoryCard.title || '').trim() || DEFAULT_ALL_CARD.title,
        image: (localDB.allCategoryCard.image || '').trim() || DEFAULT_ALL_CARD.image,
        updatedAt: localDB.allCategoryCard.updatedAt || null,
      };
    }
    if (localDB.offerSettings && (localDB.offerSettings.allCategoryTitle || localDB.offerSettings.allCategoryImage)) {
      return {
        title: (localDB.offerSettings.allCategoryTitle || '').trim() || DEFAULT_ALL_CARD.title,
        image: (localDB.offerSettings.allCategoryImage || '').trim() || DEFAULT_ALL_CARD.image,
      };
    }
    return DEFAULT_ALL_CARD;
  },

  async updateAllCategoryCard(data = {}) {
    const DEFAULT_ALL_CARD = {
      title: 'All Products',
      image: '',
    };
    const title = String(data.title || data.name || '').trim() || DEFAULT_ALL_CARD.title;
    const image = String(data.image || '').trim() || DEFAULT_ALL_CARD.image;

    if (getIsConnected()) {
      try {
        const updatedDoc = await CategoryModel.findOneAndUpdate(
          { $or: [{ slug: '__all_products__' }, { isAllCard: true }] },
          {
            $set: {
              name: title,
              slug: '__all_products__',
              image,
              isAllCard: true,
              isActive: false,
              order: -1,
            },
          },
          { upsert: true, new: true, setDefaultsOnInsert: true }
        );

        await SpecialOfferModel.findOneAndUpdate(
          {},
          { $set: { allCategoryTitle: title, allCategoryImage: image } },
          { upsert: true, setDefaultsOnInsert: true }
        ).catch(() => {});

        return {
          title: updatedDoc.name || title,
          image: updatedDoc.image || image,
          updatedAt: updatedDoc.updatedAt || new Date().toISOString(),
        };
      } catch (e) {
        console.warn('Fallback to local for updateAllCategoryCard:', e.message);
      }
    }

    localDB.allCategoryCard = {
      title,
      image,
      updatedAt: new Date().toISOString(),
    };
    if (!localDB.offerSettings) localDB.offerSettings = {};
    localDB.offerSettings.allCategoryTitle = title;
    localDB.offerSettings.allCategoryImage = image;
    saveLocalDB(localDB);
    return localDB.allCategoryCard;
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
  async checkSlugAvailability(rawSlug, excludeId = null) {
    const slug = normalizeSlug(rawSlug);
    const fmt = validateSlugString(slug);
    if (!fmt.valid) {
      return { valid: false, available: false, slug, reason: fmt.reason };
    }

    if (getIsConnected()) {
      try {
        const conflict = await ProductModel.findOne({
          $or: [{ slug }, { previousSlugs: slug }],
          ...(excludeId && mongoose.Types.ObjectId.isValid(excludeId) ? { _id: { $ne: excludeId } } : {}),
        }).select('_id name slug');
        if (conflict) {
          return {
            valid: true,
            available: false,
            slug,
            reason: `Slug "${slug}" is already used or reserved as a redirect by "${conflict.name}".`,
          };
        }
        return { valid: true, available: true, slug, reason: '' };
      } catch (e) {
        console.warn('Slug check DB warning:', e.message);
      }
    }

    const conflict = (localDB.products || []).find((p) => {
      if (excludeId && (String(p._id) === String(excludeId) || String(p.id) === String(excludeId))) {
        return false;
      }
      const prevs = Array.isArray(p.previousSlugs) ? p.previousSlugs : [];
      return String(p.slug || '').toLowerCase() === slug || prevs.includes(slug);
    });
    if (conflict) {
      return {
        valid: true,
        available: false,
        slug,
        reason: `Slug "${slug}" is already used or reserved as a redirect by "${conflict.name}".`,
      };
    }
    return { valid: true, available: true, slug, reason: '' };
  },

  async computeAllProductsRatingMap() {
    let feedbackList = [];
    if (getIsConnected()) {
      try {
        feedbackList = await FeedbackModel.find({
          status: 'approved',
          isVideoReview: { $ne: true },
        }).lean();
      } catch (e) {
        feedbackList = (localDB.feedback || []).filter((f) => f.status === 'approved' && !f.isVideoReview);
      }
    } else {
      feedbackList = (localDB.feedback || []).filter((f) => f.status === 'approved' && !f.isVideoReview);
    }

    const byProd = new Map();
    for (const f of feedbackList) {
      const key = String(f.productId || '').trim() || String(f.productName || '').trim().toLowerCase();
      if (!key) continue;
      if (!byProd.has(key)) byProd.set(key, []);
      byProd.get(key).push(f);
    }
    return { feedbackList, byProd };
  },

  buildRatingStatsForProduct(prod, feedbackList = []) {
    const pId = String(prod._id || prod.id || '');
    const pSlug = String(prod.slug || '').toLowerCase();
    const pName = String(prod.name || '').trim().toLowerCase();
    const matched = feedbackList.filter((f) => {
      if (f.status !== 'approved' || f.isVideoReview) return false;
      const fId = String(f.productId || '');
      const fSlug = String(f.productSlug || '').toLowerCase();
      const fName = String(f.productName || '').trim().toLowerCase();
      return (pId && fId === pId) || (pSlug && fSlug === pSlug) || (pName && fName === pName);
    });

    const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let sum = 0;
    let ratedCount = 0;
    let writtenReviewCount = 0;
    let verifiedCount = 0;
    for (const r of matched) {
      const rawRating = Number(r.rating || 0);
      if (rawRating >= 1 && rawRating <= 5) {
        const stars = Math.min(5, Math.max(1, Math.round(rawRating)));
        distribution[stars] = (distribution[stars] || 0) + 1;
        sum += stars;
        ratedCount++;
      }
      if (String(r.comment || '').trim().length > 0) writtenReviewCount++;
      if (r.isVerifiedPurchase) verifiedCount++;
    }
    const numReviews = ratedCount;
    const rating = numReviews > 0 ? Number((sum / numReviews).toFixed(1)) : 0;
    return { rating, numReviews, writtenReviewCount, verifiedCount, ratingDistribution: distribution };
  },

  async getProducts(query = {}) {
    const includeDrafts = query.includeDrafts === true || query.includeDrafts === 'true';
    let list = [];
    if (getIsConnected()) {
      try {
        const filter = {};
        if (query.category) filter.category = query.category;
        if (query.featured) filter.featured = query.featured === 'true';
        if (!includeDrafts) {
          filter.status = { $ne: 'draft' };
        } else if (query.status && ['draft', 'published'].includes(query.status)) {
          filter.status = query.status;
        }
        if (query.search) {
          filter.$or = [
            { name: { $regex: query.search, $options: 'i' } },
            { description: { $regex: query.search, $options: 'i' } }
          ];
        }
        list = await ProductModel.find(filter).sort({ createdAt: -1 }).lean();
      } catch (e) {
        console.warn('Fallback to local for getProducts');
      }
    }

    if (!getIsConnected() || (list.length === 0 && (localDB.products || []).length > 0 && !getIsConnected())) {
      list = [...(localDB.products || [])];
      if (!includeDrafts) {
        list = list.filter((p) => p.status !== 'draft');
      } else if (query.status && ['draft', 'published'].includes(query.status)) {
        list = list.filter((p) => (p.status || 'published') === query.status);
      }
      if (query.category) {
        list = list.filter((p) => (p.category || '').toLowerCase() === query.category.toLowerCase());
      }
      if (query.featured === 'true') {
        list = list.filter((p) => p.featured === true);
      }
      if (query.search) {
        const s = query.search.toLowerCase();
        list = list.filter((p) => (p.name || '').toLowerCase().includes(s) || (p.description && p.description.toLowerCase().includes(s)));
      }
      list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    }

    const { feedbackList } = await this.computeAllProductsRatingMap();
    return list.map((p) => {
      const stats = this.buildRatingStatsForProduct(p, feedbackList);
      return {
        ...p,
        status: p.status || 'published',
        rating: stats.rating,
        numReviews: stats.numReviews,
        writtenReviewCount: stats.writtenReviewCount,
        ratingDistribution: stats.ratingDistribution,
      };
    });
  },

  async getProductById(idOrSlug, options = {}) {
    const raw = String(idOrSlug || '').trim();
    if (!raw) return null;
    const includeDrafts = Boolean(options.includeDrafts);
    const normalized = raw.toLowerCase();

    let prod = null;
    let matchedViaPreviousSlug = false;

    if (getIsConnected()) {
      try {
        if (mongoose.Types.ObjectId.isValid(raw)) {
          prod = await ProductModel.findById(raw).lean();
        }
        if (!prod) {
          prod = await ProductModel.findOne({ slug: normalized }).lean();
        }
        if (!prod) {
          prod = await ProductModel.findOne({ previousSlugs: normalized }).lean();
          if (prod) matchedViaPreviousSlug = true;
        }
      } catch (e) {}
    }

    if (!prod) {
      prod = (localDB.products || []).find(
        (p) => String(p._id) === raw || String(p.id) === raw || String(p.slug || '').toLowerCase() === normalized
      );
      if (!prod) {
        prod = (localDB.products || []).find(
          (p) => Array.isArray(p.previousSlugs) && p.previousSlugs.includes(normalized)
        );
        if (prod) matchedViaPreviousSlug = true;
      }
    }

    if (!prod) return null;
    if (!includeDrafts && prod.status === 'draft') return null;

    const { feedbackList } = await this.computeAllProductsRatingMap();
    const stats = this.buildRatingStatsForProduct(prod, feedbackList);
    const enriched = {
      ...prod,
      status: prod.status || 'published',
      rating: stats.rating,
      numReviews: stats.numReviews,
      writtenReviewCount: stats.writtenReviewCount,
      ratingDistribution: stats.ratingDistribution,
    };

    if (matchedViaPreviousSlug && prod.slug && prod.slug !== normalized) {
      enriched._redirectToSlug = prod.slug;
    }
    return enriched;
  },

  async notifyHeadsOfSensitiveChange({ actor = {}, actionType, entityType = 'Product', entityId = '', entityRef = '', summary, details = {} }) {
    const entry = await this.logAdminActivity({
      actionType,
      actorId: String(actor._id || actor.id || ''),
      actorName: actor.name || 'Admin',
      actorRole: actor.role || 'admin',
      entityType,
      entityId: String(entityId || ''),
      entityRef: String(entityRef || ''),
      summary,
      details: {
        ...details,
        sensitive: true,
        notifiedHeads: true,
      },
    });

    // Send non-blocking email to Head / Admin users if SMTP is configured
    try {
      const users = await this.getUsers();
      const headEmails = (users || [])
        .filter((u) => ['head', 'admin'].includes(String(u.role || '').toLowerCase()) && u.email && !u.isBlocked)
        .map((u) => u.email);
      if (headEmails.length > 0) {
        sendHeadNotificationEmail(headEmails, {
          subject: summary,
          summary,
          actorName: actor.name || 'Staff',
          actorRole: actor.role || 'admin',
          entityRef,
          details,
        }).catch(() => {});
      }
    } catch (e) {}

    return entry;
  },

  async createProduct(data, actor = null) {
    const status = data.status === 'draft' ? 'draft' : 'published';
    const originalPrice = Number(data.originalPrice) || 0;
    const discountPercent = Number(data.discountPercent) || 0;
    const taxPercent = Number(data.taxPercent) || 0;
    let price = Number(data.price);
    if (!price || isNaN(price) || price <= 0) {
      const discounted = discountPercent > 0 ? (originalPrice - (originalPrice * discountPercent / 100)) : originalPrice;
      price = Math.round(discounted + (discounted * taxPercent / 100));
    }
    const stock = Number(data.stock) || 0;

    // Auto-sync Top Announcement Text only when published & discounted
    if (status === 'published' && (discountPercent > 0 || (data.badge && data.badge.toUpperCase().includes('SALE')))) {
      try {
        SpecialOfferModel.findOne().then(async (settings) => {
          let s = settings || new SpecialOfferModel();
          const discText = discountPercent > 0 ? `${discountPercent}% OFF` : 'SPECIAL SALE';
          s.topStripText = `🔥 Special Deal: ${data.name || 'Organic Harvest'} at ${discText}! • 100% Traditional Vedic Bilona Ghee, Stone-ground Flour & Spices`;
          await s.save();
        }).catch(() => {});
      } catch (e) {}
    }

    // Slug resolution & strict uniqueness validation
    let slug = '';
    if (data.slug && String(data.slug).trim()) {
      const check = await this.checkSlugAvailability(data.slug);
      if (!check.valid || !check.available) {
        const err = new Error(check.reason || 'Invalid or duplicate URL slug.');
        err.statusCode = 400;
        throw err;
      }
      slug = check.slug;
    } else {
      const baseSlug = normalizeSlug(data.name || 'product') || 'product';
      const candidate = RESERVED_SLUGS.has(baseSlug) ? `${baseSlug}-item` : baseSlug;
      const check = await this.checkSlugAvailability(candidate);
      slug = (check.valid && check.available) ? check.slug : `${candidate}-${Date.now().toString().slice(-4)}`;
    }

    const mediaAndSeo = normalizeProductMediaAndSeo(data, null);
    const certData = normalizeProductCertificates(data, null);
    const benefits = Array.isArray(data.benefits)
      ? data.benefits
      : (data.benefits ? String(data.benefits).split(',').map((s) => s.trim()).filter(Boolean) : []);
    const badge = data.badge !== undefined && data.badge !== null
      ? data.badge
      : (discountPercent > 0 ? `${discountPercent}% OFF` : '');
    const unit = data.unit || '1 Unit';
    const origin = data.origin || 'Vedic Organic Certified Farms';
    const ingredients = data.ingredients || '100% Pure, Zero Chemicals, No Preservatives';
    const section = data.section || (
      data.isBestseller && data.isNewArrival && data.isTrending && data.isHighDemand
        ? 'both'
        : data.featured && !data.isBestseller && !data.isNewArrival && !data.isTrending && !data.isHighDemand
        ? 'featured'
        : data.isBestseller
        ? 'bestseller'
        : data.isNewArrival
        ? 'new_arrival'
        : data.isTrending
        ? 'trending'
        : data.isHighDemand
        ? 'high_demand'
        : 'standard'
    );
    const isBestseller = section === 'bestseller' || section === 'both';
    const isNewArrival = section === 'new_arrival' || section === 'both';
    const isTrending = section === 'trending' || section === 'both';
    const isHighDemand = section === 'high_demand' || section === 'both';
    const featured = section === 'featured' || section === 'both';

    // Strip any staff-fabricated rating fields
    const sanitizedData = { ...data };
    delete sanitizedData.rating;
    delete sanitizedData.numReviews;
    delete sanitizedData.reviewsCount;
    delete sanitizedData.writtenReviewCount;
    delete sanitizedData.ratingDistribution;

    const actorMeta = actor ? {
      id: String(actor._id || actor.id || ''),
      name: actor.name || 'Admin',
      role: actor.role || 'admin',
    } : { id: '', name: 'Admin', role: 'admin' };

    const recordPayload = {
      ...sanitizedData,
      status,
      publishedAt: status === 'published' ? new Date() : null,
      slug,
      previousSlugs: [],
      ...mediaAndSeo,
      ...certData,
      originalPrice,
      discountPercent,
      price,
      unit,
      stock,
      inStock: stock > 0,
      benefits,
      badge,
      origin,
      ingredients,
      section,
      isBestseller,
      isNewArrival,
      isTrending,
      isHighDemand,
      featured,
      rating: 0,
      numReviews: 0,
      writtenReviewCount: 0,
      ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
      lastModifiedBy: actorMeta,
      updatedAt: new Date(),
    };

    let created = null;
    if (getIsConnected()) {
      try {
        const prod = new ProductModel(recordPayload);
        created = await prod.save();
      } catch (e) {
        console.warn('Fallback to local for createProduct:', e.message);
      }
    }

    if (!created) {
      created = {
        ...recordPayload,
        _id: 'prod_' + Date.now() + Math.random().toString(36).substring(2, 6),
        stockStatus: data.stockStatus || (stock > 0 ? 'In Stock' : 'Out of Stock'),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      localDB.products.unshift(created);
      saveLocalDB(localDB);
    }

    if (actor) {
      const actionType = status === 'draft' ? 'PRODUCT_DRAFT_SAVED' : 'PRODUCT_PUBLISHED';
      await this.notifyHeadsOfSensitiveChange({
        actor,
        actionType,
        entityType: 'Product',
        entityId: String(created._id || created.id),
        entityRef: created.slug || created.name,
        summary: `${status === 'draft' ? 'Saved draft' : 'Created & published'} product "${created.name}"`,
        details: {
          previousValues: null,
          newValues: { name: created.name, slug: created.slug, status: created.status, price: created.price },
        },
      });
    }

    return created;
  },

  async updateProduct(id, data, actor = null) {
    const existing = await this.getProductById(id, { includeDrafts: true });
    if (!existing) return null;

    const sanitizedData = { ...data };
    // Never allow staff to fabricate or arbitrarily edit ratings
    delete sanitizedData.rating;
    delete sanitizedData.numReviews;
    delete sanitizedData.reviewsCount;
    delete sanitizedData.writtenReviewCount;
    delete sanitizedData.ratingDistribution;

    // Slug change handling + duplicate/reserved validation + permanent redirect tracking
    let nextSlug = existing.slug;
    let nextPreviousSlugs = Array.isArray(existing.previousSlugs) ? [...existing.previousSlugs] : [];
    if (sanitizedData.slug !== undefined && String(sanitizedData.slug).trim()) {
      const requestedSlug = normalizeSlug(sanitizedData.slug);
      if (requestedSlug !== existing.slug) {
        const check = await this.checkSlugAvailability(requestedSlug, existing._id || existing.id);
        if (!check.valid || !check.available) {
          const err = new Error(check.reason || 'Invalid or duplicate URL slug.');
          err.statusCode = 400;
          throw err;
        }
        if (existing.slug && !nextPreviousSlugs.includes(existing.slug)) {
          nextPreviousSlugs.push(existing.slug);
        }
        // If reverting to a previously used slug, remove it from previousSlugs
        nextPreviousSlugs = nextPreviousSlugs.filter((s) => s !== check.slug);
        nextSlug = check.slug;
      }
    }
    sanitizedData.slug = nextSlug;
    sanitizedData.previousSlugs = nextPreviousSlugs;

    if (sanitizedData.price !== undefined && sanitizedData.price !== null && !isNaN(Number(sanitizedData.price)) && Number(sanitizedData.price) > 0) {
      sanitizedData.price = Number(sanitizedData.price);
    } else if (sanitizedData.originalPrice !== undefined || sanitizedData.discountPercent !== undefined) {
      const orig = Number(sanitizedData.originalPrice ?? existing.originalPrice);
      const disc = Number(sanitizedData.discountPercent ?? existing.discountPercent) || 0;
      const tax = Number(sanitizedData.taxPercent ?? existing.taxPercent) || 0;
      if (orig) {
        const discounted = disc > 0 ? (orig - (orig * disc / 100)) : orig;
        sanitizedData.price = Math.round(discounted + (discounted * tax / 100));
      }
    }

    const nextStatus = sanitizedData.status || existing.status || 'published';
    sanitizedData.status = nextStatus;
    if (nextStatus === 'published' && !existing.publishedAt) {
      sanitizedData.publishedAt = new Date();
    }

    if (nextStatus === 'published' && (Number(sanitizedData.discountPercent) > 0 || (sanitizedData.badge && sanitizedData.badge.toUpperCase().includes('SALE')))) {
      try {
        SpecialOfferModel.findOne().then(async (settings) => {
          let s = settings || new SpecialOfferModel();
          const discText = Number(sanitizedData.discountPercent) > 0 ? `${sanitizedData.discountPercent}% OFF` : 'SPECIAL SALE';
          const prodName = sanitizedData.name || existing.name || 'Organic Harvest';
          s.topStripText = `🔥 Special Deal: ${prodName} at ${discText}! • 100% Traditional Vedic Bilona Ghee, Stone-ground Flour & Spices`;
          await s.save();
        }).catch(() => {});
      } catch (e) {}
    }

    if (sanitizedData.stock !== undefined) {
      sanitizedData.inStock = Number(sanitizedData.stock) > 0;
    }
    if (sanitizedData.section !== undefined || sanitizedData.isBestseller !== undefined || sanitizedData.isNewArrival !== undefined || sanitizedData.isTrending !== undefined || sanitizedData.isHighDemand !== undefined || sanitizedData.featured !== undefined) {
      const section = sanitizedData.section || (
        sanitizedData.isBestseller && sanitizedData.isNewArrival && sanitizedData.isTrending && sanitizedData.isHighDemand
          ? 'both'
          : sanitizedData.featured && !sanitizedData.isBestseller && !sanitizedData.isNewArrival && !sanitizedData.isTrending && !sanitizedData.isHighDemand
          ? 'featured'
          : sanitizedData.isBestseller
          ? 'bestseller'
          : sanitizedData.isNewArrival
          ? 'new_arrival'
          : sanitizedData.isTrending
          ? 'trending'
          : sanitizedData.isHighDemand
          ? 'high_demand'
          : 'standard'
      );
      sanitizedData.section = section;
      sanitizedData.featured = section === 'featured' || section === 'both';
      sanitizedData.isBestseller = section === 'bestseller' || section === 'both';
      sanitizedData.isNewArrival = section === 'new_arrival' || section === 'both';
      sanitizedData.isTrending = section === 'trending' || section === 'both';
      sanitizedData.isHighDemand = section === 'high_demand' || section === 'both';
    }
    if (sanitizedData.benefits && typeof sanitizedData.benefits === 'string') {
      sanitizedData.benefits = sanitizedData.benefits.split(',').map((s) => s.trim()).filter(Boolean);
    }

    // Merge normalized Media, SEO & Certificates
    const mediaAndSeo = normalizeProductMediaAndSeo(sanitizedData, existing);
    const certData = normalizeProductCertificates(sanitizedData, existing);
    Object.assign(sanitizedData, mediaAndSeo, certData);

    if (actor) {
      sanitizedData.lastModifiedBy = {
        id: String(actor._id || actor.id || ''),
        name: actor.name || 'Admin',
        role: actor.role || 'admin',
      };
    }
    sanitizedData.updatedAt = new Date();

    let updated = null;
    if (getIsConnected()) {
      try {
        updated = await ProductModel.findByIdAndUpdate(existing._id, sanitizedData, { new: true });
      } catch (e) {
        console.warn('Fallback to local for updateProduct:', e.message);
      }
    }
    if (!updated) {
      const index = (localDB.products || []).findIndex((p) => String(p._id) === String(existing._id) || String(p.id) === String(existing._id));
      if (index === -1) return null;
      localDB.products[index] = { ...localDB.products[index], ...sanitizedData };
      saveLocalDB(localDB);
      updated = localDB.products[index];
    }

    // Audit Diff & Head Notification
    if (actor) {
      const prevVals = {};
      const newVals = {};
      const changedFields = [];
      const trackFields = [
        ['name', existing.name, updated.name],
        ['status', existing.status || 'published', updated.status || 'published'],
        ['slug', existing.slug, updated.slug],
        ['price', existing.price, updated.price],
        ['originalPrice', existing.originalPrice, updated.originalPrice],
        ['stock', existing.stock, updated.stock],
        ['seo.title', existing.seo?.title || '', updated.seo?.title || ''],
        ['seo.metaDescription', existing.seo?.metaDescription || '', updated.seo?.metaDescription || ''],
        ['seo.imageAlt', existing.seo?.imageAlt || '', updated.seo?.imageAlt || ''],
        ['seo.socialImage', existing.seo?.socialImage || '', updated.seo?.socialImage || ''],
        ['primaryImage', existing.primaryImage?.url || existing.image || '', updated.primaryImage?.url || updated.image || ''],
        ['hoverImage', existing.hoverImage?.url || existing.secondaryImage || '', updated.hoverImage?.url || updated.secondaryImage || ''],
        ['galleryCount', (existing.galleryImages || []).length, (updated.galleryImages || []).length],
        ['productVideo', existing.productVideo?.url || existing.productVideo?.embedUrl || '', updated.productVideo?.url || updated.productVideo?.embedUrl || ''],
      ];
      for (const [k, oldV, newV] of trackFields) {
        if (String(oldV ?? '') !== String(newV ?? '')) {
          changedFields.push(k);
          prevVals[k] = oldV;
          newVals[k] = newV;
        }
      }

      const isSeoChange = changedFields.some((f) => f === 'slug' || f.startsWith('seo.'));
      const isMediaChange = changedFields.some((f) => ['primaryImage', 'hoverImage', 'galleryCount', 'productVideo'].includes(f));
      const isStatusChange = changedFields.includes('status');
      const isSensitive = isSeoChange || isMediaChange || isStatusChange || changedFields.includes('price');

      let actionType = 'PRODUCT_UPDATED';
      if (isStatusChange && updated.status === 'published') actionType = 'PRODUCT_PUBLISHED';
      else if (isStatusChange && updated.status === 'draft') actionType = 'PRODUCT_DRAFT_SAVED';
      else if (isSeoChange && !isMediaChange) actionType = 'PRODUCT_SEO_UPDATED';
      else if (isMediaChange && !isSeoChange) actionType = 'PRODUCT_MEDIA_UPDATED';

      const summary = changedFields.length > 0
        ? `Updated "${updated.name}" (${changedFields.join(', ')})`
        : `Saved product "${updated.name}"`;

      if (isSensitive) {
        await this.notifyHeadsOfSensitiveChange({
          actor,
          actionType,
          entityType: 'Product',
          entityId: String(updated._id || updated.id),
          entityRef: updated.slug || updated.name,
          summary,
          details: { changedFields, previousValues: prevVals, newValues: newVals },
        });
      } else {
        await this.logAdminActivity({
          actionType,
          actorId: String(actor._id || actor.id || ''),
          actorName: actor.name || 'Admin',
          actorRole: actor.role || 'admin',
          entityType: 'Product',
          entityId: String(updated._id || updated.id),
          entityRef: updated.slug || updated.name,
          summary,
          details: { changedFields, previousValues: prevVals, newValues: newVals },
        });
      }
    }

    return updated;
  },

  async deleteProduct(id, actor = null) {
    const existing = await this.getProductById(id, { includeDrafts: true });
    let deleted = false;
    if (getIsConnected()) {
      try {
        const res = await ProductModel.findByIdAndDelete(id);
        if (res) deleted = true;
      } catch (e) {}
    }
    const initialLen = (localDB.products || []).length;
    localDB.products = (localDB.products || []).filter((p) => String(p._id) !== String(id) && String(p.id) !== String(id));
    if (localDB.products.length < initialLen) {
      saveLocalDB(localDB);
      deleted = true;
    }

    if (deleted && actor && existing) {
      await this.notifyHeadsOfSensitiveChange({
        actor,
        actionType: 'PRODUCT_DELETED',
        entityType: 'Product',
        entityId: String(existing._id || id),
        entityRef: existing.slug || existing.name,
        summary: `Deleted product "${existing.name}"`,
        details: {
          previousValues: { name: existing.name, slug: existing.slug, price: existing.price },
          newValues: null,
        },
      });
    }
    return deleted;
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
      if (o.customerHidden) return false;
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
          return await OrderModel.find({
            $and: [
              { $or: orConditions },
              { customerHidden: { $ne: true } }
            ]
          }).sort({ createdAt: -1 });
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
    const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (getIsConnected()) {
      try {
        const query = {
          $or: [
            { orderNumber: clean },
            { orderNumber: `#${clean}` },
            { orderNumber: clean.replace(/^#/, '') },
            { orderNumber: new RegExp(`^#?${escaped}$`, 'i') },
            { trackingNumber: clean },
            { trackingNumber: new RegExp(`^${escaped}$`, 'i') },
            { 'shipments.awbNumber': new RegExp(`^${escaped}$`, 'i') },
            { 'shipments.shipmentId': new RegExp(`^${escaped}$`, 'i') }
          ]
        };
        if (mongoose.isValidObjectId(clean)) {
          query.$or.push({ _id: clean });
        }
        return await OrderModel.findOne(query);
      } catch (e) {}
    }
    const cleanLower = clean.toLowerCase();
    const cleanNoHash = cleanLower.replace(/^#/, '');
    return (localDB.orders || []).find(o => 
      (o.orderNumber && (o.orderNumber.toLowerCase() === cleanLower || o.orderNumber.replace(/^#/, '').toLowerCase() === cleanNoHash)) ||
      (o.trackingNumber && o.trackingNumber.toLowerCase() === cleanLower) ||
      (Array.isArray(o.shipments) && o.shipments.some(s =>
        (s.awbNumber && s.awbNumber.toLowerCase() === cleanLower) ||
        (s.shipmentId && s.shipmentId.toLowerCase() === cleanLower)
      )) ||
      (o._id && String(o._id) === clean)
    );
  },

  async generateUniqueOrderNumber(dateInput = new Date()) {
    // Format date in IST (Asia/Kolkata) as YYYYMMDD -> AGR-20261230-0001
    const dateKey = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(dateInput).replace(/-/g, '');
    const prefix = `AGR-${dateKey}-`;

    if (getIsConnected()) {
      for (let attempt = 0; attempt < 25; attempt++) {
        try {
          const counter = await OrderCounterModel.findOneAndUpdate(
            { dateKey },
            { $inc: { seq: 1 } },
            { upsert: true, new: true, setDefaultsOnInsert: true }
          );
          const candidate = `${prefix}${String(counter.seq).padStart(4, '0')}`;
          const exists = await OrderModel.exists({ orderNumber: candidate });
          if (!exists) return candidate;
        } catch (e) {
          console.warn('OrderCounter increment fallback:', e.message);
          break;
        }
      }
    }

    // Local JSON fallback / final safety: compute highest existing sequence for today (IST)
    let maxSeq = 0;
    if (Array.isArray(localDB.orders)) {
      for (const o of localDB.orders) {
        const num = String(o.orderNumber || '');
        if (num.startsWith(prefix)) {
          const tail = parseInt(num.slice(prefix.length), 10);
          if (Number.isFinite(tail) && tail > maxSeq) maxSeq = tail;
        }
      }
    }
    let nextSeq = maxSeq + 1;
    while (true) {
      const candidate = `${prefix}${String(nextSeq).padStart(4, '0')}`;
      let exists = false;
      if (getIsConnected()) {
        try {
          const found = await OrderModel.exists({ orderNumber: candidate });
          if (found) exists = true;
        } catch (e) {}
      }
      if (!exists && Array.isArray(localDB.orders)) {
        exists = localDB.orders.some((o) => o.orderNumber === candidate);
      }
      if (!exists) return candidate;
      nextSeq += 1;
    }
  },

  async findOrderByRazorpayPaymentId(razorpayPaymentId) {
    const pid = String(razorpayPaymentId || '').trim();
    if (!pid) return null;
    if (getIsConnected()) {
      try {
        const doc = await OrderModel.findOne({ razorpayPaymentId: pid });
        if (doc) return doc;
      } catch (e) {}
    }
    if (!Array.isArray(localDB.orders)) return null;
    return localDB.orders.find((o) => String(o.razorpayPaymentId || '').trim() === pid) || null;
  },

  async updateOrderWhatsappStatus(orderIdOrNumber, patch = {}) {
    const clean = String(orderIdOrNumber || '').trim();
    if (!clean) return null;
    const allowedFields = [
      'status', 'recipientNumber', 'senderNumber', 'provider', 'messageId',
      'templateName', 'attempts', 'lastAttemptAt', 'sentAt', 'deliveredAt',
      'readAt', 'failureReason', 'eventType'
    ];
    if (getIsConnected()) {
      try {
        const query = mongoose.isValidObjectId(clean)
          ? { $or: [{ _id: clean }, { orderNumber: clean }] }
          : { orderNumber: clean };
        const updateSet = {};
        for (const f of allowedFields) {
          if (patch[f] !== undefined) updateSet[`whatsappNotification.${f}`] = patch[f];
        }
        if (Object.keys(updateSet).length > 0) {
          const updated = await OrderModel.findOneAndUpdate(query, { $set: updateSet }, { new: true });
          if (updated) return updated;
        }
      } catch (e) {
        console.warn('updateOrderWhatsappStatus Mongo warning:', e.message);
      }
    }
    if (!Array.isArray(localDB.orders)) return null;
    const idx = localDB.orders.findIndex(
      (o) => String(o._id) === clean || String(o.orderNumber) === clean
    );
    if (idx === -1) return null;
    const prev = localDB.orders[idx].whatsappNotification || {};
    const next = { ...prev };
    for (const f of allowedFields) {
      if (patch[f] !== undefined) next[f] = patch[f];
    }
    localDB.orders[idx].whatsappNotification = next;
    saveLocalDB(localDB);
    return localDB.orders[idx];
  },

  async getWhatsAppSettings() {
    const defaults = {
      key: 'default',
      enabled: true,
      provider: 'msg91',
      receiverNumber: '+919610058300',
      senderNumber: '',
      templateName: 'agrivedam_admin_new_order',
      templateLanguage: 'en',
      newOrderEnabled: true,
      codOrderEnabled: true,
      onlinePaidEnabled: true,
      failedPaymentEnabled: false,
      cancellationEnabled: false,
      autoRetry: true,
      maxRetries: 3,
      updatedBy: 'System',
    };
    if (getIsConnected()) {
      try {
        const doc = await WhatsAppSettingsModel.findOne({ key: 'default' }).lean();
        if (doc) return { ...defaults, ...doc };
      } catch (e) {
        console.warn('getWhatsAppSettings Mongo warning:', e.message);
      }
    }
    return { ...defaults, ...(localDB.whatsappSettings || {}) };
  },

  async updateWhatsAppSettings(data = {}) {
    const allowed = [
      'enabled', 'provider', 'receiverNumber', 'senderNumber',
      'templateName', 'templateLanguage', 'newOrderEnabled',
      'codOrderEnabled', 'onlinePaidEnabled', 'failedPaymentEnabled',
      'cancellationEnabled', 'autoRetry', 'maxRetries', 'updatedBy'
    ];
    const cleanPatch = {};
    for (const k of allowed) {
      if (data[k] === undefined) continue;
      if (k === 'maxRetries') {
        cleanPatch[k] = Math.min(5, Math.max(1, Number(data[k]) || 3));
      } else if ([
        'enabled', 'newOrderEnabled', 'codOrderEnabled', 'onlinePaidEnabled',
        'failedPaymentEnabled', 'cancellationEnabled', 'autoRetry'
      ].includes(k)) {
        cleanPatch[k] = Boolean(data[k]);
      } else {
        cleanPatch[k] = String(data[k] || '').trim();
      }
    }
    if (getIsConnected()) {
      try {
        const updated = await WhatsAppSettingsModel.findOneAndUpdate(
          { key: 'default' },
          { $set: { key: 'default', ...cleanPatch } },
          { upsert: true, new: true, setDefaultsOnInsert: true }
        ).lean();
        return updated;
      } catch (e) {
        console.warn('updateWhatsAppSettings Mongo warning:', e.message);
      }
    }
    localDB.whatsappSettings = {
      ...(localDB.whatsappSettings || {}),
      ...(await this.getWhatsAppSettings()),
      ...cleanPatch,
      updatedAt: new Date().toISOString(),
    };
    saveLocalDB(localDB);
    return localDB.whatsappSettings;
  },

  async createWhatsAppLog(data = {}) {
    const entry = {
      orderId: String(data.orderId || ''),
      orderNumber: String(data.orderNumber || ''),
      eventType: data.eventType || 'new_order',
      recipientNumber: String(data.recipientNumber || ''),
      senderNumber: String(data.senderNumber || ''),
      templateName: String(data.templateName || 'agrivedam_admin_new_order'),
      provider: String(data.provider || 'msg91'),
      messageId: String(data.messageId || ''),
      status: data.status || 'Pending',
      attempts: Number(data.attempts || 0),
      failureReason: String(data.failureReason || ''),
      payloadPreview: String(data.payloadPreview || ''),
      webhookPayload: data.webhookPayload || null,
      sentAt: data.sentAt || null,
      deliveredAt: data.deliveredAt || null,
      readAt: data.readAt || null,
    };
    if (getIsConnected()) {
      try {
        const doc = await WhatsAppNotificationLogModel.create(entry);
        return doc.toObject();
      } catch (e) {
        console.warn('createWhatsAppLog Mongo warning:', e.message);
      }
    }
    if (!Array.isArray(localDB.whatsappLogs)) localDB.whatsappLogs = [];
    const localDoc = {
      _id: 'walog_' + Date.now() + Math.random().toString(36).substring(2, 6),
      ...entry,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    localDB.whatsappLogs.unshift(localDoc);
    if (localDB.whatsappLogs.length > 500) localDB.whatsappLogs = localDB.whatsappLogs.slice(0, 500);
    saveLocalDB(localDB);
    return localDoc;
  },

  async updateWhatsAppLogByMessageId(messageId, patch = {}) {
    const mid = String(messageId || '').trim();
    if (!mid) return null;
    if (getIsConnected()) {
      try {
        const updated = await WhatsAppNotificationLogModel.findOneAndUpdate(
          { messageId: mid },
          { $set: patch },
          { new: true }
        ).lean();
        if (updated) return updated;
      } catch (e) {
        console.warn('updateWhatsAppLogByMessageId Mongo warning:', e.message);
      }
    }
    if (!Array.isArray(localDB.whatsappLogs)) return null;
    const idx = localDB.whatsappLogs.findIndex((l) => String(l.messageId || '') === mid);
    if (idx === -1) return null;
    localDB.whatsappLogs[idx] = { ...localDB.whatsappLogs[idx], ...patch, updatedAt: new Date().toISOString() };
    saveLocalDB(localDB);
    return localDB.whatsappLogs[idx];
  },

  async getWhatsAppLogs({ status = '', orderNumber = '', limit = 100 } = {}) {
    const cap = Math.min(250, Math.max(1, Number(limit) || 100));
    if (getIsConnected()) {
      try {
        const query = {};
        if (status && status !== 'all') query.status = status;
        if (orderNumber) query.orderNumber = new RegExp(String(orderNumber).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        return await WhatsAppNotificationLogModel.find(query).sort({ createdAt: -1 }).limit(cap).lean();
      } catch (e) {
        console.warn('getWhatsAppLogs Mongo warning:', e.message);
      }
    }
    let list = Array.isArray(localDB.whatsappLogs) ? [...localDB.whatsappLogs] : [];
    if (status && status !== 'all') list = list.filter((l) => l.status === status);
    if (orderNumber) {
      const q = String(orderNumber).toLowerCase();
      list = list.filter((l) => String(l.orderNumber || '').toLowerCase().includes(q));
    }
    return list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)).slice(0, cap);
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
      subtotal: data.subtotal !== undefined && data.subtotal !== null
        ? Number(data.subtotal)
        : Math.round((Array.isArray(data.items)
          ? data.items.reduce((acc, it) => acc + (Number(it.price || 0) * Math.max(1, Number(it.quantity) || 1)), 0)
          : 0) * 100) / 100,
      deliveryCharge: Number(data.deliveryCharge || 0),
      discountAmount: Number(data.discountAmount || 0),
      comboDiscountAmount: Number(data.comboDiscountAmount || 0),
      appliedComboOffers: Array.isArray(data.appliedComboOffers) ? data.appliedComboOffers : [],
      couponCode: data.couponCode || '',
      walletAmountApplied: Number(data.walletAmountApplied || 0),
      gstDetails: data.gstDetails || { gstin: '', businessName: '', billingAddress: '' },
      totalAmount: data.totalAmount,
      paymentMethod: data.paymentMethod || 'COD',
      paymentStatus: data.paymentStatus || (data.paymentMethod === 'COD' ? 'Pending' : 'Completed'),
      razorpayOrderId: data.razorpayOrderId || '',
      razorpayPaymentId: data.razorpayPaymentId || '',
      razorpaySignature: data.razorpaySignature || '',
      isRto: Boolean(data.isRto),
      rtoReason: data.rtoReason || '',
      isReplacement: Boolean(data.isReplacement),
      originalOrderId: data.originalOrderId || '',
      originalReturnId: data.originalReturnId || '',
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
      reason: updateInfo.reason || updateInfo.cancellationReason || statusNote,
      timestamp,
      updatedBy: updateInfo.updatedBy || updateInfo.actorName || 'Admin'
    };

    const applyOrderUpdates = (order) => {
      const prevStatus = order.currentStatus || 'Order Placed';
      order.currentStatus = updateInfo.status || prevStatus;
      if (updateInfo.courierPartner !== undefined) order.courierPartner = updateInfo.courierPartner;
      if (updateInfo.estimatedDelivery !== undefined) order.estimatedDelivery = String(updateInfo.estimatedDelivery || '').trim();
      if (updateInfo.paymentStatus !== undefined) order.paymentStatus = updateInfo.paymentStatus;
      if (updateInfo.trackingNumber !== undefined) order.trackingNumber = String(updateInfo.trackingNumber).trim();

      if (updateInfo.status === 'Shipped' && !order.dispatchedAt) {
        order.dispatchedAt = new Date();
      }
      if (updateInfo.status === 'Delivered' && !order.deliveredAt) {
        order.deliveredAt = new Date();
      }
      if (updateInfo.status === 'RTO') {
        order.isRto = true;
        if (!order.rtoAt) order.rtoAt = new Date();
        if (updateInfo.reason || updateInfo.note) order.rtoReason = updateInfo.reason || updateInfo.note;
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
          if (updateInfo.status === 'Cancelled' && prevStatus !== 'Cancelled') {
          await require('./returnService').syncCancellationCaseFromOrder(saved).catch(() => {});
        }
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
      details: { previousStatus: prevStatus, newStatus: order.currentStatus, reason: updateInfo.reason || updateInfo.cancellationReason || updateInfo.note || '' }
    });
    return order;
  },

  async createOrderShipment(orderIdOrNumber, data = {}) {
    const cleanAwb = String(data.awbNumber || '').trim();
    const cleanCourier = String(data.courierPartner || '').trim();
    if (!cleanCourier || !cleanAwb) {
      throw new Error('Courier partner and AWB / Shipment ID are required.');
    }
    if (!/^[A-Za-z0-9/_-]{4,50}$/.test(cleanAwb)) {
      throw new Error('Invalid AWB / Shipment ID format (4-50 alphanumeric, "-", "_", or "/").');
    }

    const shipmentId = data.shipmentId && String(data.shipmentId).trim()
      ? String(data.shipmentId).trim()
      : `SHP-${Date.now().toString().slice(-6)}${Math.random().toString(36).substring(2, 4).toUpperCase()}`;
    const dispatchDateVal = data.dispatchDate ? new Date(data.dispatchDate) : new Date();
    const statusVal = data.status || 'Shipped';
    const reasonText = String(data.reason || 'Shipment created and AWB allocated').trim();
    const nowIso = new Date().toISOString();

    const newShipment = {
      shipmentId,
      courierPartner: cleanCourier,
      awbNumber: cleanAwb,
      dispatchDate: dispatchDateVal,
      estimatedDelivery: String(data.estimatedDelivery || '').trim(),
      status: statusVal,
      itemsSummary: String(data.itemsSummary || '').trim(),
      reason: reasonText,
      createdBy: data.actorName || 'Admin',
      createdAt: nowIso,
      updatedAt: nowIso,
      history: [{
        status: statusVal,
        location: data.location || 'Agrivedam Fulfillment Hub',
        note: data.note || `Shipment ${shipmentId} dispatched via ${cleanCourier} (AWB: ${cleanAwb}).`,
        reason: reasonText,
        timestamp: nowIso,
        updatedBy: data.actorName || 'Admin',
        actorRole: data.actorRole || 'admin',
      }],
    };

    const syncOrderFromShipments = (order) => {
      if (!Array.isArray(order.shipments)) order.shipments = [];
      order.shipments.push(newShipment);
      if (!order.trackingNumber) order.trackingNumber = cleanAwb;
      if (!order.courierPartner || order.shipments.length === 1) order.courierPartner = cleanCourier;
      if (!order.dispatchedAt && ['Shipped', 'In Transit', 'Out for Delivery', 'Delivered'].includes(statusVal)) {
        order.dispatchedAt = dispatchDateVal;
      }
      if (newShipment.estimatedDelivery && !order.estimatedDelivery) {
        order.estimatedDelivery = newShipment.estimatedDelivery;
      }
      if (!order.currentStatus || ['Order Placed', 'Order Received', 'Confirmed', 'Packed'].includes(order.currentStatus)) {
        order.currentStatus = statusVal;
      }
      if (!Array.isArray(order.trackingHistory)) order.trackingHistory = [];
      order.trackingHistory.push({
        status: statusVal,
        location: data.location || 'Agrivedam Fulfillment Hub',
        note: `Shipment #${shipmentId} created (${cleanCourier} • AWB: ${cleanAwb})`,
        reason: reasonText,
        timestamp: nowIso,
        updatedBy: data.actorName || 'Admin',
      });
    };

    if (getIsConnected()) {
      try {
        const order = await OrderModel.findOne({
          $or: [{ _id: mongoose.isValidObjectId(orderIdOrNumber) ? orderIdOrNumber : null }, { orderNumber: orderIdOrNumber }]
        });
        if (order) {
          syncOrderFromShipments(order);
          const saved = await order.save();
          await this.logAdminActivity({
            actionType: 'SHIPMENT_CREATED',
            actorId: String(data.actorId || ''),
            actorName: data.actorName || 'Admin',
            actorRole: data.actorRole || 'admin',
            entityType: 'Order',
            entityId: String(saved._id),
            entityRef: saved.orderNumber,
            summary: `Created shipment ${shipmentId} (${cleanCourier} / ${cleanAwb}) for Order #${saved.orderNumber}`,
            details: { shipmentId, courierPartner: cleanCourier, awbNumber: cleanAwb, status: statusVal, reason: reasonText },
          });
          return saved;
        }
      } catch (e) {
        if (e.message && e.message.includes('Invalid')) throw e;
      }
    }

    const idx = (localDB.orders || []).findIndex((o) => o._id === orderIdOrNumber || o.orderNumber === orderIdOrNumber);
    if (idx === -1) return null;
    syncOrderFromShipments(localDB.orders[idx]);
    saveLocalDB(localDB);
    await this.logAdminActivity({
      actionType: 'SHIPMENT_CREATED',
      actorId: String(data.actorId || ''),
      actorName: data.actorName || 'Admin',
      actorRole: data.actorRole || 'admin',
      entityType: 'Order',
      entityId: String(localDB.orders[idx]._id),
      entityRef: localDB.orders[idx].orderNumber,
      summary: `Created shipment ${shipmentId} (${cleanCourier} / ${cleanAwb}) for Order #${localDB.orders[idx].orderNumber}`,
      details: { shipmentId, courierPartner: cleanCourier, awbNumber: cleanAwb, status: statusVal, reason: reasonText },
    });
    return localDB.orders[idx];
  },

  async updateOrderShipment(orderIdOrNumber, shipmentId, updateData = {}) {
    const reasonText = String(updateData.reason || '').trim();
    if (!reasonText) {
      throw new Error('A manual update reason is required for shipment audit history.');
    }
    if (updateData.awbNumber !== undefined && !/^[A-Za-z0-9/_-]{4,50}$/.test(String(updateData.awbNumber).trim())) {
      throw new Error('Invalid AWB / Shipment ID format.');
    }

    const nowIso = new Date().toISOString();
    const applyShipmentEdit = (order) => {
      const list = Array.isArray(order.shipments) ? order.shipments : [];
      const shp = list.find((s) => String(s._id) === String(shipmentId) || s.shipmentId === shipmentId);
      if (!shp) return null;

      const prevStatus = shp.status;
      if (updateData.status) shp.status = updateData.status;
      if (updateData.courierPartner !== undefined) shp.courierPartner = String(updateData.courierPartner).trim();
      if (updateData.awbNumber !== undefined) shp.awbNumber = String(updateData.awbNumber).trim();
      if (updateData.dispatchDate !== undefined && updateData.dispatchDate) shp.dispatchDate = new Date(updateData.dispatchDate);
      if (updateData.estimatedDelivery !== undefined) shp.estimatedDelivery = String(updateData.estimatedDelivery || '').trim();
      if (updateData.itemsSummary !== undefined) shp.itemsSummary = String(updateData.itemsSummary || '').trim();
      shp.reason = reasonText;
      shp.updatedAt = nowIso;

      if (!Array.isArray(shp.history)) shp.history = [];
      shp.history.push({
        status: shp.status,
        location: updateData.location || 'Logistics Facility',
        note: updateData.note || `Shipment updated to ${shp.status}`,
        reason: reasonText,
        timestamp: nowIso,
        updatedBy: updateData.actorName || 'Admin',
        actorRole: updateData.actorRole || 'admin',
      });

      if (list.length === 1) {
        order.trackingNumber = shp.awbNumber;
        order.courierPartner = shp.courierPartner;
        order.currentStatus = shp.status;
        if (shp.estimatedDelivery !== undefined) order.estimatedDelivery = shp.estimatedDelivery;
      } else if (list.every((s) => s.status === 'Delivered')) {
        order.currentStatus = 'Delivered';
        if (!order.deliveredAt) order.deliveredAt = new Date();
      } else if (shp.status === 'RTO' && list.every((s) => ['RTO', 'Failed Delivery', 'Cancelled'].includes(s.status))) {
        order.currentStatus = 'RTO';
        order.isRto = true;
      }

      if (!Array.isArray(order.trackingHistory)) order.trackingHistory = [];
      order.trackingHistory.push({
        status: shp.status,
        location: updateData.location || 'Logistics Facility',
        note: `[${shp.shipmentId} / ${shp.awbNumber}] ${updateData.note || shp.status} (Reason: ${reasonText})`,
        reason: reasonText,
        timestamp: nowIso,
        updatedBy: updateData.actorName || 'Admin',
      });

      return { prevStatus, shp };
    };

    if (getIsConnected()) {
      try {
        const order = await OrderModel.findOne({
          $or: [{ _id: mongoose.isValidObjectId(orderIdOrNumber) ? orderIdOrNumber : null }, { orderNumber: orderIdOrNumber }]
        });
        if (order) {
          const result = applyShipmentEdit(order);
          if (!result) return null;
          const saved = await order.save();
          await this.logAdminActivity({
            actionType: 'SHIPMENT_UPDATED',
            actorId: String(updateData.actorId || ''),
            actorName: updateData.actorName || 'Admin',
            actorRole: updateData.actorRole || 'admin',
            entityType: 'Order',
            entityId: String(saved._id),
            entityRef: saved.orderNumber,
            summary: `Shipment ${result.shp.shipmentId}: ${result.prevStatus} → ${result.shp.status}`,
            details: { shipmentId: result.shp.shipmentId, awbNumber: result.shp.awbNumber, previousStatus: result.prevStatus, newStatus: result.shp.status, reason: reasonText },
          });
          return saved;
        }
      } catch (e) {
        if (e.message && (e.message.includes('Invalid') || e.message.includes('reason'))) throw e;
      }
    }

    const idx = (localDB.orders || []).findIndex((o) => o._id === orderIdOrNumber || o.orderNumber === orderIdOrNumber);
    if (idx === -1) return null;
    const result = applyShipmentEdit(localDB.orders[idx]);
    if (!result) return null;
    saveLocalDB(localDB);
    await this.logAdminActivity({
      actionType: 'SHIPMENT_UPDATED',
      actorId: String(updateData.actorId || ''),
      actorName: updateData.actorName || 'Admin',
      actorRole: updateData.actorRole || 'admin',
      entityType: 'Order',
      entityId: String(localDB.orders[idx]._id),
      entityRef: localDB.orders[idx].orderNumber,
      summary: `Shipment ${result.shp.shipmentId}: ${result.prevStatus} → ${result.shp.status}`,
      details: { shipmentId: result.shp.shipmentId, awbNumber: result.shp.awbNumber, previousStatus: result.prevStatus, newStatus: result.shp.status, reason: reasonText },
    });
    return localDB.orders[idx];
  },

  async hideOrderForCustomer(id, user) {
    if (!id || !user) return { ok: false, status: 400, message: 'Order ID and user are required.' };
    const normalizePhone = (p) => {
      const digits = String(p || '').replace(/\D/g, '');
      return digits.length >= 10 ? digits.slice(-10) : '';
    };
    const userIdStr = String(user._id || user.id || '');
    const userEmail = String(user.email || '').trim().toLowerCase();
    const userPhone = normalizePhone(user.phone);
    const isOwner = (ord) => {
      if (!ord) return false;
      if (userIdStr && ord.user && String(ord.user) === userIdStr) return true;
      const oe = String(ord.customerDetails?.email || '').trim().toLowerCase();
      if (userEmail && oe && oe === userEmail) return true;
      const op = normalizePhone(ord.customerDetails?.phone);
      if (userPhone && op && op === userPhone) return true;
      return false;
    };

    let found = null;
    let updated = false;
    if (getIsConnected()) {
      try {
        const clean = String(id).trim();
        const query = mongoose.Types.ObjectId.isValid(clean)
          ? { $or: [{ _id: clean }, { orderNumber: clean }, { orderNumber: clean.replace(/^#/, '') }] }
          : { $or: [{ orderNumber: clean }, { orderNumber: `#${clean.replace(/^#/, '')}` }, { orderNumber: clean.replace(/^#/, '') }] };
        found = await OrderModel.findOne(query);
        if (found) {
          if (!isOwner(found)) {
            return { ok: false, status: 403, message: 'You can only remove your own orders.' };
          }
          found.customerHidden = true;
          found.customerHiddenAt = new Date();
          await found.save();
          updated = true;
        }
      } catch (e) {
        console.warn('Error hiding customer order in DB:', e.message);
      }
    }

    const cleanId = String(id).trim().replace(/^#/, '').toLowerCase();
    const idx = (localDB.orders || []).findIndex(
      (o) => String(o._id) === String(id) || String(o.orderNumber || '').replace(/^#/, '').toLowerCase() === cleanId
    );
    if (idx !== -1) {
      const localOrd = localDB.orders[idx];
      if (!found && !isOwner(localOrd)) {
        return { ok: false, status: 403, message: 'You can only remove your own orders.' };
      }
      localOrd.customerHidden = true;
      localOrd.customerHiddenAt = new Date().toISOString();
      saveLocalDB(localDB);
      updated = true;
    }

    if (!updated) {
      return { ok: false, status: 404, message: 'Order not found.' };
    }
    return { ok: true, order: found || (idx !== -1 ? localDB.orders[idx] : null) };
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

  async deleteHeroSlide(slideNumber) {
    const num = Number(slideNumber);
    let deleted = false;
    if (getIsConnected()) {
      try {
        const res = await HeroSlideModel.findOneAndDelete({ slideNumber: num });
        if (res) deleted = true;
      } catch (e) {
        console.warn('Delete hero slide DB error:', e.message);
      }
    }
    if (Array.isArray(localDB.heroSlides)) {
      const before = localDB.heroSlides.length;
      localDB.heroSlides = localDB.heroSlides.filter(s => Number(s.slideNumber) !== num);
      if (localDB.heroSlides.length < before) {
        saveLocalDB(localDB);
        deleted = true;
      }
    }
    return deleted;
  },

  // ---- ABOUT PAGE CONTENT ----
  async getAboutContent({ includeDraft = false } = {}) {
    const defaultAboutSections = [
      {
        id: 'hero_banner',
        type: 'hero',
        title: 'Hero Banner',
        visible: true,
        order: 0,
        heading: 'Pure Farm-to-Kitchen Vedic Staples',
        subtitle: 'Reviving traditional unadulterated staples, prepared with sacred integrity and delivered fresh to conscious homes.',
        body: 'Rooted in ancient Indian farm wisdom, we partner with certified organic farming families to nourish your household without chemical shortcuts.',
        imageUrl: '',
        imageAlt: 'Agrivedam pure organic farm harvest banner',
        cropConfig: { aspect: '16:9', objectPosition: 'center', zoom: 1 },
        recommendedSpec: 'Recommended: 1600 × 650 px (16:9 wide), JPG/PNG/WebP, max 5 MB',
        buttonLabel: 'Explore Pure Staples',
        buttonLink: '/products',
      },
      {
        id: 'company_story',
        type: 'story',
        title: 'Company Story',
        visible: true,
        order: 1,
        heading: 'Handcrafted Integrity From Soil to Home',
        subtitle: 'ABOUT AGRIVEDAM',
        body: 'Agrivedam was born with a single mission: to eliminate industrial shortcuts, chemical preservatives, and adulterants from everyday Indian kitchens. We bring back authentic single-origin Vedic Bilona Ghee, natural stone-ground chakki flours, and cold-pounded aromatic spices, directly connecting conscious families with certified organic farms.',
        imageUrl: '',
        imageAlt: '',
        cropConfig: { aspect: '4:3', objectPosition: 'center', zoom: 1 },
        recommendedSpec: 'Optional visual: 1000 × 750 px (4:3), JPG/PNG/WebP, max 5 MB',
        buttonLabel: 'Explore Know Your Farms',
        buttonLink: '/know-your-farms',
      },
      {
        id: 'story_photograph',
        type: 'story_photo',
        title: 'Story Photograph',
        visible: true,
        order: 2,
        heading: 'Smallholder Organic Partner Sanctuary',
        subtitle: 'Direct Farmers & Ethical Stewardship',
        body: 'Every harvest comes directly from transparent smallholder organic farms in Sehore, Gir, and Meghalaya with soil and seed traceability.',
        imageUrl: '',
        imageAlt: 'Organic farm stewards harvesting natural heritage crops',
        cropConfig: { aspect: '4:3', objectPosition: 'center', zoom: 1 },
        recommendedSpec: 'Recommended: 1000 × 750 px (4:3 landscape), JPG/PNG/WebP, max 5 MB',
        buttonLabel: '',
        buttonLink: '',
      },
      {
        id: 'farm_process_image',
        type: 'farm_process',
        title: 'Farm / Process Image',
        visible: true,
        order: 3,
        heading: 'Slow Traditional Preparation Below 35°C',
        subtitle: 'Wooden Bilona Churning & Cold Stone Chakki Milling',
        body: 'We churn curd bi-directionally in clay pots at dawn and stone-mill heritage grains at slow speeds so heat-sensitive nutrients, natural aroma, and dietary fiber stay 100% intact.',
        imageUrl: '',
        imageAlt: 'Traditional cold-milled grains and Vedic farm processing',
        cropConfig: { aspect: '16:9', objectPosition: 'center', zoom: 1 },
        recommendedSpec: 'Recommended: 1200 × 675 px (16:9), JPG/PNG/WebP, max 5 MB',
        buttonLabel: 'Watch Farm Life Process',
        buttonLink: '/farm-life',
      },
      {
        id: 'sourcing_quality',
        type: 'sourcing_quality',
        title: 'Sourcing & Quality',
        visible: true,
        order: 4,
        heading: 'Batch-Wise Lab Verified Radical Transparency',
        subtitle: 'Zero Preservatives • Zero Heavy Metals • 100% Traceable',
        body: 'Every single production lot undergoes strict NABL-accredited testing for purity, moisture, and zero pesticide residue before aroma-sealed glass packaging.',
        imageUrl: '',
        imageAlt: 'NABL laboratory testing and certified quality inspection',
        cropConfig: { aspect: '4:3', objectPosition: 'center', zoom: 1 },
        recommendedSpec: 'Recommended: 1000 × 750 px (4:3), JPG/PNG/WebP, max 5 MB',
        buttonLabel: 'Corporate & Quality Disclosures',
        buttonLink: '/corporate',
      },
    ];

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
          url: '',
          caption: 'Farm-Fresh Harvest'
        },
        {
          url: '',
          caption: 'Pure Organic Farming'
        },
        {
          url: '',
          caption: 'Handcrafted Packaging'
        },
        {
          url: '',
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
          url: '',
          title: 'Free-Range Indigenous Grazing'
        },
        {
          type: 'video',
          url: '',
          title: 'Traditional Pure Milk Processing'
        },
        {
          type: 'image',
          url: '',
          title: 'Stone Ground Emery Chakki Milling'
        },
        {
          type: 'video',
          url: '',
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
          image: '',
          issuedYear: '2026'
        },
        {
          id: 'cert_fssai',
          title: 'FSSAI Central Food Safety & Hygiene License',
          issuer: 'Food Safety and Standards Authority of India',
          certNumber: 'FSSAI Lic. No. 10022011000452',
          description: 'Government certified food standard ensuring hygienic handling, pure processing, and strict adherence to natural food safety standards.',
          image: '',
          issuedYear: '2026'
        },
        {
          id: 'cert_nabl',
          title: 'NABL Accredited Chemical & Heavy Metal Lab Analysis',
          issuer: 'National Accreditation Board for Testing Laboratories',
          certNumber: 'NABL/TC-7892/LAB-2026',
          description: 'Independent laboratory test report confirming zero synthetic preservatives, no pesticide residue, and zero heavy metal contamination (<0.001 ppm).',
          image: '',
          issuedYear: '2026'
        },
        {
          id: 'cert_gir',
          title: 'A2 Gir Cow Indigenous Breed & Ahimsa Dairy Certification',
          issuer: 'National Bureau of Animal Genetic Resources & Vedic Council',
          certNumber: 'NBAGR-A2-DESI-9921',
          description: 'Certified 100% pure indigenous Bos Indicus Gir cow lineage, cruelty-free pasture grazing, and traditional Ahimsa calves-first dairy protocol.',
          image: '',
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
        image: ''
      },
      rootsAndResponsibility: {
        tag: 'WHERE GOODNESS BEGINS',
        title: 'Where Goodness Begins',
        heading: 'Our Roots, Our Responsibility',
        text: 'At Agrivedam, our farms are not commercial factories — they are sacred living sanctuaries. We partner exclusively with certified organic generational farmers who treat the soil as mother earth. From ethical Ahimsa cow care where calves drink their fill first, to heritage seed preservation and chemical-free hand harvesting, every grain and drop of ghee carries pure life energy.',
        image: ''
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
        image: '',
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
          image: '',
          details: 'Heritage Sharbati and Khapli wheat grains are solar-dried, triple-sieved, and milled on slow emery stones below 35°C to preserve vital bran and wheat germ.'
        },
        {
          category: 'Ghee',
          title: 'Milk sourcing and preparation process.',
          image: '',
          details: 'Pure A2 milk is boiled over cow-dung embers, cultured into curd in clay handis, and churned bi-directionally with wooden bilonas at dawn.'
        },
        {
          category: 'Oils',
          title: 'Seed sourcing and extraction process.',
          image: '',
          details: 'Certified organic mustard, groundnut, and sesame seeds are slowly crushed in traditional wooden kohlus (lakdi ghani) without friction heat.'
        },
        {
          category: 'Pulses & Spices',
          title: 'Cleaning, sorting and preparation.',
          image: '',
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
        videoUrl: '',
        coverImage: '',
        gallery: [
          {
            url: '',
            title: 'Farm Harvest'
          },
          {
            url: '',
            title: 'Natural Fields'
          },
          {
            url: '',
            title: 'Organic Purity'
          }
        ]
      },
      farmConversion: {
        heading: 'Good Food Starts at the Source.',
        buttonText: 'Explore Our Products',
        buttonUrl: '/products'
      },
      homeFarmOverview: {
        tag: 'Pure Soil & Native Wisdom',
        title: 'Know Your Farms & Vedic Roots',
        subtitle: 'Step inside our Gaushalas and traditional milling grounds. See how we care for indigenous Gir cows, harvest stone-ground wheat, and preserve the pristine integrity of every staple before it reaches your family kitchen.',
        primaryBtnText: 'Explore Farm Life & Process',
        primaryBtnLink: '/farm-life',
        secondaryBtnText: 'Our Story',
        secondaryBtnLink: '/about',
        imageUrl: '/logo.png',
      },
      aboutSections: defaultAboutSections,
      aboutStatus: 'published',
      aboutDraft: null,
      corporateInfoPdf: null,
    };

    const createEmptyAboutPageLayout = () => ({
      seo: {
        metaTitle: '',
        metaDescription: '',
        metaKeywords: '',
        ogImageUrl: '',
        canonicalPath: '/about',
      },
      hero: {
        visible: true,
        eyebrow: '',
        heading: '',
        subtitle: '',
        primaryBtnLabel: '',
        primaryBtnLink: '',
        secondaryBtnLabel: '',
        secondaryBtnLink: '',
        imageUrl: '',
        imageAlt: '',
        cropConfig: { aspect: '16:6', objectPosition: 'center', zoom: 1 },
      },
      story: {
        visible: true,
        eyebrow: '',
        heading: '',
        cardHeading: '',
        body: '',
        image1Url: '',
        image1Alt: '',
        image1Crop: { aspect: '1:1', objectPosition: 'center', zoom: 1 },
        image2Url: '',
        image2Alt: '',
        image2Crop: { aspect: '1:1', objectPosition: 'center', zoom: 1 },
      },
      showcase: {
        visible: true,
        eyebrow: '',
        heading: '',
        cards: [
          {
            id: 'showcase_left',
            title: '',
            description: '',
            imageUrl: '',
            imageAlt: '',
            buttonLabel: '',
            buttonLink: '',
            cropConfig: { aspect: '4:3', objectPosition: 'center', zoom: 1 },
          },
          {
            id: 'showcase_right',
            title: '',
            description: '',
            imageUrl: '',
            imageAlt: '',
            buttonLabel: '',
            buttonLink: '',
            cropConfig: { aspect: '4:3', objectPosition: 'center', zoom: 1 },
          },
        ],
      },
      features: {
        visible: true,
        eyebrow: '',
        heading: '',
        items: [
          { id: 'feature_1', iconImageUrl: '', iconImageAlt: '', title: '', description: '' },
          { id: 'feature_2', iconImageUrl: '', iconImageAlt: '', title: '', description: '' },
          { id: 'feature_3', iconImageUrl: '', iconImageAlt: '', title: '', description: '' },
        ],
      },
      process: {
        visible: true,
        eyebrow: '',
        heading: '',
        steps: [
          { id: 'step_1', step: '01', iconImageUrl: '', iconImageAlt: '', title: '', description: '' },
          { id: 'step_2', step: '02', iconImageUrl: '', iconImageAlt: '', title: '', description: '' },
          { id: 'step_3', step: '03', iconImageUrl: '', iconImageAlt: '', title: '', description: '' },
          { id: 'step_4', step: '04', iconImageUrl: '', iconImageAlt: '', title: '', description: '' },
        ],
      },
      cta: {
        visible: true,
        heading: '',
        subtitle: '',
        buttonLabel: '',
        buttonLink: '',
        backgroundImageUrl: '',
        backgroundImageAlt: '',
      },
    });

    const normalizeAboutPageLayout = (raw) => {
      const base = createEmptyAboutPageLayout();
      if (!raw || typeof raw !== 'object') return base;
      const safeCrop = (c, fallback) => ({
        aspect: c?.aspect || fallback.aspect,
        objectPosition: c?.objectPosition || fallback.objectPosition,
        zoom: Number(c?.zoom || fallback.zoom || 1),
      });
      return {
        seo: { ...base.seo, ...(raw.seo || {}) },
        hero: {
          ...base.hero,
          ...(raw.hero || {}),
          visible: raw.hero?.visible !== false,
          cropConfig: safeCrop(raw.hero?.cropConfig, base.hero.cropConfig),
        },
        story: {
          ...base.story,
          ...(raw.story || {}),
          visible: raw.story?.visible !== false,
          image1Crop: safeCrop(raw.story?.image1Crop, base.story.image1Crop),
          image2Crop: safeCrop(raw.story?.image2Crop, base.story.image2Crop),
        },
        showcase: {
          ...base.showcase,
          ...(raw.showcase || {}),
          visible: raw.showcase?.visible !== false,
          cards: Array.isArray(raw.showcase?.cards) && raw.showcase.cards.length > 0
            ? raw.showcase.cards.map((card, i) => ({
                id: card?.id || `showcase_${i + 1}`,
                title: card?.title || '',
                description: card?.description || '',
                imageUrl: card?.imageUrl || '',
                imageAlt: card?.imageAlt || '',
                buttonLabel: card?.buttonLabel || '',
                buttonLink: card?.buttonLink || '',
                cropConfig: safeCrop(card?.cropConfig, { aspect: '4:3', objectPosition: 'center', zoom: 1 }),
              }))
            : base.showcase.cards,
        },
        features: {
          ...base.features,
          ...(raw.features || {}),
          visible: raw.features?.visible !== false,
          items: Array.isArray(raw.features?.items) && raw.features.items.length > 0
            ? raw.features.items.map((item, i) => ({
                id: item?.id || `feature_${i + 1}`,
                iconImageUrl: item?.iconImageUrl || '',
                iconImageAlt: item?.iconImageAlt || '',
                title: item?.title || '',
                description: item?.description || '',
              }))
            : base.features.items,
        },
        process: {
          ...base.process,
          ...(raw.process || {}),
          visible: raw.process?.visible !== false,
          steps: Array.isArray(raw.process?.steps) && raw.process.steps.length > 0
            ? raw.process.steps.map((step, i) => ({
                id: step?.id || `step_${i + 1}`,
                step: step?.step || String(i + 1).padStart(2, '0'),
                iconImageUrl: step?.iconImageUrl || '',
                iconImageAlt: step?.iconImageAlt || '',
                title: step?.title || '',
                description: step?.description || '',
              }))
            : base.process.steps,
        },
        cta: {
          ...base.cta,
          ...(raw.cta || {}),
          visible: raw.cta?.visible !== false,
        },
      };
    };

    const normalizeAboutOut = (doc) => {
      const obj = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
      obj.aboutPageLayout = normalizeAboutPageLayout(obj.aboutPageLayout);
      if (includeDraft && obj.aboutDraft && obj.aboutDraft.aboutPageLayout) {
        obj.aboutDraft = {
          ...obj.aboutDraft,
          aboutPageLayout: normalizeAboutPageLayout(obj.aboutDraft.aboutPageLayout),
        };
      }
      if (!Array.isArray(obj.aboutSections) || obj.aboutSections.length === 0) {
        obj.aboutSections = defaultAboutSections.map((s) => {
          if (s.id === 'hero_banner') {
            return {
              ...s,
              heading: obj.aboutTitle || s.heading,
              subtitle: obj.aboutSubtitle || s.subtitle,
            };
          }
          if (s.id === 'company_story') {
            return {
              ...s,
              subtitle: obj.aboutTag || s.subtitle,
              body: obj.aboutStory || s.body,
            };
          }
          return s;
        });
      }
      if (!includeDraft) {
        delete obj.aboutDraft;
      }
      return obj;
    };

    if (getIsConnected()) {
      try {
        const content = await AboutContentModel.findOne();
        return normalizeAboutOut(content || defaultAbout);
      } catch (e) {
        console.warn('About content DB error:', e.message);
      }
    }

    if (!localDB.aboutContent) {
      localDB.aboutContent = defaultAbout;
      saveLocalDB(localDB);
    }
    return normalizeAboutOut(localDB.aboutContent);
  },

  async updateAboutContent(updateData = {}, actor = null) {
    const { action, ...restPayload } = updateData || {};
    const isDraft = action === 'draft';
    const nowIso = new Date().toISOString();

    const dbPatch = isDraft
      ? {
          aboutDraft: {
            ...restPayload,
            savedAt: nowIso,
            savedBy: actor?.name || 'Admin',
          },
          aboutStatus: 'draft_pending',
        }
      : {
          ...restPayload,
          aboutStatus: 'published',
          aboutDraft: null,
          lastPublishedAt: nowIso,
          lastPublishedBy: actor?.name || 'Admin',
        };

    let resultDoc = null;
    if (getIsConnected()) {
      try {
        let content = await AboutContentModel.findOne();
        if (!content) {
          content = await AboutContentModel.create(dbPatch);
        } else {
          content = await AboutContentModel.findOneAndUpdate({}, { $set: dbPatch }, { new: true });
        }
        resultDoc = content;
      } catch (e) {
        console.warn('Update about content DB error:', e.message);
      }
    }

    if (!resultDoc) {
      localDB.aboutContent = { ...(localDB.aboutContent || {}), ...dbPatch };
      saveLocalDB(localDB);
      resultDoc = localDB.aboutContent;
    }

    await this.logAdminActivity({
      actionType: isDraft ? 'ABOUT_DRAFT_SAVED' : 'ABOUT_PUBLISHED',
      actorId: String(actor?._id || ''),
      actorName: actor?.name || 'Admin',
      actorRole: actor?.role || 'admin',
      entityType: 'AboutContent',
      entityId: 'about',
      entityRef: isDraft ? 'About Us Draft' : 'About Us Live',
      summary: isDraft ? 'Saved About Us page draft (not yet published)' : 'Published updated About Us & Know Your Farms content',
    });

    return resultDoc;
  },

  async updateCorporateInfoPdf(pdfData = null, actor = null) {
    const nowIso = new Date().toISOString();
    const sanitizedPdf =
      pdfData && pdfData.url
        ? {
            url: String(pdfData.url).trim(),
            fileName: String(pdfData.fileName || 'Agrivedam-Corporate-Info.pdf').trim() || 'Agrivedam-Corporate-Info.pdf',
            sizeBytes: Number(pdfData.sizeBytes || 0),
            uploadedAt: String(pdfData.uploadedAt || nowIso),
            uploadedBy: String(actor?.name || pdfData.uploadedBy || 'Admin'),
          }
        : null;

    let resultDoc = null;
    if (getIsConnected()) {
      try {
        let content = await AboutContentModel.findOne();
        if (!content) {
          content = await AboutContentModel.create({ corporateInfoPdf: sanitizedPdf });
        } else {
          const obj = typeof content.toObject === 'function' ? content.toObject() : { ...content };
          const setPatch = { corporateInfoPdf: sanitizedPdf };
          if (obj.aboutDraft && typeof obj.aboutDraft === 'object') {
            setPatch.aboutDraft = { ...obj.aboutDraft, corporateInfoPdf: sanitizedPdf };
          }
          content = await AboutContentModel.findOneAndUpdate({}, { $set: setPatch }, { new: true });
        }
        resultDoc = content;
      } catch (e) {
        console.warn('Update corporate info PDF DB error:', e.message);
      }
    }

    if (!resultDoc) {
      const existing = localDB.aboutContent || {};
      const nextDraft =
        existing.aboutDraft && typeof existing.aboutDraft === 'object'
          ? { ...existing.aboutDraft, corporateInfoPdf: sanitizedPdf }
          : existing.aboutDraft || null;
      localDB.aboutContent = {
        ...existing,
        corporateInfoPdf: sanitizedPdf,
        ...(nextDraft ? { aboutDraft: nextDraft } : {}),
      };
      saveLocalDB(localDB);
      resultDoc = localDB.aboutContent;
    }

    await this.logAdminActivity({
      actionType: sanitizedPdf ? 'CORPORATE_PDF_UPDATED' : 'CORPORATE_PDF_REMOVED',
      actorId: String(actor?._id || ''),
      actorName: actor?.name || 'Admin',
      actorRole: actor?.role || 'admin',
      entityType: 'AboutContent',
      entityId: 'corporate-pdf',
      entityRef: sanitizedPdf ? sanitizedPdf.fileName : 'Corporate Info PDF',
      summary: sanitizedPdf
        ? `Uploaded Corporate Info PDF (${sanitizedPdf.fileName})`
        : 'Removed Corporate Info PDF from Corporate Info page',
    });

    return sanitizedPdf;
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
      shippingPolicy: `Agrivedam delivers authentic farm-fresh Vedic staples across India. Orders are processed within 24 to 48 hours of confirmation. Standard delivery takes 3 to 6 business days depending on your pin code. We use tamper-evident, food-grade packaging to preserve the natural freshness and purity of your ghee, flours, and spices during transit. Free delivery is available on qualifying order values.`,
      refundPolicy: `1. Eligibility for Refunds\nAt Agrivedam, every batch of A2 Gir Cow Bilona Ghee, stone-ground flours, and organic spices is prepared under pristine hygienic conditions. You are eligible for a full refund or free replacement if a package is received damaged/leaking in transit, past expiry, or wrong item delivered (verified within 48 hours of delivery).\n\n2. Refund Processing Timelines\nOnce approved by our team:\n• Prepaid Orders (UPI, Netbanking, Cards): Initiated within 24 hours and credited in 5–7 business days.\n• Cash on Delivery (COD): Transferred via UPI/NEFT or Agrivedam Wallet within 3 business days.\n\n3. How to Request a Refund\nWrite to care.agrivedam@gmail.com or WhatsApp +91 9610058300 with your Order ID and issue photos/video.`,
      returnPolicy: `1. Perishable Food Items Notice\nDue to the natural, preservative-free, and consumable nature of our Vedic pantry staples (A2 Bilona Ghee, fresh stone-ground flours, cold-pressed oils, organic spices), opened food packages are not eligible for routine physical return to maintain food safety and hygienic integrity.\n\n2. 48-Hour Replacement / Refund Guarantee\nIf your parcel is received damaged, expired, wrong variant, or missing items, report it from My Orders within 48 hours of delivery (7 days for non-consumables). We provide free replacement, original-payment refund, or customer-chosen wallet credit.\n\n3. Return Process for Non-Consumable Goods\nFor non-consumable traditional items, the return window is 7 days from delivery with unused original packaging and zero-cost reverse pickup.`,
      cancellationPolicy: `• Before Dispatch: Orders can be cancelled from My Orders or Cancel Order page before dispatch from our farm hub.\n• After Dispatch: Once shipped with our courier partner, orders cannot be cancelled mid-transit; you may refuse delivery at your doorstep.\n• Refund Review: Every cancellation & refund request is reviewed and approved by our Admin Refunds & Returns desk.`
    };

    if (getIsConnected()) {
      try {
        const policyDoc = await PolicyModel.findOne().lean();
        return policyDoc ? { ...defaultPolicies, ...policyDoc } : defaultPolicies;
      } catch (e) {
        console.warn('Fallback to local for getPolicies:', e.message);
      }
    }

    if (!localDB.policies) {
      localDB.policies = defaultPolicies;
      saveLocalDB(localDB);
    }
    return { ...defaultPolicies, ...(localDB.policies || {}) };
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

    // Only count registered customers, never count Admin/Head/Manager staff
    const customerUsers = users.filter(u => !['admin', 'head', 'manager'].includes(String(u.role || 'user').toLowerCase()));

    const { isFailedPayment, isAbandonedPrepaid, isRecognizedSaleOrder, toPaise, fromPaise } = require('./dashboardAnalytics');

    const totalSalesPaise = orders.reduce((sum, o) => {
      if (!isRecognizedSaleOrder(o)) return sum;
      const billedPaise = toPaise(o.totalAmount || 0) + toPaise(o.walletAmountApplied || 0);
      let refundedPaise = 0;
      if (o.refundMethod !== 'replacement') {
        if (o.refundStatus === 'Refunded') {
          refundedPaise = o.refundAmount !== undefined && o.refundAmount !== null
            ? Math.min(billedPaise, toPaise(o.refundAmount))
            : billedPaise;
        } else if (o.returnStatus === 'Completed') {
          refundedPaise = o.returnAmount !== undefined && o.returnAmount !== null
            ? Math.min(billedPaise, toPaise(o.returnAmount))
            : billedPaise;
        }
      }
      return sum + Math.max(0, billedPaise - refundedPaise);
    }, 0);
    const totalSales = fromPaise(totalSalesPaise);
    const validOrders = orders.filter(o => !o.isReplacement && !isAbandonedPrepaid(o));
    const pendingOrders = validOrders.filter(
      o => o.currentStatus !== 'Delivered' && o.currentStatus !== 'Cancelled' && !isFailedPayment(o)
    ).length;
    const deliveredOrders = validOrders.filter(o => o.currentStatus === 'Delivered').length;
    const lowStockProducts = products.filter(p => Number(p.stock) > 0 && Number(p.stock) <= Number(p.minStockAlert ?? 10)).length;
    const outOfStockProducts = products.filter(p => Number(p.stock) <= 0 || p.inStock === false || p.stockStatus === 'Out of Stock').length;

    return {
      totalProducts: products.length,
      totalCategories: categories.length,
      totalOrders: validOrders.length,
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
      'trendingTag', 'trendingTitle', 'trendingSubtitle',
      'highDemandTag', 'highDemandTitle', 'highDemandSubtitle',
      'comboOffersTag', 'comboOffersTitle', 'comboOffersSubtitle',
      'onlyForYouTag', 'onlyForYouTitle', 'onlyForYouSubtitle',
      'knowYourFarmsTag', 'knowYourFarmsTitle', 'knowYourFarmsSubtitle',
      'customerReviewsTag', 'customerReviewsTitle', 'customerReviewsSubtitle',
      'productsPageTag', 'productsPageTitle',
      'categoriesPageTag', 'categoriesPageTitle',
      'allCategoryTitle', 'allCategoryImage',
      'footerBgImage', 'footerDescription', 'footerCopyright',
      'copyrightBadge', 'copyrightPageTitle', 'copyrightPageSubtitle',
      'copyrightOwnerName', 'copyrightPageContent', 'copyrightFooterNote',
      'footerAddress', 'footerPhoneText', 'footerEmail',
      'socialFacebookUrl', 'socialInstagramUrl', 'socialWhatsappUrl',
      'supportTitle', 'supportSubtitle', 'supportPhone', 'supportEmail',
      'supportWhatsapp', 'supportHours', 'supportFaqs',
      'corporateBadge', 'corporateTitle', 'corporateSubtitle',
      'corporateMetric1Title', 'corporateMetric1Desc',
      'corporateMetric2Title', 'corporateMetric2Desc',
      'corporateMetric3Title', 'corporateMetric3Desc',
      'corporateName', 'corporateAddress', 'corporateCin',
      'corporateFssai', 'corporateGstin', 'corporateCategory',
      'corporateB2bTag', 'corporateB2bTitle', 'corporateB2bDesc', 'corporateB2bBtnText',
      'mobileLayout', 'mobileLayoutDraft',
      'homeLayout', 'homeLayoutDraft'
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
              settings.set(key, Number(data[key]));
            } else if (key === 'feedbackSectionVisible') {
              settings.set(key, Boolean(data[key]));
            } else {
              settings.set(key, data[key]);
              if (
                key === 'mobileLayout' ||
                key === 'mobileLayoutDraft' ||
                key === 'homeLayout' ||
                key === 'homeLayoutDraft'
              ) {
                settings.markModified(key);
              }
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

  // ---- BLOGS & HOMEPAGE FEATURED CONFIG ----
  _isBlogPubliclyVisible(b) {
    if (!b) return false;
    const st = String(b.status || '').toLowerCase();
    if (st === 'draft' || st === 'unpublished') return false;
    if (st === 'scheduled') {
      if (!b.scheduledAt) return false;
      return new Date(b.scheduledAt).getTime() <= Date.now();
    }
    if (st === 'published') return true;
    return b.isPublished !== false;
  },

  async getBlogPageConfig() {
    const defaultCategories = [
      // Content categories
      { id: 'cc_all', label: 'All Posts', slug: 'all-posts', type: 'content', order: 0, visible: true },
      { id: 'cc_benefits', label: 'Benefits', slug: 'benefits', type: 'content', order: 1, visible: true },
      { id: 'cc_myths', label: 'Myths & Facts', slug: 'myths-facts', type: 'content', order: 2, visible: true },
      { id: 'cc_comparisons', label: 'Food Comparisons', slug: 'food-comparisons', type: 'content', order: 3, visible: true },
      { id: 'cc_traditional', label: 'Traditional Methods', slug: 'traditional-methods', type: 'content', order: 4, visible: true },
      { id: 'cc_recipes', label: 'Recipes', slug: 'recipes', type: 'content', order: 5, visible: true },
      { id: 'cc_farm', label: 'Farm Stories', slug: 'farm-stories', type: 'content', order: 6, visible: true },
      { id: 'cc_buying', label: 'Buying Guides', slug: 'buying-guides', type: 'content', order: 7, visible: true },
      // Product categories
      { id: 'pc_all', label: 'All Products', slug: 'all-products', type: 'product', order: 0, visible: true },
      { id: 'pc_ghee', label: 'Ghee', slug: 'ghee', type: 'product', order: 1, visible: true },
      { id: 'pc_atta', label: 'Atta', slug: 'atta', type: 'product', order: 2, visible: true },
      { id: 'pc_oils', label: 'Oils', slug: 'oils', type: 'product', order: 3, visible: true },
      { id: 'pc_pulses', label: 'Pulses', slug: 'pulses', type: 'product', order: 4, visible: true },
      { id: 'pc_spices', label: 'Spices', slug: 'spices', type: 'product', order: 5, visible: true },
    ];
    const defaultSections = [
      { id: 'sec_latest', key: 'latest', title: 'Latest Articles', subtitle: '', categorySlug: '', layout: 'alternating', theme: 'light', maxItems: 2, order: 0, visible: true },
      { id: 'sec_benefits', key: 'benefits', title: 'Know the Benefits', subtitle: '', categorySlug: 'benefits', layout: 'grid3', theme: 'light', maxItems: 3, order: 1, visible: true },
      { id: 'sec_myths', key: 'myths', title: 'Myths vs Facts', subtitle: '', categorySlug: 'myths-facts', layout: 'carousel', theme: 'dark', maxItems: 3, order: 2, visible: true },
      { id: 'sec_comparisons', key: 'comparisons', title: 'Food Comparisons', subtitle: '', categorySlug: 'food-comparisons', layout: 'grid3', theme: 'light', maxItems: 3, order: 3, visible: true },
      { id: 'sec_traditional', key: 'traditional', title: 'Traditional Food Wisdom', subtitle: '', categorySlug: 'traditional-methods', layout: 'alternating', theme: 'light', maxItems: 2, order: 4, visible: true },
      { id: 'sec_recipes', key: 'recipes', title: 'From Our Kitchen', subtitle: '', categorySlug: 'recipes', layout: 'grid3', theme: 'light', maxItems: 3, order: 5, visible: true },
      { id: 'sec_farm', key: 'farm_stories', title: 'Farm Stories', subtitle: '', categorySlug: 'farm-stories', layout: 'wide', theme: 'light', maxItems: 2, order: 6, visible: true },
    ];
    const defaults = {
      key: 'default',
      hero: {
        badge: '',
        heading: '',
        description: '',
        desktopImageUrl: '',
        mobileImageUrl: '',
        imageAlt: '',
        ctaText: '',
        ctaLink: '',
      },
      farmBanner: {
        visible: false,
        heading: '',
        description: '',
        desktopImageUrl: '',
        mobileImageUrl: '',
        imageAlt: '',
        ctaText: '',
        ctaLink: '/farm-life',
      },
      seo: {
        metaTitle: '',
        metaDescription: '',
        canonicalUrl: '',
        ogImageUrl: '',
      },
      categories: defaultCategories,
      sections: defaultSections,
      featuredBlogIds: [],
    };

    const mergeDoc = (raw) => {
      if (!raw) return defaults;
      return {
        key: 'default',
        hero: { ...defaults.hero, ...(raw.hero || {}) },
        farmBanner: { ...defaults.farmBanner, ...(raw.farmBanner || {}) },
        seo: { ...defaults.seo, ...(raw.seo || {}) },
        categories: Array.isArray(raw.categories) && raw.categories.length > 0 ? raw.categories : defaultCategories,
        sections: Array.isArray(raw.sections) && raw.sections.length > 0 ? raw.sections : defaultSections,
        featuredBlogIds: Array.isArray(raw.featuredBlogIds) ? raw.featuredBlogIds.map(String) : [],
      };
    };

    if (getIsConnected()) {
      try {
        const doc = await BlogConfigModel.findOne({ key: 'default' }).lean();
        if (doc) return mergeDoc(doc);
      } catch (e) {
        console.warn('getBlogPageConfig Mongo warning:', e.message);
      }
    }
    if (localDB.blogPageConfig) return mergeDoc(localDB.blogPageConfig);
    return defaults;
  },

  async updateBlogPageConfig(patch = {}, actor = {}) {
    const current = await this.getBlogPageConfig();
    const slugify = (s) =>
      String(s || '')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-+|-+$/g, '');

    const nextHero = patch.hero && typeof patch.hero === 'object'
      ? {
          badge: String(patch.hero.badge ?? current.hero.badge ?? '').trim(),
          heading: String(patch.hero.heading ?? current.hero.heading ?? '').trim(),
          description: String(patch.hero.description ?? current.hero.description ?? '').trim(),
          desktopImageUrl: String(patch.hero.desktopImageUrl ?? current.hero.desktopImageUrl ?? '').trim(),
          mobileImageUrl: String(patch.hero.mobileImageUrl ?? current.hero.mobileImageUrl ?? '').trim(),
          imageAlt: String(patch.hero.imageAlt ?? current.hero.imageAlt ?? '').trim(),
          ctaText: String(patch.hero.ctaText ?? current.hero.ctaText ?? '').trim(),
          ctaLink: String(patch.hero.ctaLink ?? current.hero.ctaLink ?? '').trim(),
        }
      : current.hero;

    const nextFarmBanner = patch.farmBanner && typeof patch.farmBanner === 'object'
      ? {
          visible: patch.farmBanner.visible !== undefined ? Boolean(patch.farmBanner.visible) : Boolean(current.farmBanner.visible),
          heading: String(patch.farmBanner.heading ?? current.farmBanner.heading ?? '').trim(),
          description: String(patch.farmBanner.description ?? current.farmBanner.description ?? '').trim(),
          desktopImageUrl: String(patch.farmBanner.desktopImageUrl ?? current.farmBanner.desktopImageUrl ?? '').trim(),
          mobileImageUrl: String(patch.farmBanner.mobileImageUrl ?? current.farmBanner.mobileImageUrl ?? '').trim(),
          imageAlt: String(patch.farmBanner.imageAlt ?? current.farmBanner.imageAlt ?? '').trim(),
          ctaText: String(patch.farmBanner.ctaText ?? current.farmBanner.ctaText ?? '').trim(),
          ctaLink: String(patch.farmBanner.ctaLink ?? current.farmBanner.ctaLink ?? '/farm-life').trim(),
        }
      : current.farmBanner;

    const nextSeo = patch.seo && typeof patch.seo === 'object'
      ? {
          metaTitle: String(patch.seo.metaTitle ?? current.seo.metaTitle ?? '').trim(),
          metaDescription: String(patch.seo.metaDescription ?? current.seo.metaDescription ?? '').trim(),
          canonicalUrl: String(patch.seo.canonicalUrl ?? current.seo.canonicalUrl ?? '').trim(),
          ogImageUrl: String(patch.seo.ogImageUrl ?? current.seo.ogImageUrl ?? '').trim(),
        }
      : current.seo;

    const nextCategories = Array.isArray(patch.categories)
      ? patch.categories
          .filter((c) => c && String(c.label || '').trim())
          .map((c, idx) => ({
            id: String(c.id || `cat_${Date.now()}_${idx}`),
            label: String(c.label).trim(),
            slug: slugify(c.slug || c.label) || `category-${idx}`,
            type: c.type === 'product' ? 'product' : 'content',
            order: Number.isFinite(Number(c.order)) ? Number(c.order) : idx,
            visible: c.visible !== false,
          }))
      : current.categories;

    const validLayouts = ['alternating', 'grid3', 'carousel', 'comparison', 'wide'];
    const nextSections = Array.isArray(patch.sections)
      ? patch.sections
          .filter((s) => s && String(s.title || s.key || '').trim())
          .map((s, idx) => ({
            id: String(s.id || `sec_${Date.now()}_${idx}`),
            key: slugify(s.key || s.title) || `section-${idx}`,
            title: String(s.title || s.key).trim(),
            subtitle: String(s.subtitle || '').trim(),
            categorySlug: String(s.categorySlug || '').trim(),
            layout: validLayouts.includes(s.layout) ? s.layout : 'grid3',
            theme: s.theme === 'dark' ? 'dark' : 'light',
            maxItems: Math.min(24, Math.max(1, Number(s.maxItems) || 3)),
            order: Number.isFinite(Number(s.order)) ? Number(s.order) : idx,
            visible: s.visible !== false,
          }))
      : current.sections;

    const nextFeaturedIds = Array.isArray(patch.featuredBlogIds)
      ? [...new Set(patch.featuredBlogIds.map(String).filter(Boolean))]
      : current.featuredBlogIds;

    const nextConfig = {
      key: 'default',
      hero: nextHero,
      farmBanner: nextFarmBanner,
      seo: nextSeo,
      categories: nextCategories,
      sections: nextSections,
      featuredBlogIds: nextFeaturedIds,
    };

    if (getIsConnected()) {
      try {
        let doc = await BlogConfigModel.findOne({ key: 'default' });
        if (!doc) {
          doc = new BlogConfigModel(nextConfig);
        } else {
          doc.hero = nextHero;
          doc.farmBanner = nextFarmBanner;
          doc.seo = nextSeo;
          doc.categories = nextCategories;
          doc.sections = nextSections;
          doc.featuredBlogIds = nextFeaturedIds;
          doc.markModified('hero');
          doc.markModified('farmBanner');
          doc.markModified('seo');
          doc.markModified('categories');
          doc.markModified('sections');
        }
        await doc.save();
      } catch (e) {
        console.warn('updateBlogPageConfig Mongo error:', e.message);
      }
    }
    localDB.blogPageConfig = nextConfig;
    saveLocalDB(localDB);

    await this.logAdminActivity({
      actionType: 'BLOG_PAGE_CONFIG_UPDATED',
      actorId: String(actor._id || ''),
      actorName: actor.name || 'Admin',
      actorRole: actor.role || 'admin',
      entityType: 'BlogSettings',
      entityId: 'page-config',
      entityRef: 'Blog Journal Layout & SEO',
      summary: `Updated Blog Journal config (${nextCategories.length} categories, ${nextSections.length} sections)`,
    });
    return nextConfig;
  },

  async getBlogLayoutConfig({ includeDraft = false } = {}) {
    let raw = null;
    if (getIsConnected()) {
      try {
        raw = await BlogConfigModel.findOne({ key: 'default' }).lean();
      } catch (e) {
        console.warn('getBlogLayoutConfig Mongo warning:', e.message);
      }
    }
    if (!raw && localDB.blogPageConfig) raw = localDB.blogPageConfig;

    return {
      layoutPublished: raw?.layoutPublished || null,
      layoutPublishedAt: raw?.layoutPublishedAt || null,
      ...(includeDraft
        ? { layoutDraft: raw?.layoutDraft || raw?.layoutPublished || null }
        : {}),
    };
  },

  async saveBlogLayoutDraft(layout, actor = {}) {
    const cleanLayout = layout && typeof layout === 'object' ? layout : { version: 1, sections: [] };
    if (getIsConnected()) {
      try {
        let doc = await BlogConfigModel.findOne({ key: 'default' });
        if (!doc) {
          doc = new BlogConfigModel({ key: 'default', layoutDraft: cleanLayout });
        } else {
          doc.layoutDraft = cleanLayout;
          doc.markModified('layoutDraft');
        }
        await doc.save();
      } catch (e) {
        console.warn('saveBlogLayoutDraft Mongo error:', e.message);
        throw e;
      }
    }
    localDB.blogPageConfig = { ...(localDB.blogPageConfig || {}), key: 'default', layoutDraft: cleanLayout };
    saveLocalDB(localDB);

    await this.logAdminActivity({
      actionType: 'BLOG_LAYOUT_DRAFT_SAVED',
      actorId: String(actor._id || ''),
      actorName: actor.name || 'Admin',
      actorRole: actor.role || 'admin',
      entityType: 'BlogLayout',
      entityId: 'draft',
      entityRef: 'Blog Layout Builder',
      summary: `Saved Blog Layout Builder draft (${Array.isArray(cleanLayout.sections) ? cleanLayout.sections.length : 0} sections)`,
    });
    return cleanLayout;
  },

  async publishBlogLayout(layoutOverride = null, actor = {}) {
    let layoutToPublish = layoutOverride && typeof layoutOverride === 'object' ? layoutOverride : null;
    if (!layoutToPublish) {
      const current = await this.getBlogLayoutConfig({ includeDraft: true });
      layoutToPublish = current.layoutDraft || current.layoutPublished;
    }
    if (!layoutToPublish || !Array.isArray(layoutToPublish.sections)) {
      throw new Error('No draft layout found to publish.');
    }
    const publishedAt = new Date().toISOString();
    if (getIsConnected()) {
      try {
        let doc = await BlogConfigModel.findOne({ key: 'default' });
        if (!doc) {
          doc = new BlogConfigModel({
            key: 'default',
            layoutDraft: layoutToPublish,
            layoutPublished: layoutToPublish,
            layoutPublishedAt: new Date(publishedAt),
          });
        } else {
          doc.layoutDraft = layoutToPublish;
          doc.layoutPublished = layoutToPublish;
          doc.layoutPublishedAt = new Date(publishedAt);
          doc.markModified('layoutDraft');
          doc.markModified('layoutPublished');
        }
        await doc.save();
      } catch (e) {
        console.warn('publishBlogLayout Mongo error:', e.message);
        throw e;
      }
    }
    localDB.blogPageConfig = {
      ...(localDB.blogPageConfig || {}),
      key: 'default',
      layoutDraft: layoutToPublish,
      layoutPublished: layoutToPublish,
      layoutPublishedAt: publishedAt,
    };
    saveLocalDB(localDB);

    await this.logAdminActivity({
      actionType: 'BLOG_LAYOUT_PUBLISHED',
      actorId: String(actor._id || ''),
      actorName: actor.name || 'Admin',
      actorRole: actor.role || 'admin',
      entityType: 'BlogLayout',
      entityId: 'published',
      entityRef: 'Blog Layout Builder',
      summary: `Published Blog Layout Builder live (${layoutToPublish.sections.length} sections)`,
    });
    return { layoutPublished: layoutToPublish, layoutDraft: layoutToPublish, layoutPublishedAt: publishedAt };
  },

  async resetBlogLayoutDraft(actor = {}) {
    if (getIsConnected()) {
      try {
        let doc = await BlogConfigModel.findOne({ key: 'default' });
        if (doc) {
          doc.layoutDraft = null;
          doc.markModified('layoutDraft');
          await doc.save();
        }
      } catch (e) {
        console.warn('resetBlogLayoutDraft Mongo error:', e.message);
      }
    }
    if (localDB.blogPageConfig) {
      localDB.blogPageConfig.layoutDraft = null;
      saveLocalDB(localDB);
    }
    await this.logAdminActivity({
      actionType: 'BLOG_LAYOUT_RESET',
      actorId: String(actor._id || ''),
      actorName: actor.name || 'Admin',
      actorRole: actor.role || 'admin',
      entityType: 'BlogLayout',
      entityId: 'draft',
      entityRef: 'Blog Layout Builder',
      summary: 'Reset Blog Layout Builder draft to default layout',
    });
    return { success: true };
  },

  async getBlogHomepageConfig() {
    const defaults = {
      showOnHomepage: true,
      maxCards: 3,
      sectionTag: 'Vedic Journal & Insights',
      sectionTitle: 'Agrivedam Stories & Wellness Guides',
      sectionSubtitle: 'Explore farm wisdom, pure A2 bilona nutrition, and traditional kitchen practices.',
    };
    if (getIsConnected()) {
      try {
        const offerDoc = await SpecialOfferModel.findOne().lean();
        if (offerDoc?.blogHomepageConfig) {
          return { ...defaults, ...offerDoc.blogHomepageConfig };
        }
      } catch (e) {}
    }
    if (localDB.blogHomepageConfig) {
      return { ...defaults, ...localDB.blogHomepageConfig };
    }
    return defaults;
  },

  async updateBlogHomepageConfig(patch = {}, actor = {}) {
    const current = await this.getBlogHomepageConfig();
    const nextConfig = {
      showOnHomepage: patch.showOnHomepage !== undefined ? Boolean(patch.showOnHomepage) : current.showOnHomepage,
      maxCards: Math.min(12, Math.max(1, Number(patch.maxCards ?? current.maxCards) || 3)),
      sectionTag: patch.sectionTag !== undefined ? String(patch.sectionTag).trim() : current.sectionTag,
      sectionTitle: patch.sectionTitle !== undefined ? String(patch.sectionTitle).trim() : current.sectionTitle,
      sectionSubtitle: patch.sectionSubtitle !== undefined ? String(patch.sectionSubtitle).trim() : current.sectionSubtitle,
    };

    if (getIsConnected()) {
      try {
        await SpecialOfferModel.findOneAndUpdate(
          {},
          { $set: { blogHomepageConfig: nextConfig } },
          { upsert: true, new: true }
        );
      } catch (e) {
        console.warn('Update blogHomepageConfig Mongo error:', e.message);
      }
    }
    localDB.blogHomepageConfig = nextConfig;
    saveLocalDB(localDB);

    await this.logAdminActivity({
      actionType: 'BLOG_HOMEPAGE_CONFIG_UPDATED',
      actorId: String(actor._id || ''),
      actorName: actor.name || 'Admin',
      actorRole: actor.role || 'admin',
      entityType: 'BlogSettings',
      entityId: 'homepage',
      entityRef: 'Homepage Blog Section',
      summary: `Updated Homepage Blog visibility (${nextConfig.showOnHomepage ? 'Shown' : 'Hidden'}, ${nextConfig.maxCards} cards)`,
    });
    return nextConfig;
  },

  async getBlogs({ publishedOnly = false } = {}) {
    let list = [];
    if (getIsConnected()) {
      try {
        list = await BlogModel.find({}).sort({ displayOrder: 1, publishDate: -1, createdAt: -1 }).lean();
      } catch (e) {
        console.warn('Fallback to local for getBlogs:', e.message);
        list = [...(localDB.blogs || [])];
      }
    } else {
      list = [...(localDB.blogs || [])];
    }

    const filtered = publishedOnly ? list.filter((b) => this._isBlogPubliclyVisible(b)) : list;
    return filtered.sort((a, b) => {
      const ordDiff = Number(a.displayOrder ?? 0) - Number(b.displayOrder ?? 0);
      if (ordDiff !== 0) return ordDiff;
      return new Date(b.publishDate || b.createdAt || 0) - new Date(a.publishDate || a.createdAt || 0);
    });
  },

  async getBlogById(idOrSlug, { includeUnpublished = false } = {}) {
    let found = null;
    if (getIsConnected()) {
      try {
        if (mongoose.Types.ObjectId.isValid(idOrSlug)) {
          found = await BlogModel.findById(idOrSlug).lean();
        }
        if (!found) {
          found = await BlogModel.findOne({ slug: String(idOrSlug).toLowerCase().trim() }).lean();
        }
      } catch (e) {
        console.warn('Fallback to local for getBlogById:', e.message);
      }
    }
    if (!found) {
      found = (localDB.blogs || []).find(
        (b) => String(b._id) === String(idOrSlug) || String(b.id) === String(idOrSlug) || String(b.slug || '').toLowerCase() === String(idOrSlug).toLowerCase()
      ) || null;
    }
    if (!found) return null;
    if (!includeUnpublished && !this._isBlogPubliclyVisible(found)) {
      return null;
    }
    return found;
  },

  async createBlog(data, actor = {}) {
    const normalizeSlug = (raw) =>
      String(raw || 'blog')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-+|-+$/g, '');

    let slug = data.slug ? normalizeSlug(data.slug) : `${normalizeSlug(data.title)}-${Date.now().toString().slice(-4)}`;
    if (!slug) slug = `article-${Date.now()}`;

    // Ensure uniqueness across existing blogs
    const existingAll = await this.getBlogs({ publishedOnly: false });
    if (existingAll.some((b) => String(b.slug || '').toLowerCase() === slug)) {
      slug = `${slug}-${Date.now().toString().slice(-4)}`;
    }

    const statusVal = data.status || (data.isPublished === false ? 'draft' : 'published');
    const isPubFlag = statusVal === 'published' || (statusVal === 'scheduled' && data.scheduledAt && new Date(data.scheduledAt) <= new Date());

    const blogData = {
      ...data,
      slug,
      status: statusVal,
      isPublished: isPubFlag,
      publishDate: data.publishDate ? new Date(data.publishDate).toISOString() : new Date().toISOString(),
      scheduledAt: data.scheduledAt ? new Date(data.scheduledAt).toISOString() : null,
      isFeatured: Boolean(data.isFeatured),
      displayOrder: Number(data.displayOrder ?? 0),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    let saved = null;
    if (getIsConnected()) {
      try {
        const blog = new BlogModel(blogData);
        const doc = await blog.save();
        saved = doc.toObject ? doc.toObject() : doc;
      } catch (e) {
        console.warn('Fallback to local for createBlog:', e.message);
      }
    }
    if (!saved) {
      if (!localDB.blogs) localDB.blogs = [];
      saved = { _id: 'blog_' + Date.now(), ...blogData };
      localDB.blogs.unshift(saved);
      saveLocalDB(localDB);
    }

    await this.logAdminActivity({
      actionType: 'BLOG_CREATED',
      actorId: String(actor._id || ''),
      actorName: actor.name || 'Admin',
      actorRole: actor.role || 'admin',
      entityType: 'Blog',
      entityId: String(saved._id),
      entityRef: saved.title,
      summary: `Created blog "${saved.title}" (${saved.status}, featured: ${saved.isFeatured ? 'Yes' : 'No'})`,
    });
    return saved;
  },

  async updateBlog(id, data, actor = {}) {
    const normalizeSlug = (raw) =>
      String(raw || '')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-+|-+$/g, '');

    const patch = { ...data, updatedAt: new Date().toISOString() };
    if (patch.slug !== undefined) {
      const cleaned = normalizeSlug(patch.slug);
      if (cleaned) patch.slug = cleaned;
      else delete patch.slug;
    }
    if (patch.status !== undefined) {
      patch.isPublished = patch.status === 'published' || (patch.status === 'scheduled' && patch.scheduledAt && new Date(patch.scheduledAt) <= new Date());
    } else if (patch.isPublished !== undefined) {
      patch.status = patch.isPublished ? 'published' : 'unpublished';
    }

    let updated = null;
    if (getIsConnected()) {
      try {
        updated = await BlogModel.findByIdAndUpdate(id, { $set: patch }, { new: true }).lean();
      } catch (e) {
        console.warn('Fallback to local for updateBlog:', e.message);
      }
    }
    if (!updated) {
      if (!localDB.blogs) localDB.blogs = [];
      const idx = localDB.blogs.findIndex((b) => b._id === id || b.id === id);
      if (idx !== -1) {
        localDB.blogs[idx] = { ...localDB.blogs[idx], ...patch };
        saveLocalDB(localDB);
        updated = localDB.blogs[idx];
      }
    }
    if (updated) {
      await this.logAdminActivity({
        actionType: 'BLOG_UPDATED',
        actorId: String(actor._id || ''),
        actorName: actor.name || 'Admin',
        actorRole: actor.role || 'admin',
        entityType: 'Blog',
        entityId: String(updated._id),
        entityRef: updated.title,
        summary: `Updated blog "${updated.title}" (status: ${updated.status || (updated.isPublished ? 'published' : 'draft')})`,
      });
    }
    return updated;
  },

  async reorderBlogs(orderedIds = [], actor = {}) {
    if (!Array.isArray(orderedIds) || !orderedIds.length) return [];
    if (getIsConnected()) {
      try {
        await Promise.all(
          orderedIds.map((bid, idx) =>
            mongoose.isValidObjectId(bid)
              ? BlogModel.findByIdAndUpdate(bid, { $set: { displayOrder: idx } })
              : Promise.resolve()
          )
        );
      } catch (e) {}
    }
    if (Array.isArray(localDB.blogs)) {
      orderedIds.forEach((bid, idx) => {
        const b = localDB.blogs.find((item) => String(item._id) === String(bid));
        if (b) b.displayOrder = idx;
      });
      saveLocalDB(localDB);
    }
    await this.logAdminActivity({
      actionType: 'BLOGS_REORDERED',
      actorId: String(actor._id || ''),
      actorName: actor.name || 'Admin',
      actorRole: actor.role || 'admin',
      entityType: 'Blog',
      entityId: 'reorder',
      entityRef: 'Blogs Display Order',
      summary: `Reordered ${orderedIds.length} blog articles`,
    });
    return this.getBlogs({ publishedOnly: false });
  },

  async deleteBlog(id, actor = {}) {
    let deleted = false;
    if (getIsConnected()) {
      try {
        const res = await BlogModel.findByIdAndDelete(id);
        if (res) deleted = true;
      } catch (e) {
        console.warn('Fallback to local for deleteBlog:', e.message);
      }
    }
    if (!deleted) {
      if (!localDB.blogs) localDB.blogs = [];
      const initialLen = localDB.blogs.length;
      localDB.blogs = localDB.blogs.filter((b) => b._id !== id && b.id !== id);
      if (localDB.blogs.length !== initialLen) {
        saveLocalDB(localDB);
        deleted = true;
      }
    }
    if (deleted) {
      await this.logAdminActivity({
        actionType: 'BLOG_DELETED',
        actorId: String(actor._id || ''),
        actorName: actor.name || 'Admin',
        actorRole: actor.role || 'admin',
        entityType: 'Blog',
        entityId: String(id),
        entityRef: String(id),
        summary: `Deleted blog article ${id}`,
      });
    }
    return deleted;
  },

  // ==========================================
  // UNIFIED CUSTOMER AUTH & DUAL IDENTIFIERS
  // ==========================================
  normalizePhone(phone) {
    if (!phone) return '';
    const digits = String(phone).replace(/\D/g, '');
    return digits.length >= 10 ? digits.slice(-10) : digits;
  },

  maskIdentifier(identifier, type = 'email') {
    if (!identifier) return '';
    const str = String(identifier).trim();
    const parts = str.split('@');
    if (parts.length === 2) {
      const name = parts[0];
      const domain = parts[1];
      const maskedName = name.length > 2 ? `${name.slice(0, 2)}***` : `${name.slice(0, 1)}***`;
      return `${maskedName}@${domain}`;
    }
    if (type === 'mobile' || /^\+?\d{8,15}$/.test(str.replace(/[\s-]/g, ''))) {
      const clean = this.normalizePhone(str);
      if (clean.length === 10) {
        return `+91 ${clean.slice(0, 2)}*** ***${clean.slice(-2)}`;
      }
      return `+91 ${clean.slice(0, 2)}***${clean.slice(-2)}`;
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
          query.push({ phone: cleanPhone });
          query.push({ phone: { $regex: new RegExp(`${cleanPhone.split('').join('[\\s-]*')}\\s*$`) } });
        }
        if (/^[a-f\d]{24}$/i.test(cleanId)) {
          query.push({ _id: cleanId });
        }
        return await UserModel.findOne({ $or: query });
      } catch (e) {
        console.warn('Fallback to local for findUserByIdentifier:', e.message);
      }
    }

    return (localDB.users || []).find(u => {
      if (String(u._id) === cleanId || String(u.id) === cleanId) return true;
      if (u.email && u.email.toLowerCase() === cleanEmail) return true;
      if (cleanPhone && cleanPhone.length === 10 && u.phone) {
        return this.normalizePhone(u.phone) === cleanPhone;
      }
      return false;
    }) || null;
  },

  async sendCustomerLoginOtp({ identifier, phone }) {
    const cleanPhone = this.normalizePhone(phone || identifier);
    if (cleanPhone.length !== 10) {
      return { success: false, message: 'Please provide a valid 10-digit Mobile Number.' };
    }

    const masked = this.maskIdentifier(cleanPhone, 'mobile');
    const user = await this.findUserByIdentifier(cleanPhone);

    if (user && ['admin', 'head', 'manager'].includes(String(user.role || '').toLowerCase())) {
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
              identifier: cleanPhone,
              type: 'mobile'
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
          identifier: cleanPhone,
          type: 'mobile'
        };
        saveLocalDB(localDB);
      }
    } else {
      Storage.regOtpStore.set(`sms:${cleanPhone}`, {
        code: otp,
        expiresAt: expiresAt.getTime(),
        type: 'mobile'
      });
    }

    const { sendSmsOtp } = require('./smsService');
    const smsRes = await sendSmsOtp(cleanPhone, otp, user ? 'Login' : 'Registration');
    if (!smsRes.success) {
      return {
        success: false,
        message: smsRes.error || 'Failed to send OTP. Please check your mobile number and try again.'
      };
    }

    return {
      success: true,
      isNewUser: !user,
      message: `SMS OTP sent to ${masked}`,
      maskedDestination: masked,
      type: 'sms',
      expiresInSeconds: 600
    };
  },

  async verifyCustomerLoginOtp({ identifier, phone, otp }) {
    const cleanPhone = this.normalizePhone(phone || identifier);
    if (!otp || cleanPhone.length !== 10) {
      return { success: false, message: '10-digit Mobile Number and 6-digit OTP are required.' };
    }
    const cleanOtp = String(otp).trim();

    const user = await this.findUserByIdentifier(cleanPhone);

    // Existing registered customer -> Login
    if (user) {
      if (['admin', 'head', 'manager'].includes(String(user.role || '').toLowerCase())) {
        return { success: false, message: 'Admin accounts must sign in via the Admin Dashboard.' };
      }

      if (user.isBlocked) {
        return { success: false, message: 'Your account is temporary blocked' };
      }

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
            u.isPhoneVerified = true;
            await u.save();
            const safe = u.toObject();
            delete safe.password;
            delete safe.loginOtp;
            return { success: true, isNewUser: false, user: safe };
          }
        } catch (e) {
          console.warn('Fallback to local for verifyCustomerLoginOtp:', e.message);
        }
      }

      const idx = (localDB.users || []).findIndex(u => String(u._id) === String(user._id) || String(u.id) === String(user._id));
      if (idx !== -1) {
        localDB.users[idx].loginOtp = { code: null, expiresAt: null, identifier: null, type: null };
        localDB.users[idx].isPhoneVerified = true;
        saveLocalDB(localDB);
        const { password, loginOtp, ...safe } = localDB.users[idx];
        return { success: true, isNewUser: false, user: safe };
      }

      return { success: false, message: 'Failed to complete OTP verification.' };
    }

    // New mobile number -> Auto-create customer account and log in
    const pending = Storage.regOtpStore.get(`sms:${cleanPhone}`);
    if (!pending) {
      return { success: false, message: 'OTP expired or not found. Please request a new OTP.' };
    }
    if (pending.code !== cleanOtp) {
      return { success: false, message: 'Invalid 6-digit OTP. Please check and try again.' };
    }
    if (Date.now() > pending.expiresAt) {
      return { success: false, message: 'OTP has expired. Please request a new OTP.' };
    }

    Storage.regOtpStore.delete(`sms:${cleanPhone}`);

    const userData = {
      name: '',
      phone: cleanPhone,
      password: '',
      address: { street: '', city: '', state: '', pincode: '', country: 'India' },
      addresses: [],
      isPhoneVerified: true,
      isEmailVerified: false,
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
        emailConsent: false,
        smsConsent: true,
        whatsappConsent: true,
        marketingConsent: false
      },
      themePreference: 'light',
      role: 'user',
      createdAt: new Date().toISOString()
    };

    const created = await this.createUser(userData);
    return { success: true, isNewUser: true, user: created };
  },

  regOtpStore: new Map(),

  async sendRegisterOtp({ identifier, phone }) {
    const cleanPhone = this.normalizePhone(phone || identifier);
    const expiresAt = Date.now() + 10 * 60 * 1000;

    if (cleanPhone.length !== 10) {
      return { success: false, message: 'Please enter a valid 10-digit Mobile Number.' };
    }

    const existingPhone = await this.findUserByIdentifier(cleanPhone);
    if (existingPhone) {
      return { success: false, message: 'An account with this mobile number already exists. Please log in.' };
    }

    const smsOtp = Math.floor(100000 + Math.random() * 900000).toString();
    Storage.regOtpStore.set(`sms:${cleanPhone}`, { code: smsOtp, expiresAt, type: 'mobile' });

    const { sendSmsOtp } = require('./smsService');
    const smsRes = await sendSmsOtp(cleanPhone, smsOtp, 'Registration');
    if (!smsRes.success) {
      return {
        success: false,
        message: smsRes.error || 'Failed to send SMS OTP to your mobile number. Please check your number and try again.'
      };
    }

    const maskedPhone = this.maskIdentifier(cleanPhone, 'mobile');
    return {
      success: true,
      message: `SMS OTP sent to ${maskedPhone}`,
      maskedPhone,
      maskedDestination: maskedPhone,
      type: 'sms'
    };
  },

  async verifyRegisterOtpAndCreateUser({ phone, smsOtp, otp, marketingConsent }) {
    const cleanPhone = this.normalizePhone(phone);
    if (cleanPhone.length !== 10) {
      return { success: false, message: 'Please enter a valid 10-digit mobile number.' };
    }

    const existingByPhone = await this.findUserByIdentifier(cleanPhone);
    if (existingByPhone) {
      return { success: false, message: 'An account with this mobile number already exists. Please log in.' };
    }

    const cleanSmsOtp = String(smsOtp || otp || '').trim();
    if (!cleanSmsOtp || cleanSmsOtp.length !== 6) {
      return { success: false, message: 'Please enter the 6-digit Mobile SMS OTP.' };
    }

    const smsEntry = Storage.regOtpStore.get(`sms:${cleanPhone}`);
    if (!smsEntry) {
      return { success: false, message: 'Mobile SMS OTP expired or not found. Please request a new SMS OTP.' };
    }
    if (smsEntry.code !== cleanSmsOtp) {
      return { success: false, message: 'Invalid 6-digit Mobile SMS OTP. Please check your SMS and try again.' };
    }
    if (Date.now() > smsEntry.expiresAt) {
      return { success: false, message: 'Mobile SMS OTP has expired. Please request a new SMS OTP.' };
    }

    Storage.regOtpStore.delete(`sms:${cleanPhone}`);

    const userData = {
      name: '',
      phone: cleanPhone,
      password: '',
      address: { street: '', city: '', state: '', pincode: '', country: 'India' },
      addresses: [],
      isPhoneVerified: true,
      isEmailVerified: false,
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
        emailConsent: false,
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
          if (referenceId && Array.isArray(u.wallet.transactions) && u.wallet.transactions.some((t) => String(t.referenceId || '') === String(referenceId))) {
            return u.wallet;
          }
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
      if (referenceId && Array.isArray(localDB.users[idx].wallet.transactions) && localDB.users[idx].wallet.transactions.some((t) => String(t.referenceId || '') === String(referenceId))) {
        return localDB.users[idx].wallet;
      }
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
        order.refundStatus = 'Requested';
        order.refundAmount = order.totalAmount;
        order.refundReference = `cxl_req_${order.orderNumber}`;

        order.trackingHistory.push({
          status: 'Cancelled',
          location: 'Customer Self-Service Portal',
          note: `Order cancelled by customer. Reason: ${reason || 'Customer request'}. Refund (${refundMethod === 'wallet' ? 'Agrivedam Wallet' : 'Original Payment'}) submitted for Admin approval in Returns & Refunds.`,
          timestamp: new Date().toISOString(),
          updatedBy: 'Customer'
        });

        await order.save();
        await require('./returnService').syncCancellationCaseFromOrder(order).catch(() => {});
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
    order.refundStatus = 'Requested';
    order.refundAmount = order.totalAmount;
    order.refundReference = `cxl_req_${order.orderNumber}`;

    if (!Array.isArray(order.trackingHistory)) order.trackingHistory = [];
    order.trackingHistory.push({
      status: 'Cancelled',
      location: 'Customer Self-Service Portal',
      note: `Order cancelled by customer. Reason: ${reason || 'Customer request'}. Refund (${refundMethod === 'wallet' ? 'Agrivedam Wallet' : 'Original Payment'}) submitted for Admin approval in Returns & Refunds.`,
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

    const cleanPhone = this.normalizePhone(user.phone);
    const hasEmail = Boolean(user.email && user.email.includes('@') && !user.email.includes('@customer.agrivedam.com'));

    if (cleanPhone.length !== 10 && !hasEmail) {
      return { success: false, message: 'A valid registered mobile number is required to send confirmation OTP.' };
    }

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

    if (cleanPhone.length === 10) {
      const { sendSmsOtp } = require('./smsService');
      const smsRes = await sendSmsOtp(cleanPhone, otp, 'Account Deletion');
      if (!smsRes.success) {
        return { success: false, message: smsRes.error || 'Failed to send confirmation SMS OTP.' };
      }
      const masked = this.maskIdentifier(cleanPhone, 'mobile');
      return {
        success: true,
        message: `Account deletion confirmation OTP sent to ${masked}`,
        maskedDestination: masked
      };
    }

    // Legacy fallback: send OTP email if user had no phone
    try {
      const { sendVerificationOtpEmail } = require('./emailService');
      await sendVerificationOtpEmail(user.email, otp, 'Account Deletion', user.name || 'Valued Customer');
    } catch (e) {
      console.warn('[Storage] Delete OTP email dispatch warning:', e.message);
    }

    const masked = this.maskIdentifier(user.email, 'email');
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
  _sanitizeAuditData(input, depth = 0) {
    if (depth > 5 || input === null || input === undefined) return input;
    if (Array.isArray(input)) {
      return input.slice(0, 50).map((item) => this._sanitizeAuditData(item, depth + 1));
    }
    if (typeof input === 'object') {
      const out = {};
      for (const [k, v] of Object.entries(input)) {
        if (/password|otp|secret|token|hash|authorization|cvv/i.test(k)) {
          out[k] = '[REDACTED]';
        } else {
          out[k] = this._sanitizeAuditData(v, depth + 1);
        }
      }
      return out;
    }
    return input;
  },

  async logAdminActivity(entry = {}) {
    const cleanDetails = this._sanitizeAuditData(entry.details || {});
    const outcome = ['Success', 'Denied', 'Failed'].includes(entry.outcome) ? entry.outcome : 'Success';
    const record = {
      eventId: entry.eventId || `EVT-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`,
      actionType: String(entry.actionType || 'ADMIN_ACTION').trim(),
      module: String(entry.module || entry.entityType || 'general').toLowerCase(),
      outcome,
      reason: String(entry.reason || '').trim(),
      sessionId: String(entry.sessionId || '').trim(),
      requestId: String(entry.requestId || '').trim(),
      ipAddress: String(entry.ipAddress || '').trim(),
      actorId: String(entry.actorId || ''),
      actorName: entry.actorName || 'Admin',
      actorRole: entry.actorRole || 'admin',
      entityType: entry.entityType || 'Order',
      entityId: String(entry.entityId || ''),
      entityRef: String(entry.entityRef || ''),
      summary: entry.summary || 'Admin action recorded',
      details: cleanDetails,
      createdAt: new Date(),
    };

    let saved = null;
    if (getIsConnected()) {
      try {
        saved = await AdminActivityLogModel.create(record);
      } catch (e) {
        console.warn('AdminActivityLog DB save warning:', e.message);
      }
    }

    if (!saved) {
      if (!Array.isArray(localDB.activityLogs)) localDB.activityLogs = [];
      const localRec = { _id: 'log_' + Date.now() + '_' + Math.random().toString(36).substring(2, 5), ...record, createdAt: new Date().toISOString() };
      localDB.activityLogs.unshift(localRec);
      localDB.activityLogs = localDB.activityLogs.slice(0, 1000);
      saveLocalDB(localDB);
      saved = localRec;
    }

    // Trigger real-time Head Alert for sensitive or denied actions (without blocking response)
    this._maybeNotifyHeadsFromLog(record).catch(() => {});
    return saved;
  },

  async getAdminActivityLogs({ actionType, module, outcome, actorId, startDate, endDate, search, limit = 150 } = {}) {
    const safeLimit = Math.min(500, Math.max(1, Number(limit) || 150));
    const startMs = startDate ? new Date(startDate).setHours(0, 0, 0, 0) : null;
    const endMs = endDate ? new Date(endDate).setHours(23, 59, 59, 999) : null;

    if (getIsConnected()) {
      try {
        const query = {};
        if (actionType && actionType !== 'all') query.actionType = actionType;
        if (module && module !== 'all') query.module = String(module).toLowerCase();
        if (outcome && outcome !== 'all') query.outcome = outcome;
        if (actorId && actorId !== 'all') query.actorId = String(actorId);
        if (startMs || endMs) {
          query.createdAt = {};
          if (startMs) query.createdAt.$gte = new Date(startMs);
          if (endMs) query.createdAt.$lte = new Date(endMs);
        }
        let rows = await AdminActivityLogModel.find(query).sort({ createdAt: -1 }).limit(safeLimit);
        if (search && String(search).trim()) {
          const q = String(search).trim().toLowerCase();
          rows = rows.filter((r) =>
            `${r.eventId || ''} ${r.summary || ''} ${r.actorName || ''} ${r.entityRef || ''} ${r.actionType || ''} ${r.module || ''}`.toLowerCase().includes(q)
          );
        }
        return rows;
      } catch (e) {
        console.warn('getAdminActivityLogs DB warning:', e.message);
      }
    }

    let logs = localDB.activityLogs || [];
    if (actionType && actionType !== 'all') logs = logs.filter((l) => l.actionType === actionType);
    if (module && module !== 'all') logs = logs.filter((l) => String(l.module || l.entityType || '').toLowerCase() === String(module).toLowerCase());
    if (outcome && outcome !== 'all') logs = logs.filter((l) => (l.outcome || 'Success') === outcome);
    if (actorId && actorId !== 'all') logs = logs.filter((l) => String(l.actorId) === String(actorId));
    if (startMs) logs = logs.filter((l) => new Date(l.createdAt).getTime() >= startMs);
    if (endMs) logs = logs.filter((l) => new Date(l.createdAt).getTime() <= endMs);
    if (search && String(search).trim()) {
      const q = String(search).trim().toLowerCase();
      logs = logs.filter((r) =>
        `${r.eventId || ''} ${r.summary || ''} ${r.actorName || ''} ${r.entityRef || ''} ${r.actionType || ''} ${r.module || ''}`.toLowerCase().includes(q)
      );
    }
    return logs.slice(0, safeLimit);
  },

  async deleteAdminActivityLog(id) {
    if (!id) return false;
    let deleted = false;
    if (getIsConnected()) {
      try {
        if (mongoose.isValidObjectId(id)) {
          const r = await AdminActivityLogModel.findByIdAndDelete(id);
          if (r) deleted = true;
        } else {
          const r = await AdminActivityLogModel.findOneAndDelete({ eventId: id });
          if (r) deleted = true;
        }
      } catch (e) {
        console.warn('deleteAdminActivityLog DB warning:', e.message);
      }
    }
    if (Array.isArray(localDB.activityLogs)) {
      const before = localDB.activityLogs.length;
      localDB.activityLogs = localDB.activityLogs.filter(
        (l) => String(l._id || '') !== String(id) && String(l.eventId || '') !== String(id)
      );
      if (localDB.activityLogs.length < before) {
        saveLocalDB(localDB);
        deleted = true;
      }
    }
    return deleted;
  },

  async deleteAllAdminActivityLogs() {
    let deletedCount = 0;
    if (getIsConnected()) {
      try {
        const r = await AdminActivityLogModel.deleteMany({});
        deletedCount = Number(r?.deletedCount) || 0;
      } catch (e) {
        console.warn('deleteAllAdminActivityLogs DB warning:', e.message);
      }
    }
    if (Array.isArray(localDB.activityLogs)) {
      deletedCount = Math.max(deletedCount, localDB.activityLogs.length);
      localDB.activityLogs = [];
      saveLocalDB(localDB);
    }
    return deletedCount;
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

  async getProductActivityLogs(productId, limit = 50) {
    const safeLimit = Math.min(200, Math.max(1, Number(limit) || 50));
    const pid = String(productId || '').trim();
    if (!pid) return [];
    if (getIsConnected()) {
      try {
        return await AdminActivityLogModel.find({
          $or: [
            { entityType: 'Product', entityId: pid },
            { entityType: 'Feedback', 'details.productId': pid },
          ],
        })
          .sort({ createdAt: -1 })
          .limit(safeLimit)
          .lean();
      } catch (e) {
        console.warn('getProductActivityLogs DB warning:', e.message);
      }
    }
    return (localDB.activityLogs || [])
      .filter(
        (l) =>
          (l.entityType === 'Product' && String(l.entityId) === pid) ||
          (l.entityType === 'Feedback' && String(l.details?.productId || '') === pid)
      )
      .slice(0, safeLimit);
  },

  // ==========================================
  // RATINGS & REVIEWS (MODULE 03 GENUINE FEEDBACK)
  // ==========================================
  async getAllFeedbackRaw() {
    if (getIsConnected()) {
      try {
        return await FeedbackModel.find().sort({ createdAt: -1 }).lean();
      } catch (e) {
        console.warn('getAllFeedbackRaw DB warning:', e.message);
      }
    }
    return [...(localDB.feedback || [])].sort(
      (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
    );
  },

  async getHomeReviews() {
    let offerSettings = { feedbackSectionVisible: true, feedbackMode: 'auto' };
    if (getIsConnected()) {
      try {
        offerSettings = (await SpecialOfferModel.findOne().lean()) || offerSettings;
      } catch (e) {}
    } else if (localDB.offerSettings) {
      offerSettings = { ...offerSettings, ...localDB.offerSettings };
    }

    if (offerSettings.feedbackSectionVisible === false) {
      return { visible: false, mode: offerSettings.feedbackMode || 'auto', reviews: [], videoReviews: [] };
    }

    const all = await this.getAllFeedbackRaw();
    const approved = all.filter((f) => f.status === 'approved');
    const textApproved = approved.filter((f) => !f.isVideoReview);

    let reviews = [];
    if (offerSettings.feedbackMode === 'fixed') {
      const pinned = textApproved.filter((f) => f.isPinned).slice(0, 3);
      reviews = [...pinned];
      if (reviews.length < 3) {
        const pinnedIds = new Set(pinned.map((r) => String(r._id)));
        const more = textApproved.filter((r) => !pinnedIds.has(String(r._id))).slice(0, 3 - reviews.length);
        reviews = [...reviews, ...more];
      }
    } else {
      reviews = textApproved.slice(0, 3);
    }

    const videoReviews = approved
      .filter(
        (f) =>
          (f.isVideoReview && f.showOnHome) ||
          (!f.isVideoReview && Array.isArray(f.media) && f.media.some((m) => m && m.type === 'video' && m.url))
      )
      .slice(0, 10);
    return {
      visible: true,
      mode: offerSettings.feedbackMode || 'auto',
      reviews,
      videoReviews,
    };
  },

  async getProductReviews(idOrSlug, authUser = null) {
    const product = await this.getProductById(idOrSlug, { includeDrafts: true });
    const all = await this.getAllFeedbackRaw();

    const rawId = String(idOrSlug || '').trim();
    const rawLower = rawId.toLowerCase();
    const pId = product ? String(product._id || product.id || '') : rawId;
    const pSlug = product ? String(product.slug || '').toLowerCase() : rawLower;
    const pName = product ? String(product.name || '').trim().toLowerCase() : rawLower.replace(/[-_]/g, ' ');

    const matchedApproved = all.filter((f) => {
      if (f.status !== 'approved' || f.isVideoReview) return false;
      const hasRating = Number(f.rating || 0) >= 1;
      const hasComment = String(f.comment || '').trim().length > 0;
      if (!hasRating && !hasComment) return false;
      const fId = String(f.productId || '').trim();
      const fSlug = String(f.productSlug || '').trim().toLowerCase();
      const fName = String(f.productName || '').trim().toLowerCase();
      return (pId && fId === pId) || (pSlug && fSlug === pSlug) || (pName && fName === pName);
    });

    let myReview = null;
    if (authUser) {
      const authId = String(authUser._id || authUser.id || '');
      const authEmail = String(authUser.email || '').trim().toLowerCase();
      myReview = matchedApproved.find((f) => {
        const fUid = String(f.userId || '');
        const fEmail = String(f.userEmail || '').trim().toLowerCase();
        return (authId && fUid === authId) || (authEmail && fEmail === authEmail);
      }) || null;
    }

    const stats = product
      ? this.buildRatingStatsForProduct(product, all)
      : this.buildRatingStatsForProduct({ _id: pId, slug: pSlug, name: pName }, all);

    const latestReviews = matchedApproved
      .slice()
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
      .slice(0, 5);

    return {
      productId: pId,
      productSlug: pSlug,
      count: stats.numReviews,
      ratingCount: stats.numReviews,
      writtenReviewCount: stats.writtenReviewCount,
      verifiedCount: stats.verifiedCount,
      averageRating: stats.rating,
      distribution: stats.ratingDistribution,
      reviews: latestReviews,
      myReview,
    };
  },

  async getFilteredAdminFeedback(filters = {}) {
    const all = await this.getAllFeedbackRaw();
    const textReviews = all.filter((f) => !f.isVideoReview && !f.videoUrl);

    // Filter for summary (scoped to productId if passed, otherwise all product reviews)
    let scopedForSummary = textReviews;
    if (filters.productId && filters.productId !== 'all') {
      const pid = String(filters.productId).trim().toLowerCase();
      scopedForSummary = textReviews.filter(
        (f) =>
          String(f.productId || '').toLowerCase() === pid ||
          String(f.productSlug || '').toLowerCase() === pid ||
          String(f.productName || '').trim().toLowerCase() === pid
      );
    }

    const publishedEligible = scopedForSummary.filter((f) => f.status === 'approved');
    const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let sum = 0;
    let ratedCount = 0;
    let writtenCount = 0;
    let verifiedCount = 0;
    for (const r of publishedEligible) {
      const rawR = Number(r.rating || 0);
      if (rawR >= 1 && rawR <= 5) {
        const stars = Math.min(5, Math.max(1, Math.round(rawR)));
        distribution[stars] = (distribution[stars] || 0) + 1;
        sum += stars;
        ratedCount++;
      }
      if (String(r.comment || '').trim().length > 0) writtenCount++;
      if (r.isVerifiedPurchase) verifiedCount++;
    }
    const summary = {
      averageRating: ratedCount > 0 ? Number((sum / ratedCount).toFixed(1)) : 0,
      ratingCount: ratedCount,
      writtenReviewCount: writtenCount,
      verifiedCount,
      distribution,
      totalAllStatuses: scopedForSummary.length,
    };

    // Apply filters to returned feedback list
    let filtered = all;
    if (filters.productId && filters.productId !== 'all') {
      const pid = String(filters.productId).trim().toLowerCase();
      filtered = filtered.filter(
        (f) =>
          String(f.productId || '').toLowerCase() === pid ||
          String(f.productSlug || '').toLowerCase() === pid ||
          String(f.productName || '').trim().toLowerCase() === pid
      );
    }
    if (filters.rating && filters.rating !== 'all') {
      const rNum = Number(filters.rating);
      filtered = filtered.filter((f) => Math.round(Number(f.rating)) === rNum);
    }
    if (filters.status && filters.status !== 'all') {
      filtered = filtered.filter((f) => (f.status || 'approved') === filters.status);
    }
    if (filters.verified === 'true' || filters.verified === 'verified') {
      filtered = filtered.filter((f) => Boolean(f.isVerifiedPurchase));
    } else if (filters.verified === 'false' || filters.verified === 'unverified') {
      filtered = filtered.filter((f) => !f.isVerifiedPurchase);
    }
    if (filters.dateFrom) {
      const fromTs = new Date(filters.dateFrom).getTime();
      if (!isNaN(fromTs)) {
        filtered = filtered.filter((f) => new Date(f.createdAt).getTime() >= fromTs);
      }
    }
    if (filters.dateTo) {
      const toTs = new Date(filters.dateTo + 'T23:59:59.999Z').getTime();
      if (!isNaN(toTs)) {
        filtered = filtered.filter((f) => new Date(f.createdAt).getTime() <= toTs);
      }
    }
    if (filters.search) {
      const q = String(filters.search).toLowerCase().trim();
      filtered = filtered.filter(
        (f) =>
          (f.userName || '').toLowerCase().includes(q) ||
          (f.userEmail || '').toLowerCase().includes(q) ||
          (f.productName || '').toLowerCase().includes(q) ||
          (f.comment || '').toLowerCase().includes(q)
      );
    }

    return { feedback: filtered, summary };
  },

  async syncProductRatingCache(productId, productName = '') {
    const product = productId ? await this.getProductById(productId, { includeDrafts: true }) : null;
    if (!product && !productName) return;

    const all = await this.getAllFeedbackRaw();
    const target = product || (localDB.products || []).find((p) => (p.name || '').toLowerCase() === productName.toLowerCase());
    if (!target) return;

    const stats = this.buildRatingStatsForProduct(target, all);
    if (getIsConnected() && mongoose.Types.ObjectId.isValid(target._id)) {
      try {
        await ProductModel.findByIdAndUpdate(target._id, {
          $set: {
            rating: stats.rating,
            numReviews: stats.numReviews,
            writtenReviewCount: stats.writtenReviewCount,
            ratingDistribution: stats.ratingDistribution,
          },
        });
      } catch (e) {}
    }
    const idx = (localDB.products || []).findIndex((p) => String(p._id) === String(target._id));
    if (idx !== -1) {
      localDB.products[idx].rating = stats.rating;
      localDB.products[idx].numReviews = stats.numReviews;
      localDB.products[idx].writtenReviewCount = stats.writtenReviewCount;
      localDB.products[idx].ratingDistribution = stats.ratingDistribution;
      saveLocalDB(localDB);
    }
  },

  async submitProductReview(payload, authUser = null) {
    if (!authUser || !authUser._id) {
      const err = new Error('Please sign in first to rate and write a review.');
      err.statusCode = 401;
      throw err;
    }

    const rating = Math.min(5, Math.max(1, Math.round(Number(payload.rating) || 0)));
    if (!rating || rating < 1 || rating > 5) {
      const err = new Error('Please select a 1 to 5 star rating.');
      err.statusCode = 400;
      throw err;
    }

    const userName = String(authUser.name || payload.userName || 'Customer').trim();
    const userEmail = String(authUser.email || payload.userEmail || '').trim().toLowerCase();
    const product = payload.productId ? await this.getProductById(payload.productId, { includeDrafts: true }) : null;
    const productId = product ? String(product._id || product.id) : String(payload.productId || '').trim();
    const productSlug = product ? String(product.slug || '') : String(payload.productSlug || '').trim().toLowerCase();
    const productName = product ? product.name : String(payload.productName || '').trim();
    const productImage = product ? (product.primaryImage?.url || product.images?.[0] || product.image || '') : String(payload.productImage || '');

    if (!productName) {
      const err = new Error('Product reference is required.');
      err.statusCode = 400;
      throw err;
    }

    // One-rating-per-customer-per-product guard
    const existingAll = await this.getAllFeedbackRaw();
    const authUserId = String(authUser._id);
    const duplicateReview = existingAll.find((f) => {
      if (f.isVideoReview || f.videoUrl) return false;
      const sameProduct =
        (productId && String(f.productId || '') === productId) ||
        (productSlug && String(f.productSlug || '').toLowerCase() === productSlug.toLowerCase()) ||
        (productName && String(f.productName || '').trim().toLowerCase() === productName.toLowerCase());
      if (!sameProduct) return false;
      const sameUser =
        (authUserId && String(f.userId || '') === authUserId) ||
        (userEmail && String(f.userEmail || '').trim().toLowerCase() === userEmail);
      return sameUser;
    });

    if (duplicateReview) {
      const err = new Error('You have already rated this product. You can delete your existing rating/review to submit a new one.');
      err.statusCode = 400;
      throw err;
    }

    // Server-side Verified Purchase detection from actual non-cancelled Orders
    let isVerifiedPurchase = false;
    let verifiedOrderId = String(payload.orderId || '').trim();
    let verifiedOrderNumber = String(payload.orderNumber || '').trim();

    const orders = await this.getOrders();
    const matchingOrder = (orders || []).find((ord) => {
      if ((ord.currentStatus || ord.status) === 'Cancelled') return false;
      const orderUserId = String(ord.user || '');
      const orderEmail = String(ord.customerDetails?.email || '').trim().toLowerCase();
      const belongsToBuyer =
        (authUser?._id && orderUserId === String(authUser._id)) ||
        (userEmail && userEmail !== 'guest@agrivedam.com' && userEmail !== 'customer@agrivedam.com' && orderEmail === userEmail) ||
        (verifiedOrderNumber && String(ord.orderNumber || '').replace(/^#/, '') === verifiedOrderNumber.replace(/^#/, ''));
      if (!belongsToBuyer) return false;
      const items = Array.isArray(ord.items) ? ord.items : [];
      return items.some((it) => {
        const itId = String(it.productId || it._id || '');
        const itName = String(it.name || '').trim().toLowerCase();
        return (productId && itId === productId) || (productName && itName === productName.toLowerCase());
      });
    });

    if (matchingOrder) {
      isVerifiedPurchase = true;
      verifiedOrderId = String(matchingOrder._id || verifiedOrderId);
      verifiedOrderNumber = String(matchingOrder.orderNumber || verifiedOrderNumber);
    }

    const media = Array.isArray(payload.media)
      ? payload.media
          .filter((m) => m && m.url)
          .slice(0, 4)
          .map((m) => ({
            type: m.type === 'video' ? 'video' : 'image',
            url: String(m.url).trim(),
            thumbnailUrl: String(m.thumbnailUrl || '').trim(),
          }))
      : [];

    const recordData = {
      userName,
      userEmail,
      userId: authUser?._id ? String(authUser._id) : '',
      orderId: verifiedOrderId,
      orderNumber: verifiedOrderNumber,
      productId,
      productSlug,
      productName,
      productImage,
      isVerifiedPurchase,
      rating,
      comment: String(payload.comment || '').trim(),
      media,
      status: 'approved',
      isVideoReview: false,
    };

    let created = null;
    if (getIsConnected()) {
      try {
        const doc = new FeedbackModel(recordData);
        created = await doc.save();
      } catch (e) {
        console.warn('submitProductReview DB warning:', e.message);
      }
    }
    if (!created) {
      if (!Array.isArray(localDB.feedback)) localDB.feedback = [];
      created = {
        _id: 'rev_' + Date.now() + Math.random().toString(36).substring(2, 6),
        ...recordData,
        isPinned: false,
        showOnHome: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      localDB.feedback.unshift(created);
      saveLocalDB(localDB);
    }

    await this.syncProductRatingCache(productId, productName);
    return created;
  },

  async createVideoFeedback(payload) {
    const recordData = {
      userName: String(payload.userName || '').trim(),
      userEmail: 'video.feedback@agrivedam.com',
      customerCity: payload.customerCity ? String(payload.customerCity).trim() : 'Verified Customer',
      productName: payload.productName ? String(payload.productName).trim() : 'Agrivedam Pure Staples',
      rating: Math.min(5, Math.max(1, Number(payload.rating) || 5)),
      comment: String(payload.comment || '').trim(),
      videoUrl: String(payload.videoUrl || '').trim(),
      thumbnailUrl: payload.thumbnailUrl ? String(payload.thumbnailUrl).trim() : '',
      isVideoReview: true,
      showOnHome: payload.showOnHome !== false,
      status: 'approved',
    };

    if (getIsConnected()) {
      try {
        const doc = new FeedbackModel(recordData);
        return await doc.save();
      } catch (e) {
        console.warn('createVideoFeedback DB warning:', e.message);
      }
    }
    if (!Array.isArray(localDB.feedback)) localDB.feedback = [];
    const created = {
      _id: 'vrev_' + Date.now() + Math.random().toString(36).substring(2, 6),
      ...recordData,
      isPinned: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    localDB.feedback.unshift(created);
    saveLocalDB(localDB);
    return created;
  },

  async moderateFeedback(id, updates = {}, actor = null) {
    let existing = null;
    if (getIsConnected()) {
      try {
        existing = await FeedbackModel.findById(id).lean();
      } catch (e) {}
    }
    if (!existing) {
      existing = (localDB.feedback || []).find((f) => String(f._id) === String(id));
    }
    if (!existing) return null;

    // Strictly prevent staff from fabricating or arbitrarily editing customer ratings/comments
    if (updates.rating !== undefined && Number(updates.rating) !== Number(existing.rating)) {
      const err = new Error('Staff are not permitted to fabricate or modify customer star ratings.');
      err.statusCode = 403;
      throw err;
    }
    if (updates.comment !== undefined && String(updates.comment).trim() !== String(existing.comment || '').trim()) {
      const err = new Error('Staff are not permitted to modify customer written reviews.');
      err.statusCode = 403;
      throw err;
    }

    const nextStatus = updates.status || existing.status;
    if (['flagged', 'rejected'].includes(nextStatus) && !String(updates.moderationReason || existing.moderationReason || '').trim()) {
      const err = new Error('Moderation reason is required when flagging or rejecting a review.');
      err.statusCode = 400;
      throw err;
    }

    const patch = {};
    const prevVals = {};
    const newVals = {};

    if (updates.status !== undefined && updates.status !== existing.status) {
      prevVals.status = existing.status;
      newVals.status = updates.status;
      patch.status = updates.status;
      patch.moderatedAt = new Date();
      if (actor) {
        patch.moderatedBy = {
          id: String(actor._id || actor.id || ''),
          name: actor.name || 'Admin',
          role: actor.role || 'admin',
        };
      }
    }
    if (updates.moderationReason !== undefined) {
      prevVals.moderationReason = existing.moderationReason || '';
      newVals.moderationReason = String(updates.moderationReason).trim();
      patch.moderationReason = String(updates.moderationReason).trim();
    }
    if (updates.adminReply !== undefined) {
      const replyText = typeof updates.adminReply === 'string'
        ? updates.adminReply.trim()
        : String(updates.adminReply?.text || '').trim();
      prevVals.adminReply = existing.adminReply?.text || '';
      newVals.adminReply = replyText;
      patch.adminReply = replyText
        ? {
            text: replyText,
            repliedBy: actor?.name || 'Agrivedam Team',
            repliedByRole: actor?.role || 'admin',
            repliedAt: new Date(),
          }
        : { text: '', repliedBy: '', repliedByRole: '', repliedAt: null };
    }
    if (updates.isPinned !== undefined) patch.isPinned = Boolean(updates.isPinned);
    if (updates.showOnHome !== undefined) patch.showOnHome = Boolean(updates.showOnHome);

    let updated = null;
    if (getIsConnected()) {
      try {
        updated = await FeedbackModel.findByIdAndUpdate(id, { $set: patch }, { new: true }).lean();
      } catch (e) {}
    }
    if (!updated) {
      const idx = (localDB.feedback || []).findIndex((f) => String(f._id) === String(id));
      if (idx !== -1) {
        localDB.feedback[idx] = { ...localDB.feedback[idx], ...patch, updatedAt: new Date().toISOString() };
        saveLocalDB(localDB);
        updated = localDB.feedback[idx];
      }
    }

    if (updated) {
      await this.syncProductRatingCache(updated.productId, updated.productName);
      if (actor) {
        const isSensitiveMod = ['flagged', 'rejected', 'hidden'].includes(patch.status);
        const actionType = updates.adminReply !== undefined && !patch.status ? 'REVIEW_REPLIED' : 'REVIEW_MODERATED';
        const summary = actionType === 'REVIEW_REPLIED'
          ? `Replied to review by ${updated.userName} on "${updated.productName}"`
          : `Moderated review by ${updated.userName} on "${updated.productName}" → ${updated.status}${patch.moderationReason ? ` (${patch.moderationReason})` : ''}`;

        const auditDetails = {
          productId: updated.productId || '',
          productName: updated.productName,
          moderationReason: patch.moderationReason || updated.moderationReason || '',
          previousValues: prevVals,
          newValues: newVals,
        };
        if (isSensitiveMod) {
          await this.notifyHeadsOfSensitiveChange({
            actor,
            actionType,
            entityType: 'Feedback',
            entityId: String(updated._id),
            entityRef: updated.productName,
            summary,
            details: auditDetails,
          });
        } else {
          await this.logAdminActivity({
            actionType,
            actorId: String(actor._id || actor.id || ''),
            actorName: actor.name || 'Admin',
            actorRole: actor.role || 'admin',
            entityType: 'Feedback',
            entityId: String(updated._id),
            entityRef: updated.productName,
            summary,
            details: auditDetails,
          });
        }
      }
    }

    return updated;
  },

  async deleteFeedback(id, actor = null) {
    let existing = null;
    if (getIsConnected()) {
      try {
        existing = await FeedbackModel.findByIdAndDelete(id).lean();
      } catch (e) {}
    }
    const idx = (localDB.feedback || []).findIndex((f) => String(f._id) === String(id));
    if (idx !== -1) {
      if (!existing) existing = localDB.feedback[idx];
      localDB.feedback.splice(idx, 1);
      saveLocalDB(localDB);
    }
    if (!existing) return false;

    await this.syncProductRatingCache(existing.productId, existing.productName);
    if (actor) {
      await this.notifyHeadsOfSensitiveChange({
        actor,
        actionType: 'REVIEW_DELETED',
        entityType: 'Feedback',
        entityId: String(existing._id || id),
        entityRef: existing.productName,
        summary: `Deleted review by ${existing.userName} (${existing.rating}★) on "${existing.productName}"`,
        details: {
          productId: existing.productId || '',
          previousValues: { rating: existing.rating, status: existing.status, comment: existing.comment },
          newValues: null,
        },
      });
    }
    return true;
  },

  async deleteFeedbackPart(id, target = 'all', actor = null) {
    const cleanTarget = String(target || 'all').toLowerCase();
    if (cleanTarget === 'all') {
      const ok = await this.deleteFeedback(id, actor);
      return ok ? { deletedAll: true } : null;
    }

    let existing = null;
    if (getIsConnected()) {
      try {
        existing = await FeedbackModel.findById(id).lean();
      } catch (e) {}
    }
    if (!existing) {
      existing = (localDB.feedback || []).find((f) => String(f._id) === String(id));
    }
    if (!existing) return null;

    const currentRating = Number(existing.rating || 0);
    const currentComment = String(existing.comment || '').trim();

    if (cleanTarget === 'comment' && currentRating < 1) {
      const ok = await this.deleteFeedback(id, actor);
      return ok ? { deletedAll: true } : null;
    }
    if (cleanTarget === 'rating' && !currentComment) {
      const ok = await this.deleteFeedback(id, actor);
      return ok ? { deletedAll: true } : null;
    }

    const patch = cleanTarget === 'comment'
      ? { comment: '' }
      : { rating: 0 };

    let updated = null;
    if (getIsConnected()) {
      try {
        updated = await FeedbackModel.findByIdAndUpdate(id, { $set: patch }, { new: true }).lean();
      } catch (e) {}
    }
    const idx = (localDB.feedback || []).findIndex((f) => String(f._id) === String(id));
    if (idx !== -1) {
      localDB.feedback[idx] = { ...localDB.feedback[idx], ...patch, updatedAt: new Date().toISOString() };
      saveLocalDB(localDB);
      if (!updated) updated = localDB.feedback[idx];
    }

    await this.syncProductRatingCache(existing.productId, existing.productName);
    if (actor) {
      await this.notifyHeadsOfSensitiveChange({
        actor,
        actionType: cleanTarget === 'comment' ? 'REVIEW_COMMENT_DELETED' : 'REVIEW_RATING_DELETED',
        entityType: 'Feedback',
        entityId: String(existing._id || id),
        entityRef: existing.productName,
        summary:
          cleanTarget === 'comment'
            ? `Admin deleted written comment by ${existing.userName} on "${existing.productName}" (kept rating)`
            : `Admin deleted ${existing.rating}★ rating by ${existing.userName} on "${existing.productName}"`,
        details: {
          productId: existing.productId || '',
          previousValues: { rating: existing.rating, comment: existing.comment },
          newValues: patch,
        },
      });
    }
    return { deletedAll: false, feedback: updated };
  },

  async deleteCustomerFeedback(id, authUser, target = 'all') {
    if (!authUser) {
      const err = new Error('Please log in to delete your review.');
      err.statusCode = 401;
      throw err;
    }
    let existing = null;
    if (getIsConnected()) {
      try {
        existing = await FeedbackModel.findById(id).lean();
      } catch (e) {}
    }
    if (!existing) {
      existing = (localDB.feedback || []).find((f) => String(f._id) === String(id));
    }
    if (!existing) return null;

    const uid = String(authUser._id || authUser.id || '');
    const uEmail = String(authUser.email || '').trim().toLowerCase();
    const isOwner =
      (uid && String(existing.userId || '') === uid) ||
      (uEmail && String(existing.userEmail || '').trim().toLowerCase() === uEmail);

    if (!isOwner) {
      const err = new Error('You can only delete your own review or rating.');
      err.statusCode = 403;
      throw err;
    }

    const cleanTarget = String(target || 'all').toLowerCase();
    if (cleanTarget === 'comment' && Number(existing.rating || 0) >= 1) {
      const patch = { comment: '' };
      let updated = null;
      if (getIsConnected()) {
        try {
          updated = await FeedbackModel.findByIdAndUpdate(id, { $set: patch }, { new: true }).lean();
        } catch (e) {}
      }
      const idx = (localDB.feedback || []).findIndex((f) => String(f._id) === String(id));
      if (idx !== -1) {
        localDB.feedback[idx] = { ...localDB.feedback[idx], ...patch, updatedAt: new Date().toISOString() };
        saveLocalDB(localDB);
        if (!updated) updated = localDB.feedback[idx];
      }
      await this.syncProductRatingCache(existing.productId, existing.productName);
      return { deletedAll: false, feedback: updated };
    }

    const ok = await this.deleteFeedback(id, null);
    return ok ? { deletedAll: true } : null;
  },

  async getReturnRequests() {
    if (getIsConnected()) {
      try {
        return await ReturnRequestModel.find().sort({ createdAt: -1 }).lean();
      } catch (e) {
        console.warn('Fallback to local for getReturnRequests:', e.message);
      }
    }
    return [...(localDB.returnRequests || [])].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  async getAccountTransactions({ startDate, endDate, type } = {}) {
    let rows = [];
    if (getIsConnected()) {
      try {
        const query = {};
        if (type && type !== 'all') query.type = type;
        if (startDate || endDate) {
          query.date = {};
          if (startDate) query.date.$gte = new Date(startDate);
          if (endDate) query.date.$lte = new Date(endDate);
        }
        return await AccountTransactionModel.find(query).sort({ date: -1, createdAt: -1 }).lean();
      } catch (e) {
        console.warn('Fallback to local for getAccountTransactions:', e.message);
      }
    }
    rows = [...(localDB.accountTransactions || [])];
    if (type && type !== 'all') rows = rows.filter((t) => String(t.type || '').toLowerCase() === String(type).toLowerCase());
    if (startDate) {
      const sMs = new Date(startDate).getTime();
      rows = rows.filter((t) => new Date(t.date || t.createdAt).getTime() >= sMs);
    }
    if (endDate) {
      const eMs = new Date(endDate).getTime();
      rows = rows.filter((t) => new Date(t.date || t.createdAt).getTime() <= eMs);
    }
    return rows.sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt));
  },

  async createAccountTransaction(data) {
    if (getIsConnected()) {
      try {
        const doc = await AccountTransactionModel.create(data);
        return doc.toObject ? doc.toObject() : doc;
      } catch (e) {
        console.warn('Fallback to local for createAccountTransaction:', e.message);
      }
    }
    if (!Array.isArray(localDB.accountTransactions)) localDB.accountTransactions = [];
    const created = {
      _id: 'acc_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
      title: String(data.title || '').trim(),
      type: data.type || 'expense',
      category: data.category || 'Miscellaneous',
      amount: Number(data.amount || 0),
      date: data.date ? new Date(data.date).toISOString() : new Date().toISOString(),
      paymentMode: data.paymentMode || 'UPI',
      notes: data.notes || '',
      referenceNo: data.referenceNo || '',
      createdBy: data.createdBy || 'Admin',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    localDB.accountTransactions.unshift(created);
    saveLocalDB(localDB);
    return created;
  },

  async deleteAccountTransaction(id) {
    if (getIsConnected()) {
      try {
        await AccountTransactionModel.findByIdAndDelete(id);
        return true;
      } catch (e) {
        console.warn('Fallback to local for deleteAccountTransaction:', e.message);
      }
    }
    localDB.accountTransactions = (localDB.accountTransactions || []).filter((t) => String(t._id) !== String(id));
    saveLocalDB(localDB);
    return true;
  },

  async getCompanyDocuments({ publicOnly = false, search = '', category = 'all', financialYear = 'all', status = 'all' } = {}) {
    let docs = [];
    if (getIsConnected()) {
      try {
        const q = publicOnly ? { status: 'published' } : {};
        docs = await CompanyDocumentModel.find(q).sort({ displayOrder: 1, createdAt: -1 }).lean();
      } catch (e) {
        console.warn('Fallback to local for getCompanyDocuments:', e.message);
      }
    }
    if (!docs.length && !getIsConnected()) {
      docs = [...(localDB.companyDocuments || [])];
    } else if (getIsConnected() && (!docs || docs.length === 0) && Array.isArray(localDB.companyDocuments) && localDB.companyDocuments.length > 0 && !publicOnly) {
      // keep Mongo empty when truly empty in Mongo
    }

    let list = [...docs];
    if (publicOnly) {
      list = list.filter((d) => String(d.status || '').toLowerCase() === 'published');
    } else if (status && status !== 'all') {
      list = list.filter((d) => String(d.status || '').toLowerCase() === String(status).toLowerCase());
    }
    if (category && category !== 'all') {
      list = list.filter((d) => String(d.category || '') === String(category));
    }
    if (financialYear && financialYear !== 'all') {
      list = list.filter((d) => String(d.financialYear || '') === String(financialYear));
    }
    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter((d) =>
        String(d.title || '').toLowerCase().includes(q) ||
        String(d.description || '').toLowerCase().includes(q) ||
        String(d.category || '').toLowerCase().includes(q) ||
        String(d.financialYear || '').toLowerCase().includes(q) ||
        String(d.fileName || '').toLowerCase().includes(q)
      );
    }

    return list.sort((a, b) => Number(a.displayOrder ?? 0) - Number(b.displayOrder ?? 0) || new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  },

  async getCompanyDocumentById(id) {
    if (getIsConnected()) {
      try {
        if (mongoose.isValidObjectId(id)) {
          const doc = await CompanyDocumentModel.findById(id).lean();
          if (doc) return doc;
        }
      } catch (e) {}
    }
    return (localDB.companyDocuments || []).find((d) => String(d._id) === String(id)) || null;
  },

  async createCompanyDocument(data, actor = {}) {
    const nowIso = new Date().toISOString();
    const versionEntry = {
      version: 1,
      fileName: data.fileName,
      fileSizeBytes: Number(data.fileSizeBytes || 0),
      storageKey: data.storageKey,
      sha256: data.sha256 || '',
      uploadedBy: actor.name || 'Admin',
      uploadedAt: nowIso,
      note: 'Initial upload (v1)',
    };
    const historyEntry = {
      action: 'CREATED',
      actorName: actor.name || 'Admin',
      actorRole: actor.role || 'admin',
      timestamp: nowIso,
      details: `Uploaded ${data.fileName} (${data.status || 'draft'})`,
    };

    const payload = {
      title: String(data.title || '').trim(),
      description: String(data.description || '').trim(),
      category: data.category || 'Corporate',
      financialYear: String(data.financialYear || '').trim(),
      documentDate: data.documentDate ? new Date(data.documentDate) : new Date(),
      status: data.status || 'draft',
      displayOrder: Number(data.displayOrder ?? 0),
      fileName: data.fileName,
      mimeType: data.mimeType || 'application/pdf',
      fileSizeBytes: Number(data.fileSizeBytes || 0),
      storageKey: data.storageKey,
      sha256: data.sha256 || '',
      currentVersion: 1,
      versions: [versionEntry],
      editHistory: [historyEntry],
      createdBy: actor.name || 'Admin',
      updatedBy: actor.name || 'Admin',
    };

    let saved = null;
    if (getIsConnected()) {
      try {
        const created = await CompanyDocumentModel.create(payload);
        saved = created.toObject ? created.toObject() : created;
      } catch (e) {
        console.warn('Create company doc Mongo error:', e.message);
      }
    }
    if (!saved) {
      if (!Array.isArray(localDB.companyDocuments)) localDB.companyDocuments = [];
      saved = {
        _id: 'doc_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
        ...payload,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      localDB.companyDocuments.push(saved);
      saveLocalDB(localDB);
    }

    await this.logAdminActivity({
      actionType: 'COMPANY_DOC_UPLOADED',
      actorId: String(actor._id || ''),
      actorName: actor.name || 'Admin',
      actorRole: actor.role || 'admin',
      entityType: 'CompanyDocument',
      entityId: String(saved._id),
      entityRef: saved.title,
      summary: `Uploaded Company Document "${saved.title}" (${saved.status}, ${(saved.fileSizeBytes / (1024 * 1024)).toFixed(2)} MB)`,
    });
    return saved;
  },

  async updateCompanyDocument(id, updateData = {}, actor = {}) {
    const nowIso = new Date().toISOString();
    const applyPatch = (doc) => {
      const edits = [];
      if (updateData.title !== undefined && updateData.title.trim() !== doc.title) {
        edits.push(`Title → "${updateData.title.trim()}"`);
        doc.title = updateData.title.trim();
      }
      if (updateData.description !== undefined) doc.description = String(updateData.description || '').trim();
      if (updateData.category !== undefined) doc.category = updateData.category;
      if (updateData.financialYear !== undefined) doc.financialYear = String(updateData.financialYear || '').trim();
      if (updateData.documentDate !== undefined && updateData.documentDate) doc.documentDate = new Date(updateData.documentDate);
      if (updateData.displayOrder !== undefined) doc.displayOrder = Number(updateData.displayOrder);
      if (updateData.status !== undefined && updateData.status !== doc.status) {
        edits.push(`Status: ${doc.status} → ${updateData.status}`);
        doc.status = updateData.status;
      }

      if (updateData.newFile) {
        const nextVer = Number(doc.currentVersion || 1) + 1;
        doc.currentVersion = nextVer;
        doc.fileName = updateData.newFile.fileName;
        doc.fileSizeBytes = Number(updateData.newFile.fileSizeBytes || 0);
        doc.storageKey = updateData.newFile.storageKey;
        doc.sha256 = updateData.newFile.sha256 || '';
        if (!Array.isArray(doc.versions)) doc.versions = [];
        doc.versions.push({
          version: nextVer,
          fileName: doc.fileName,
          fileSizeBytes: doc.fileSizeBytes,
          storageKey: doc.storageKey,
          sha256: doc.sha256,
          uploadedBy: actor.name || 'Admin',
          uploadedAt: nowIso,
          note: updateData.versionNote || `Replaced PDF (v${nextVer})`,
        });
        edits.push(`Replaced file → ${doc.fileName} (v${nextVer})`);
      }

      doc.updatedBy = actor.name || 'Admin';
      doc.updatedAt = nowIso;
      if (!Array.isArray(doc.editHistory)) doc.editHistory = [];
      doc.editHistory.push({
        action: updateData.newFile ? 'REPLACED_FILE' : 'UPDATED',
        actorName: actor.name || 'Admin',
        actorRole: actor.role || 'admin',
        timestamp: nowIso,
        details: edits.length ? edits.join(' | ') : 'Updated metadata',
      });
    };

    let updatedDoc = null;
    if (getIsConnected()) {
      try {
        if (mongoose.isValidObjectId(id)) {
          const doc = await CompanyDocumentModel.findById(id);
          if (doc) {
            applyPatch(doc);
            const saved = await doc.save();
            updatedDoc = saved.toObject ? saved.toObject() : saved;
          }
        }
      } catch (e) {
        console.warn('Update company doc Mongo error:', e.message);
      }
    }
    if (!updatedDoc) {
      const idx = (localDB.companyDocuments || []).findIndex((d) => String(d._id) === String(id));
      if (idx === -1) return null;
      applyPatch(localDB.companyDocuments[idx]);
      saveLocalDB(localDB);
      updatedDoc = localDB.companyDocuments[idx];
    }

    await this.logAdminActivity({
      actionType: 'COMPANY_DOC_UPDATED',
      actorId: String(actor._id || ''),
      actorName: actor.name || 'Admin',
      actorRole: actor.role || 'admin',
      entityType: 'CompanyDocument',
      entityId: String(updatedDoc._id),
      entityRef: updatedDoc.title,
      summary: `Updated Company Document "${updatedDoc.title}" (${updatedDoc.status}, v${updatedDoc.currentVersion})`,
    });
    return updatedDoc;
  },

  async reorderCompanyDocuments(orderedIds = [], actor = {}) {
    if (!Array.isArray(orderedIds) || !orderedIds.length) return [];
    if (getIsConnected()) {
      try {
        await Promise.all(
          orderedIds.map((docId, idx) =>
            mongoose.isValidObjectId(docId)
              ? CompanyDocumentModel.findByIdAndUpdate(docId, { $set: { displayOrder: idx } })
              : Promise.resolve()
          )
        );
      } catch (e) {}
    }
    if (Array.isArray(localDB.companyDocuments)) {
      orderedIds.forEach((docId, idx) => {
        const d = localDB.companyDocuments.find((item) => String(item._id) === String(docId));
        if (d) d.displayOrder = idx;
      });
      saveLocalDB(localDB);
    }
    await this.logAdminActivity({
      actionType: 'COMPANY_DOC_REORDERED',
      actorId: String(actor._id || ''),
      actorName: actor.name || 'Admin',
      actorRole: actor.role || 'admin',
      entityType: 'CompanyDocument',
      entityId: 'reorder',
      entityRef: 'Documents Order',
      summary: `Reordered ${orderedIds.length} company documents`,
    });
    return this.getCompanyDocuments();
  },

  async deleteCompanyDocument(id, actor = {}) {
    let removed = null;
    if (getIsConnected()) {
      try {
        if (mongoose.isValidObjectId(id)) {
          removed = await CompanyDocumentModel.findByIdAndDelete(id).lean();
        }
      } catch (e) {}
    }
    if (!removed && Array.isArray(localDB.companyDocuments)) {
      const idx = localDB.companyDocuments.findIndex((d) => String(d._id) === String(id));
      if (idx !== -1) {
        removed = localDB.companyDocuments[idx];
        localDB.companyDocuments.splice(idx, 1);
        saveLocalDB(localDB);
      }
    }
    if (removed) {
      await this.logAdminActivity({
        actionType: 'COMPANY_DOC_DELETED',
        actorId: String(actor._id || ''),
        actorName: actor.name || 'Admin',
        actorRole: actor.role || 'admin',
        entityType: 'CompanyDocument',
        entityId: String(id),
        entityRef: removed.title || String(id),
        summary: `Permanently deleted Company Document "${removed.title}"`,
      });
    }
    return removed;
  },

  async getDashboardOverview({ queryParams = {}, user = {} } = {}) {
    const [orders, products, categories, users, alertStates, activityLogs, returnRequests] = await Promise.all([
      this.getOrders(),
      this.getProducts(),
      this.getCategories(),
      this.getUsers(),
      this.getAlertStates(),
      this.getAdminActivityLogs({ limit: 25 }),
      this.getReturnRequests(),
    ]);

    return generateDashboardOverview({
      orders,
      products,
      categories,
      users,
      alertStates,
      activityLogs,
      returnRequests,
      queryParams,
      userRole: user.role || 'head',
      assignedModules: user.assignedModules || [],
    });
  },

  // ==========================================
  // MODULE 01: ADMIN HIERARCHY, RBAC & GOVERNANCE
  // ==========================================
  _hashSecret(val) {
    return crypto.createHash('sha256').update(String(val || '')).digest('hex');
  },

  _defaultOfficialEmail() {
    return String(process.env.OFFICIAL_COMPANY_EMAIL || process.env.EMAIL_USER || 'admin@agrivedam.com')
      .trim()
      .toLowerCase();
  },

  _defaultHeadAlertPrefs() {
    return {
      inAppEnabled: true,
      emailEnabled: true,
      alertOnRoleChange: true,
      alertOnBlockOrDelete: true,
      alertOnPriceOrTax: true,
      alertOnRefunds: true,
      alertOnExports: true,
      alertOnFailedAuth: true,
    };
  },

  async _getRawSecuritySettings() {
    const defaultEmail = this._defaultOfficialEmail();
    const defaultPrefs = this._defaultHeadAlertPrefs();
    if (getIsConnected()) {
      try {
        let doc = await SecuritySettingsModel.findOne({ key: 'primary' });
        if (!doc) {
          doc = await SecuritySettingsModel.create({
            key: 'primary',
            officialCompanyEmail: defaultEmail,
            headAlertPrefs: defaultPrefs,
          });
        }
        const obj = doc.toObject();
        if (!obj.officialCompanyEmail) obj.officialCompanyEmail = defaultEmail;
        obj.headAlertPrefs = { ...defaultPrefs, ...(obj.headAlertPrefs || {}) };
        return obj;
      } catch (e) {
        console.warn('SecuritySettings DB warning:', e.message);
      }
    }
    if (!localDB.securitySettings) {
      localDB.securitySettings = {
        key: 'primary',
        officialCompanyEmail: defaultEmail,
        officialOtpHash: '',
        officialOtpPurpose: '',
        officialOtpExpiresAt: null,
        officialOtpAttempts: 0,
        officialOtpLastSentAt: null,
        headAlertPrefs: defaultPrefs,
        updatedAt: new Date().toISOString(),
      };
      saveLocalDB(localDB);
    }
    return {
      ...localDB.securitySettings,
      officialCompanyEmail: localDB.securitySettings.officialCompanyEmail || defaultEmail,
      headAlertPrefs: { ...defaultPrefs, ...(localDB.securitySettings.headAlertPrefs || {}) },
    };
  },

  async getSecuritySettings() {
    const raw = await this._getRawSecuritySettings();
    return {
      officialCompanyEmail: raw.officialCompanyEmail,
      headAlertPrefs: raw.headAlertPrefs,
      updatedAt: raw.updatedAt,
    };
  },

  async updateSecuritySettings(updates = {}, actor = {}) {
    const before = await this.getSecuritySettings();
    const nextEmail = updates.officialCompanyEmail !== undefined
      ? String(updates.officialCompanyEmail || '').trim().toLowerCase()
      : before.officialCompanyEmail;
    if (!nextEmail || !nextEmail.includes('@')) {
      throw new Error('Valid official company email is required.');
    }
    const nextPrefs = {
      ...before.headAlertPrefs,
      ...(updates.headAlertPrefs && typeof updates.headAlertPrefs === 'object' ? updates.headAlertPrefs : {}),
    };
    const now = new Date();
    if (getIsConnected()) {
      try {
        const updated = await SecuritySettingsModel.findOneAndUpdate(
          { key: 'primary' },
          {
            $set: {
              officialCompanyEmail: nextEmail,
              headAlertPrefs: nextPrefs,
              updatedAt: now,
            },
          },
          { new: true, upsert: true }
        );
        await this.logAdminActivity({
          actionType: 'SECURITY_SETTINGS_UPDATED',
          module: 'settings',
          actorId: String(actor._id || ''),
          actorName: actor.name || 'Head',
          actorRole: actor.role || 'head',
          entityType: 'SecuritySettings',
          entityId: 'primary',
          entityRef: nextEmail,
          summary: `Updated security & alert preferences`,
          details: { previousValues: before, updatedValues: { officialCompanyEmail: nextEmail, headAlertPrefs: nextPrefs } },
        });
        return {
          officialCompanyEmail: updated.officialCompanyEmail,
          headAlertPrefs: { ...this._defaultHeadAlertPrefs(), ...(updated.headAlertPrefs || {}) },
          updatedAt: updated.updatedAt,
        };
      } catch (e) {
        console.warn('updateSecuritySettings DB warning:', e.message);
      }
    }
    localDB.securitySettings = {
      ...(localDB.securitySettings || { key: 'primary' }),
      officialCompanyEmail: nextEmail,
      headAlertPrefs: nextPrefs,
      updatedAt: now.toISOString(),
    };
    saveLocalDB(localDB);
    await this.logAdminActivity({
      actionType: 'SECURITY_SETTINGS_UPDATED',
      module: 'settings',
      actorId: String(actor._id || ''),
      actorName: actor.name || 'Head',
      actorRole: actor.role || 'head',
      entityType: 'SecuritySettings',
      entityId: 'primary',
      entityRef: nextEmail,
      summary: `Updated security & alert preferences`,
      details: { previousValues: before, updatedValues: { officialCompanyEmail: nextEmail, headAlertPrefs: nextPrefs } },
    });
    return { officialCompanyEmail: nextEmail, headAlertPrefs: nextPrefs, updatedAt: now.toISOString() };
  },

  async requestOfficialCompanyOtp({ purpose = 'CREATE_HEAD', requesterName = 'Authorized Head' } = {}) {
    const raw = await this._getRawSecuritySettings();
    const targetEmail = raw.officialCompanyEmail;
    if (!targetEmail) {
      return { success: false, message: 'Official company email is not configured.' };
    }
    if (raw.officialOtpLastSentAt) {
      const elapsedSec = (Date.now() - new Date(raw.officialOtpLastSentAt).getTime()) / 1000;
      if (elapsedSec < 30) {
        return {
          success: false,
          message: `Please wait ${Math.ceil(30 - elapsedSec)} seconds before requesting a new OTP.`,
        };
      }
    }
    const otp = String(crypto.randomInt(100000, 999999));
    const otpHash = this._hashSecret(`${purpose}:${otp}`);
    const now = new Date();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    if (getIsConnected()) {
      try {
        await SecuritySettingsModel.findOneAndUpdate(
          { key: 'primary' },
          {
            $set: {
              officialCompanyEmail: targetEmail,
              officialOtpHash: otpHash,
              officialOtpPurpose: purpose,
              officialOtpExpiresAt: expiresAt,
              officialOtpAttempts: 0,
              officialOtpLastSentAt: now,
              updatedAt: now,
            },
          },
          { upsert: true }
        );
      } catch (e) {
        console.warn('requestOfficialCompanyOtp DB warning:', e.message);
      }
    } else {
      localDB.securitySettings = {
        ...(localDB.securitySettings || {}),
        officialCompanyEmail: targetEmail,
        officialOtpHash: otpHash,
        officialOtpPurpose: purpose,
        officialOtpExpiresAt: expiresAt.toISOString(),
        officialOtpAttempts: 0,
        officialOtpLastSentAt: now.toISOString(),
        updatedAt: now.toISOString(),
      };
      saveLocalDB(localDB);
    }

    const emailRes = await sendOfficialCompanyOtpEmail(targetEmail, otp, purpose, requesterName);
    const maskedEmail = targetEmail.replace(/(^.{2}).*(@.*$)/, '$1***$2');
    return {
      success: true,
      maskedEmail,
      officialCompanyEmail: maskedEmail,
      expiresAt: expiresAt.toISOString(),
      emailSent: Boolean(emailRes.success),
      message: `Single-use verification OTP issued to registered official company email (${maskedEmail}).`,
    };
  },

  async verifyOfficialCompanyOtp({ otp, purpose = 'CREATE_HEAD' } = {}) {
    const cleanOtp = String(otp || '').replace(/\D/g, '').trim();
    if (cleanOtp.length !== 6) {
      return { success: false, message: 'A valid 6-digit official company email OTP is required.' };
    }
    const raw = await this._getRawSecuritySettings();
    if (!raw.officialOtpHash || !raw.officialOtpExpiresAt || raw.officialOtpPurpose !== purpose) {
      return { success: false, message: 'No active verification OTP found. Please request a fresh OTP.' };
    }
    if (new Date() > new Date(raw.officialOtpExpiresAt)) {
      return { success: false, message: 'Official verification OTP has expired. Please request a new OTP.' };
    }
    if (Number(raw.officialOtpAttempts || 0) >= 5) {
      return { success: false, message: 'Maximum OTP attempts exceeded. Please request a new OTP.' };
    }

    const expectedHash = this._hashSecret(`${purpose}:${cleanOtp}`);
    if (expectedHash !== raw.officialOtpHash) {
      const nextAttempts = Number(raw.officialOtpAttempts || 0) + 1;
      const invalidate = nextAttempts >= 5;
      if (getIsConnected()) {
        await SecuritySettingsModel.findOneAndUpdate(
          { key: 'primary' },
          {
            $set: invalidate
              ? { officialOtpAttempts: nextAttempts, officialOtpHash: '', officialOtpExpiresAt: null }
              : { officialOtpAttempts: nextAttempts },
          }
        ).catch(() => {});
      } else if (localDB.securitySettings) {
        localDB.securitySettings.officialOtpAttempts = nextAttempts;
        if (invalidate) {
          localDB.securitySettings.officialOtpHash = '';
          localDB.securitySettings.officialOtpExpiresAt = null;
        }
        saveLocalDB(localDB);
      }
      return {
        success: false,
        message: invalidate
          ? 'OTP invalidated after 5 failed attempts. Please request a new OTP.'
          : `Invalid official verification OTP. ${5 - nextAttempts} attempt(s) remaining.`,
      };
    }

    // Consume single-use OTP
    if (getIsConnected()) {
      await SecuritySettingsModel.findOneAndUpdate(
        { key: 'primary' },
        { $set: { officialOtpHash: '', officialOtpPurpose: '', officialOtpExpiresAt: null, officialOtpAttempts: 0 } }
      ).catch(() => {});
    } else if (localDB.securitySettings) {
      localDB.securitySettings.officialOtpHash = '';
      localDB.securitySettings.officialOtpPurpose = '';
      localDB.securitySettings.officialOtpExpiresAt = null;
      localDB.securitySettings.officialOtpAttempts = 0;
      saveLocalDB(localDB);
    }

    return { success: true, verifiedEmail: raw.officialCompanyEmail };
  },

  async getRoleCategories({ includeArchived = false } = {}) {
    if (getIsConnected()) {
      try {
        const filter = includeArchived ? {} : { isArchived: false };
        return await RoleCategoryModel.find(filter).sort({ createdAt: -1 });
      } catch (e) {
        console.warn('getRoleCategories DB warning:', e.message);
      }
    }
    let rows = localDB.roleCategories || [];
    if (!includeArchived) rows = rows.filter((c) => !c.isArchived);
    return [...rows].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  },

  async createRoleCategory(payload = {}, actor = {}) {
    const name = String(payload.name || '').trim();
    if (!name) throw new Error('Category name is required.');
    const slug = normalizeSlug(payload.slug || name);
    if (!slug) throw new Error('Valid category slug is required.');
    const existing = (await this.getRoleCategories({ includeArchived: true })).find(
      (c) => String(c.slug).toLowerCase() === slug || String(c.name).toLowerCase() === name.toLowerCase()
    );
    if (existing) {
      throw new Error(`Role category "${name}" already exists.`);
    }

    const record = {
      name,
      slug,
      description: String(payload.description || '').trim(),
      modulePermissions: normalizePermissionMatrix(payload.modulePermissions || {}),
      isReusableTemplate: payload.isReusableTemplate !== undefined ? Boolean(payload.isReusableTemplate) : true,
      isArchived: false,
      createdBy: String(actor._id || ''),
      createdByName: actor.name || 'Head',
      updatedBy: String(actor._id || ''),
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    let created = null;
    if (getIsConnected()) {
      try {
        created = await RoleCategoryModel.create(record);
      } catch (e) {
        console.warn('createRoleCategory DB warning:', e.message);
      }
    }
    if (!created) {
      if (!Array.isArray(localDB.roleCategories)) localDB.roleCategories = [];
      created = { _id: 'rcat_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6), ...record, createdAt: record.createdAt.toISOString(), updatedAt: record.updatedAt.toISOString() };
      localDB.roleCategories.unshift(created);
      saveLocalDB(localDB);
    }

    await this.logAdminActivity({
      actionType: 'ROLE_CATEGORY_CREATED',
      module: 'settings',
      actorId: String(actor._id || ''),
      actorName: actor.name || 'Head',
      actorRole: actor.role || 'head',
      entityType: 'RoleCategory',
      entityId: String(created._id),
      entityRef: created.name,
      summary: `Created custom manager duty category "${created.name}"`,
      details: { updatedValues: { name: created.name, modulePermissions: created.modulePermissions } },
    });
    return created;
  },

  async _bumpManagersUsingCategory(category = {}) {
    const targets = [
      String(category._id || '').toLowerCase(),
      String(category.slug || '').toLowerCase(),
      String(category.name || '').toLowerCase(),
    ].filter(Boolean);
    if (!targets.length) return;

    if (getIsConnected()) {
      try {
        await UserModel.updateMany(
          { role: 'manager', roleCategories: { $in: [String(category._id || ''), String(category.slug || ''), String(category.name || '')] } },
          { $inc: { tokenVersion: 1 } }
        );
      } catch (e) {
        console.warn('_bumpManagersUsingCategory DB warning:', e.message);
      }
    }
    let changed = false;
    (localDB.users || []).forEach((u) => {
      if (String(u.role || '').toLowerCase() === 'manager' && Array.isArray(u.roleCategories)) {
        const hit = u.roleCategories.some((rc) => targets.includes(String(rc || '').toLowerCase()));
        if (hit) {
          u.tokenVersion = Number(u.tokenVersion || 0) + 1;
          changed = true;
        }
      }
    });
    if (changed) saveLocalDB(localDB);
  },

  async updateRoleCategory(id, updates = {}, actor = {}) {
    const all = await this.getRoleCategories({ includeArchived: true });
    const existing = all.find((c) => String(c._id) === String(id) || String(c.slug) === String(id));
    if (!existing) return null;
    const prevSnapshot = {
      name: existing.name,
      description: existing.description,
      isArchived: Boolean(existing.isArchived),
      modulePermissions: existing.modulePermissions,
    };

    const nextName = updates.name !== undefined ? String(updates.name).trim() : existing.name;
    if (!nextName) throw new Error('Category name cannot be empty.');
    const nextDesc = updates.description !== undefined ? String(updates.description).trim() : existing.description;
    const nextPerms = updates.modulePermissions !== undefined
      ? normalizePermissionMatrix(updates.modulePermissions)
      : existing.modulePermissions;
    const nextArchived = updates.isArchived !== undefined ? Boolean(updates.isArchived) : Boolean(existing.isArchived);
    const now = new Date();

    let updated = null;
    if (getIsConnected()) {
      try {
        updated = await RoleCategoryModel.findByIdAndUpdate(
          existing._id,
          {
            $set: {
              name: nextName,
              description: nextDesc,
              modulePermissions: nextPerms,
              isArchived: nextArchived,
              updatedBy: String(actor._id || ''),
              updatedAt: now,
            },
          },
          { new: true }
        );
      } catch (e) {
        console.warn('updateRoleCategory DB warning:', e.message);
      }
    }
    if (!updated) {
      const idx = (localDB.roleCategories || []).findIndex((c) => String(c._id) === String(existing._id));
      if (idx !== -1) {
        localDB.roleCategories[idx] = {
          ...localDB.roleCategories[idx],
          name: nextName,
          description: nextDesc,
          modulePermissions: nextPerms,
          isArchived: nextArchived,
          updatedBy: String(actor._id || ''),
          updatedAt: now.toISOString(),
        };
        saveLocalDB(localDB);
        updated = localDB.roleCategories[idx];
      }
    }

    await this._bumpManagersUsingCategory(updated || existing);
    await this.logAdminActivity({
      actionType: 'ROLE_CATEGORY_UPDATED',
      module: 'settings',
      actorId: String(actor._id || ''),
      actorName: actor.name || 'Head',
      actorRole: actor.role || 'head',
      entityType: 'RoleCategory',
      entityId: String(existing._id),
      entityRef: nextName,
      summary: `Updated duty category "${nextName}"`,
      details: { previousValues: prevSnapshot, updatedValues: { name: nextName, description: nextDesc, isArchived: nextArchived, modulePermissions: nextPerms } },
    });
    return updated;
  },

  async attachEffectivePermissions(user) {
    if (!user) return null;
    const obj = typeof user.toObject === 'function' ? user.toObject() : { ...user };
    delete obj.password;
    delete obj.invitationTokenHash;
    delete obj.mfaSecret;
    if (obj.resetRequest) {
      obj.resetRequest = {
        requested: Boolean(obj.resetRequest.requested),
        requestedAt: obj.resetRequest.requestedAt || null,
        reason: obj.resetRequest.reason || '',
        hasApprovedToken: Boolean(obj.resetRequest.approvedTokenHash && obj.resetRequest.approvedExpiresAt && new Date(obj.resetRequest.approvedExpiresAt) > new Date()),
        approvedExpiresAt: obj.resetRequest.approvedExpiresAt || null,
        approvedByName: obj.resetRequest.approvedByName || '',
      };
    }
    const categories = await this.getRoleCategories({ includeArchived: false });
    const effectivePermissions = computeEffectivePermissions(obj, categories);
    obj.effectivePermissions = effectivePermissions;
    obj.accountStatus = resolveUserStatus(obj);
    if (HEAD_ROLES.includes(String(obj.role || '').toLowerCase())) {
      obj.assignedModules = getEffectiveAssignedModules(effectivePermissions);
    } else if (String(obj.role || '').toLowerCase() === 'manager') {
      obj.assignedModules = getEffectiveAssignedModules(effectivePermissions);
    }
    return obj;
  },

  async getStaffAccounts() {
    const allUsers = await this.getUsers();
    const staff = allUsers.filter((u) => ADMIN_ROLES.includes(String(u.role || '').toLowerCase()));
    const categories = await this.getRoleCategories({ includeArchived: false });
    return staff.map((raw) => {
      const obj = typeof raw.toObject === 'function' ? raw.toObject() : { ...raw };
      delete obj.password;
      delete obj.invitationTokenHash;
      delete obj.mfaSecret;
      if (obj.resetRequest) {
        obj.resetRequest = {
          requested: Boolean(obj.resetRequest.requested),
          requestedAt: obj.resetRequest.requestedAt || null,
          reason: obj.resetRequest.reason || '',
          hasApprovedToken: Boolean(obj.resetRequest.approvedTokenHash && obj.resetRequest.approvedExpiresAt && new Date(obj.resetRequest.approvedExpiresAt) > new Date()),
          approvedExpiresAt: obj.resetRequest.approvedExpiresAt || null,
          approvedByName: obj.resetRequest.approvedByName || '',
        };
      }
      const effectivePermissions = computeEffectivePermissions(obj, categories);
      obj.effectivePermissions = effectivePermissions;
      obj.assignedModules = getEffectiveAssignedModules(effectivePermissions);
      obj.accountStatus = resolveUserStatus(obj);
      return obj;
    });
  },

  async countActiveHeads() {
    const allUsers = await this.getUsers();
    return allUsers.filter(
      (u) => HEAD_ROLES.includes(String(u.role || '').toLowerCase()) && resolveUserStatus(u) === 'active'
    ).length;
  },

  async createHeadAdministrator({ name, email, password = '', phone = '', employeeId = '', sendInvite = false }, actor = {}) {
    if (!name || !email) {
      throw new Error('Name and email are required to create a Head Administrator.');
    }
    const useInvite = Boolean(sendInvite || !password);
    if (!useInvite && String(password).length < 6) {
      throw new Error('Password must be at least 6 characters long.');
    }
    const cleanEmail = String(email).trim().toLowerCase();
    const cleanEmployeeId = String(employeeId || '').trim();
    const existing = await this.getUserByEmail(cleanEmail);
    if (existing) {
      const err = new Error(`An account with email "${cleanEmail}" already exists.`);
      err.statusCode = 409;
      throw err;
    }
    if (cleanEmployeeId) {
      const existingEmp = await this.getUserByEmployeeId(cleanEmployeeId);
      if (existingEmp) {
        const err = new Error(`An employee with Employee ID "${cleanEmployeeId}" already exists.`);
        err.statusCode = 409;
        throw err;
      }
    }

    const rawInviteToken = useInvite ? crypto.randomBytes(24).toString('hex') : '';
    const invitationExpiresAt = useInvite ? new Date(Date.now() + 48 * 60 * 60 * 1000) : null;
    const effectivePassword = useInvite ? crypto.randomBytes(24).toString('hex') : String(password);

    const created = await this.createUser({
      name: String(name).trim(),
      email: cleanEmail,
      password: effectivePassword,
      phone: String(phone || '').trim(),
      employeeId: String(employeeId || '').trim(),
      role: 'head',
      accountStatus: 'active',
      createdBy: String(actor._id || ''),
      createdByName: actor.name || 'System Setup',
      invitationTokenHash: rawInviteToken ? this._hashSecret(rawInviteToken) : '',
      invitationExpiresAt,
    });

    const enriched = await this.attachEffectivePermissions(created);
    await this.logAdminActivity({
      actionType: 'HEAD_CREATED',
      module: 'settings',
      actorId: String(actor._id || enriched._id || ''),
      actorName: actor.name || enriched.name || 'Head Setup',
      actorRole: actor.role || 'head',
      entityType: 'Staff',
      entityId: String(enriched._id),
      entityRef: cleanEmail,
      summary: `Created new Head Administrator "${enriched.name}" (${cleanEmail})${useInvite ? ' via expiring invite' : ''}`,
      details: { updatedValues: { role: 'head', email: cleanEmail, employeeId: enriched.employeeId, invited: useInvite } },
    });
    if (rawInviteToken) {
      return { ...enriched, invitationToken: rawInviteToken, invitationExpiresAt: invitationExpiresAt.toISOString() };
    }
    return enriched;
  },

  async createManagerAccount(payload = {}, actor = {}) {
    const name = String(payload.name || '').trim();
    const email = String(payload.email || '').trim().toLowerCase();
    const phone = String(payload.phone || payload.mobile || '').trim();
    const employeeId = String(payload.employeeId || '').trim();
    const useInvite = Boolean(payload.sendInvite || !payload.password);
    const password = useInvite ? crypto.randomBytes(24).toString('hex') : String(payload.password || '');
    if (!name || !email) {
      throw new Error('Employee Name and Email Address are required.');
    }
    if (!useInvite && password.length < 6) {
      throw new Error('Initial password must be at least 6 characters long.');
    }
    const existing = await this.getUserByEmail(email);
    if (existing) {
      const err = new Error(`An account with email "${email}" already exists.`);
      err.statusCode = 409;
      throw err;
    }
    if (employeeId) {
      const existingEmp = await this.getUserByEmployeeId(employeeId);
      if (existingEmp) {
        const err = new Error(`An employee with Employee ID "${employeeId}" already exists.`);
        err.statusCode = 409;
        throw err;
      }
    }

    let roleCategories = Array.isArray(payload.roleCategories) ? payload.roleCategories.filter(Boolean) : [];
    const matrix = normalizeSparseOverrides(payload.modulePermissions || {});

    // Optional reusable custom role template creation inline
    if (payload.saveAsTemplate && payload.templateName) {
      const tpl = await this.createRoleCategory(
        {
          name: String(payload.templateName).trim(),
          description: payload.templateDescription || `Template created with ${name}`,
          modulePermissions: normalizePermissionMatrix(payload.templatePermissions || payload.modulePermissions || {}),
          isReusableTemplate: true,
        },
        actor
      );
      if (tpl && tpl._id) {
        roleCategories = [...new Set([...roleCategories, String(tpl._id)])];
      }
    }

    const accountStatus = ['active', 'suspended'].includes(String(payload.accountStatus || '').toLowerCase())
      ? String(payload.accountStatus).toLowerCase()
      : 'active';

    const rawInviteToken = useInvite ? crypto.randomBytes(24).toString('hex') : '';
    const invitationExpiresAt = useInvite ? new Date(Date.now() + 48 * 60 * 60 * 1000) : null;

    const created = await this.createUser({
      name,
      email,
      phone,
      employeeId,
      password,
      role: 'manager',
      accountStatus,
      roleCategories,
      modulePermissions: payload.modulePermissions && Object.keys(payload.modulePermissions).length > 0 ? matrix : {},
      accessExpiresAt: payload.accessExpiresAt ? new Date(payload.accessExpiresAt) : null,
      createdBy: String(actor._id || ''),
      createdByName: actor.name || 'Head',
      invitationTokenHash: rawInviteToken ? this._hashSecret(rawInviteToken) : '',
      invitationExpiresAt,
    });

    const enriched = await this.attachEffectivePermissions(created);
    await sendStaffInvitationEmail(email, {
      name: enriched.name,
      employeeId: enriched.employeeId,
      roleLabel: roleCategories.length ? `Manager (${roleCategories.length} categories)` : 'Manager',
      expiresText: payload.accessExpiresAt ? `Access expires on ${new Date(payload.accessExpiresAt).toLocaleDateString('en-IN')}` : 'Ongoing access',
    }).catch(() => {});

    await this.logAdminActivity({
      actionType: 'MANAGER_CREATED',
      module: 'settings',
      actorId: String(actor._id || ''),
      actorName: actor.name || 'Head',
      actorRole: actor.role || 'head',
      entityType: 'Staff',
      entityId: String(enriched._id),
      entityRef: `${enriched.name} (${email})`,
      summary: `Created Manager account "${enriched.name}" [${enriched.employeeId || 'No ID'}]${useInvite ? ' (expiring invitation issued)' : ''}`,
      details: {
        updatedValues: {
          role: 'manager',
          accountStatus,
          roleCategories,
          assignedModules: enriched.assignedModules,
          accessExpiresAt: enriched.accessExpiresAt,
        },
      },
    });
    if (rawInviteToken) {
      return { ...enriched, invitationToken: rawInviteToken, invitationExpiresAt: invitationExpiresAt.toISOString() };
    }
    return enriched;
  },

  async updateManagerAccess(targetId, updates = {}, actor = {}) {
    const existing = await this.getUserById(targetId);
    if (!existing) return null;
    if (HEAD_ROLES.includes(String(existing.role || '').toLowerCase())) {
      throw new Error('Cannot assign restricted Manager matrix to a Head Administrator.');
    }
    if (String(existing.role || '').toLowerCase() !== 'manager') {
      throw new Error('Target account is not a Manager.');
    }

    const beforeCategories = await this.getRoleCategories({ includeArchived: false });
    const prevEffective = computeEffectivePermissions(existing, beforeCategories);
    const prevSnapshot = {
      roleCategories: existing.roleCategories || [],
      assignedModules: getEffectiveAssignedModules(prevEffective),
      accessExpiresAt: existing.accessExpiresAt || null,
      employeeId: existing.employeeId || '',
    };

    const nextFields = {};
    if (updates.name !== undefined && String(updates.name).trim()) nextFields.name = String(updates.name).trim();
    if (updates.phone !== undefined) nextFields.phone = String(updates.phone).trim();
    if (updates.employeeId !== undefined) {
      const nextEmployeeId = String(updates.employeeId).trim();
      if (nextEmployeeId) {
        const existingEmp = await this.getUserByEmployeeId(nextEmployeeId, targetId);
        if (existingEmp) {
          const err = new Error(`An employee with Employee ID "${nextEmployeeId}" already exists.`);
          err.statusCode = 409;
          throw err;
        }
      }
      nextFields.employeeId = nextEmployeeId;
    }
    if (updates.roleCategories !== undefined) nextFields.roleCategories = Array.isArray(updates.roleCategories) ? updates.roleCategories.filter(Boolean) : [];
    if (updates.modulePermissions !== undefined) nextFields.modulePermissions = normalizeSparseOverrides(updates.modulePermissions);
    if (updates.accessExpiresAt !== undefined) nextFields.accessExpiresAt = updates.accessExpiresAt ? new Date(updates.accessExpiresAt) : null;

    let updated = null;
    if (getIsConnected()) {
      try {
        updated = await UserModel.findByIdAndUpdate(
          targetId,
          { $set: nextFields, $inc: { tokenVersion: 1 } },
          { new: true }
        ).select('-password');
      } catch (e) {
        if (e && (e.code === 11000 || e.name === 'ValidationError' || e.statusCode)) {
          throw e;
        }
        console.warn('updateManagerAccess DB warning:', e.message);
      }
    }
    if (!updated) {
      const idx = (localDB.users || []).findIndex((u) => String(u._id) === String(targetId) || String(u.id) === String(targetId));
      if (idx !== -1) {
        localDB.users[idx] = {
          ...localDB.users[idx],
          ...nextFields,
          tokenVersion: Number(localDB.users[idx].tokenVersion || 0) + 1,
        };
        saveLocalDB(localDB);
        updated = localDB.users[idx];
      }
    }

    const enriched = await this.attachEffectivePermissions(updated);
    await this.logAdminActivity({
      actionType: 'ROLE_PERMISSION_CHANGED',
      module: 'settings',
      actorId: String(actor._id || ''),
      actorName: actor.name || 'Head',
      actorRole: actor.role || 'head',
      entityType: 'Staff',
      entityId: String(enriched._id),
      entityRef: `${enriched.name} (${enriched.email})`,
      summary: `Updated roles/permissions for "${enriched.name}" (active sessions invalidated)`,
      details: {
        previousValues: prevSnapshot,
        updatedValues: {
          roleCategories: enriched.roleCategories,
          assignedModules: enriched.assignedModules,
          accessExpiresAt: enriched.accessExpiresAt,
          employeeId: enriched.employeeId,
        },
      },
    });
    return enriched;
  },

  async updateStaffLifecycleStatus(targetId, status, reason = '', actor = {}) {
    const cleanStatus = String(status || '').toLowerCase();
    if (!LIFECYCLE_STATUSES.includes(cleanStatus)) {
      throw new Error(`Invalid status "${status}". Allowed: ${LIFECYCLE_STATUSES.join(', ')}`);
    }
    const existing = await this.getUserById(targetId);
    if (!existing) return null;
    if (!ADMIN_ROLES.includes(String(existing.role || '').toLowerCase())) {
      throw new Error('Target account is not an administrative staff member.');
    }

    const isTargetHead = HEAD_ROLES.includes(String(existing.role || '').toLowerCase());
    if (isTargetHead && cleanStatus !== 'active') {
      const activeHeadCount = await this.countActiveHeads();
      if (activeHeadCount <= 1 && resolveUserStatus(existing) === 'active') {
        throw new Error('Cannot suspend, block, or deactivate the last active Head Administrator.');
      }
    }

    const prevStatus = resolveUserStatus(existing);
    const nextBlocked = cleanStatus === 'blocked';
    let updated = null;
    if (getIsConnected()) {
      try {
        updated = await UserModel.findByIdAndUpdate(
          targetId,
          {
            $set: { accountStatus: cleanStatus, isBlocked: nextBlocked },
            $inc: { tokenVersion: 1 },
          },
          { new: true }
        ).select('-password');
      } catch (e) {
        console.warn('updateStaffLifecycleStatus DB warning:', e.message);
      }
    }
    if (!updated) {
      const idx = (localDB.users || []).findIndex((u) => String(u._id) === String(targetId) || String(u.id) === String(targetId));
      if (idx !== -1) {
        localDB.users[idx].accountStatus = cleanStatus;
        localDB.users[idx].isBlocked = nextBlocked;
        localDB.users[idx].tokenVersion = Number(localDB.users[idx].tokenVersion || 0) + 1;
        saveLocalDB(localDB);
        updated = localDB.users[idx];
      }
    }

    const enriched = await this.attachEffectivePermissions(updated);
    await this.logAdminActivity({
      actionType: 'STAFF_STATUS_CHANGED',
      module: 'settings',
      reason: String(reason || '').trim(),
      actorId: String(actor._id || ''),
      actorName: actor.name || 'Head',
      actorRole: actor.role || 'head',
      entityType: 'Staff',
      entityId: String(enriched._id),
      entityRef: `${enriched.name} (${enriched.email})`,
      summary: `Changed ${enriched.role} status from ${prevStatus} to ${cleanStatus}${reason ? ` — ${reason}` : ''}`,
      details: { previousValues: { accountStatus: prevStatus }, updatedValues: { accountStatus: cleanStatus, reason } },
    });
    return enriched;
  },

  async deleteStaffAccount(targetId, reason = '', actor = {}) {
    const existing = await this.getUserById(targetId);
    if (!existing) return { success: false, message: 'Staff account not found.' };
    if (String(existing._id) === String(actor._id)) {
      return { success: false, message: 'You cannot delete your own active account.' };
    }
    if (!ADMIN_ROLES.includes(String(existing.role || '').toLowerCase())) {
      return { success: false, message: 'Target account is not an administrative staff member.' };
    }
    const isTargetHead = HEAD_ROLES.includes(String(existing.role || '').toLowerCase());
    if (isTargetHead) {
      const activeHeadCount = await this.countActiveHeads();
      if (activeHeadCount <= 1 && resolveUserStatus(existing) === 'active') {
        return { success: false, message: 'Cannot delete the last active Head Administrator.' };
      }
    }

    if (getIsConnected()) {
      try {
        await UserModel.findByIdAndDelete(targetId);
      } catch (e) {
        console.warn('deleteStaffAccount DB warning:', e.message);
      }
    }
    const idx = (localDB.users || []).findIndex((u) => String(u._id) === String(targetId) || String(u.id) === String(targetId));
    if (idx !== -1) {
      localDB.users.splice(idx, 1);
      saveLocalDB(localDB);
    }

    await this.logAdminActivity({
      actionType: 'STAFF_DELETED',
      module: 'settings',
      reason: String(reason || '').trim(),
      actorId: String(actor._id || ''),
      actorName: actor.name || 'Head',
      actorRole: actor.role || 'head',
      entityType: 'Staff',
      entityId: String(targetId),
      entityRef: `${existing.name} (${existing.email})`,
      summary: `Deleted staff account "${existing.name}" (${existing.role}) while preserving audit & financial records`,
      details: { previousValues: { name: existing.name, email: existing.email, role: existing.role, employeeId: existing.employeeId || '' } },
    });
    return { success: true };
  },

  async requestManagerPasswordReset(managerId, reason = '') {
    const existing = await this.getUserById(managerId);
    if (!existing || String(existing.role || '').toLowerCase() !== 'manager') {
      throw new Error('Only Manager accounts require Head-approved password reset requests.');
    }
    const now = new Date();
    const resetReq = {
      requested: true,
      requestedAt: now,
      reason: String(reason || 'Manager password reset request').trim(),
      approvedTokenHash: '',
      approvedExpiresAt: null,
      approvedBy: '',
      approvedByName: '',
    };
    if (getIsConnected()) {
      await UserModel.findByIdAndUpdate(managerId, { $set: { resetRequest: resetReq } }).catch(() => {});
    }
    const idx = (localDB.users || []).findIndex((u) => String(u._id) === String(managerId));
    if (idx !== -1) {
      localDB.users[idx].resetRequest = { ...resetReq, requestedAt: now.toISOString() };
      saveLocalDB(localDB);
    }
    await this.logAdminActivity({
      actionType: 'PASSWORD_RESET_REQUESTED',
      module: 'settings',
      actorId: String(existing._id),
      actorName: existing.name,
      actorRole: 'manager',
      entityType: 'Staff',
      entityId: String(existing._id),
      entityRef: existing.email,
      summary: `Manager "${existing.name}" requested Head-approved password reset`,
      details: { reason: resetReq.reason },
    });
    return { success: true, requestedAt: now.toISOString() };
  },

  async approveManagerPasswordReset(managerId, { expiresMinutes = 30 } = {}, actor = {}) {
    const existing = await this.getUserById(managerId);
    if (!existing || String(existing.role || '').toLowerCase() !== 'manager') {
      throw new Error('Target account must be a Manager.');
    }
    const rawToken = crypto.randomBytes(24).toString('hex');
    const tokenHash = this._hashSecret(rawToken);
    const expiresAt = new Date(Date.now() + Math.max(5, Math.min(120, Number(expiresMinutes) || 30)) * 60 * 1000);

    const nextReq = {
      requested: false,
      requestedAt: existing.resetRequest?.requestedAt || new Date(),
      reason: existing.resetRequest?.reason || 'Head-authorized password reset',
      approvedTokenHash: tokenHash,
      approvedExpiresAt: expiresAt,
      approvedBy: String(actor._id || ''),
      approvedByName: actor.name || 'Head',
    };

    if (getIsConnected()) {
      await UserModel.findByIdAndUpdate(managerId, { $set: { resetRequest: nextReq } }).catch(() => {});
    }
    const idx = (localDB.users || []).findIndex((u) => String(u._id) === String(managerId));
    if (idx !== -1) {
      localDB.users[idx].resetRequest = { ...nextReq, approvedExpiresAt: expiresAt.toISOString() };
      saveLocalDB(localDB);
    }

    await this.logAdminActivity({
      actionType: 'PASSWORD_RESET_APPROVED',
      module: 'settings',
      actorId: String(actor._id || ''),
      actorName: actor.name || 'Head',
      actorRole: actor.role || 'head',
      entityType: 'Staff',
      entityId: String(existing._id),
      entityRef: `${existing.name} (${existing.email})`,
      summary: `Head "${actor.name}" authorized expiring single-use password reset link for "${existing.name}"`,
      details: { expiresAt: expiresAt.toISOString() },
    });

    return {
      success: true,
      resetToken: rawToken,
      expiresAt: expiresAt.toISOString(),
      email: existing.email,
      name: existing.name,
    };
  },

  async completeManagerPasswordReset({ token, email, newPassword }) {
    if (!token || !email || !newPassword) {
      return { success: false, message: 'Email, approval token, and new password are required.' };
    }
    if (String(newPassword).length < 6) {
      return { success: false, message: 'New password must be at least 6 characters long.' };
    }
    const user = await this.getUserByEmail(email);
    if (!user || String(user.role || '').toLowerCase() !== 'manager') {
      return { success: false, message: 'No matching Manager account found.' };
    }
    const reqInfo = user.resetRequest || {};
    const expectedHash = this._hashSecret(token);
    if (!reqInfo.approvedTokenHash || reqInfo.approvedTokenHash !== expectedHash) {
      return { success: false, message: 'Invalid or already used password reset approval token.' };
    }
    if (!reqInfo.approvedExpiresAt || new Date() > new Date(reqInfo.approvedExpiresAt)) {
      return { success: false, message: 'Password reset approval token has expired. Please ask Head to approve again.' };
    }

    const clearedReq = {
      requested: false,
      requestedAt: null,
      reason: '',
      approvedTokenHash: '',
      approvedExpiresAt: null,
      approvedBy: '',
      approvedByName: '',
    };

    if (getIsConnected()) {
      try {
        const doc = await UserModel.findById(user._id);
        if (doc) {
          doc.password = String(newPassword);
          doc.resetRequest = clearedReq;
          doc.tokenVersion = Number(doc.tokenVersion || 0) + 1;
          await doc.save();
        }
      } catch (e) {
        console.warn('completeManagerPasswordReset DB warning:', e.message);
      }
    }
    const idx = (localDB.users || []).findIndex((u) => String(u._id) === String(user._id));
    if (idx !== -1) {
      localDB.users[idx].password = await bcrypt.hash(String(newPassword), 10);
      localDB.users[idx].resetRequest = clearedReq;
      localDB.users[idx].tokenVersion = Number(localDB.users[idx].tokenVersion || 0) + 1;
      saveLocalDB(localDB);
    }

    await this.logAdminActivity({
      actionType: 'MANAGER_PASSWORD_RESET_COMPLETED',
      module: 'settings',
      actorId: String(user._id),
      actorName: user.name,
      actorRole: 'manager',
      entityType: 'Staff',
      entityId: String(user._id),
      entityRef: user.email,
      summary: `Manager "${user.name}" completed Head-approved password reset; old sessions invalidated`,
    });

    return { success: true, message: 'Password updated successfully! Previous sessions have been signed out.' };
  },

  async createHeadNotification(payload = {}) {
    const rec = {
      notificationId: `NTF-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`,
      category: payload.category || 'governance',
      severity: ['info', 'warning', 'critical'].includes(payload.severity) ? payload.severity : 'warning',
      title: String(payload.title || 'Governance Alert'),
      message: String(payload.message || ''),
      actorId: String(payload.actorId || ''),
      actorName: String(payload.actorName || 'System'),
      actorRole: String(payload.actorRole || ''),
      entityType: String(payload.entityType || ''),
      entityId: String(payload.entityId || ''),
      entityRef: String(payload.entityRef || ''),
      details: this._sanitizeAuditData(payload.details || {}),
      readBy: [],
      createdAt: new Date(),
    };
    let saved = null;
    if (getIsConnected()) {
      try {
        saved = await HeadNotificationModel.create(rec);
      } catch (e) {
        console.warn('createHeadNotification DB warning:', e.message);
      }
    }
    if (!saved) {
      if (!Array.isArray(localDB.headNotifications)) localDB.headNotifications = [];
      saved = { _id: 'ntf_' + Date.now() + '_' + Math.random().toString(36).substring(2, 5), ...rec, createdAt: rec.createdAt.toISOString() };
      localDB.headNotifications.unshift(saved);
      localDB.headNotifications = localDB.headNotifications.slice(0, 300);
      saveLocalDB(localDB);
    }
    return saved;
  },

  async _maybeNotifyHeadsFromLog(record = {}) {
    const settings = await this.getSecuritySettings().catch(() => ({ headAlertPrefs: this._defaultHeadAlertPrefs() }));
    const prefs = settings.headAlertPrefs || this._defaultHeadAlertPrefs();
    if (!prefs.inAppEnabled && !prefs.emailEnabled) return;

    const action = String(record.actionType || '').toUpperCase();
    const outcome = String(record.outcome || 'Success');
    const mod = String(record.module || '').toLowerCase();

    let category = null;
    let severity = 'info';
    let shouldAlert = false;

    if (outcome === 'Denied' || action.includes('FAILED') || action.includes('UNAUTHORIZED')) {
      shouldAlert = prefs.alertOnFailedAuth !== false;
      category = 'security';
      severity = 'critical';
    } else if (
      action.includes('HEAD_') ||
      action.includes('ROLE_') ||
      action.includes('PERMISSION') ||
      action.includes('PASSWORD_RESET') ||
      action.includes('SECURITY_SETTINGS')
    ) {
      shouldAlert = prefs.alertOnRoleChange !== false;
      category = 'governance';
      severity = 'warning';
    } else if (action.includes('BLOCK') || action.includes('DELETE') || action.includes('STATUS_CHANGED')) {
      shouldAlert = prefs.alertOnBlockOrDelete !== false;
      category = 'governance';
      severity = 'warning';
    } else if (action.includes('REFUND')) {
      shouldAlert = prefs.alertOnRefunds !== false;
      category = 'refund';
      severity = 'warning';
    } else if (action.includes('EXPORT')) {
      shouldAlert = prefs.alertOnExports !== false;
      category = 'export';
      severity = 'info';
    } else if (
      (mod === 'products' || mod === 'sales' || action.includes('PRICE') || action.includes('GST') || action.includes('TAX')) &&
      (action.includes('UPDATE') || action.includes('PRICE') || action.includes('TAX') || action.includes('GST'))
    ) {
      shouldAlert = prefs.alertOnPriceOrTax !== false;
      category = 'pricing';
      severity = 'info';
    }

    if (!shouldAlert) return;

    const title = `${action.replace(/_/g, ' ')} (${outcome})`;
    if (prefs.inAppEnabled) {
      await this.createHeadNotification({
        category: category || 'governance',
        severity,
        title,
        message: record.summary,
        actorId: record.actorId,
        actorName: record.actorName,
        actorRole: record.actorRole,
        entityType: record.entityType,
        entityId: record.entityId,
        entityRef: record.entityRef,
        details: record.details,
      });
    }

    if (prefs.emailEnabled && (severity === 'critical' || severity === 'warning')) {
      const users = await this.getUsers();
      const headEmails = users
        .filter((u) => HEAD_ROLES.includes(String(u.role || '').toLowerCase()) && resolveUserStatus(u) === 'active' && u.email)
        .map((u) => u.email);
      if (headEmails.length > 0) {
        await sendHeadNotificationEmail(headEmails, {
          subject: title,
          summary: record.summary,
          actorName: record.actorName,
          actorRole: record.actorRole,
          entityRef: record.entityRef,
          details: record.details,
        }).catch(() => {});
      }
    }
  },

  async getHeadNotifications({ actorId = '', limit = 80 } = {}) {
    const safeLimit = Math.min(200, Math.max(1, Number(limit) || 80));
    let rows = [];
    if (getIsConnected()) {
      try {
        rows = await HeadNotificationModel.find().sort({ createdAt: -1 }).limit(safeLimit);
      } catch (e) {
        console.warn('getHeadNotifications DB warning:', e.message);
      }
    }
    if (!rows.length) {
      rows = (localDB.headNotifications || []).slice(0, safeLimit);
    }
    const cleanActor = String(actorId || '');
    return rows.map((r) => {
      const obj = typeof r.toObject === 'function' ? r.toObject() : { ...r };
      const readBy = Array.isArray(obj.readBy) ? obj.readBy : [];
      obj.isRead = cleanActor ? readBy.includes(cleanActor) : false;
      return obj;
    });
  },

  async markHeadNotificationRead(notificationId, actorId) {
    const cleanActor = String(actorId || '');
    if (!cleanActor) return { success: false };
    if (getIsConnected()) {
      try {
        await HeadNotificationModel.findByIdAndUpdate(notificationId, { $addToSet: { readBy: cleanActor } });
      } catch (e) {}
    }
    const idx = (localDB.headNotifications || []).findIndex(
      (n) => String(n._id) === String(notificationId) || String(n.notificationId) === String(notificationId)
    );
    if (idx !== -1) {
      if (!Array.isArray(localDB.headNotifications[idx].readBy)) localDB.headNotifications[idx].readBy = [];
      if (!localDB.headNotifications[idx].readBy.includes(cleanActor)) {
        localDB.headNotifications[idx].readBy.push(cleanActor);
        saveLocalDB(localDB);
      }
    }
    return { success: true };
  },

  async markAllHeadNotificationsRead(actorId) {
    const cleanActor = String(actorId || '');
    if (!cleanActor) return { success: false };
    if (getIsConnected()) {
      try {
        await HeadNotificationModel.updateMany({}, { $addToSet: { readBy: cleanActor } });
      } catch (e) {}
    }
    let changed = false;
    (localDB.headNotifications || []).forEach((n) => {
      if (!Array.isArray(n.readBy)) n.readBy = [];
      if (!n.readBy.includes(cleanActor)) {
        n.readBy.push(cleanActor);
        changed = true;
      }
    });
    if (changed) saveLocalDB(localDB);
    return { success: true };
  },

  async deleteHeadNotification(notificationId) {
    if (!notificationId) return { success: false, message: 'Notification ID is required.' };
    if (getIsConnected()) {
      try {
        await HeadNotificationModel.findOneAndDelete({
          $or: [
            ...(mongoose.Types.ObjectId.isValid(notificationId) ? [{ _id: notificationId }] : []),
            { notificationId: String(notificationId) }
          ]
        });
      } catch (e) {}
    }
    if (Array.isArray(localDB.headNotifications)) {
      localDB.headNotifications = localDB.headNotifications.filter(
        (n) => String(n._id) !== String(notificationId) && String(n.notificationId) !== String(notificationId)
      );
      saveLocalDB(localDB);
    }
    return { success: true, message: 'Alert deleted.' };
  },

  async deleteAllHeadNotifications() {
    if (getIsConnected()) {
      try {
        await HeadNotificationModel.deleteMany({});
      } catch (e) {}
    }
    localDB.headNotifications = [];
    saveLocalDB(localDB);
    return { success: true, message: 'All alerts deleted.' };
  },

  async acceptStaffInvitation({ email, token, newPassword }) {
    if (!email || !token || !newPassword) {
      return { success: false, message: 'Email, invitation token, and private password are required.' };
    }
    if (String(newPassword).length < 6) {
      return { success: false, message: 'Password must be at least 6 characters long.' };
    }
    const user = await this.getUserByEmail(email);
    if (!user || !ADMIN_ROLES.includes(String(user.role || '').toLowerCase())) {
      return { success: false, message: 'Staff invitation not found.' };
    }
    const expectedHash = this._hashSecret(token);
    if (!user.invitationTokenHash || user.invitationTokenHash !== expectedHash) {
      return { success: false, message: 'Invalid or already used invitation token.' };
    }
    if (!user.invitationExpiresAt || new Date() > new Date(user.invitationExpiresAt)) {
      return { success: false, message: 'Invitation link/token has expired. Ask a Head Administrator to re-issue.' };
    }

    if (getIsConnected()) {
      try {
        const doc = await UserModel.findById(user._id);
        if (doc) {
          doc.password = String(newPassword);
          doc.invitationTokenHash = '';
          doc.invitationExpiresAt = null;
          doc.tokenVersion = Number(doc.tokenVersion || 0) + 1;
          await doc.save();
        }
      } catch (e) {
        console.warn('acceptStaffInvitation DB warning:', e.message);
      }
    }
    const idx = (localDB.users || []).findIndex((u) => String(u._id) === String(user._id));
    if (idx !== -1) {
      localDB.users[idx].password = await bcrypt.hash(String(newPassword), 10);
      localDB.users[idx].invitationTokenHash = '';
      localDB.users[idx].invitationExpiresAt = null;
      localDB.users[idx].tokenVersion = Number(localDB.users[idx].tokenVersion || 0) + 1;
      saveLocalDB(localDB);
    }

    await this.logAdminActivity({
      actionType: 'STAFF_INVITATION_ACCEPTED',
      module: 'settings',
      actorId: String(user._id),
      actorName: user.name,
      actorRole: user.role,
      entityType: 'Staff',
      entityId: String(user._id),
      entityRef: user.email,
      summary: `${user.role} "${user.name}" accepted invitation & set private password`,
    });
    return { success: true, message: 'Invitation activated! You may now sign in with your private password.' };
  },

  async setupMfa(userId) {
    const user = await this.getUserById(userId);
    if (!user || !ADMIN_ROLES.includes(String(user.role || '').toLowerCase())) {
      throw new Error('Staff account not found.');
    }
    const secret = generateBase32Secret(20);
    if (getIsConnected()) {
      await UserModel.findByIdAndUpdate(userId, { $set: { mfaSecret: secret, mfaEnabled: false } }).catch(() => {});
    }
    const idx = (localDB.users || []).findIndex((u) => String(u._id) === String(userId));
    if (idx !== -1) {
      localDB.users[idx].mfaSecret = secret;
      localDB.users[idx].mfaEnabled = false;
      saveLocalDB(localDB);
    }
    return {
      success: true,
      secret,
      otpauthUri: buildOtpAuthUri({ secret, email: user.email, issuer: 'Agrivedam Admin' }),
    };
  },

  async enableMfa(userId, totpCode) {
    const user = await this.getUserByEmail((await this.getUserById(userId))?.email || '');
    if (!user || !user.mfaSecret) {
      return { success: false, message: 'Initialize MFA setup first.' };
    }
    if (!verifyTotp(user.mfaSecret, totpCode)) {
      return { success: false, message: 'Invalid 6-digit authenticator verification code.' };
    }
    if (getIsConnected()) {
      await UserModel.findByIdAndUpdate(user._id, { $set: { mfaEnabled: true } }).catch(() => {});
    }
    const idx = (localDB.users || []).findIndex((u) => String(u._id) === String(user._id));
    if (idx !== -1) {
      localDB.users[idx].mfaEnabled = true;
      saveLocalDB(localDB);
    }
    await this.logAdminActivity({
      actionType: 'MFA_ENABLED',
      module: 'settings',
      actorId: String(user._id),
      actorName: user.name,
      actorRole: user.role,
      entityType: 'Auth',
      entityRef: user.email,
      summary: `${user.role} "${user.name}" enabled individual TOTP MFA`,
    });
    return { success: true, message: 'Two-factor MFA authentication is now active on your account.' };
  },

  async disableMfa(userId) {
    const user = await this.getUserById(userId);
    if (!user) return { success: false, message: 'User not found.' };
    if (getIsConnected()) {
      await UserModel.findByIdAndUpdate(userId, { $set: { mfaEnabled: false, mfaSecret: '' }, $inc: { tokenVersion: 1 } }).catch(() => {});
    }
    const idx = (localDB.users || []).findIndex((u) => String(u._id) === String(userId));
    if (idx !== -1) {
      localDB.users[idx].mfaEnabled = false;
      localDB.users[idx].mfaSecret = '';
      localDB.users[idx].tokenVersion = Number(localDB.users[idx].tokenVersion || 0) + 1;
      saveLocalDB(localDB);
    }
    await this.logAdminActivity({
      actionType: 'MFA_DISABLED',
      module: 'settings',
      actorId: String(user._id),
      actorName: user.name,
      actorRole: user.role,
      entityType: 'Auth',
      entityRef: user.email,
      summary: `${user.role} "${user.name}" disabled TOTP MFA`,
    });
    return { success: true, message: 'MFA disabled. Active sessions rotated.' };
  },

  // ==========================================
  // DISCOUNTS & VEDIC COMBO OFFERS
  // ==========================================
  async enrichComboOffers(offers = []) {
    const allProducts = await this.getProducts({ includeDrafts: true });
    const prodById = new Map();
    for (const p of allProducts) {
      prodById.set(String(p._id || p.id), p);
    }

    const toPaise = (v) => Math.max(0, Math.round((Number(v || 0) + Number.EPSILON) * 100));
    const fromPaise = (p) => Math.round(p) / 100;

    return (offers || []).map((offer) => {
      const obj = typeof offer.toObject === 'function' ? offer.toObject() : { ...offer };
      const pids = Array.isArray(obj.productIds) ? obj.productIds.map(String) : [];
      const products = pids
        .map((pid) => prodById.get(pid))
        .filter(Boolean)
        .map((p) => {
          const baseOrig = Number(p.originalPrice || 0);
          const baseCur = Number(p.price || 0);
          const curPrice = p.discountPercent > 0 && baseOrig > 0
            ? fromPaise(toPaise(baseOrig) - Math.round((toPaise(baseOrig) * Number(p.discountPercent)) / 100))
            : baseCur;
          return {
            _id: String(p._id || p.id),
            name: p.name,
            slug: p.slug,
            category: p.category,
            price: curPrice,
            originalPrice: baseOrig || baseCur,
            unit: p.unit || p.weight || 'Standard Pack',
            image: p.primaryImage?.url || (Array.isArray(p.images) && p.images[0]) || p.image || '/logo.png',
            stock: Number(p.stock || 0),
            inStock: p.inStock !== false,
          };
        });

      const regularTotalPaise = products.reduce((acc, p) => acc + toPaise(p.price), 0);
      const valNum = Number(obj.discountValue || 0);
      let offerPricePaise = regularTotalPaise;
      let savingsPaise = 0;

      if (obj.discountType === 'fixed_price' || obj.offerType === 'combo_bundle') {
        if (obj.discountType === 'fixed_price') {
          offerPricePaise = Math.min(regularTotalPaise, toPaise(valNum));
          savingsPaise = Math.max(0, regularTotalPaise - offerPricePaise);
        } else if (obj.discountType === 'percent') {
          savingsPaise = Math.round((regularTotalPaise * Math.min(95, Math.max(0, valNum))) / 100);
          offerPricePaise = Math.max(0, regularTotalPaise - savingsPaise);
        } else {
          savingsPaise = Math.min(regularTotalPaise, toPaise(valNum));
          offerPricePaise = Math.max(0, regularTotalPaise - savingsPaise);
        }
      } else if (obj.discountType === 'percent') {
        savingsPaise = Math.round((regularTotalPaise * Math.min(95, Math.max(0, valNum))) / 100);
        offerPricePaise = Math.max(0, regularTotalPaise - savingsPaise);
      } else {
        savingsPaise = Math.min(regularTotalPaise, toPaise(valNum));
        offerPricePaise = Math.max(0, regularTotalPaise - savingsPaise);
      }

      const savingsPct = regularTotalPaise > 0 ? Math.round((savingsPaise / regularTotalPaise) * 100) : 0;
      const isExpired = obj.validUntil ? new Date(obj.validUntil).getTime() < Date.now() : false;

      return {
        ...obj,
        products,
        regularTotal: fromPaise(regularTotalPaise),
        offerPrice: fromPaise(offerPricePaise),
        savings: fromPaise(savingsPaise),
        savingsPct,
        isExpired,
      };
    });
  },

  async getComboOffers({ includeInactive = true } = {}) {
    let list = [];
    if (getIsConnected()) {
      try {
        list = await ComboOfferModel.find().sort({ order: 1, createdAt: -1 }).lean();
      } catch (e) {
        console.warn('getComboOffers DB warning:', e.message);
      }
    }
    if (!getIsConnected()) {
      list = [...(localDB.comboOffers || [])].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    }
    const enriched = await this.enrichComboOffers(list);
    if (!includeInactive) {
      return enriched.filter((o) => o.isActive !== false && !o.isExpired && o.products.length > 0);
    }
    return enriched;
  },

  async createComboOffer(payload = {}, actor = null) {
    const title = String(payload.title || '').trim();
    const productIds = Array.isArray(payload.productIds) ? Array.from(new Set(payload.productIds.map(String).filter(Boolean))) : [];
    const offerType = ['combo_bundle', 'multi_buy_discount', 'special_discount'].includes(payload.offerType)
      ? payload.offerType
      : 'combo_bundle';
    const discountType = ['fixed_price', 'percent', 'flat'].includes(payload.discountType)
      ? payload.discountType
      : 'fixed_price';
    const discountValue = Number(payload.discountValue);

    if (!title) {
      const err = new Error('Combo / Offer title is required.');
      err.statusCode = 400;
      throw err;
    }
    if (productIds.length === 0) {
      const err = new Error('Please select at least 1 product for this offer.');
      err.statusCode = 400;
      throw err;
    }
    if (offerType !== 'special_discount' && productIds.length < 2 && Number(payload.minProducts || 2) < 1) {
      const err = new Error('Combo and Multi-Buy offers should select at least 2 products.');
      err.statusCode = 400;
      throw err;
    }
    if (!Number.isFinite(discountValue) || discountValue <= 0) {
      const err = new Error('Please provide a valid positive price / discount value.');
      err.statusCode = 400;
      throw err;
    }

    const docData = {
      title,
      subtitle: String(payload.subtitle || '').trim(),
      badge: String(payload.badge || 'COMBO SAVER').trim() || 'COMBO SAVER',
      offerType,
      productIds,
      discountType,
      discountValue,
      minProducts: Math.max(1, Number(payload.minProducts) || (offerType === 'special_discount' ? 1 : productIds.length)),
      isActive: payload.isActive !== false,
      showOnHome: payload.showOnHome !== false,
      validUntil: payload.validUntil ? new Date(payload.validUntil) : null,
      order: Number(payload.order || 0),
      createdBy: {
        id: String(actor?._id || actor?.id || ''),
        name: actor?.name || 'Admin',
        role: actor?.role || 'admin',
      },
    };

    let created = null;
    if (getIsConnected()) {
      created = await ComboOfferModel.create(docData);
    } else {
      if (!Array.isArray(localDB.comboOffers)) localDB.comboOffers = [];
      created = {
        _id: 'combo_' + Date.now(),
        ...docData,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      localDB.comboOffers.unshift(created);
      saveLocalDB(localDB);
    }

    if (actor) {
      await this.logAdminActivity({
        actionType: 'COMBO_OFFER_CREATED',
        module: 'content',
        actorId: String(actor._id || actor.id || ''),
        actorName: actor.name || 'Admin',
        actorRole: actor.role || 'admin',
        entityType: 'ComboOffer',
        entityId: String(created._id),
        entityRef: title,
        summary: `Created Discounts & Vedic Combo Offer "${title}"`,
      });
    }
    const [enriched] = await this.enrichComboOffers([created]);
    return enriched;
  },

  async updateComboOffer(id, payload = {}, actor = null) {
    const patch = {};
    if (payload.title !== undefined) patch.title = String(payload.title).trim();
    if (payload.subtitle !== undefined) patch.subtitle = String(payload.subtitle).trim();
    if (payload.badge !== undefined) patch.badge = String(payload.badge).trim() || 'COMBO SAVER';
    if (['combo_bundle', 'multi_buy_discount', 'special_discount'].includes(payload.offerType)) {
      patch.offerType = payload.offerType;
    }
    if (Array.isArray(payload.productIds)) {
      patch.productIds = Array.from(new Set(payload.productIds.map(String).filter(Boolean)));
    }
    if (['fixed_price', 'percent', 'flat'].includes(payload.discountType)) {
      patch.discountType = payload.discountType;
    }
    if (payload.discountValue !== undefined && Number.isFinite(Number(payload.discountValue))) {
      patch.discountValue = Number(payload.discountValue);
    }
    if (payload.minProducts !== undefined) patch.minProducts = Math.max(1, Number(payload.minProducts) || 1);
    if (payload.isActive !== undefined) patch.isActive = Boolean(payload.isActive);
    if (payload.showOnHome !== undefined) patch.showOnHome = Boolean(payload.showOnHome);
    if (payload.validUntil !== undefined) patch.validUntil = payload.validUntil ? new Date(payload.validUntil) : null;
    if (payload.order !== undefined) patch.order = Number(payload.order) || 0;

    let updated = null;
    if (getIsConnected()) {
      updated = await ComboOfferModel.findByIdAndUpdate(id, { $set: patch }, { new: true }).lean();
    } else {
      const idx = (localDB.comboOffers || []).findIndex((o) => String(o._id) === String(id));
      if (idx !== -1) {
        localDB.comboOffers[idx] = { ...localDB.comboOffers[idx], ...patch, updatedAt: new Date().toISOString() };
        saveLocalDB(localDB);
        updated = localDB.comboOffers[idx];
      }
    }
    if (!updated) return null;

    if (actor) {
      await this.logAdminActivity({
        actionType: 'COMBO_OFFER_UPDATED',
        module: 'content',
        actorId: String(actor._id || actor.id || ''),
        actorName: actor.name || 'Admin',
        actorRole: actor.role || 'admin',
        entityType: 'ComboOffer',
        entityId: String(updated._id),
        entityRef: updated.title,
        summary: `Updated Combo Offer "${updated.title}"`,
      });
    }
    const [enriched] = await this.enrichComboOffers([updated]);
    return enriched;
  },

  async deleteComboOffer(id, actor = null) {
    let deleted = null;
    if (getIsConnected()) {
      deleted = await ComboOfferModel.findByIdAndDelete(id).lean();
    } else {
      const idx = (localDB.comboOffers || []).findIndex((o) => String(o._id) === String(id));
      if (idx !== -1) {
        deleted = localDB.comboOffers[idx];
        localDB.comboOffers.splice(idx, 1);
        saveLocalDB(localDB);
      }
    }
    if (!deleted) return false;

    if (actor) {
      await this.logAdminActivity({
        actionType: 'COMBO_OFFER_DELETED',
        module: 'content',
        actorId: String(actor._id || actor.id || ''),
        actorName: actor.name || 'Admin',
        actorRole: actor.role || 'admin',
        entityType: 'ComboOffer',
        entityId: String(id),
        entityRef: deleted.title,
        summary: `Deleted Combo Offer "${deleted.title}"`,
      });
    }
    return true;
  },

  async evaluateCartComboOffers(cartItems = []) {
    const activeOffers = await this.getComboOffers({ includeInactive: false });
    const toPaise = (v) => Math.max(0, Math.round((Number(v || 0) + Number.EPSILON) * 100));
    const fromPaise = (p) => Math.round(p) / 100;

    if (!Array.isArray(cartItems) || cartItems.length === 0 || activeOffers.length === 0) {
      return { totalComboDiscount: 0, appliedCombos: [] };
    }

    // Aggregate cart quantities & average unit paise by productId
    const cartByPid = new Map();
    for (const item of cartItems) {
      const pid = String(item._id || item.productId || item.id || '');
      if (!pid) continue;
      const qty = Math.max(1, Number(item.quantity) || 1);
      const unitPaise = toPaise(item.price);
      const prev = cartByPid.get(pid) || { qty: 0, totalPaise: 0 };
      cartByPid.set(pid, { qty: prev.qty + qty, totalPaise: prev.totalPaise + unitPaise * qty });
    }

    let bestTotalSavingsPaise = 0;
    let bestApplied = [];

    for (const offer of activeOffers) {
      const offerPids = (offer.productIds || []).map(String);
      if (offerPids.length === 0) continue;

      let savingsPaise = 0;

      if (offer.offerType === 'combo_bundle') {
        const hasAll = offerPids.every((pid) => (cartByPid.get(pid)?.qty || 0) >= 1);
        if (hasAll) {
          const bundleSets = Math.min(...offerPids.map((pid) => cartByPid.get(pid)?.qty || 0));
          const oneSetPaise = offerPids.reduce((sum, pid) => {
            const entry = cartByPid.get(pid);
            return sum + Math.round(entry.totalPaise / entry.qty);
          }, 0);
          if (offer.discountType === 'fixed_price') {
            const perSetSaving = Math.max(0, oneSetPaise - toPaise(offer.discountValue));
            savingsPaise = perSetSaving * bundleSets;
          } else if (offer.discountType === 'percent') {
            savingsPaise = Math.round((oneSetPaise * bundleSets * Math.min(95, Number(offer.discountValue) || 0)) / 100);
          } else {
            savingsPaise = Math.min(oneSetPaise * bundleSets, toPaise(offer.discountValue) * bundleSets);
          }
        }
      } else {
        // multi_buy_discount or special_discount
        let matchedQty = 0;
        let matchedDistinct = 0;
        let matchedSubtotalPaise = 0;
        for (const pid of offerPids) {
          const entry = cartByPid.get(pid);
          if (entry && entry.qty > 0) {
            matchedDistinct++;
            matchedQty += entry.qty;
            matchedSubtotalPaise += entry.totalPaise;
          }
        }
        const minReq = Math.max(1, Number(offer.minProducts) || 1);
        const qualifies = offer.offerType === 'multi_buy_discount'
          ? (matchedQty >= minReq && (offerPids.length <= 1 || matchedDistinct >= Math.min(offerPids.length, minReq)))
          : matchedQty >= 1;

        if (qualifies && matchedSubtotalPaise > 0) {
          if (offer.discountType === 'percent') {
            savingsPaise = Math.round((matchedSubtotalPaise * Math.min(95, Number(offer.discountValue) || 0)) / 100);
          } else if (offer.discountType === 'fixed_price') {
            savingsPaise = Math.max(0, matchedSubtotalPaise - toPaise(offer.discountValue));
          } else {
            savingsPaise = Math.min(matchedSubtotalPaise, toPaise(offer.discountValue));
          }
        }
      }

      if (savingsPaise > bestTotalSavingsPaise) {
        bestTotalSavingsPaise = savingsPaise;
        bestApplied = [{
          offerId: String(offer._id),
          title: offer.title,
          badge: offer.badge || 'COMBO SAVER',
          savings: fromPaise(savingsPaise),
        }];
      }
    }

    return {
      totalComboDiscount: fromPaise(bestTotalSavingsPaise),
      appliedCombos: bestApplied,
    };
  },

  // ---- SUBSCRIBED USERS (NEWSLETTER) ----
  async subscribeEmail({ email, source = 'footer_newsletter' }) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanSource = String(source || 'footer_newsletter').trim() || 'footer_newsletter';

    if (getIsConnected()) {
      try {
        const existing = await SubscriberModel.findOne({ email: cleanEmail });
        if (existing) {
          if (existing.status !== 'active') {
            existing.status = 'active';
            await existing.save();
          }
          return { subscriber: existing, alreadySubscribed: true };
        }
        const created = await SubscriberModel.create({
          email: cleanEmail,
          source: cleanSource,
          status: 'active',
        });
        return { subscriber: created, alreadySubscribed: false };
      } catch (e) {
        if (e.code === 11000) {
          const existing = await SubscriberModel.findOne({ email: cleanEmail });
          return { subscriber: existing, alreadySubscribed: true };
        }
        console.warn('Fallback to local for subscribeEmail:', e.message);
      }
    }

    if (!Array.isArray(localDB.subscribers)) {
      localDB.subscribers = [];
    }
    const existingLocal = localDB.subscribers.find((s) => String(s.email).toLowerCase() === cleanEmail);
    if (existingLocal) {
      return { subscriber: existingLocal, alreadySubscribed: true };
    }
    const newSub = {
      _id: 'sub_' + Date.now() + Math.random().toString(36).substring(2, 6),
      email: cleanEmail,
      source: cleanSource,
      status: 'active',
      createdAt: new Date().toISOString(),
    };
    localDB.subscribers.unshift(newSub);
    saveLocalDB(localDB);
    return { subscriber: newSub, alreadySubscribed: false };
  },

  async getSubscribers() {
    if (getIsConnected()) {
      try {
        return await SubscriberModel.find().sort({ createdAt: -1 });
      } catch (e) {
        console.warn('Fallback to local for getSubscribers:', e.message);
      }
    }
    const list = Array.isArray(localDB.subscribers) ? [...localDB.subscribers] : [];
    return list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  },

  async deleteSubscriber(id) {
    if (getIsConnected()) {
      try {
        const deleted = await SubscriberModel.findByIdAndDelete(id);
        if (deleted) return true;
      } catch (e) {}
    }
    if (!Array.isArray(localDB.subscribers)) return false;
    const initialLen = localDB.subscribers.length;
    localDB.subscribers = localDB.subscribers.filter((s) => String(s._id || s.id) !== String(id));
    if (localDB.subscribers.length < initialLen) {
      saveLocalDB(localDB);
      return true;
    }
    return false;
  },

  _getLocalDB() {
    return localDB;
  },

  _saveLocalDB() {
    saveLocalDB(localDB);
  }
};

module.exports = Storage;
