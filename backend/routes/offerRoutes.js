const express = require('express');
const router = express.Router();
const SpecialOffer = require('../models/SpecialOffer');
const { protect, adminOnly } = require('../middleware/authMiddleware');

// @route GET /api/offers
// @desc  Get special offer banner & review display settings
router.get('/', async (req, res) => {
  try {
    const settings = await SpecialOffer.findOne();
    return res.json({ success: true, settings: settings || null });
  } catch (err) {
    console.error('Error getting offer settings:', err);
    return res.status(500).json({ success: false, message: 'Server error fetching offer settings' });
  }
});

// @route PUT /api/offers
// @desc  Update offer & feedback showcase settings (Admin)
router.put('/', protect, adminOnly, async (req, res) => {
  try {
    let settings = await SpecialOffer.findOne();
    if (!settings) {
      settings = new SpecialOffer();
    }

    const {
      topStripText,
      freeDeliveryText,
      freeDeliveryThreshold,
      promoBadge,
      feedbackSectionVisible,
      feedbackMode
    } = req.body;

    if (topStripText !== undefined) settings.topStripText = topStripText;
    if (freeDeliveryText !== undefined) settings.freeDeliveryText = freeDeliveryText;
    if (freeDeliveryThreshold !== undefined) settings.freeDeliveryThreshold = Number(freeDeliveryThreshold);
    if (promoBadge !== undefined) settings.promoBadge = promoBadge;
    if (feedbackSectionVisible !== undefined) settings.feedbackSectionVisible = Boolean(feedbackSectionVisible);
    if (feedbackMode !== undefined) settings.feedbackMode = feedbackMode;

    await settings.save();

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
