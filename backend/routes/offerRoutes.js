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
      feedbackMode,
      homeIntroTag,
      homeIntroTitle,
      homeIntroSubtitle,
      categoriesTag,
      categoriesTitle,
      categoriesSubtitle,
      bestsellersTag,
      bestsellersTitle,
      bestsellersSubtitle,
      bestSellingTag,
      bestSellingTitle,
      bestSellingSubtitle,
      videoReviewsTag,
      videoReviewsTitle,
      videoReviewsSubtitle,
      newArrivalsTag,
      newArrivalsTitle,
      newArrivalsSubtitle,
      onlyForYouTag,
      onlyForYouTitle,
      onlyForYouSubtitle,
      customerReviewsTag,
      customerReviewsTitle,
      customerReviewsSubtitle,
      footerBgImage,
      footerDescription,
      footerCopyright
    } = req.body;

    if (topStripText !== undefined) settings.topStripText = topStripText;
    if (freeDeliveryText !== undefined) settings.freeDeliveryText = freeDeliveryText;
    if (freeDeliveryThreshold !== undefined) settings.freeDeliveryThreshold = Number(freeDeliveryThreshold);
    if (promoBadge !== undefined) settings.promoBadge = promoBadge;
    if (feedbackSectionVisible !== undefined) settings.feedbackSectionVisible = Boolean(feedbackSectionVisible);
    if (feedbackMode !== undefined) settings.feedbackMode = feedbackMode;

    if (homeIntroTag !== undefined) settings.homeIntroTag = homeIntroTag;
    if (homeIntroTitle !== undefined) settings.homeIntroTitle = homeIntroTitle;
    if (homeIntroSubtitle !== undefined) settings.homeIntroSubtitle = homeIntroSubtitle;

    if (categoriesTag !== undefined) settings.categoriesTag = categoriesTag;
    if (categoriesTitle !== undefined) settings.categoriesTitle = categoriesTitle;
    if (categoriesSubtitle !== undefined) settings.categoriesSubtitle = categoriesSubtitle;

    if (bestsellersTag !== undefined) settings.bestsellersTag = bestsellersTag;
    if (bestsellersTitle !== undefined) settings.bestsellersTitle = bestsellersTitle;
    if (bestsellersSubtitle !== undefined) settings.bestsellersSubtitle = bestsellersSubtitle;

    if (bestSellingTag !== undefined) settings.bestSellingTag = bestSellingTag;
    if (bestSellingTitle !== undefined) settings.bestSellingTitle = bestSellingTitle;
    if (bestSellingSubtitle !== undefined) settings.bestSellingSubtitle = bestSellingSubtitle;

    if (videoReviewsTag !== undefined) settings.videoReviewsTag = videoReviewsTag;
    if (videoReviewsTitle !== undefined) settings.videoReviewsTitle = videoReviewsTitle;
    if (videoReviewsSubtitle !== undefined) settings.videoReviewsSubtitle = videoReviewsSubtitle;

    if (newArrivalsTag !== undefined) settings.newArrivalsTag = newArrivalsTag;
    if (newArrivalsTitle !== undefined) settings.newArrivalsTitle = newArrivalsTitle;
    if (newArrivalsSubtitle !== undefined) settings.newArrivalsSubtitle = newArrivalsSubtitle;

    if (onlyForYouTag !== undefined) settings.onlyForYouTag = onlyForYouTag;
    if (onlyForYouTitle !== undefined) settings.onlyForYouTitle = onlyForYouTitle;
    if (onlyForYouSubtitle !== undefined) settings.onlyForYouSubtitle = onlyForYouSubtitle;

    if (customerReviewsTag !== undefined) settings.customerReviewsTag = customerReviewsTag;
    if (customerReviewsTitle !== undefined) settings.customerReviewsTitle = customerReviewsTitle;
    if (customerReviewsSubtitle !== undefined) settings.customerReviewsSubtitle = customerReviewsSubtitle;

    if (footerBgImage !== undefined) settings.footerBgImage = footerBgImage;
    if (footerDescription !== undefined) settings.footerDescription = footerDescription;
    if (footerCopyright !== undefined) settings.footerCopyright = footerCopyright;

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
