const express = require('express');
const router = express.Router();
const Storage = require('../services/storage');
const { protect, adminOnly, requirePermission } = require('../middleware/authMiddleware');

router.get('/', async (req, res) => {
  try {
    const policies = await Storage.getPolicies();
    const plain = policies && typeof policies.toObject === 'function' ? policies.toObject() : (policies || {});
    return res.json({ success: true, ...plain, policies: plain });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/', protect, adminOnly, requirePermission('content', 'edit'), async (req, res) => {
  try {
    const { privacyPolicy, termsOfService, shippingPolicy, refundPolicy, returnPolicy, cancellationPolicy } = req.body;
    const updated = await Storage.updatePolicies({
      ...(privacyPolicy !== undefined && { privacyPolicy }),
      ...(termsOfService !== undefined && { termsOfService }),
      ...(shippingPolicy !== undefined && { shippingPolicy }),
      ...(refundPolicy !== undefined && { refundPolicy }),
      ...(returnPolicy !== undefined && { returnPolicy }),
      ...(cancellationPolicy !== undefined && { cancellationPolicy }),
      updatedAt: new Date()
    });
    const plain = updated && typeof updated.toObject === 'function' ? updated.toObject() : (updated || {});

    return res.json({
      success: true,
      message: 'Policy documents updated successfully!',
      ...plain,
      policies: plain
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
