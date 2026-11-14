const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const Storage = require('../services/storage');
const { sendPasswordResetOtpEmail } = require('../services/emailService');
const { protect, adminOnly } = require('../middleware/authMiddleware');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'agrivedam_super_secret_jwt_key_2026_vedic_purity', {
    expiresIn: '24h',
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

    const token = generateToken(newAdmin._id);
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

// @route POST /api/auth/login (Customer User Login only)
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please enter registered email and password.' });
    }

    const user = await Storage.getUserByEmail(email);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password. Please check your credentials and try again.' });
    }

    // STRICT ISOLATION: Admin accounts cannot sign in through customer store!
    if (user.role === 'admin') {
      return res.status(401).json({ success: false, message: 'Invalid email or password. Please check your credentials and try again.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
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

    // STRICT ISOLATION: Only accounts with admin role can sign in here!
    if (user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access Denied: This account does not possess Admin privileges.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid admin credentials. Please check and try again.' });
    }

    const token = generateToken(user._id);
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
    const token = generateToken(user._id);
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
// Allows authenticated users and admin to update their username, email, password, phone, and address
router.put('/profile', protect, async (req, res) => {
  try {
    const { name, email, password, phone, address, addresses } = req.body;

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

    const updatedUser = await Storage.updateUserProfile(req.user._id, {
      name,
      email,
      phone,
      address,
      addresses,
      password: password && String(password).trim() ? String(password) : null
    });

    if (!updatedUser) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const token = generateToken(updatedUser._id);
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

// @route GET /api/auth/users (Admin only - to view users info)
router.get('/users', protect, adminOnly, async (req, res) => {
  try {
    const users = await Storage.getUsers();
    const orders = await Storage.getOrders();

    const enrichedUsers = users.map(user => {
      const userOrders = orders.filter(o => o.user === user._id || (o.customerDetails && o.customerDetails.email === user.email));
      const totalSpent = userOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
      return {
        ...user,
        totalOrders: userOrders.length,
        totalSpent,
      };
    });

    return res.json({ success: true, count: enrichedUsers.length, users: enrichedUsers });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
