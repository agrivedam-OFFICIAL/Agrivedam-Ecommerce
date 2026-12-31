const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const Storage = require('../services/storage');
const { protect, adminOnly, headOnly } = require('../middleware/authMiddleware');
const { MODULES, ACTIONS, LIFECYCLE_STATUSES, computeEffectivePermissions, getEffectiveAssignedModules, isHeadRole } = require('../utils/rbac');

// @route GET /api/admin/access/matrix-schema
router.get('/matrix-schema', protect, adminOnly, (req, res) => {
  return res.json({
    success: true,
    modules: MODULES,
    actions: ACTIONS,
    lifecycleStatuses: LIFECYCLE_STATUSES,
  });
});

// @route GET /api/admin/access/security-settings
router.get('/security-settings', protect, headOnly, async (req, res) => {
  try {
    const settings = await Storage.getSecuritySettings();
    return res.json({ success: true, settings });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route PUT /api/admin/access/security-settings
router.put('/security-settings', protect, headOnly, async (req, res) => {
  try {
    const settings = await Storage.updateSecuritySettings(req.body || {}, req.user);
    return res.json({ success: true, message: 'Security & alert settings updated.', settings });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

// @route POST /api/admin/access/heads/request-otp
// Head creates additional Head: requires requester re-authentication + single-use OTP to official company email
router.post('/heads/request-otp', protect, headOnly, async (req, res) => {
  try {
    const { currentPassword } = req.body || {};
    if (!currentPassword) {
      return res.status(400).json({
        success: false,
        message: 'Re-authentication required: please enter your current Head password.',
      });
    }
    const fullActor = await Storage.getUserByEmail(req.user.email);
    const isMatch = fullActor ? await bcrypt.compare(String(currentPassword), fullActor.password) : false;
    if (!isMatch) {
      await Storage.logAdminActivity({
        actionType: 'HEAD_REAUTH_FAILED',
        module: 'settings',
        outcome: 'Failed',
        reason: 'Invalid current password during Head creation OTP request',
        sessionId: req.sessionId || '',
        requestId: req.requestId || '',
        actorId: String(req.user._id || ''),
        actorName: req.user.name || 'Head',
        actorRole: req.user.role || 'head',
        entityType: 'Auth',
        entityRef: req.user.email,
        summary: `Failed Head re-authentication attempt before creating a new Head Administrator`,
      });
      return res.status(401).json({ success: false, message: 'Current Head password is incorrect.' });
    }

    const result = await Storage.requestOfficialCompanyOtp({
      purpose: 'CREATE_HEAD',
      requesterName: req.user.name || 'Head Administrator',
    });
    if (!result.success) {
      return res.status(400).json(result);
    }
    return res.json(result);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/admin/access/heads
// Verifies re-auth + official company email OTP and creates a new Head Administrator
router.post('/heads', protect, headOnly, async (req, res) => {
  try {
    const { currentPassword, otp, name, email, password, phone, employeeId, sendInvite } = req.body || {};
    if (!currentPassword || !otp || !name || !email || (!sendInvite && !password)) {
      return res.status(400).json({
        success: false,
        message: 'Re-authentication password, Official Email OTP, Name, Email, and Password (or Expiring Invitation) are required.',
      });
    }

    const fullActor = await Storage.getUserByEmail(req.user.email);
    const isMatch = fullActor ? await bcrypt.compare(String(currentPassword), fullActor.password) : false;
    if (!isMatch) {
      await Storage.logAdminActivity({
        actionType: 'HEAD_CREATION_DENIED',
        module: 'settings',
        outcome: 'Failed',
        reason: 'Invalid Head re-authentication password',
        actorId: String(req.user._id || ''),
        actorName: req.user.name || 'Head',
        actorRole: req.user.role || 'head',
        entityType: 'Staff',
        entityRef: String(email || ''),
        summary: `Rejected Head creation for "${email}" due to failed re-authentication`,
      });
      return res.status(401).json({ success: false, message: 'Current Head password verification failed.' });
    }

    const otpCheck = await Storage.verifyOfficialCompanyOtp({ otp, purpose: 'CREATE_HEAD' });
    if (!otpCheck.success) {
      await Storage.logAdminActivity({
        actionType: 'HEAD_CREATION_OTP_FAILED',
        module: 'settings',
        outcome: 'Failed',
        reason: otpCheck.message,
        actorId: String(req.user._id || ''),
        actorName: req.user.name || 'Head',
        actorRole: req.user.role || 'head',
        entityType: 'Staff',
        entityRef: String(email || ''),
        summary: `Rejected Head creation for "${email}" — invalid or expired official company email OTP`,
      });
      return res.status(403).json({ success: false, message: otpCheck.message });
    }

    const newHead = await Storage.createHeadAdministrator(
      { name, email, password, phone, employeeId, sendInvite: Boolean(sendInvite) },
      req.user
    );
    return res.status(201).json({
      success: true,
      message: sendInvite
        ? `Expiring invitation created for Head Administrator "${newHead.name}".`
        : `New Head Administrator "${newHead.name}" activated successfully.`,
      head: newHead,
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

// @route GET /api/admin/access/staff
router.get('/staff', protect, headOnly, async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const staff = await Storage.getStaffAccounts();
    const heads = staff.filter((s) => isHeadRole(s.role));
    const managers = staff.filter((s) => String(s.role || '').toLowerCase() === 'manager');
    const activeHeadCount = await Storage.countActiveHeads();
    return res.json({
      success: true,
      staff,
      heads,
      managers,
      activeHeadCount,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/admin/access/preview-effective
router.post('/preview-effective', protect, headOnly, async (req, res) => {
  try {
    const { roleCategories = [], modulePermissions = {} } = req.body || {};
    const categories = await Storage.getRoleCategories({ includeArchived: false });
    const effectivePermissions = computeEffectivePermissions(
      { role: 'manager', roleCategories, modulePermissions },
      categories
    );
    return res.json({
      success: true,
      effectivePermissions,
      assignedModules: getEffectiveAssignedModules(effectivePermissions),
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

// @route POST /api/admin/access/managers
router.post('/managers', protect, headOnly, async (req, res) => {
  try {
    const manager = await Storage.createManagerAccount(req.body || {}, req.user);
    return res.status(201).json({
      success: true,
      message: `Manager "${manager.name}" created with duty-based permissions.`,
      manager,
    });
  } catch (error) {
    return res.status(error.statusCode || 400).json({ success: false, message: error.message });
  }
});

// @route PUT /api/admin/access/managers/:id
router.put('/managers/:id', protect, headOnly, async (req, res) => {
  try {
    const manager = await Storage.updateManagerAccess(req.params.id, req.body || {}, req.user);
    if (!manager) {
      return res.status(404).json({ success: false, message: 'Manager not found.' });
    }
    return res.json({
      success: true,
      message: `Updated access permissions for "${manager.name}". Active sessions invalidated for immediate enforcement.`,
      manager,
    });
  } catch (error) {
    return res.status(error.statusCode || 400).json({ success: false, message: error.message });
  }
});

// @route PUT /api/admin/access/staff/:id/status
router.put('/staff/:id/status', protect, headOnly, async (req, res) => {
  try {
    const { status, reason } = req.body || {};
    const updated = await Storage.updateStaffLifecycleStatus(req.params.id, status, reason, req.user);
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Staff account not found.' });
    }
    return res.json({
      success: true,
      message: `Account status updated to "${updated.accountStatus}".`,
      staff: updated,
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

// @route DELETE /api/admin/access/staff/:id
router.delete('/staff/:id', protect, headOnly, async (req, res) => {
  try {
    const result = await Storage.deleteStaffAccount(req.params.id, req.body?.reason || '', req.user);
    if (!result.success) {
      return res.status(400).json(result);
    }
    return res.json({
      success: true,
      message: 'Staff account removed cleanly; historical audit and financial records preserved.',
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

// @route POST /api/admin/access/managers/:id/approve-reset
router.post('/managers/:id/approve-reset', protect, headOnly, async (req, res) => {
  try {
    const { expiresMinutes } = req.body || {};
    const result = await Storage.approveManagerPasswordReset(req.params.id, { expiresMinutes }, req.user);
    return res.json({
      success: true,
      message: `Single-use expiring password reset link issued for ${result.name}.`,
      ...result,
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

// @route GET /api/admin/access/categories
router.get('/categories', protect, adminOnly, async (req, res) => {
  try {
    const includeArchived = req.query.includeArchived === 'true' && isHeadRole(req.user.role);
    const categories = await Storage.getRoleCategories({ includeArchived });
    return res.json({ success: true, categories });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/admin/access/categories
router.post('/categories', protect, headOnly, async (req, res) => {
  try {
    const category = await Storage.createRoleCategory(req.body || {}, req.user);
    return res.status(201).json({
      success: true,
      message: `Custom category "${category.name}" created.`,
      category,
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

// @route PUT /api/admin/access/categories/:id
router.put('/categories/:id', protect, headOnly, async (req, res) => {
  try {
    const category = await Storage.updateRoleCategory(req.params.id, req.body || {}, req.user);
    if (!category) {
      return res.status(404).json({ success: false, message: 'Role category not found.' });
    }
    return res.json({
      success: true,
      message: `Category "${category.name}" updated.`,
      category,
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

// @route GET /api/admin/access/notifications
router.get('/notifications', protect, headOnly, async (req, res) => {
  try {
    const notifications = await Storage.getHeadNotifications({
      actorId: req.user._id,
      limit: req.query.limit || 80,
    });
    const unreadCount = notifications.filter((n) => !n.isRead).length;
    return res.json({ success: true, notifications, unreadCount });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route PUT /api/admin/access/notifications/read-all
router.put('/notifications/read-all', protect, headOnly, async (req, res) => {
  try {
    const result = await Storage.markAllHeadNotificationsRead(req.user._id);
    return res.json(result);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route PUT /api/admin/access/notifications/:id/read
router.put('/notifications/:id/read', protect, headOnly, async (req, res) => {
  try {
    const result = await Storage.markHeadNotificationRead(req.params.id, req.user._id);
    return res.json(result);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route DELETE /api/admin/access/notifications
router.delete('/notifications', protect, headOnly, async (req, res) => {
  try {
    const result = await Storage.deleteAllHeadNotifications();
    return res.json(result);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route DELETE /api/admin/access/notifications/:id
router.delete('/notifications/:id', protect, headOnly, async (req, res) => {
  try {
    const result = await Storage.deleteHeadNotification(req.params.id);
    return res.json(result);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/admin/access/mfa/setup (Generates individual TOTP MFA secret & URI for current Head/Staff)
router.post('/mfa/setup', protect, adminOnly, async (req, res) => {
  try {
    const result = await Storage.setupMfa(req.user._id);
    return res.json(result);
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

// @route POST /api/admin/access/mfa/enable (Verifies 6-digit TOTP & enables individual MFA)
router.post('/mfa/enable', protect, adminOnly, async (req, res) => {
  try {
    const { totpCode } = req.body || {};
    const result = await Storage.enableMfa(req.user._id, totpCode);
    if (!result.success) return res.status(400).json(result);
    return res.json(result);
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

// @route POST /api/admin/access/mfa/disable
router.post('/mfa/disable', protect, adminOnly, async (req, res) => {
  try {
    const result = await Storage.disableMfa(req.user._id);
    if (!result.success) return res.status(400).json(result);
    return res.json(result);
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

module.exports = router;
