const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Storage = require('../services/storage');
const { protect, adminOnly, requirePermission } = require('../middleware/authMiddleware');

async function getOptionalAuthUser(req) {
  try {
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      const token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'agrivedam_super_secret_jwt_key_2026_vedic_purity');
      const user = await Storage.getUserById(decoded.id);
      if (user && !user.isBlocked) return user;
    }
  } catch (e) {}
  return null;
}

// @route GET /api/feedback/home
// @desc  Get home page customer reviews & video reels
router.get('/home', async (req, res) => {
  try {
    const result = await Storage.getHomeReviews();
    return res.json({
      success: true,
      ...result,
    });
  } catch (err) {
    console.error('Error fetching home reviews:', err);
    return res.status(500).json({ success: false, message: 'Server error fetching customer reviews' });
  }
});

// @route GET /api/feedback/product/:idOrSlug
// @desc  Get genuine published reviews & calculated rating distribution for a specific product
router.get('/product/:idOrSlug', async (req, res) => {
  try {
    const { idOrSlug } = req.params;
    if (!idOrSlug) {
      return res.status(400).json({ success: false, message: 'Product identifier is required' });
    }
    const authUser = await getOptionalAuthUser(req);
    const result = await Storage.getProductReviews(idOrSlug, authUser);
    return res.json({
      success: true,
      ...result,
    });
  } catch (err) {
    console.error('Error fetching product reviews:', err);
    return res.status(500).json({ success: false, message: 'Server error fetching product reviews' });
  }
});

// @route GET /api/feedback
// @desc  Get all reviews with filters & genuine summary stats (Admin / Head / Manager)
router.get('/', protect, adminOnly, requirePermission('products', 'view'), async (req, res) => {
  try {
    const result = await Storage.getFilteredAdminFeedback(req.query);
    return res.json({
      success: true,
      feedback: result.feedback,
      summary: result.summary,
    });
  } catch (err) {
    console.error('Error fetching feedback list:', err);
    return res.status(500).json({ success: false, message: 'Server error fetching feedback' });
  }
});

// @route POST /api/feedback
// @desc  Customer submits 1-5 star rating & optional written review, photo, or video
router.post('/', async (req, res) => {
  try {
    const authUser = await getOptionalAuthUser(req);
    const review = await Storage.submitProductReview(req.body, authUser);
    return res.status(201).json({
      success: true,
      message: 'Thank you! Your rating and review have been recorded.',
      feedback: review,
    });
  } catch (err) {
    const code = err.statusCode || 500;
    console.error('Error submitting feedback:', err);
    return res.status(code).json({ success: false, message: err.message || 'Server error submitting feedback' });
  }
});

// @route POST /api/feedback/video
// @desc  Add customer video review reel for Homepage (Admin)
router.post('/video', protect, adminOnly, requirePermission('products', 'add'), async (req, res) => {
  try {
    const { userName, videoUrl, comment } = req.body;
    if (!userName || !videoUrl || !comment) {
      return res.status(400).json({ success: false, message: 'Customer name, video, and feedback comment are required' });
    }
    const videoReview = await Storage.createVideoFeedback(req.body);
    return res.status(201).json({
      success: true,
      message: 'Customer video review added successfully!',
      feedback: videoReview,
    });
  } catch (err) {
    console.error('Error creating video review:', err);
    return res.status(500).json({ success: false, message: err.message || 'Server error creating video review' });
  }
});

// @route PUT /api/feedback/:id
// @desc  Moderate review (Approve / Flag / Reject with reason / Hide), Reply, or Pin (Admin / Head / Manager)
router.put('/:id', protect, adminOnly, requirePermission('products', 'edit'), async (req, res) => {
  try {
    const updated = await Storage.moderateFeedback(req.params.id, req.body, req.user);
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Feedback not found' });
    }
    return res.json({
      success: true,
      message: 'Review updated successfully',
      feedback: updated,
    });
  } catch (err) {
    const code = err.statusCode || 500;
    console.error('Error updating feedback:', err);
    return res.status(code).json({ success: false, message: err.message || 'Server error updating feedback' });
  }
});

// @route DELETE /api/feedback/my/:id
// @desc  Customer deletes their own rating and/or written review
router.delete('/my/:id', protect, async (req, res) => {
  try {
    const target = String(req.query.target || 'all').toLowerCase();
    const result = await Storage.deleteCustomerFeedback(req.params.id, req.user, target);
    if (!result) {
      return res.status(404).json({ success: false, message: 'Review not found' });
    }
    return res.json({
      success: true,
      message: result.deletedAll
        ? 'Your rating and review were removed.'
        : 'Your written comment was removed while keeping your rating.',
      ...result,
    });
  } catch (err) {
    const code = err.statusCode || 500;
    console.error('Error deleting customer review:', err);
    return res.status(code).json({ success: false, message: err.message || 'Failed to delete your review' });
  }
});

// @route DELETE /api/feedback/:id
// @desc  Delete entire feedback or separate comment/rating (Admin / Head / Manager)
router.delete('/:id', protect, adminOnly, requirePermission('products', 'delete'), async (req, res) => {
  try {
    const target = String(req.query.target || 'all').toLowerCase();
    const result = await Storage.deleteFeedbackPart(req.params.id, target, req.user);
    if (!result) {
      return res.status(404).json({ success: false, message: 'Feedback not found' });
    }
    return res.json({
      success: true,
      message:
        result.deletedAll
          ? 'Feedback deleted successfully'
          : target === 'comment'
            ? 'Customer written comment deleted (star rating preserved).'
            : 'Customer star rating deleted (written comment preserved).',
      ...result,
    });
  } catch (err) {
    console.error('Error deleting feedback:', err);
    return res.status(500).json({ success: false, message: 'Server error deleting feedback' });
  }
});

module.exports = router;
