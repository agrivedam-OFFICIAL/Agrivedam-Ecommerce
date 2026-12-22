const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const Storage = require('../services/storage');
const { sendPasswordResetOtpEmail } = require('../services/emailService');
const { sendSmsOtp } = require('../services/smsService');
const { protect, adminOnly, headOnly, requirePermission } = require('../middleware/authMiddleware');
const { isHeadRole, isAdminRole, resolveUserStatus, isUserAccessExpired } = require('../utils/rbac');
const { verifyTotp } = require('../utils/totp');

const generateToken = (idOrUser, expiresIn = '365d') => {
  const id = typeof idOrUser === 'object' && idOrUser !== null ? String(idOrUser._id) : String(idOrUser);
  const tv = typeof idOrUser === 'object' && idOrUser !== null ? Number(idOrUser.tokenVersion || 0) : 0;
  const sid = crypto.randomBytes(8).toString('hex');
  return jwt.sign({ id, tv, sid }, process.env.JWT_SECRET || 'agrivedam_super_secret_jwt_key_2026_vedic_purity', {
    expiresIn,
  });
};

// @route GET /api/auth/admin-status
// Checks if Head/Admin is already registered in the system
router.get('/admin-status', async (req, res) => {
  try {
    const adminExists = await Storage.hasAdmin();
    const sec = await Storage.getSecuritySettings();
    const maskedOfficialEmail = sec.officialCompanyEmail
      ? sec.officialCompanyEmail.replace(/(^.{2}).*(@.*$)/, '$1***$2')
      : '';
    return res.json({ success: true, adminExists, maskedOfficialEmail });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/auth/bootstrap-head-otp
// Issues OTP ONLY to configured official company email for initial first-time Head bootstrap
router.post('/bootstrap-head-otp', async (req, res) => {
  try {
    const adminExists = await Storage.hasAdmin();
    if (adminExists) {
      return res.status(403).json({
        success: false,
        message: 'Public Head bootstrap is permanently disabled once a Head Administrator exists.',
      });
    }
    const result = await Storage.requestOfficialCompanyOtp({
      purpose: 'BOOTSTRAP_HEAD',
      requesterName: req.body?.name || 'Initial Setup',
    });
    if (!result.success) return res.status(400).json(result);
    return res.json(result);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/auth/admin-register
// Strictly locked once any Head exists; even initial setup requires Official Company Email OTP
router.post('/admin-register', async (req, res) => {
  try {
    const adminExists = await Storage.hasAdmin();
    if (adminExists) {
      await Storage.logAdminActivity({
        actionType: 'PUBLIC_HEAD_REGISTER_BLOCKED',
        module: 'settings',
        outcome: 'Denied',
        reason: 'Public Head registration attempted after initialization',
        actorName: req.body?.email || 'Anonymous',
        actorRole: 'anonymous',
        entityType: 'Auth',
        entityRef: String(req.body?.email || ''),
        summary: `Blocked unauthorized public /admin-register attempt for "${req.body?.email || 'unknown'}"`,
      }).catch(() => {});
      return res.status(403).json({
        success: false,
        message: 'Public Head registration is permanently disabled. Existing Head Administrators must create additional Heads after Official Company Email OTP verification.',
      });
    }

    const { name, email, password, otp, phone, employeeId } = req.body || {};
    if (!name || !email || !password || !otp) {
      return res.status(400).json({
        success: false,
        message: 'Full Name, Email, Password, and Official Company Email OTP are required for Head setup.'
      });
    }

    const otpCheck = await Storage.verifyOfficialCompanyOtp({ otp, purpose: 'BOOTSTRAP_HEAD' });
    if (!otpCheck.success) {
      return res.status(403).json({ success: false, message: otpCheck.message });
    }

    const newHead = await Storage.createHeadAdministrator(
      { name, email, password, phone, employeeId },
      { name: 'Initial Verified Setup', role: 'head' }
    );

    const token = generateToken(newHead, '24h');
    return res.status(201).json({
      success: true,
      message: 'Initial Head Administrator verified & activated successfully.',
      token,
      user: newHead
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

// @route POST /api/auth/send-login-otp (Supports Email OTP or SMS OTP choice)
router.post('/send-login-otp', async (req, res) => {
  try {
    const { identifier, type = 'email' } = req.body;
    const isSms = type === 'sms' || type === 'mobile' || (identifier && !String(identifier).includes('@') && Storage.normalizePhone(identifier).length === 10);
    if (!identifier || (!isSms && !String(identifier).includes('@')) || (isSms && Storage.normalizePhone(identifier).length !== 10)) {
      return res.status(400).json({
        success: false,
        message: isSms
          ? 'Please provide a valid 10-digit registered Mobile Number for SMS OTP.'
          : 'Please provide your registered Email Address for Email OTP.'
      });
    }
    const result = await Storage.sendCustomerLoginOtp({ identifier, type: isSms ? 'sms' : 'email' });
    if (!result.success) {
      return res.status(400).json(result);
    }
    return res.json(result);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/auth/verify-login-otp (Verifies 6-digit Email or SMS OTP & signs customer in)
router.post('/verify-login-otp', async (req, res) => {
  try {
    const { identifier, otp, type = 'email' } = req.body;
    const isSms = type === 'sms' || type === 'mobile' || (identifier && !String(identifier).includes('@') && Storage.normalizePhone(identifier).length === 10);
    if (!identifier || !otp || (!isSms && !String(identifier).includes('@')) || (isSms && Storage.normalizePhone(identifier).length !== 10)) {
      return res.status(400).json({
        success: false,
        message: isSms
          ? 'Registered Mobile Number and 6-digit SMS OTP are required.'
          : 'Registered Email Address and 6-digit Email OTP are required.'
      });
    }
    const result = await Storage.verifyCustomerLoginOtp({ identifier, otp, type: isSms ? 'sms' : 'email' });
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

// @route POST /api/auth/send-register-otp (Sends Email + SMS OTPs for dual registration verification)
router.post('/send-register-otp', async (req, res) => {
  try {
    const { identifier, email, phone, name, type = 'both' } = req.body;
    const result = await Storage.sendRegisterOtp({ identifier, email, phone, name, type });
    if (!result.success) {
      return res.status(400).json(result);
    }
    return res.json(result);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/auth/register-with-otp (Completes registration with verified Email & SMS OTPs)
router.post('/register-with-otp', async (req, res) => {
  try {
    const { name, phone, email, password, address, acceptedTerms, marketingConsent, emailOtp, smsOtp, otp } = req.body;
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
      emailOtp,
      smsOtp,
      otp
    });

    if (!result.success) {
      return res.status(400).json(result);
    }

    const token = generateToken(result.user._id);
    return res.status(201).json({
      success: true,
      message: 'Registration successful! Email & Mobile verified. ₹250 welcome store credit added to your wallet!',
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

    // Direct OTP Flow Fallback through /login (Supports Email OTP or SMS OTP)
    if (action === 'send-otp' || sendOtp || (identifier && !password && !otp)) {
      const targetId = identifier || email || req.body.phone;
      const isSms = type === 'sms' || type === 'mobile' || (targetId && !String(targetId).includes('@') && Storage.normalizePhone(targetId).length === 10);
      if (!targetId) {
        return res.status(400).json({ success: false, message: 'Please provide registered Email Address or Mobile Number for OTP.' });
      }
      const result = await Storage.sendCustomerLoginOtp({ identifier: targetId, type: isSms ? 'sms' : 'email' });
      if (!result.success) {
        return res.status(400).json(result);
      }
      return res.json(result);
    }

    if (action === 'verify-otp' || (otp && !password)) {
      const targetId = identifier || email || req.body.phone;
      const isSms = type === 'sms' || type === 'mobile' || (targetId && !String(targetId).includes('@') && Storage.normalizePhone(targetId).length === 10);
      if (!targetId || !otp) {
        return res.status(400).json({ success: false, message: 'Email/Mobile and 6-digit OTP are required.' });
      }
      const result = await Storage.verifyCustomerLoginOtp({ identifier: targetId, otp, type: isSms ? 'sms' : 'email' });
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
      await Storage.logAdminActivity({
        actionType: 'ADMIN_LOGIN_FAILED',
        module: 'settings',
        outcome: 'Failed',
        reason: 'Unknown email attempted on admin portal',
        actorName: String(email),
        actorRole: 'unknown',
        entityType: 'Auth',
        entityRef: String(email),
        summary: `Failed admin portal login attempt for unknown email "${email}"`,
      }).catch(() => {});
      return res.status(401).json({ success: false, message: 'Invalid admin credentials. Please check and try again.' });
    }

    // STRICT ISOLATION: Only accounts with admin, head, or manager role can sign in here!
    if (!isAdminRole(user.role)) {
      return res.status(403).json({ success: false, message: 'Access Denied: This account does not possess Admin privileges.' });
    }

    const status = resolveUserStatus(user);
    if (status !== 'active' || user.isBlocked) {
      await Storage.logAdminActivity({
        actionType: 'ADMIN_LOGIN_BLOCKED',
        module: 'settings',
        outcome: 'Denied',
        reason: `Account lifecycle status is ${status}`,
        actorId: String(user._id || ''),
        actorName: user.name || 'Staff',
        actorRole: user.role || 'manager',
        entityType: 'Auth',
        entityRef: user.email || '',
        summary: `Blocked login for ${user.role} "${user.name}" (status: ${status})`,
      }).catch(() => {});
      return res.status(403).json({ success: false, message: `Account is ${status}. Contact a Head Administrator.` });
    }

    if (isUserAccessExpired(user)) {
      await Storage.logAdminActivity({
        actionType: 'ADMIN_LOGIN_EXPIRED',
        module: 'settings',
        outcome: 'Denied',
        reason: 'Access window expired',
        actorId: String(user._id || ''),
        actorName: user.name || 'Staff',
        actorRole: user.role || 'manager',
        entityType: 'Auth',
        entityRef: user.email || '',
        summary: `Denied expired admin login for "${user.name}"`,
      }).catch(() => {});
      return res.status(403).json({ success: false, message: 'Administrative access validity date has expired. Contact a Head Administrator.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      await Storage.logAdminActivity({
        actionType: 'ADMIN_LOGIN_FAILED',
        module: 'settings',
        outcome: 'Failed',
        reason: 'Incorrect password entered',
        actorId: String(user._id || ''),
        actorName: user.name || 'Staff',
        actorRole: user.role || 'admin',
        entityType: 'Auth',
        entityRef: user.email || '',
        summary: `Invalid password entered for "${user.name}" (${user.email})`,
      }).catch(() => {});
      return res.status(401).json({ success: false, message: 'Invalid admin credentials. Please check and try again.' });
    }

    if (user.mfaEnabled && user.mfaSecret) {
      const cleanTotp = String(req.body?.totpCode || '').replace(/\D/g, '').trim();
      if (!cleanTotp) {
        return res.json({
          success: false,
          requiresMfa: true,
          message: 'Two-factor MFA code required from your authenticator app.',
        });
      }
      if (!verifyTotp(user.mfaSecret, cleanTotp)) {
        await Storage.logAdminActivity({
          actionType: 'ADMIN_LOGIN_MFA_FAILED',
          module: 'settings',
          outcome: 'Failed',
          reason: 'Invalid TOTP MFA code',
          actorId: String(user._id || ''),
          actorName: user.name || 'Staff',
          actorRole: user.role || 'admin',
          entityType: 'Auth',
          entityRef: user.email || '',
          summary: `Invalid TOTP MFA code entered for "${user.name}"`,
        }).catch(() => {});
        return res.status(401).json({ success: false, requiresMfa: true, message: 'Invalid 6-digit MFA authenticator code.' });
      }
    }

    const token = generateToken(user, '24h');
    const safeUser = await Storage.attachEffectivePermissions(user);

    await Storage.logAdminActivity({
      actionType: 'ADMIN_LOGIN',
      module: 'settings',
      outcome: 'Success',
      actorId: String(user._id || ''),
      actorName: user.name || 'Admin',
      actorRole: user.role || 'admin',
      entityType: 'Auth',
      entityId: String(user._id || ''),
      entityRef: user.email || '',
      summary: `${user.name || 'Admin'} signed into Admin Portal (${user.role})`,
    });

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

// @route POST /api/auth/forgot-password (Sends 6-digit verification OTP via Email or SMS)
router.post('/forgot-password', async (req, res) => {
  try {
    const { email, phone, identifier, channel } = req.body;
    const rawTarget = String(identifier || email || phone || '').trim();
    const useSms = channel === 'sms' || channel === 'mobile' || (!rawTarget.includes('@') && Storage.normalizePhone(rawTarget).length === 10);

    if (!rawTarget) {
      return res.status(400).json({
        success: false,
        message: useSms
          ? 'Please provide your registered 10-digit mobile number.'
          : 'Please provide your registered email address.'
      });
    }

    const existing = await Storage.findUserByIdentifier(rawTarget);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: useSms
          ? 'No registered account found with this mobile number.'
          : 'No registered account found with this email address.'
      });
    }

    if (String(existing.role || '').toLowerCase() === 'manager') {
      return res.status(403).json({
        success: false,
        message: 'Manager accounts cannot self-reset passwords via OTP. Please contact or request a Head Administrator to approve your password reset.',
      });
    }

    const result = await Storage.setResetOtp(existing._id || existing.email);
    if (!result) {
      return res.status(404).json({
        success: false,
        message: 'No registered account found.'
      });
    }

    if (useSms) {
      const targetPhone = Storage.normalizePhone(existing.phone || rawTarget);
      if (targetPhone.length !== 10) {
        return res.status(400).json({
          success: false,
          message: 'No valid 10-digit mobile number is linked to this account. Please use Email OTP.'
        });
      }
      const smsRes = await sendSmsOtp(targetPhone, result.otp, 'Password Reset');
      if (!smsRes.success) {
        return res.status(400).json({
          success: false,
          message: smsRes.error || 'Failed to send password reset SMS OTP.'
        });
      }
      const maskedPhone = Storage.maskIdentifier(targetPhone, 'mobile');
      return res.json({
        success: true,
        channel: 'sms',
        maskedDestination: maskedPhone,
        message: `Password reset SMS OTP sent to ${maskedPhone}.`,
        smsSent: true
      });
    }

    const targetEmail = String(existing.email || rawTarget).toLowerCase();
    const emailResult = await sendPasswordResetOtpEmail(
      targetEmail,
      result.otp,
      result.user?.name || 'Valued User'
    );
    const maskedEmail = Storage.maskIdentifier(targetEmail, 'email');

    return res.json({
      success: true,
      channel: 'email',
      maskedDestination: maskedEmail,
      message: `Password reset OTP has been sent to ${maskedEmail}. Please check your email inbox.`,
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
    if (resolveUserStatus(user) !== 'active' || user.isBlocked || isUserAccessExpired(user)) {
      return res.status(403).json({ success: false, message: 'Account is suspended, blocked, or expired.' });
    }
    const token = generateToken(user, isAdminRole(user.role) ? '24h' : '365d');
    const safeUser = isAdminRole(user.role) ? await Storage.attachEffectivePermissions(user) : (() => {
      const o = typeof user.toObject === 'function' ? user.toObject() : { ...user };
      delete o.password;
      return o;
    })();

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

// @route POST /api/auth/reset-password (Verifies Email or SMS OTP & resets password)
router.post('/reset-password', async (req, res) => {
  try {
    const { identifier, email, phone, otp, newPassword } = req.body;
    const targetIdentifier = String(identifier || email || phone || '').trim();
    if (!targetIdentifier || !otp || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Email or Mobile Number, OTP, and New Password are required.'
      });
    }

    const existing = await Storage.findUserByIdentifier(targetIdentifier);
    if (existing && String(existing.role || '').toLowerCase() === 'manager') {
      return res.status(403).json({
        success: false,
        message: 'Manager accounts require Head Administrator approval for password resets.',
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters long.'
      });
    }

    const resetResult = await Storage.verifyOtpAndResetPassword(targetIdentifier, otp, newPassword);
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

// @route POST /api/auth/accept-invitation (Staff member sets private password via single-use expiring invite token)
router.post('/accept-invitation', async (req, res) => {
  try {
    const { email, token, newPassword } = req.body || {};
    const result = await Storage.acceptStaffInvitation({ email, token, newPassword });
    if (!result.success) {
      return res.status(400).json(result);
    }
    return res.json(result);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/auth/manager-reset-request (Manager requests Head approval for password reset)
router.post('/manager-reset-request', protect, adminOnly, async (req, res) => {
  try {
    if (String(req.user.role || '').toLowerCase() !== 'manager') {
      return res.status(400).json({ success: false, message: 'Only Manager accounts submit reset approval requests.' });
    }
    const result = await Storage.requestManagerPasswordReset(req.user._id, req.body?.reason || '');
    return res.json({
      success: true,
      message: 'Password reset request submitted to Head Administrators for approval.',
      ...result,
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

// @route POST /api/auth/manager-reset-complete (Completes Head-approved single-use expiring password reset)
router.post('/manager-reset-complete', async (req, res) => {
  try {
    const { token, email, newPassword } = req.body || {};
    const result = await Storage.completeManagerPasswordReset({ token, email, newPassword });
    if (!result.success) {
      return res.status(400).json(result);
    }
    return res.json(result);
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
    const actorRole = String(req.user?.role || '').toLowerCase();
    const isManager = actorRole === 'manager';

    // PDF Module 01 Rule: Managers CANNOT directly change own password or role/duties
    if (isManager && password && String(password).trim()) {
      await Storage.logAdminActivity({
        actionType: 'MANAGER_PASSWORD_CHANGE_DENIED',
        module: 'settings',
        outcome: 'Denied',
        reason: 'Managers cannot directly change their own password; Head approval required',
        sessionId: req.sessionId || '',
        requestId: req.requestId || '',
        actorId: String(req.user._id || ''),
        actorName: req.user.name || 'Manager',
        actorRole: 'manager',
        entityType: 'Staff',
        entityRef: req.user.email || '',
        summary: `Denied Manager "${req.user.name}" from changing own password directly`,
      }).catch(() => {});
      return res.status(403).json({
        success: false,
        message: 'Managers cannot change their own password directly. Please submit a password reset request for Head Administrator approval.',
      });
    }

    if (
      isManager &&
      (req.body.role !== undefined ||
        req.body.assignedModules !== undefined ||
        req.body.roleCategories !== undefined ||
        req.body.modulePermissions !== undefined ||
        req.body.accountStatus !== undefined)
    ) {
      await Storage.logAdminActivity({
        actionType: 'PRIVILEGE_ESCALATION_DENIED',
        module: 'settings',
        outcome: 'Denied',
        reason: 'Managers cannot modify their own role, status, or permissions',
        actorId: String(req.user._id || ''),
        actorName: req.user.name || 'Manager',
        actorRole: 'manager',
        entityType: 'Staff',
        entityRef: req.user.email || '',
        summary: `Denied Manager "${req.user.name}" from modifying own role/permissions`,
      }).catch(() => {});
      return res.status(403).json({
        success: false,
        message: 'Access Denied: Only Head Administrators can change roles, statuses, or permissions.',
      });
    }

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
      password: !isManager && password && String(password).trim() ? String(password) : null
    });

    if (!updatedUser) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const finalUser = isAdminRole(updatedUser.role)
      ? await Storage.attachEffectivePermissions(updatedUser)
      : updatedUser;
    const token = generateToken(finalUser, isAdminRole(finalUser.role) ? '24h' : '365d');
    return res.json({
      success: true,
      message: 'Profile updated successfully!',
      user: finalUser,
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

// @route POST /api/auth/send-delete-otp (Requests OTP to confirm account deletion - Customers only)
router.post('/send-delete-otp', protect, async (req, res) => {
  try {
    if (isAdminRole(req.user?.role)) {
      await Storage.logAdminActivity({
        actionType: 'STAFF_SELF_DELETE_DENIED',
        module: 'settings',
        outcome: 'Denied',
        reason: 'Staff accounts cannot self-delete via customer deletion OTP flow',
        actorId: String(req.user._id || ''),
        actorName: req.user.name || 'Staff',
        actorRole: req.user.role || 'manager',
        entityType: 'Staff',
        entityRef: req.user.email || '',
        summary: `Denied self-deletion request from ${req.user.role} "${req.user.name}"`,
      }).catch(() => {});
      return res.status(403).json({ success: false, message: 'Staff accounts cannot delete their own account. Contact a Head Administrator.' });
    }
    const result = await Storage.sendDeleteOtp(req.user._id);
    if (!result.success) {
      return res.status(400).json(result);
    }
    return res.json(result);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/auth/confirm-delete-account (Verifies OTP & processes deletion request - Customers only)
router.post('/confirm-delete-account', protect, async (req, res) => {
  try {
    if (isAdminRole(req.user?.role)) {
      return res.status(403).json({ success: false, message: 'Staff accounts cannot delete their own account.' });
    }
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

// @route GET /api/auth/users (Authorized Admin/Manager - view customer list only, excluding staff)
router.get('/users', protect, adminOnly, requirePermission('customers', 'view'), async (req, res) => {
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

// @route PUT /api/auth/users/:id/toggle-block (Head only - toggle customer block/unblock)
router.put('/users/:id/toggle-block', protect, headOnly, async (req, res) => {
  try {
    const updatedUser = await Storage.toggleBlockUser(req.params.id);
    if (!updatedUser) {
      return res.status(404).json({ success: false, message: 'Customer not found' });
    }
    await Storage.logAdminActivity({
      actionType: updatedUser.isBlocked ? 'CUSTOMER_BLOCKED' : 'CUSTOMER_ACTIVATED',
      module: 'customers',
      actorId: String(req.user._id || ''),
      actorName: req.user.name || 'Head',
      actorRole: req.user.role || 'head',
      entityType: 'Customer',
      entityId: String(updatedUser._id),
      entityRef: `${updatedUser.name || ''} (${updatedUser.email || ''})`,
      summary: `${updatedUser.isBlocked ? 'Blocked' : 'Activated'} customer "${updatedUser.name || updatedUser.email}"`,
      details: { previousValues: { isBlocked: !updatedUser.isBlocked }, updatedValues: { isBlocked: updatedUser.isBlocked } },
    });
    return res.json({
      success: true,
      message: updatedUser.isBlocked ? 'Customer blocked successfully' : 'Customer activated successfully',
      user: updatedUser
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

// @route DELETE /api/auth/users/:id (Head only - permanent delete customer)
router.delete('/users/:id', protect, headOnly, async (req, res) => {
  try {
    const target = await Storage.getUserById(req.params.id);
    const success = await Storage.deleteUser(req.params.id);
    if (!success) {
      return res.status(404).json({ success: false, message: 'Customer not found or cannot be deleted' });
    }
    await Storage.logAdminActivity({
      actionType: 'CUSTOMER_DELETED',
      module: 'customers',
      actorId: String(req.user._id || ''),
      actorName: req.user.name || 'Head',
      actorRole: req.user.role || 'head',
      entityType: 'Customer',
      entityId: String(req.params.id),
      entityRef: target ? `${target.name || ''} (${target.email || ''})` : String(req.params.id),
      summary: `Permanently deleted customer "${target?.name || target?.email || req.params.id}"`,
    });
    return res.json({
      success: true,
      message: 'Customer account permanently deleted'
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

module.exports = router;
