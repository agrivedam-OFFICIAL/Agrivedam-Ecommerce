const express = require('express');
const router = express.Router();
const Storage = require('../services/storage');
const { protect, adminOnly, HEAD_ROLES } = require('../middleware/authMiddleware');

// @route GET /api/admin/stats
router.get('/stats', protect, adminOnly, async (req, res) => {
  try {
    const stats = await Storage.getAdminStats();
    const recentOrders = (await Storage.getOrders()).slice(0, 5);
    const allProducts = await Storage.getProducts();
    const outOfStockItems = allProducts.filter(
      (p) => Number(p.stock) <= 0 || p.inStock === false || p.stockStatus === 'Out of Stock'
    );
    const lowStockItems = allProducts.filter((p) => {
      const stock = Number(p.stock || 0);
      const threshold = Number(p.minStockAlert ?? 10);
      return stock > 0 && stock <= threshold;
    });

    return res.json({
      success: true,
      stats,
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
  const assigned = Array.isArray(req.user?.assignedModules) ? req.user.assignedModules : [];
  if (assigned.length > 0 && !assigned.includes(neededModule)) {
    res.status(403).json({ success: false, message: `Access denied: Missing ${neededModule} permission for this alert.` });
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
    const { range, startDate, endDate, fileName, totalOrders } = req.body || {};
    const log = await Storage.logAdminActivity({
      actionType: 'EXPORT',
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
router.get('/activity-logs', protect, adminOnly, async (req, res) => {
  try {
    const { actionType, limit } = req.query;
    let logs = await Storage.getAdminActivityLogs({ actionType, limit });
    const role = String(req.user.role || '').toLowerCase();
    if (!HEAD_ROLES.includes(role)) {
      logs = logs.filter((l) => String(l.actorId) === String(req.user._id) || l.entityType !== 'Auth');
    }
    return res.json({ success: true, count: logs.length, logs });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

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
router.put('/delivery-settings', protect, adminOnly, async (req, res) => {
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
