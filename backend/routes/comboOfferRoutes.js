const express = require('express');
const router = express.Router();
const Storage = require('../services/storage');
const { protect, adminOnly, requirePermission } = require('../middleware/authMiddleware');

// @route GET /api/combo-offers
// @desc  Public active Discounts & Vedic Combo Offers with live product pricing
router.get('/', async (req, res) => {
  try {
    const offers = await Storage.getComboOffers({ includeInactive: false });
    return res.json({ success: true, offers });
  } catch (err) {
    console.error('Error fetching public combo offers:', err);
    return res.status(500).json({ success: false, message: 'Failed to load combo offers' });
  }
});

// @route POST /api/combo-offers/evaluate-cart
// @desc  Calculate applicable Discounts & Vedic Combo savings for cart items
router.post('/evaluate-cart', async (req, res) => {
  try {
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    const evaluation = await Storage.evaluateCartComboOffers(items);
    return res.json({ success: true, ...evaluation });
  } catch (err) {
    console.error('Error evaluating cart combo offers:', err);
    return res.status(500).json({ success: false, message: 'Failed to evaluate combo offers' });
  }
});

// @route GET /api/combo-offers/admin
// @desc  Admin view of all Discounts & Vedic Combo Offers
router.get('/admin', protect, adminOnly, requirePermission('content', 'view'), async (req, res) => {
  try {
    const offers = await Storage.getComboOffers({ includeInactive: true });
    return res.json({ success: true, offers });
  } catch (err) {
    console.error('Error fetching admin combo offers:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch combo offers' });
  }
});

// @route POST /api/combo-offers
// @desc  Create a Discounts & Vedic Combo Offer
router.post('/', protect, adminOnly, requirePermission('content', 'add'), async (req, res) => {
  try {
    const offer = await Storage.createComboOffer(req.body || {}, req.user);
    return res.status(201).json({
      success: true,
      message: 'Discounts & Vedic Combo Offer created successfully!',
      offer,
    });
  } catch (err) {
    const code = err.statusCode || 500;
    console.error('Error creating combo offer:', err);
    return res.status(code).json({ success: false, message: err.message || 'Failed to create combo offer' });
  }
});

// @route PUT /api/combo-offers/:id
// @desc  Update a Discounts & Vedic Combo Offer
router.put('/:id', protect, adminOnly, requirePermission('content', 'edit'), async (req, res) => {
  try {
    const offer = await Storage.updateComboOffer(req.params.id, req.body || {}, req.user);
    if (!offer) {
      return res.status(404).json({ success: false, message: 'Combo offer not found' });
    }
    return res.json({
      success: true,
      message: 'Combo offer updated successfully!',
      offer,
    });
  } catch (err) {
    console.error('Error updating combo offer:', err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to update combo offer' });
  }
});

// @route DELETE /api/combo-offers/:id
// @desc  Delete a Discounts & Vedic Combo Offer
router.delete('/:id', protect, adminOnly, requirePermission('content', 'delete'), async (req, res) => {
  try {
    const deleted = await Storage.deleteComboOffer(req.params.id, req.user);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Combo offer not found' });
    }
    return res.json({ success: true, message: 'Combo offer deleted successfully!' });
  } catch (err) {
    console.error('Error deleting combo offer:', err);
    return res.status(500).json({ success: false, message: 'Failed to delete combo offer' });
  }
});

module.exports = router;
