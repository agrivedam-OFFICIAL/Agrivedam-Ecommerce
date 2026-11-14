const express = require('express');
const router = express.Router();
const Storage = require('../services/storage');
const { protect, adminOnly } = require('../middleware/authMiddleware');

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
