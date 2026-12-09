const express = require('express');
const router = express.Router();
const ReturnService = require('../services/returnService');
const { protect, adminOnly, headOnly, requirePermission } = require('../middleware/authMiddleware');

function handleErr(res, error, fallbackStatus = 500) {
  const code = error?.statusCode || fallbackStatus;
  return res.status(code).json({ success: false, message: error?.message || 'Internal server error' });
}

// @route GET /api/returns/policy (Public customer summary + Head config)
router.get('/policy', async (req, res) => {
  try {
    const policy = await ReturnService.getPolicy();
    return res.json({ success: true, policy });
  } catch (error) {
    return handleErr(res, error);
  }
});

// @route PUT /api/returns/policy (Head only)
router.put('/policy', protect, headOnly, async (req, res) => {
  try {
    const policy = await ReturnService.updatePolicy(req.body || {}, req.user);
    return res.json({ success: true, message: 'Return & Food Safety Policy saved successfully!', policy });
  } catch (error) {
    return handleErr(res, error);
  }
});

// @route POST /api/returns/webhook/razorpay (Verified Payment Callback)
router.post('/webhook/razorpay', async (req, res) => {
  try {
    const signature = req.headers['x-razorpay-signature'] || req.body?.signature || '';
    const rawBody = req.rawBody || JSON.stringify(req.body || {});
    const result = await ReturnService.handleRazorpayWebhook(rawBody, signature, req.body);
    return res.json({ success: true, ...result });
  } catch (error) {
    return handleErr(res, error);
  }
});

// @route GET /api/returns/my (Customer returns for logged-in customer)
router.get('/my', protect, async (req, res) => {
  try {
    const returns = await ReturnService.getCustomerReturns(req.user);
    return res.json({ success: true, count: returns.length, returns });
  } catch (error) {
    return handleErr(res, error);
  }
});

// @route GET /api/returns/admin (Admin queue, KPIs, alerts & management reports)
router.get('/admin', protect, adminOnly, requirePermission('returns', 'view'), async (req, res) => {
  try {
    const data = await ReturnService.getAdminDashboardData(req.query || {}, req.user);
    return res.json(data);
  } catch (error) {
    return handleErr(res, error);
  }
});

// @route POST /api/returns (Customer requests item-level return)
router.post('/', protect, async (req, res) => {
  try {
    const returnRequest = await ReturnService.createReturnRequest(req.body || {}, req.user, { isAdminInitiated: false });
    return res.status(201).json({
      success: true,
      message: `Return request ${returnRequest.returnNumber} submitted successfully!`,
      returnRequest,
    });
  } catch (error) {
    return handleErr(res, error);
  }
});

// @route POST /api/returns/admin/create (Admin logs RTO or manual return case)
router.post('/admin/create', protect, adminOnly, requirePermission('returns', 'add'), async (req, res) => {
  try {
    await ReturnService.assertDuty(req.user, 'review');
    const returnRequest = await ReturnService.createReturnRequest(req.body || {}, req.user, { isAdminInitiated: true });
    return res.status(201).json({
      success: true,
      message: `${returnRequest.caseType === 'rto' ? 'RTO' : 'Return'} case ${returnRequest.returnNumber} created.`,
      returnRequest,
    });
  } catch (error) {
    return handleErr(res, error);
  }
});

// ---- REFUND SUPPORT CHAT ROUTES (Registered before /:id) ----
router.get('/chat/my', protect, async (req, res) => {
  try {
    const data = await ReturnService.getCustomerRefundChatOverview(req.user);
    return res.json({ success: true, ...data });
  } catch (error) {
    return handleErr(res, error);
  }
});

router.post('/chat/:orderId/message', protect, async (req, res) => {
  try {
    const chat = await ReturnService.postCustomerRefundChatMessage(req.params.orderId, req.body || {}, req.user);
    return res.json({ success: true, chat });
  } catch (error) {
    return handleErr(res, error);
  }
});

router.get('/chat/admin', protect, adminOnly, requirePermission('returns', 'view'), async (req, res) => {
  try {
    const chats = await ReturnService.getAdminRefundChats(req.user);
    return res.json({ success: true, count: chats.length, chats });
  } catch (error) {
    return handleErr(res, error);
  }
});

router.post('/chat/admin/:orderId/message', protect, adminOnly, requirePermission('returns', 'edit'), async (req, res) => {
  try {
    const chat = await ReturnService.postAdminRefundChatMessage(req.params.orderId, req.body || {}, req.user);
    return res.json({ success: true, chat });
  } catch (error) {
    return handleErr(res, error);
  }
});

router.post('/chat/admin/:orderId/decision', protect, adminOnly, requirePermission('returns', 'approve'), async (req, res) => {
  try {
    const result = await ReturnService.decideAdminRefundChat(req.params.orderId, req.body || {}, req.user);
    const msg = result.action === 'close'
      ? 'Refund case closed & chat deleted permanently.'
      : `Refund request ${result.action === 'approve' ? 'Approved' : 'Rejected'} successfully!`;
    return res.json({ success: true, message: msg, ...result });
  } catch (error) {
    return handleErr(res, error);
  }
});

// @route GET /api/returns/:id (Customer owner or authorized staff)
router.get('/:id', protect, async (req, res) => {
  try {
    const doc = await ReturnService.findReturnByIdOrNumber(req.params.id);
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Return request not found.' });
    }
    const role = String(req.user?.role || '').toLowerCase();
    if (['admin', 'head', 'manager'].includes(role)) {
      const ctx = await ReturnService.assertDuty(req.user, 'view');
      return res.json({ success: true, returnRequest: ReturnService.sanitizeReturnForViewer(doc, ctx) });
    }
    const owns = (req.user?._id && String(doc.userId) === String(req.user._id)) ||
      (req.user?.email && String(doc.customerEmail).toLowerCase() === String(req.user.email).toLowerCase());
    if (!owns) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this return request.' });
    }
    return res.json({ success: true, returnRequest: doc });
  } catch (error) {
    return handleErr(res, error);
  }
});

// @route POST /api/returns/:id/evidence (Customer adds photo/video evidence)
router.post('/:id/evidence', protect, async (req, res) => {
  try {
    const updated = await ReturnService.addCustomerEvidence(req.params.id, req.body || {}, req.user);
    return res.json({ success: true, message: 'Evidence uploaded to return request.', returnRequest: updated });
  } catch (error) {
    return handleErr(res, error);
  }
});

// @route PUT /api/returns/:id/decision (Approve, Reject, Request Evidence, Escalate, Reopen, Assign)
router.put('/:id/decision', protect, adminOnly, requirePermission('returns', 'approve'), async (req, res) => {
  try {
    const updated = await ReturnService.decideReturn(req.params.id, req.body || {}, req.user);
    return res.json({ success: true, message: `Return updated to "${updated.status}".`, returnRequest: updated });
  } catch (error) {
    return handleErr(res, error);
  }
});

// @route PUT /api/returns/:id/pickup (Reverse pickup scheduling, AWB, failed, in transit, or no-pickup waiver)
router.put('/:id/pickup', protect, adminOnly, requirePermission('returns', 'edit'), async (req, res) => {
  try {
    const updated = await ReturnService.updatePickup(req.params.id, req.body || {}, req.user);
    return res.json({ success: true, message: `Pickup state updated to "${updated.status}".`, returnRequest: updated });
  } catch (error) {
    return handleErr(res, error);
  }
});

// @route PUT /api/returns/:id/inspection (Inspection outcome + quarantine / batch disposition)
router.put('/:id/inspection', protect, adminOnly, requirePermission('returns', 'edit'), async (req, res) => {
  try {
    const updated = await ReturnService.recordInspection(req.params.id, req.body || {}, req.user);
    return res.json({ success: true, message: `Inspection recorded (${updated.inspection?.status}).`, returnRequest: updated });
  } catch (error) {
    return handleErr(res, error);
  }
});

// @route POST /api/returns/:id/refund (Idempotent Refund / Wallet Credit / Retry + Credit Note)
router.post('/:id/refund', protect, adminOnly, requirePermission('returns', 'approve'), async (req, res) => {
  try {
    const updated = await ReturnService.processRefund(req.params.id, req.body || {}, req.user);
    return res.json({
      success: true,
      message: updated.refund?.status === 'failed'
        ? `Refund marked failed: ${updated.refund.failureReason}`
        : `Refund settled (${updated.refund?.gatewayRefundId || ''})`,
      returnRequest: updated,
    });
  } catch (error) {
    return handleErr(res, error);
  }
});

// @route POST /api/returns/:id/replacement (Create linked zero-charge replacement order)
router.post('/:id/replacement', protect, adminOnly, requirePermission('returns', 'approve'), async (req, res) => {
  try {
    const result = await ReturnService.createReplacement(req.params.id, req.user);
    return res.status(201).json({
      success: true,
      message: `Replacement Order #${result.replacementOrder.orderNumber} created.`,
      ...result,
    });
  } catch (error) {
    return handleErr(res, error);
  }
});

// @route DELETE /api/returns/:id (Admin deletes a return/RTO case)
router.delete('/:id', protect, adminOnly, requirePermission('returns', 'delete'), async (req, res) => {
  try {
    await ReturnService.deleteReturnRequest(req.params.id, req.user);
    return res.json({ success: true, message: 'Return case deleted successfully!' });
  } catch (error) {
    return handleErr(res, error);
  }
});

module.exports = router;
