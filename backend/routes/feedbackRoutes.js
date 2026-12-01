const express = require('express');
const router = express.Router();
const Feedback = require('../models/Feedback');
const SpecialOffer = require('../models/SpecialOffer');
const { protect, adminOnly } = require('../middleware/authMiddleware');

// @route GET /api/feedback/home
// @desc  Get exactly 3 customer reviews for home page showcase
router.get('/home', async (req, res) => {
  try {
    const offerSettings = await SpecialOffer.findOne() || { feedbackSectionVisible: true, feedbackMode: 'auto' };
    
    if (offerSettings.feedbackSectionVisible === false) {
      return res.json({
        success: true,
        visible: false,
        reviews: []
      });
    }

    let reviews = [];
    if (offerSettings.feedbackMode === 'fixed') {
      // Pinned / fixed reviews
      reviews = await Feedback.find({ status: 'approved', isPinned: true }).limit(3);
      if (reviews.length < 3) {
        // Fallback to recent approved if less than 3 pinned
        const more = await Feedback.find({
          status: 'approved',
          _id: { $nin: reviews.map(r => r._id) }
        }).sort({ createdAt: -1 }).limit(3 - reviews.length);
        reviews = [...reviews, ...more];
      }
    } else {
      // Auto: latest 3 approved reviews
      reviews = await Feedback.find({ status: 'approved' }).sort({ createdAt: -1 }).limit(3);
    }

    // Default authentic seed reviews if DB is empty so site looks stunning immediately
    if (!reviews || reviews.length === 0) {
      reviews = [
        {
          _id: 'seed-1',
          userName: 'Sunita Sharma',
          productName: 'A2 Vedic Bilona Ghee',
          rating: 5,
          comment: 'Authentic aroma and golden grainy texture just like my grandmother used to make in the village. 100% pure!',
          createdAt: new Date().toISOString()
        },
        {
          _id: 'seed-2',
          userName: 'Dr. Rajesh Verma',
          productName: 'Stone Ground Sharbati Aata',
          rating: 5,
          comment: 'Chakki grounded without heating the grain. Chapatis stay soft for 12 hours. Best quality organic wheat.',
          createdAt: new Date().toISOString()
        },
        {
          _id: 'seed-3',
          userName: 'Ananya Deshmukh',
          productName: 'Cold Pounded Haldi Powder',
          rating: 5,
          comment: 'Natural yellow color and high curcumin aroma. Very happy to find pure chemical-free farm spices.',
          createdAt: new Date().toISOString()
        }
      ];
    }

    // Also fetch customer video feedback selected by Admin for Home Page
    const videoReviews = await Feedback.find({
      isVideoReview: true,
      showOnHome: true,
      status: 'approved'
    }).sort({ createdAt: -1 });

    return res.json({
      success: true,
      visible: true,
      mode: offerSettings.feedbackMode || 'auto',
      reviews,
      videoReviews: videoReviews || []
    });
  } catch (err) {
    console.error('Error fetching home reviews:', err);
    return res.status(500).json({ success: false, message: 'Server error fetching customer reviews' });
  }
});

// @route GET /api/feedback/product/:idOrSlug
// @desc  Get reviews linked exclusively to the currently viewed product ID
router.get('/product/:idOrSlug', async (req, res) => {
  try {
    const { idOrSlug } = req.params;
    if (!idOrSlug) {
      return res.status(400).json({ success: false, message: 'Product identifier is required' });
    }

    const reviews = await Feedback.find({
      status: 'approved',
      $or: [
        { productId: idOrSlug },
        { productName: new RegExp('^' + idOrSlug.replace(/[-_]/g, ' ') + '$', 'i') }
      ]
    }).sort({ createdAt: -1 });

    const totalReviews = reviews.length;
    const avgRating = totalReviews > 0
      ? Number((reviews.reduce((acc, r) => acc + (Number(r.rating) || 5), 0) / totalReviews).toFixed(1))
      : 0;

    return res.json({
      success: true,
      productId: idOrSlug,
      count: totalReviews,
      averageRating: avgRating,
      reviews
    });
  } catch (err) {
    console.error('Error fetching product reviews:', err);
    return res.status(500).json({ success: false, message: 'Server error fetching product reviews' });
  }
});

// @route GET /api/feedback
// @desc  Get all reviews (Admin)
router.get('/', protect, adminOnly, async (req, res) => {
  try {
    const feedbackList = await Feedback.find().sort({ createdAt: -1 });
    return res.json({ success: true, feedback: feedbackList });
  } catch (err) {
    console.error('Error fetching feedback list:', err);
    return res.status(500).json({ success: false, message: 'Server error fetching feedback' });
  }
});

// @route POST /api/feedback
// @desc  Submit product review/feedback from My Orders page
router.post('/', async (req, res) => {
  try {
    const {
      userName,
      userEmail,
      orderId,
      orderNumber,
      productId,
      productName,
      productImage,
      rating,
      comment
    } = req.body;

    if (!userName || !productName || !rating || !comment) {
      return res.status(400).json({ success: false, message: 'Name, product, rating, and feedback comment are required' });
    }

    const review = new Feedback({
      userName: userName.trim(),
      userEmail: (userEmail || 'guest@agrivedam.com').trim().toLowerCase(),
      orderId: orderId || '',
      orderNumber: orderNumber || '',
      productId: productId || '',
      productName: productName.trim(),
      productImage: productImage || '',
      rating: Math.min(5, Math.max(1, Number(rating) || 5)),
      comment: comment.trim(),
      status: 'approved'
    });

    await review.save();

    return res.status(201).json({
      success: true,
      message: 'Thank you! Your feedback has been recorded and will reflect on our customer experience showcase.',
      feedback: review
    });
  } catch (err) {
    console.error('Error submitting feedback:', err);
    return res.status(500).json({ success: false, message: 'Server error submitting feedback' });
  }
});

// @route POST /api/feedback/video
// @desc  Add customer video review (Admin)
router.post('/video', protect, adminOnly, async (req, res) => {
  try {
    const {
      userName,
      customerCity,
      productName,
      rating,
      comment,
      videoUrl,
      thumbnailUrl,
      showOnHome
    } = req.body;

    if (!userName || !videoUrl || !comment) {
      return res.status(400).json({ success: false, message: 'Customer name, video, and feedback comment are required' });
    }

    const videoReview = new Feedback({
      userName: userName.trim(),
      userEmail: 'video.feedback@agrivedam.com',
      customerCity: customerCity ? customerCity.trim() : 'Verified Customer',
      productName: productName ? productName.trim() : 'Agrivedam Pure Staples',
      rating: Math.min(5, Math.max(1, Number(rating) || 5)),
      comment: comment.trim(),
      videoUrl: videoUrl.trim(),
      thumbnailUrl: thumbnailUrl ? thumbnailUrl.trim() : '',
      isVideoReview: true,
      showOnHome: showOnHome !== false,
      status: 'approved'
    });

    await videoReview.save();
    return res.status(201).json({
      success: true,
      message: 'Customer video review added successfully!',
      feedback: videoReview
    });
  } catch (err) {
    console.error('Error creating video review:', err);
    return res.status(500).json({ success: false, message: err.message || 'Server error creating video review' });
  }
});

// @route PUT /api/feedback/:id
// @desc  Update status, pin review, or toggle video on Home page (Admin)
router.put('/:id', protect, adminOnly, async (req, res) => {
  try {
    const review = await Feedback.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ success: false, message: 'Feedback not found' });
    }

    if (req.body.status) review.status = req.body.status;
    if (req.body.isPinned !== undefined) review.isPinned = Boolean(req.body.isPinned);
    if (req.body.showOnHome !== undefined) review.showOnHome = Boolean(req.body.showOnHome);
    if (req.body.videoUrl !== undefined) review.videoUrl = req.body.videoUrl;
    if (req.body.isVideoReview !== undefined) review.isVideoReview = Boolean(req.body.isVideoReview);
    if (req.body.customerCity !== undefined) review.customerCity = req.body.customerCity;
    if (req.body.userName !== undefined) review.userName = req.body.userName;
    if (req.body.productName !== undefined) review.productName = req.body.productName;
    if (req.body.rating !== undefined) review.rating = Number(req.body.rating);
    if (req.body.comment !== undefined) review.comment = req.body.comment;

    await review.save();
    return res.json({ success: true, message: 'Feedback updated successfully', feedback: review });
  } catch (err) {
    console.error('Error updating feedback:', err);
    return res.status(500).json({ success: false, message: 'Server error updating feedback' });
  }
});

// @route DELETE /api/feedback/:id
// @desc  Delete feedback (Admin)
router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    const review = await Feedback.findByIdAndDelete(req.params.id);
    if (!review) {
      return res.status(404).json({ success: false, message: 'Feedback not found' });
    }
    return res.json({ success: true, message: 'Feedback deleted successfully' });
  } catch (err) {
    console.error('Error deleting feedback:', err);
    return res.status(500).json({ success: false, message: 'Server error deleting feedback' });
  }
});

module.exports = router;
