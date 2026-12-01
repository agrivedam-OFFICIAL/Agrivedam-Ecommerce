const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const Storage = require('../services/storage');
const { sendPasswordResetOtpEmail } = require('../services/emailService');
const { protect, adminOnly } = require('../middleware/authMiddleware');

const generateToken = (id, expiresIn = '365d') => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'agrivedam_super_secret_jwt_key_2026_vedic_purity', {
    expiresIn,
  });
};

// @route GET /api/auth/admin-status
// Checks if Admin is already registered in the system
router.get('/admin-status', async (req, res) => {
  try {
    const adminExists = await Storage.hasAdmin();
    return res.json({ success: true, adminExists });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/auth/admin-register
// Allows first-time setup of the single Admin. Once registered, permanently locks!
router.post('/admin-register', async (req, res) => {
  try {
    const adminExists = await Storage.hasAdmin();
    if (adminExists) {
      return res.status(403).json({
        success: false,
        message: 'Admin is already registered for this platform. New admin creation is locked!'
      });
    }

    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Full Name, Email and Password are required for Admin registration.'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Admin password must be at least 6 characters long.'
      });
    }

    const newAdmin = await Storage.createUser({
      name,
      email: email.toLowerCase(),
      password,
      role: 'admin',
      phone: req.body.phone || ''
    });

    const token = generateToken(newAdmin._id, '24h');
    return res.status(201).json({
      success: true,
      message: 'Admin registered successfully! You now have permanent administrative control.',
      token,
      user: newAdmin
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/auth/send-login-otp (Mobile & Email OTP request)
router.post('/send-login-otp', async (req, res) => {
  try {
    const { identifier, type } = req.body;
    if (!identifier) {
      return res.status(400).json({ success: false, message: 'Please provide registered Mobile Number or Email.' });
    }
    const result = await Storage.sendCustomerLoginOtp({ identifier, type });
    if (!result.success) {
      return res.status(400).json(result);
    }
    return res.json(result);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/auth/verify-login-otp (Verifies 6-digit OTP & signs customer in)
router.post('/verify-login-otp', async (req, res) => {
  try {
    const { identifier, otp, type } = req.body;
    if (!identifier || !otp) {
      return res.status(400).json({ success: false, message: 'Identifier and 6-digit OTP are required.' });
    }
    const result = await Storage.verifyCustomerLoginOtp({ identifier, otp, type });
    if (!result.success) {
      return res.status(400).json(result);
    }

    const user = result.user;
    if (user.isBlocked) {
      return res.status(403).json({ success: false, message: 'Your account is temporary blocked' });
    }

    const token = generateToken(user._id);
    return res.json({
      success: true,
      message: 'OTP verified successfully! Welcome to Agrivedam.',
      token,
      user
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/auth/send-register-otp (Sends OTP for registration verification)
router.post('/send-register-otp', async (req, res) => {
  try {
    const { identifier, type } = req.body;
    if (!identifier) {
      return res.status(400).json({ success: false, message: 'Mobile Number or Email is required.' });
    }
    const result = await Storage.sendRegisterOtp({ identifier, type });
    if (!result.success) {
      return res.status(400).json(result);
    }
    return res.json(result);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/auth/register-with-otp (Completes registration with verified identifiers)
router.post('/register-with-otp', async (req, res) => {
  try {
    const { name, phone, email, password, address, acceptedTerms, marketingConsent, otp } = req.body;
    if (!acceptedTerms) {
      return res.status(400).json({ success: false, message: 'Please accept Terms & Conditions and Privacy Policy.' });
    }

    const result = await Storage.verifyRegisterOtpAndCreateUser({
      name,
      phone,
      email,
      password,
      address,
      acceptedTerms,
      marketingConsent,
      otp
    });

    if (!result.success) {
      return res.status(400).json(result);
    }

    const token = generateToken(result.user._id);
    return res.status(201).json({
      success: true,
      message: 'Registration successful! Welcome to Agrivedam. ₹250 welcome store credit added to your wallet!',
      token,
      user: result.user
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/auth/register (User signup: Name, Mobile No, Email, Password)
router.post('/register', async (req, res) => {
  try {
    const { name, phone, email, password, address } = req.body;
    if (!name || !phone || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide Full Name, Mobile Number, Email, and Password.'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.'
      });
    }

    const existingUser = await Storage.getUserByEmail(email);
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Email already used! An account with this email address already exists. Please sign in.'
      });
    }

    const newUser = await Storage.createUser({
      name,
      phone,
      email: email.toLowerCase(),
      password,
      address: address || {},
      role: 'user'
    });

    const token = generateToken(newUser._id);
    return res.status(201).json({
      success: true,
      message: 'Registration successful! Welcome to Agrivedam.',
      token,
      user: newUser
    });
  } catch (error) {
    console.error('Register error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/auth/login (Customer User Login - Supports Password, or OTP Send / Verify fallback)
router.post('/login', async (req, res) => {
  try {
    const { email, password, identifier, otp, type, action, sendOtp } = req.body;

    // Direct OTP Flow Fallback through /login
    if (action === 'send-otp' || sendOtp || (identifier && !password && !otp)) {
      const targetId = identifier || email || req.body.phone;
      if (!targetId) {
        return res.status(400).json({ success: false, message: 'Please provide registered Mobile Number or Email.' });
      }
      const result = await Storage.sendCustomerLoginOtp({ identifier: targetId, type });
      if (!result.success) {
        return res.status(400).json(result);
      }
      return res.json(result);
    }

    if (action === 'verify-otp' || (otp && !password)) {
      const targetId = identifier || email || req.body.phone;
      if (!targetId || !otp) {
        return res.status(400).json({ success: false, message: 'Identifier and 6-digit OTP are required.' });
      }
      const result = await Storage.verifyCustomerLoginOtp({ identifier: targetId, otp, type });
      if (!result.success) {
        return res.status(400).json(result);
      }
      const user = result.user;
      if (user.isBlocked) {
        return res.status(403).json({ success: false, message: 'Your account is temporary blocked' });
      }
      const token = generateToken(user._id);
      return res.json({
        success: true,
        message: 'OTP verified successfully! Welcome to Agrivedam.',
        token,
        user
      });
    }

    // Standard Password Flow (Accepts email, phone, or identifier)
    const targetIdentifier = String(email || identifier || req.body.phone || '').trim();
    if (!targetIdentifier || !password) {
      return res.status(400).json({ success: false, message: 'Please enter registered email/phone and password.' });
    }

    const cleanEmail = targetIdentifier.toLowerCase();
    const user = await Storage.findUserByIdentifier(targetIdentifier) || await Storage.getUserByEmail(cleanEmail);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password. Please check your credentials and try again.' });
    }

    // STRICT ISOLATION: Admin accounts cannot sign in through customer store!
    if (['admin', 'head', 'manager'].includes(String(user.role || '').toLowerCase())) {
      return res.status(401).json({ success: false, message: 'Invalid email or password. Please check your credentials and try again.' });
    }

    if (user.isBlocked) {
      return res.status(403).json({ success: false, message: 'Your account is temporary blocked' });
    }

    const rawPassword = String(password);
    let isMatch = await bcrypt.compare(rawPassword, user.password);
    if (!isMatch && rawPassword.trim() !== rawPassword) {
      isMatch = await bcrypt.compare(rawPassword.trim(), user.password);
    }

    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password. Please check your credentials and try again.' });
    }

    const token = generateToken(user._id);
    const safeUser = typeof user.toObject === 'function' ? user.toObject() : { ...user };
    delete safeUser.password;

    return res.json({
      success: true,
      message: 'Login successful.',
      token,
      user: safeUser
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/auth/admin-login (Admin Dashboard Portal Login only)
router.post('/admin-login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please enter registered admin email and password.' });
    }

    const user = await Storage.getUserByEmail(email);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid admin credentials. Please check and try again.' });
    }

    // STRICT ISOLATION: Only accounts with admin, head, or manager role can sign in here!
    if (!['admin', 'head', 'manager'].includes(String(user.role || '').toLowerCase())) {
      return res.status(403).json({ success: false, message: 'Access Denied: This account does not possess Admin privileges.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid admin credentials. Please check and try again.' });
    }

    await Storage.logAdminActivity({
      actionType: 'ADMIN_LOGIN',
      actorId: String(user._id || ''),
      actorName: user.name || 'Admin',
      actorRole: user.role || 'admin',
      entityType: 'Auth',
      entityId: String(user._id || ''),
      entityRef: user.email || '',
      summary: `${user.name || 'Admin'} signed into Admin Portal (${user.role})`,
    });

    const token = generateToken(user._id, '24h');
    const safeUser = typeof user.toObject === 'function' ? user.toObject() : { ...user };
    delete safeUser.password;

    return res.json({
      success: true,
      message: 'Admin login successful.',
      token,
      user: safeUser
    });
  } catch (error) {
    console.error('Admin login error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/auth/forgot-password (Sends 6-digit verification OTP)
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: 'Please provide registered email address.' });
    }

    const result = await Storage.setResetOtp(email);
    if (!result) {
      return res.status(404).json({
        success: false,
        message: 'No registered account found with this email address.'
      });
    }

    // Send real OTP email to the user via Gmail SMTP
    const emailResult = await sendPasswordResetOtpEmail(
      email.toLowerCase(),
      result.otp,
      result.user?.name || 'Valued User'
    );

    return res.json({
      success: true,
      message: `Password reset OTP has been sent to ${email}. Please check your Gmail inbox.`,
      emailSent: emailResult.success
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/auth/verify-otp-login (Verifies OTP and logs user in directly)
router.post('/verify-otp-login', async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: 'Email and 6-digit OTP are required.'
      });
    }

    const result = await Storage.verifyOtpAndGetUser(email, otp);
    if (!result.success) {
      return res.status(400).json({ success: false, message: result.message });
    }

    const user = result.user;
    const token = generateToken(user._id, user.role === 'admin' ? '24h' : '365d');
    const safeUser = typeof user.toObject === 'function' ? user.toObject() : { ...user };
    delete safeUser.password;

    return res.json({
      success: true,
      message: 'OTP verified successfully! Welcome back.',
      token,
      user: safeUser
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/auth/reset-password (Verifies OTP & resets password)
router.post('/reset-password', async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    if (!email || !otp || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Email, OTP, and New Password are required.'
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters long.'
      });
    }

    const resetResult = await Storage.verifyOtpAndResetPassword(email, otp, newPassword);
    if (!resetResult.success) {
      return res.status(400).json({ success: false, message: resetResult.message });
    }

    return res.json({
      success: true,
      message: 'Password reset successful! You can now log in with your new password.'
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route GET /api/auth/me
router.get('/me', protect, async (req, res) => {
  return res.json({ success: true, user: req.user });
});

// @route GET /api/auth/cart
router.get('/cart', protect, async (req, res) => {
  try {
    const cart = await Storage.getUserCart(req.user._id);
    return res.json({ success: true, cart });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route PUT /api/auth/cart
router.put('/cart', protect, async (req, res) => {
  try {
    const cart = await Storage.updateUserCart(req.user._id, req.body.cart || []);
    return res.json({ success: true, cart, message: 'Cart synced to database successfully' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route GET /api/auth/wishlist
router.get('/wishlist', protect, async (req, res) => {
  try {
    const wishlist = await Storage.getUserWishlist(req.user._id);
    return res.json({ success: true, wishlist });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route PUT /api/auth/wishlist
router.put('/wishlist', protect, async (req, res) => {
  try {
    const wishlist = await Storage.updateUserWishlist(req.user._id, req.body.wishlist || []);
    return res.json({ success: true, wishlist, message: 'Wishlist synced to database successfully' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route PUT /api/auth/coupon
router.put('/coupon', protect, async (req, res) => {
  try {
    const coupon = await Storage.updateUserCoupon(req.user._id, req.body.coupon || null);
    return res.json({ success: true, coupon, message: 'Coupon synced to database successfully' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route PUT /api/auth/profile
// Allows authenticated users and admin to update their username, email, password, phone, address, GST details, privacy preferences & theme
router.put('/profile', protect, async (req, res) => {
  try {
    const { name, email, password, phone, address, addresses, gstDetails, privacySettings, themePreference } = req.body;

    if (email && email.trim().toLowerCase() !== req.user.email.toLowerCase()) {
      const existing = await Storage.getUserByEmail(email.trim());
      if (existing && existing._id.toString() !== req.user._id.toString()) {
        return res.status(400).json({
          success: false,
          message: 'An account with this email address already exists. Please choose a different email.'
        });
      }
    }

    if (password && String(password).length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters long.'
      });
    }

    if (gstDetails && gstDetails.gstin && String(gstDetails.gstin).trim()) {
      const gstinClean = String(gstDetails.gstin).trim().toUpperCase();
      const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
      if (!gstinRegex.test(gstinClean)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid GSTIN format. Format must match 15 alphanumeric characters (e.g., 08AAAAA0000A1Z5).'
        });
      }
    }

    const updatedUser = await Storage.updateUserProfile(req.user._id, {
      name,
      email,
      phone,
      address,
      addresses,
      gstDetails,
      privacySettings,
      themePreference,
      password: password && String(password).trim() ? String(password) : null
    });

    if (!updatedUser) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const token = generateToken(updatedUser._id, updatedUser.role === 'admin' ? '24h' : '365d');
    return res.json({
      success: true,
      message: 'Profile updated successfully!',
      user: updatedUser,
      token
    });
  } catch (error) {
    console.error('Profile update error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/auth/wallet/apply (Validates and computes wallet discount for checkout)
router.post('/wallet/apply', protect, async (req, res) => {
  try {
    const { amount } = req.body;
    const user = await Storage.getUserById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    const walletBalance = Number(user.wallet?.balance || 0);
    const targetAmount = Math.max(0, Number(amount || 0));
    const appliedAmount = Math.min(walletBalance, targetAmount);
    const remainingPayable = Math.max(0, targetAmount - appliedAmount);

    return res.json({
      success: true,
      walletBalance,
      appliedAmount,
      remainingPayable,
      updatedBalance: Math.max(0, Math.round((walletBalance - appliedAmount) * 100) / 100)
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/auth/orders/:id/cancel-refund (Customer order cancellation & refund choice)
router.post('/orders/:id/cancel-refund', protect, async (req, res) => {
  try {
    const { reason, refundMethod } = req.body;
    const result = await Storage.cancelOrderWithRefund(req.user._id, req.params.id, {
      reason,
      refundMethod: refundMethod || 'wallet'
    });
    if (!result.success) {
      return res.status(400).json(result);
    }
    return res.json(result);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route GET /api/auth/payment-history (Transaction log with masked references)
router.get('/payment-history', protect, async (req, res) => {
  try {
    const orders = await Storage.getOrders({
      userId: req.user._id,
      userEmail: req.user.email,
      userPhone: req.user.phone
    });
    const transactions = orders.map(ord => {
      let maskedPaymentMethod = ord.paymentMethod || 'COD';
      if (ord.paymentMethod === 'Online' || ord.razorpayPaymentId) {
        maskedPaymentMethod = `Online / UPI (${ord.razorpayPaymentId ? `pay_${ord.razorpayPaymentId.slice(-4)}` : 'Verified'})`;
      } else if (ord.walletAmountApplied > 0 && ord.totalAmount === 0) {
        maskedPaymentMethod = 'Agrivedam Wallet (Full)';
      } else if (ord.walletAmountApplied > 0) {
        maskedPaymentMethod = `${ord.paymentMethod} + Wallet (₹${ord.walletAmountApplied})`;
      }

      return {
        id: ord._id,
        orderId: ord.orderNumber,
        date: ord.createdAt,
        amount: ord.totalAmount,
        walletUsed: ord.walletAmountApplied || 0,
        paymentMethod: maskedPaymentMethod,
        paymentStatus: ord.paymentStatus || (ord.paymentMethod === 'COD' ? 'Pending' : 'Completed'),
        orderStatus: ord.currentStatus,
        refundStatus: ord.refundStatus || 'None',
        refundAmount: ord.refundAmount || 0,
        refundMethod: ord.refundMethod || 'none',
        refundReference: ord.refundReference ? `ref_${ord.refundReference.slice(-6)}` : null
      };
    });

    return res.json({ success: true, count: transactions.length, transactions });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/auth/send-delete-otp (Requests OTP to confirm account deletion)
router.post('/send-delete-otp', protect, async (req, res) => {
  try {
    const result = await Storage.sendDeleteOtp(req.user._id);
    if (!result.success) {
      return res.status(400).json(result);
    }
    return res.json(result);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/auth/confirm-delete-account (Verifies OTP & processes deletion request)
router.post('/confirm-delete-account', protect, async (req, res) => {
  try {
    const { otp } = req.body;
    const result = await Storage.confirmDeleteAccount(req.user._id, otp);
    if (!result.success) {
      return res.status(400).json(result);
    }
    return res.json(result);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route GET /api/auth/users (Admin only - to view customer list only, excluding admin)
router.get('/users', protect, adminOnly, async (req, res) => {
  try {
    const allUsers = await Storage.getUsers();
    // STRICT FILTER: Only show users whose role is strictly 'user'
    const customers = allUsers.filter(u => u.role === 'user');
    const orders = await Storage.getOrders();

    const enrichedUsers = customers.map(user => {
      const uObj = typeof user.toObject === 'function' ? user.toObject() : { ...user };
      delete uObj.password;

      // Find user orders (sorted newest first)
      const userOrders = orders
        .filter(o => String(o.user) === String(user._id) || (o.customerDetails && o.customerDetails.email && o.customerDetails.email.toLowerCase() === user.email.toLowerCase()))
        .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

      // Resolve Delivery Address:
      let deliveryAddress = null;
      if (Array.isArray(user.addresses) && user.addresses.length > 0) {
        const defaultAddr = user.addresses.find(a => a.isDefault) || user.addresses[0];
        if (defaultAddr && (defaultAddr.street || defaultAddr.city || defaultAddr.pincode)) {
          deliveryAddress = [defaultAddr.street, defaultAddr.city, defaultAddr.state, defaultAddr.pincode].filter(Boolean).join(', ');
        }
      }

      if (!deliveryAddress && user.address && (user.address.street || user.address.city || user.address.pincode)) {
        deliveryAddress = [user.address.street, user.address.city, user.address.state, user.address.pincode].filter(Boolean).join(', ');
      }

      if (!deliveryAddress && userOrders.length > 0) {
        const latestOrder = userOrders[0];
        if (latestOrder.shippingAddress && latestOrder.shippingAddress.address) {
          const addr = latestOrder.shippingAddress.address;
          deliveryAddress = [addr.street, addr.city, addr.state, addr.pincode].filter(Boolean).join(', ');
        } else if (latestOrder.customerDetails && latestOrder.customerDetails.address) {
          const addr = latestOrder.customerDetails.address;
          if (typeof addr === 'string') {
            deliveryAddress = addr;
          } else if (typeof addr === 'object') {
            deliveryAddress = [addr.street, addr.city, addr.state, addr.pincode].filter(Boolean).join(', ');
          }
        }
      }

      return {
        ...uObj,
        deliveryAddress: deliveryAddress || null,
        isBlocked: Boolean(user.isBlocked),
        createdAt: user.createdAt || new Date(),
        totalOrders: userOrders.length
      };
    });

    return res.json({ success: true, count: enrichedUsers.length, users: enrichedUsers });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route PUT /api/auth/users/:id/toggle-block (Admin only - toggle block/unblock)
router.put('/users/:id/toggle-block', protect, adminOnly, async (req, res) => {
  try {
    const updatedUser = await Storage.toggleBlockUser(req.params.id);
    if (!updatedUser) {
      return res.status(404).json({ success: false, message: 'Customer not found' });
    }
    return res.json({
      success: true,
      message: updatedUser.isBlocked ? 'Customer blocked successfully' : 'Customer activated successfully',
      user: updatedUser
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

// @route DELETE /api/auth/users/:id (Admin only - permanent delete)
router.delete('/users/:id', protect, adminOnly, async (req, res) => {
  try {
    const success = await Storage.deleteUser(req.params.id);
    if (!success) {
      return res.status(404).json({ success: false, message: 'Customer not found or cannot be deleted' });
    }
    return res.json({
      success: true,
      message: 'Customer account permanently deleted'
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

module.exports = router;
