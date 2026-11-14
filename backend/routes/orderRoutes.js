const express = require('express');
const router = express.Router();
const Storage = require('../services/storage');
const { protect, adminOnly } = require('../middleware/authMiddleware');

// @route POST /api/orders (Create order)
router.post('/', protect, async (req, res) => {
  try {
    const { items, customerDetails, totalAmount, subtotal, paymentMethod } = req.body;
    if (!items || !items.length || !customerDetails || !totalAmount) {
      return res.status(400).json({ success: false, message: 'Invalid order parameters.' });
    }

    const orderData = {
      user: req.user._id,
      customerDetails,
      items,
      subtotal: subtotal || totalAmount,
      totalAmount,
      paymentMethod: paymentMethod || 'COD',
      paymentStatus: paymentMethod === 'COD' ? 'Pending' : 'Completed',
    };

    const newOrder = await Storage.createOrder(orderData);
    return res.status(201).json({
      success: true,
      message: 'Order placed successfully! Tracking initiated.',
      order: newOrder
    });
  } catch (error) {
    console.error('Order creation error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route GET /api/orders (Get orders: admin sees all, user sees own)
router.get('/', protect, async (req, res) => {
  try {
    let orders;
    if (req.user.role === 'admin') {
      orders = await Storage.getOrders();
    } else {
      orders = await Storage.getOrders({ userId: req.user._id, userEmail: req.user.email });
    }
    return res.json({ success: true, count: orders.length, orders });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route GET /api/orders/track/:orderNumber (Live order tracking by Order # or Tracking #)
router.get('/track/:orderNumber', async (req, res) => {
  try {
    const order = await Storage.getOrderByNumber(req.params.orderNumber);
    if (!order) {
      return res.status(404).json({ success: false, message: 'No order found with provided Order ID / Tracking Number.' });
    }
    return res.json({ success: true, order });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route PUT /api/orders/:id/tracking (Admin manual tracking update)
router.put('/:id/tracking', protect, adminOnly, async (req, res) => {
  try {
    const { status, location, note, courierPartner, estimatedDelivery, paymentStatus } = req.body;
    if (!status) {
      return res.status(400).json({ success: false, message: 'Status is required to update tracking.' });
    }

    const updatedOrder = await Storage.updateOrderTracking(req.params.id, {
      status,
      location: location || 'Agrivedam Fulfillment Hub',
      note: note || `Package status updated to ${status}.`,
      courierPartner,
      estimatedDelivery,
      paymentStatus,
      updatedBy: req.user.name || 'Admin'
    });

    if (!updatedOrder) {
      return res.status(404).json({ success: false, message: 'Order not found for tracking update.' });
    }

    return res.json({
      success: true,
      message: `Tracking manually updated to "${status}" successfully!`,
      order: updatedOrder
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
