const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Storage = require('../services/storage');
const { protect, adminOnly, headOnly, requirePermission } = require('../middleware/authMiddleware');
const { hasEffectivePermission } = require('../utils/rbac');
const { createRazorpayOrder, verifyRazorpaySignature } = require('../services/razorpayService');
const { validateAndCalculateCoupon, incrementCouponUsage } = require('../utils/couponHelper');
const { verifyJaipurPincodeLive } = require('../utils/jaipurPincode');

// @route POST /api/orders (Create order)
router.post('/', protect, async (req, res) => {
  try {
    const {
      items,
      customerDetails,
      totalAmount,
      subtotal,
      discountAmount,
      comboDiscountAmount,
      appliedComboOffers,
      deliveryCharge,
      couponCode,
      paymentMethod,
      paymentStatus,
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature
    } = req.body;

    if (!items || !items.length || !customerDetails || totalAmount === undefined || totalAmount === null) {
      return res.status(400).json({ success: false, message: 'Invalid order parameters.' });
    }

    // Enforce Jaipur district pincode restriction
    const pincodeCheck = await verifyJaipurPincodeLive(customerDetails?.address?.pincode);
    if (!pincodeCheck.valid) {
      return res.status(400).json({
        success: false,
        message: pincodeCheck.message || 'Delivery available only in Jaipur'
      });
    }

    // Server-side safeguard: Online orders with payable balance must carry a verified Razorpay signature
    const resolvedMethod = paymentMethod || 'COD';
    if (resolvedMethod === 'Online' && Number(totalAmount) > 0) {
      const sigCheck = verifyRazorpaySignature({
        razorpay_order_id: razorpayOrderId,
        razorpay_payment_id: razorpayPaymentId,
        razorpay_signature: razorpaySignature
      });
      if (!sigCheck.body.verified) {
        return res.status(400).json({
          success: false,
          message: sigCheck.body.message || 'Online payment signature verification required.'
        });
      }
    }

    const toPaise = (v) => Math.max(0, Math.round((Number(v || 0) + Number.EPSILON) * 100));
    const fromPaise = (p) => Math.round(p) / 100;

    const itemSubtotalsPaise = items.map((it) => toPaise(it.price) * Math.max(1, Number(it.quantity) || 1));
    const serverSubtotalPaise = itemSubtotalsPaise.reduce((acc, p) => acc + p, 0);

    // Server-side DB validation & real-time calculation for couponCode
    let validatedCoupon = null;
    let verifiedCouponPaise = 0;
    const cleanCouponCode = String(couponCode || '').trim().toUpperCase();
    if (cleanCouponCode) {
      const couponCheck = await validateAndCalculateCoupon({
        code: cleanCouponCode,
        subtotalPaise: serverSubtotalPaise,
        email: customerDetails?.email || req.user?.email || '',
      });
      if (!couponCheck.valid) {
        return res.status(couponCheck.status || 400).json({
          success: false,
          message: couponCheck.message || 'Coupon is invalid or has expired.',
        });
      }
      validatedCoupon = couponCheck;
      verifiedCouponPaise = couponCheck.discountPaise;
    }

    // If multiple items are in cart, create distinct orders with exact 1-paise integer remainder distribution
    if (items.length > 1) {
      const createdOrders = [];
      const totalCartSubtotalPaise = serverSubtotalPaise;

      let remainingCouponPaise = Math.min(totalCartSubtotalPaise, verifiedCouponPaise);
      let remainingComboPaise = Math.min(
        Math.max(0, totalCartSubtotalPaise - remainingCouponPaise),
        toPaise(comboDiscountAmount)
      );
      const totalCouponInputPaise = remainingCouponPaise;
      const totalComboInputPaise = remainingComboPaise;

      const totalDeliveryPaise = toPaise(deliveryCharge);
      const totalPayableGrossPaise = Math.max(0, totalCartSubtotalPaise - remainingCouponPaise - remainingComboPaise) + totalDeliveryPaise;
      let remainingWalletPaise = Math.min(totalPayableGrossPaise, toPaise(req.body.walletAmountApplied));

      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const isLast = i === items.length - 1;
        const itemSubPaise = itemSubtotalsPaise[i];

        const itemCouponPaise = isLast
          ? remainingCouponPaise
          : (totalCartSubtotalPaise > 0
            ? Math.min(remainingCouponPaise, Math.round((itemSubPaise / totalCartSubtotalPaise) * totalCouponInputPaise))
            : 0);
        remainingCouponPaise = Math.max(0, remainingCouponPaise - itemCouponPaise);

        const itemComboPaise = isLast
          ? remainingComboPaise
          : (totalCartSubtotalPaise > 0
            ? Math.min(remainingComboPaise, Math.round((itemSubPaise / totalCartSubtotalPaise) * totalComboInputPaise))
            : 0);
        remainingComboPaise = Math.max(0, remainingComboPaise - itemComboPaise);

        const itemDelPaise = i === 0 ? totalDeliveryPaise : 0;
        const itemNetBeforeWalletPaise = Math.max(0, itemSubPaise - itemCouponPaise - itemComboPaise) + itemDelPaise;

        const itemWalletPaise = isLast
          ? Math.min(itemNetBeforeWalletPaise, remainingWalletPaise)
          : Math.min(itemNetBeforeWalletPaise, remainingWalletPaise);
        remainingWalletPaise = Math.max(0, remainingWalletPaise - itemWalletPaise);

        const itemTotalPaise = Math.max(0, itemNetBeforeWalletPaise - itemWalletPaise);

        const singleOrderData = {
          user: req.user._id,
          customerDetails,
          items: [item],
          subtotal: fromPaise(itemSubPaise),
          discountAmount: fromPaise(itemCouponPaise),
          comboDiscountAmount: fromPaise(itemComboPaise),
          appliedComboOffers: i === 0 && Array.isArray(appliedComboOffers) ? appliedComboOffers : [],
          deliveryCharge: fromPaise(itemDelPaise),
          walletAmountApplied: fromPaise(itemWalletPaise),
          couponCode: validatedCoupon ? validatedCoupon.coupon.code : '',
          totalAmount: fromPaise(itemTotalPaise),
          paymentMethod: resolvedMethod,
          paymentStatus: paymentStatus || (resolvedMethod === 'COD' ? 'Pending' : 'Completed'),
          razorpayOrderId: razorpayOrderId || '',
          razorpayPaymentId: razorpayPaymentId || '',
          razorpaySignature: razorpaySignature || '',
        };

        const singleOrder = await Storage.createOrder(singleOrderData);
        createdOrders.push(singleOrder);
      }

      if (validatedCoupon?.couponDoc?._id) {
        await incrementCouponUsage(validatedCoupon.couponDoc._id);
      }

      return res.status(201).json({
        success: true,
        message: `${createdOrders.length} item orders placed successfully with unique consignment IDs!`,
        order: createdOrders[0],
        orders: createdOrders
      });
    }

    const singleSubPaise = serverSubtotalPaise > 0
      ? serverSubtotalPaise
      : toPaise(subtotal);
    const singleCouponPaise = Math.min(singleSubPaise, verifiedCouponPaise);
    const singleComboPaise = Math.min(Math.max(0, singleSubPaise - singleCouponPaise), toPaise(comboDiscountAmount));
    const singleDelPaise = toPaise(deliveryCharge);
    const singleGrossPaise = Math.max(0, singleSubPaise - singleCouponPaise - singleComboPaise) + singleDelPaise;
    const singleWalletPaise = Math.min(singleGrossPaise, toPaise(req.body.walletAmountApplied));
    const computedSingleTotalPaise = Math.max(0, singleGrossPaise - singleWalletPaise);

    const orderData = {
      user: req.user._id,
      customerDetails,
      items,
      subtotal: fromPaise(singleSubPaise),
      discountAmount: fromPaise(singleCouponPaise),
      comboDiscountAmount: fromPaise(singleComboPaise),
      appliedComboOffers: Array.isArray(appliedComboOffers) ? appliedComboOffers : [],
      deliveryCharge: fromPaise(singleDelPaise),
      walletAmountApplied: fromPaise(singleWalletPaise),
      couponCode: validatedCoupon ? validatedCoupon.coupon.code : '',
      totalAmount: fromPaise(computedSingleTotalPaise),
      paymentMethod: resolvedMethod,
      paymentStatus: paymentStatus || (resolvedMethod === 'COD' ? 'Pending' : 'Completed'),
      razorpayOrderId: razorpayOrderId || '',
      razorpayPaymentId: razorpayPaymentId || '',
      razorpaySignature: razorpaySignature || '',
    };

    const newOrder = await Storage.createOrder(orderData);
    if (validatedCoupon?.couponDoc?._id) {
      await incrementCouponUsage(validatedCoupon.couponDoc._id);
    }
    return res.status(201).json({
      success: true,
      message: 'Order placed successfully! Consignment initiated.',
      order: newOrder
    });
  } catch (error) {
    console.error('Order creation error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/orders/razorpay/create-order (Create Razorpay order; expects amount in paise >= 100)
router.post('/razorpay/create-order', protect, async (req, res) => {
  try {
    const { amount, currency = 'INR', receipt, notes } = req.body;
    const reqPin = req.body?.pincode || notes?.pincode;
    if (reqPin) {
      const pincodeCheck = await verifyJaipurPincodeLive(reqPin);
      if (!pincodeCheck.valid) {
        return res.status(400).json({
          success: false,
          message: pincodeCheck.message || 'Delivery available only in Jaipur'
        });
      }
    }
    const result = await createRazorpayOrder({ amount, currency, receipt, notes });
    return res.status(result.status).json(result.body);
  } catch (error) {
    console.error('Razorpay order creation error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/orders/razorpay/verify-payment (Verify Razorpay payment HMAC-SHA256 signature)
router.post('/razorpay/verify-payment', protect, async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    const result = verifyRazorpaySignature({ razorpay_order_id, razorpay_payment_id, razorpay_signature });
    return res.status(result.status).json(result.body);
  } catch (error) {
    console.error('Razorpay payment verification error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route GET /api/orders (Get orders: authorized admin/head/manager sees all, user sees own)
router.get('/', protect, async (req, res) => {
  try {
    let orders;
    const role = String(req.user.role || '').toLowerCase();
    const isHead = ['admin', 'head'].includes(role);
    const isManagerAuthorized =
      role === 'manager' &&
      (hasEffectivePermission(req.user, [], 'orders', 'view') ||
       hasEffectivePermission(req.user, [], 'returns', 'view') ||
       hasEffectivePermission(req.user, [], 'sales', 'view'));
    if (role === 'manager' && !isManagerAuthorized) {
      await Storage.logAdminActivity({
        actionType: 'PERMISSION_DENIED',
        module: 'orders',
        outcome: 'Denied',
        reason: 'Missing orders:view duty permission',
        actorId: String(req.user._id || ''),
        actorName: req.user.name || 'Manager',
        actorRole: 'manager',
        entityType: 'Order',
        entityRef: 'GET /api/orders',
        summary: `Denied Manager "${req.user.name}" from listing orders`,
      }).catch(() => {});
      return res.status(403).json({ success: false, message: 'Access Denied: Missing orders:view permission.' });
    }
    const isAuthorizedAdmin = isHead || isManagerAuthorized;
    if (isAuthorizedAdmin) {
      orders = await Storage.getOrders();
    } else {
      orders = await Storage.getOrders({
        userId: req.user._id,
        userEmail: req.user.email,
        userPhone: req.user.phone
      });
    }
    return res.json({ success: true, count: orders.length, orders });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

function maskCustomerName(name) {
  const s = String(name || 'Customer').trim();
  if (!s) return 'Customer';
  return s
    .split(/\s+/)
    .map((part) => (part.length <= 2 ? `${part[0] || ''}*` : `${part[0]}${'*'.repeat(Math.min(4, part.length - 1))}`))
    .join(' ');
}

function buildPublicTrackingPayload(orderObj, { matchedBy = 'orderId', isVerifiedViewer = false } = {}) {
  const order = typeof orderObj.toObject === 'function' ? orderObj.toObject() : { ...orderObj };
  const addr = order.customerDetails?.address || {};
  const estDel = String(order.estimatedDelivery || '').trim();
  const shipments = Array.isArray(order.shipments) ? order.shipments : [];
  const hasCourierData = Boolean(
    String(order.trackingNumber || '').trim() ||
    shipments.some((s) => String(s.awbNumber || '').trim())
  );

  // Clean estimatedDelivery: display ONLY if genuinely set (never invent placeholder strings)
  const cleanShipments = shipments.map((s) => ({
    _id: s._id,
    shipmentId: s.shipmentId,
    courierPartner: s.courierPartner,
    awbNumber: s.awbNumber,
    dispatchDate: s.dispatchDate,
    estimatedDelivery: String(s.estimatedDelivery || '').trim(),
    status: s.status,
    itemsSummary: s.itemsSummary || '',
    updatedAt: s.updatedAt,
    history: Array.isArray(s.history) ? s.history : [],
  }));

  const safeCustomerDetails = isVerifiedViewer
    ? order.customerDetails
    : {
        name: maskCustomerName(order.customerDetails?.name),
        address: {
          city: addr.city || '',
          state: addr.state || '',
          pincode: addr.pincode || '',
        },
        city: addr.city || '',
        state: addr.state || '',
      };

  return {
    _id: order._id,
    orderNumber: order.orderNumber,
    createdAt: order.createdAt,
    dispatchedAt: order.dispatchedAt || null,
    deliveredAt: order.deliveredAt || null,
    currentStatus: order.currentStatus,
    courierPartner: hasCourierData ? (order.courierPartner || '') : (order.courierPartner || ''),
    trackingNumber: order.trackingNumber || '',
    estimatedDelivery: estDel,
    courierStatusAvailable: hasCourierData,
    courierMessage: hasCourierData
      ? ''
      : 'Courier AWB / live carrier tracking is not available yet. Status updates will appear once dispatched.',
    matchedBy,
    isVerifiedViewer,
    customerDetails: safeCustomerDetails,
    items: (order.items || []).map((it) => ({
      name: it.name,
      quantity: it.quantity,
      unit: it.unit,
      image: it.image,
      ...(isVerifiedViewer ? { price: it.price, sku: it.sku } : {}),
    })),
    ...(isVerifiedViewer ? {
      totalAmount: order.totalAmount,
      subtotal: order.subtotal,
      discountAmount: order.discountAmount,
      deliveryCharge: order.deliveryCharge,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
    } : {}),
    shipments: cleanShipments,
    trackingHistory: Array.isArray(order.trackingHistory) ? order.trackingHistory : [],
  };
}

// @route GET /api/orders/track/:orderNumber (Live order tracking by Order # or AWB / Shipment ID)
router.get('/track/:orderNumber', async (req, res) => {
  try {
    const rawQuery = String(req.params.orderNumber || '').trim();
    if (!rawQuery || rawQuery.length < 3 || rawQuery.length > 60 || !/^[A-Za-z0-9#/_-]+$/.test(rawQuery)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid Order ID or AWB / Shipment ID format. Use letters, numbers, "-" or "_".',
      });
    }

    const order = await Storage.getOrderByNumber(rawQuery);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'No order or shipment found matching the provided Order ID or AWB / Shipment ID.',
      });
    }

    const cleanLower = rawQuery.toLowerCase().replace(/^#/, '');
    const orderNumLower = String(order.orderNumber || '').toLowerCase().replace(/^#/, '');
    const matchedBy = orderNumLower === cleanLower || String(order._id) === rawQuery ? 'orderId' : 'awb';

    // Determine whether viewer is authenticated owner/admin OR verified via phone last-4 / email
    let isVerifiedViewer = false;
    let isStaffViewer = false;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      try {
        const token = req.headers.authorization.split(' ')[1];
        const decoded = jwt.verify(
          token,
          process.env.JWT_SECRET || 'agrivedam_super_secret_jwt_key_2026_vedic_purity'
        );
        const viewer = await Storage.getUserById(decoded.id);
        if (viewer && !viewer.isBlocked) {
          const role = String(viewer.role || '').toLowerCase();
          if (['admin', 'head', 'manager'].includes(role)) {
            isVerifiedViewer = true;
            isStaffViewer = true;
          } else if (
            String(order.user || '') === String(viewer._id) ||
            (viewer.email && order.customerDetails?.email && viewer.email.toLowerCase() === order.customerDetails.email.toLowerCase()) ||
            (viewer.phone && order.customerDetails?.phone && viewer.phone.slice(-10) === order.customerDetails.phone.slice(-10))
          ) {
            isVerifiedViewer = true;
          }
        }
      } catch {}
    }

    if (!isStaffViewer && order.customerHidden) {
      return res.status(404).json({
        success: false,
        message: 'No order or shipment found matching the provided Order ID or AWB / Shipment ID.',
      });
    }

    const { verifyPhone, verifyEmail } = req.query || {};
    if (!isVerifiedViewer && verifyPhone) {
      const digitsInput = String(verifyPhone).replace(/\D/g, '');
      const orderDigits = String(order.customerDetails?.phone || '').replace(/\D/g, '');
      if (digitsInput.length >= 4 && orderDigits.endsWith(digitsInput.slice(-4))) {
        isVerifiedViewer = true;
      }
    }
    if (!isVerifiedViewer && verifyEmail && order.customerDetails?.email) {
      if (String(verifyEmail).trim().toLowerCase() === String(order.customerDetails.email).trim().toLowerCase()) {
        isVerifiedViewer = true;
      }
    }

    const sanitizedOrder = buildPublicTrackingPayload(order, { matchedBy, isVerifiedViewer });
    return res.json({ success: true, order: sanitizedOrder });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/orders/:id/shipments (Create shipment consignment on order)
router.post('/:id/shipments', protect, adminOnly, requirePermission('orders', 'edit'), async (req, res) => {
  try {
    const updatedOrder = await Storage.createOrderShipment(req.params.id, {
      ...req.body,
      actorId: String(req.user._id || ''),
      actorName: req.user.name || 'Admin',
      actorRole: req.user.role || 'admin',
    });
    if (!updatedOrder) {
      return res.status(404).json({ success: false, message: 'Order not found for shipment creation.' });
    }
    return res.status(201).json({
      success: true,
      message: 'Shipment created successfully!',
      order: updatedOrder,
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

// @route PUT /api/orders/:id/shipments/:shipmentId (Update specific shipment with audit reason)
router.put('/:id/shipments/:shipmentId', protect, adminOnly, requirePermission('orders', 'edit'), async (req, res) => {
  try {
    const updatedOrder = await Storage.updateOrderShipment(req.params.id, req.params.shipmentId, {
      ...req.body,
      actorId: String(req.user._id || ''),
      actorName: req.user.name || 'Admin',
      actorRole: req.user.role || 'admin',
    });
    if (!updatedOrder) {
      return res.status(404).json({ success: false, message: 'Order or shipment not found.' });
    }
    return res.json({
      success: true,
      message: 'Shipment status updated and audit log recorded!',
      order: updatedOrder,
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

// @route PUT /api/orders/:id/tracking (Admin manual tracking, cancellation & return/refund update)
router.put('/:id/tracking', protect, adminOnly, requirePermission('orders', 'edit'), async (req, res) => {
  try {
    const {
      status,
      location,
      note,
      courierPartner,
      estimatedDelivery,
      paymentStatus,
      trackingNumber,
      cancellationReason,
      initiatorType,
      refundStatus,
      refundMethod,
      refundAmount,
      refundReference,
      returnStatus,
      returnAmount,
      returnReason
    } = req.body;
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
      trackingNumber,
      cancellationReason,
      initiatorType,
      refundStatus,
      refundMethod,
      refundAmount,
      refundReference,
      returnStatus,
      returnAmount,
      returnReason,
      actorId: String(req.user._id || ''),
      actorName: req.user.name || 'Admin',
      actorRole: req.user.role || 'admin',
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

// @route DELETE /api/orders/my/:id (Customer removes order from own My Orders & Track Order without deleting DB/Admin record)
router.delete('/my/:id', protect, async (req, res) => {
  try {
    const result = await Storage.hideOrderForCustomer(req.params.id, req.user);
    if (!result.ok) {
      return res.status(result.status || 400).json({ success: false, message: result.message || 'Unable to remove order.' });
    }
    return res.json({
      success: true,
      message: 'Order deleted from your view successfully.'
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// @route DELETE /api/orders/:id (Head only permanent delete order)
router.delete('/:id', protect, headOnly, async (req, res) => {
  try {
    const deleted = await Storage.deleteOrder(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Order not found for deletion.' });
    }
    await Storage.logAdminActivity({
      actionType: 'ORDER_DELETED',
      actorId: String(req.user._id || ''),
      actorName: req.user.name || 'Admin',
      actorRole: req.user.role || 'admin',
      entityType: 'Order',
      entityId: String(req.params.id),
      entityRef: String(req.params.id),
      summary: `Deleted order record ${req.params.id}`
    });
    return res.json({
      success: true,
      message: 'Order consignment permanently deleted successfully.'
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
