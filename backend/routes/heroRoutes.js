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
      mobileImageAlt,
      mobileHotspot,
      desktopLayout,
      subheading,
      heading,
      description,
      buttonText,
      buttonLink,
      isActive
    } = req.body;

    const clampPct = (val, fallback) => {
      const n = Number(val);
      if (!Number.isFinite(n)) return fallback;
      return Math.min(100, Math.max(0, Math.round(n * 10) / 10));
    };

    const clampNum = (val, min, max, fallback) => {
      const n = Number(val);
      if (!Number.isFinite(n)) return fallback;
      return Math.min(max, Math.max(min, Math.round(n * 10) / 10));
    };

    const cleanColor = (val, fallback) => {
      const s = String(val || '').trim();
      return /^#[0-9a-fA-F]{3,8}$/.test(s) ? s : fallback;
    };

    const rawDl = desktopLayout && typeof desktopLayout === 'object' ? desktopLayout : {};
    const sanitizedDesktopLayout = {
      showBadge: rawDl.showBadge !== false,
      showHeading: rawDl.showHeading !== false,
      showDescription: rawDl.showDescription !== false,
      showButton: rawDl.showButton !== false,
      badgeLeft: clampPct(rawDl.badgeLeft, 5),
      badgeTop: clampPct(rawDl.badgeTop, 14),
      headingLeft: clampPct(rawDl.headingLeft, 5),
      headingTop: clampPct(rawDl.headingTop, 23),
      descriptionLeft: clampPct(rawDl.descriptionLeft, 5),
      descriptionTop: clampPct(rawDl.descriptionTop, 52),
      buttonLeft: clampPct(rawDl.buttonLeft, 5),
      buttonTop: clampPct(rawDl.buttonTop, 72),
      maxWidthPct: clampNum(rawDl.maxWidthPct, 10, 60, 29),
      textColor: cleanColor(rawDl.textColor, '#01422E'),
      buttonBgColor: cleanColor(rawDl.buttonBgColor, '#01422E'),
      buttonTextColor: cleanColor(rawDl.buttonTextColor, '#FFFFFF'),
      buttonWidth: clampNum(rawDl.buttonWidth, 80, 320, 150),
      buttonHeight: clampNum(rawDl.buttonHeight, 28, 72, 44),
      buttonRadius: clampNum(rawDl.buttonRadius, 0, 40, 10),
    };

    const sanitizedHotspot = mobileHotspot && typeof mobileHotspot === 'object'
      ? {
          enabled: mobileHotspot.enabled !== false,
          left: clampPct(mobileHotspot.left, 3.8),
          top: clampPct(mobileHotspot.top, 60.7),
          width: clampPct(mobileHotspot.width, 16.8),
          height: clampPct(mobileHotspot.height, 7),
          link: String(mobileHotspot.link !== undefined ? mobileHotspot.link : '/products').trim() || '/products',
          ariaLabel: String(mobileHotspot.ariaLabel || 'Shop Now').trim() || 'Shop Now',
        }
      : {
          enabled: true,
          left: 3.8,
          top: 60.7,
          width: 16.8,
          height: 7,
          link: '/products',
          ariaLabel: 'Shop Now',
        };
    
    const updated = await Storage.updateHeroSlide(slideNumber, {
      mediaType: mediaType || 'image',
      mediaUrl: mediaUrl || '',
      mobileMediaType: mobileMediaType || '',
      mobileMediaUrl: mobileMediaUrl || '',
      mobileImageAlt: String(mobileImageAlt || '').trim(),
      mobileHotspot: sanitizedHotspot,
      desktopLayout: sanitizedDesktopLayout,
      subheading: subheading || '',
      heading: heading || '',
      description: description || '',
      buttonText: buttonText || '',
      buttonLink: buttonLink || '',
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
