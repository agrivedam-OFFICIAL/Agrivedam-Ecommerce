const express = require('express');
const router = express.Router();
const Storage = require('../services/storage');
const { protect, adminOnly } = require('../middleware/authMiddleware');

// @route GET /api/about
// @desc  Get about page content
router.get('/', async (req, res) => {
  try {
    const content = await Storage.getAboutContent();
    return res.json({ success: true, content });
  } catch (err) {
    console.error('Error fetching about content:', err);
    return res.status(500).json({ success: false, message: 'Server error fetching about content' });
  }
});

// @route PUT /api/about
// @desc  Update about page content (Admin only)
router.put('/', protect, adminOnly, async (req, res) => {
  try {
    const updated = await Storage.updateAboutContent(req.body);
    return res.json({
      success: true,
      message: 'About page content updated successfully!',
      content: updated
    });
  } catch (err) {
    console.error('Error updating about content:', err);
    return res.status(500).json({ success: false, message: 'Failed to update about content' });
  }
});

module.exports = router;
