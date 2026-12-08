const express = require('express');
const router = express.Router();
const Storage = require('../services/storage');
const { protect, adminOnly, requirePermission } = require('../middleware/authMiddleware');

// @route GET /api/offers
// @desc  Get special offer banner & review display settings
router.get('/', async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    const settings = await Storage.getOfferSettings();
    return res.json({ success: true, settings: settings || null });
  } catch (err) {
    console.error('Error getting offer settings:', err);
    return res.status(500).json({ success: false, message: 'Server error fetching offer settings' });
  }
});

// @route PUT /api/offers
// @desc  Update offer & feedback showcase settings (Admin)
router.put('/', protect, adminOnly, requirePermission('content', 'edit'), async (req, res) => {
  try {
    const settings = await Storage.updateOfferSettings(req.body || {});

    return res.json({
      success: true,
      message: 'Offer & feedback settings updated successfully!',
      settings
    });
  } catch (err) {
    console.error('Error updating offer settings:', err);
    return res.status(500).json({ success: false, message: 'Server error updating offer settings' });
  }
});

module.exports = router;
