const express = require('express');
const router = express.Router();
const Storage = require('../services/storage');
const { protect, adminOnly, requirePermission } = require('../middleware/authMiddleware');

// @route GET /api/hero
// @desc  Get all 4 hero slides
router.get('/', async (req, res) => {
  try {
    const slides = await Storage.getHeroSlides();
    return res.json({ success: true, slides });
  } catch (err) {
    console.error('Error fetching hero slides:', err);
    return res.status(500).json({ success: false, message: 'Server error fetching hero slides' });
  }
});

// @route PUT /api/hero/:slideNumber
// @desc  Update a single hero slide by slideNumber (1, 2, 3, or 4)
router.put('/:slideNumber', protect, adminOnly, requirePermission('media_farms', 'edit'), async (req, res) => {
  try {
    const { slideNumber } = req.params;
    const {
      mediaType,
      mediaUrl,
      mobileMediaType,
      mobileMediaUrl,
      subheading,
      heading,
      description,
      buttonText,
      buttonLink,
      isActive
    } = req.body;
    
    if (!heading || !description) {
      return res.status(400).json({ success: false, message: 'Heading and description are required' });
    }

    const updated = await Storage.updateHeroSlide(slideNumber, {
      mediaType: mediaType || 'image',
      mediaUrl: mediaUrl || '',
      mobileMediaType: mobileMediaType || '',
      mobileMediaUrl: mobileMediaUrl || '',
      subheading: subheading || '',
      heading,
      description,
      buttonText: buttonText || 'Shop Natural Products',
      buttonLink: buttonLink || '/products',
      isActive: isActive !== false
    });

    return res.json({
      success: true,
      message: `Slide #${slideNumber} updated successfully!`,
      slide: updated
    });
  } catch (err) {
    console.error('Error updating hero slide:', err);
    return res.status(500).json({ success: false, message: 'Failed to update hero slide' });
  }
});

// @route DELETE /api/hero/:slideNumber
// @desc  Delete / clear a single hero slide by slideNumber (1, 2, 3, or 4)
router.delete('/:slideNumber', protect, adminOnly, requirePermission('media_farms', 'delete'), async (req, res) => {
  try {
    const { slideNumber } = req.params;
    await Storage.deleteHeroSlide(slideNumber);
    return res.json({
      success: true,
      message: `Slide #${slideNumber} deleted successfully!`
    });
  } catch (err) {
    console.error('Error deleting hero slide:', err);
    return res.status(500).json({ success: false, message: 'Failed to delete hero slide' });
  }
});

module.exports = router;
