const express = require('express');
const router = express.Router();
const Storage = require('../services/storage');
const { protect, adminOnly, requirePermission } = require('../middleware/authMiddleware');

// @route POST /api/subscribers
// @desc  Public endpoint - guests & logged-in users can subscribe with email without logging in
router.post('/', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    }

    const source = String(req.body?.source || 'footer_newsletter').trim() || 'footer_newsletter';
    const result = await Storage.subscribeEmail({ email, source });

    return res.status(result.alreadySubscribed ? 200 : 201).json({
      success: true,
      alreadySubscribed: Boolean(result.alreadySubscribed),
      message: 'Subscribed Agrivedam',
      subscriber: result.subscriber,
    });
  } catch (err) {
    console.error('Subscriber POST error:', err);
    return res.status(500).json({ success: false, message: 'Failed to save subscription. Please try again.' });
  }
});

// @route GET /api/subscribers
// @desc  Admin endpoint - list all subscribed emails sorted newest first
router.get('/', protect, adminOnly, requirePermission('customers', 'view'), async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    const subscribers = await Storage.getSubscribers();
    return res.json({
      success: true,
      count: subscribers.length,
      subscribers,
    });
  } catch (err) {
    console.error('Subscriber GET error:', err);
    return res.status(500).json({ success: false, message: 'Failed to load subscribed users' });
  }
});

// @route DELETE /api/subscribers/:id
// @desc  Admin endpoint - remove a subscriber from database
router.delete('/:id', protect, adminOnly, requirePermission('customers', 'delete'), async (req, res) => {
  try {
    const deleted = await Storage.deleteSubscriber(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Subscriber not found' });
    }
    return res.json({ success: true, message: 'Subscriber removed successfully' });
  } catch (err) {
    console.error('Subscriber DELETE error:', err);
    return res.status(500).json({ success: false, message: 'Failed to delete subscriber' });
  }
});

module.exports = router;
