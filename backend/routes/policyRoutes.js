const express = require('express');
const router = express.Router();
const Storage = require('../services/storage');
const { protect, adminOnly } = require('../middleware/authMiddleware');

router.get('/', async (req, res) => {
  try {
    const policies = await Storage.getPolicies();
    return res.json({ success: true, policies });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/', protect, adminOnly, async (req, res) => {
  try {
    const { privacyPolicy, termsOfService, shippingPolicy } = req.body;
    const updated = await Storage.updatePolicies({
      ...(privacyPolicy !== undefined && { privacyPolicy }),
      ...(termsOfService !== undefined && { termsOfService }),
      ...(shippingPolicy !== undefined && { shippingPolicy }),
      updatedAt: new Date()
    });

    return res.json({
      success: true,
      message: 'Policy documents updated successfully!',
      policies: updated
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
