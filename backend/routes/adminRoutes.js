const express = require('express');
const router = express.Router();
const Storage = require('../services/storage');
const { protect, adminOnly, headOnly, requirePermission, HEAD_ROLES } = require('../middleware/authMiddleware');
const { hasEffectivePermission } = require('../utils/rbac');

// @route GET /api/admin/stats
router.get('/stats', protect, adminOnly, async (req, res) => {
  try {
    const isHead = HEAD_ROLES.includes(String(req.user?.role || '').toLowerCase());
    const canViewProducts = isHead || hasEffectivePermission(req.user, [], 'products', 'view');
    const canViewOrders = isHead || hasEffectivePermission(req.user, [], 'orders', 'view');
    const canViewSales = isHead || hasEffectivePermission(req.user, [], 'sales', 'view');

    const stats = await Storage.getAdminStats();
    const recentOrders = canViewOrders ? (await Storage.getOrders()).slice(0, 5) : [];
    const allProducts = canViewProducts ? await Storage.getProducts() : [];
    const outOfStockItems = allProducts.filter(
      (p) => Number(p.stock) <= 0 || p.inStock === false || p.stockStatus === 'Out of Stock'
    );
    const lowStockItems = allProducts.filter((p) => {
      const stock = Number(p.stock || 0);
      const threshold = Number(p.minStockAlert ?? 10);
      return stock > 0 && stock <= threshold;
    });

    const scopedStats = isHead
      ? stats
      : {
          totalOrders: canViewOrders ? stats.totalOrders : 0,
          totalRevenue: canViewSales ? stats.totalRevenue : 0,
          totalProducts: canViewProducts ? stats.totalProducts : 0,
          lowStockCount: canViewProducts ? stats.lowStockCount : 0,
          outOfStockCount: canViewProducts ? stats.outOfStockCount : 0,
        };

    return res.json({
      success: true,
      stats: scopedStats,
      recentOrders,
      lowStockItems,
      outOfStockItems
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route GET /api/admin/dashboard-overview
router.get('/dashboard-overview', protect, adminOnly, async (req, res) => {
  try {
    const result = await Storage.getDashboardOverview({
      queryParams: req.query,
      user: req.user,
    });
    if (!result.success) {
      return res.status(400).json(result);
    }
    return res.json(result);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

function assertAlertModuleAccess(req, res) {
  const role = String(req.user?.role || '').toLowerCase();
  if (HEAD_ROLES.includes(role)) return true;
  const key = String(req.params.alertKey || '').toLowerCase();
  const neededModule = (key.startsWith('lowstock_') || key.startsWith('outofstock_')) ? 'products' : 'orders';
  if (!hasEffectivePermission(req.user, [], neededModule, 'edit')) {
    Storage.logAdminActivity({
      actionType: 'PERMISSION_DENIED',
      module: neededModule,
      outcome: 'Denied',
      reason: `Missing ${neededModule}:edit permission for alert action`,
      actorId: String(req.user?._id || ''),
      actorName: req.user?.name || 'Manager',
      actorRole: role,
      entityType: 'Alert',
      entityRef: key,
      summary: `Denied Manager "${req.user?.name}" from modifying alert "${key}"`,
    }).catch(() => {});
    res.status(403).json({ success: false, message: `Access denied: Missing ${neededModule}:edit permission for this alert.` });
    return false;
  }
  return true;
}

// @route PUT /api/admin/alerts/:alertKey/read
router.put('/alerts/:alertKey/read', protect, adminOnly, async (req, res) => {
  try {
    if (!assertAlertModuleAccess(req, res)) return;
    const { category } = req.body || {};
    const result = await Storage.markAlertRead(req.params.alertKey, category, req.user);
    return res.json(result);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route PUT /api/admin/alerts/:alertKey/resolve
router.put('/alerts/:alertKey/resolve', protect, adminOnly, async (req, res) => {
  try {
    if (!assertAlertModuleAccess(req, res)) return;
    const { category } = req.body || {};
    const result = await Storage.resolveAlert(req.params.alertKey, category, req.user);
    if (!result.success) {
      return res.status(400).json(result);
    }
    return res.json(result);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/admin/dashboard-export-log
router.post('/dashboard-export-log', protect, adminOnly, async (req, res) => {
  try {
    const isHead = HEAD_ROLES.includes(String(req.user?.role || '').toLowerCase());
    if (!isHead && !hasEffectivePermission(req.user, [], 'dashboard', 'export') && !hasEffectivePermission(req.user, [], 'sales', 'export')) {
      return res.status(403).json({ success: false, message: 'Access Denied: Missing export permission.' });
    }
    const { range, startDate, endDate, fileName, totalOrders } = req.body || {};
    const log = await Storage.logAdminActivity({
      actionType: 'EXPORT',
      module: 'dashboard',
      outcome: 'Success',
      actorId: String(req.user._id || ''),
      actorName: req.user.name || 'Admin',
      actorRole: req.user.role || 'admin',
      entityType: 'Dashboard',
      entityId: range || 'monthly',
      entityRef: fileName || 'Agrivedam_Dashboard_Report.xlsx',
      summary: `Exported Dashboard Excel (${range || 'monthly'}: ${startDate || ''} to ${endDate || ''})`,
      details: { range, startDate, endDate, fileName, totalOrders },
    });
    return res.json({ success: true, log });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route GET /api/admin/activity-logs
// Head sees all audit events with full filters; Manager can view own activity summary ONLY (cannot view others' logs)
router.get('/activity-logs', protect, adminOnly, async (req, res) => {
  try {
    const { actionType, module: modFilter, outcome, actorId, startDate, endDate, search, limit } = req.query;
    const role = String(req.user.role || '').toLowerCase();
    const isHead = HEAD_ROLES.includes(role);

    const logs = await Storage.getAdminActivityLogs({
      actionType,
      module: modFilter,
      outcome,
      actorId: isHead ? actorId : String(req.user._id),
      startDate,
      endDate,
      search,
      limit,
    });
    return res.json({ success: true, count: logs.length, logs, scope: isHead ? 'all' : 'self' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// Tamper-resistance: Reject ANY attempt (even by Head!) to alter or erase audit logs
async function rejectAuditTamper(req, res) {
  await Storage.logAdminActivity({
    actionType: 'AUDIT_LOG_TAMPER_ATTEMPT',
    module: 'settings',
    outcome: 'Denied',
    reason: 'Audit logs are strictly append-only and immutable',
    sessionId: req.sessionId || '',
    requestId: req.requestId || '',
    actorId: String(req.user?._id || ''),
    actorName: req.user?.name || 'Unknown',
    actorRole: req.user?.role || 'unknown',
    entityType: 'AdminActivityLog',
    entityRef: `${req.method} ${req.originalUrl}`,
    summary: `Blocked attempt by ${req.user?.name || 'user'} to modify/delete immutable audit logs`,
  }).catch(() => {});
  return res.status(403).json({
    success: false,
    message: 'Access Denied: Activity logs are strictly append-only and cannot be edited or erased.',
  });
}
// @route DELETE /api/admin/activity-logs (Delete all activity logs)
router.delete('/activity-logs', protect, adminOnly, requirePermission('settings', 'delete'), async (req, res) => {
  try {
    const deletedCount = await Storage.deleteAllAdminActivityLogs();
    return res.json({
      success: true,
      deletedCount,
      message: 'All activity logs deleted successfully!',
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route DELETE /api/admin/activity-logs/:id (Delete single activity log)
router.delete('/activity-logs/:id', protect, adminOnly, requirePermission('settings', 'delete'), async (req, res) => {
  try {
    const ok = await Storage.deleteAdminActivityLog(req.params.id);
    if (!ok) {
      return res.status(404).json({ success: false, message: 'Activity log not found.' });
    }
    return res.json({
      success: true,
      message: 'Activity log deleted successfully!',
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/activity-logs', protect, adminOnly, rejectAuditTamper);
router.put('/activity-logs/:id', protect, adminOnly, rejectAuditTamper);
router.patch('/activity-logs/:id', protect, adminOnly, rejectAuditTamper);

// @route GET /api/admin/delivery-settings
router.get('/delivery-settings', async (req, res) => {
  try {
    const settings = await Storage.getDeliverySettings();
    return res.json({ success: true, settings });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route PUT /api/admin/delivery-settings
router.put('/delivery-settings', protect, adminOnly, requirePermission('content', 'edit'), async (req, res) => {
  try {
    const { freeDeliveryThreshold, standardDeliveryCharge } = req.body;
    const settings = await Storage.updateDeliverySettings({
      freeDeliveryThreshold,
      standardDeliveryCharge
    });
    return res.json({
      success: true,
      message: 'Delivery settings updated successfully!',
      settings
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
