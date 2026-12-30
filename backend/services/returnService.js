const mongoose = require('mongoose');
const { getIsConnected } = require('../config/db');
const ReturnRequestModel = require('../models/ReturnRequest');
const ReturnPolicyModel = require('../models/ReturnPolicy');
const RefundChatModel = require('../models/RefundChat');
const OrderModel = require('../models/Order');
const ProductModel = require('../models/Product');
const AccountTransactionModel = require('../models/AccountTransaction');
const Storage = require('./storage');
const { refundRazorpayPayment, verifyRazorpayWebhookSignature } = require('./razorpayService');
const { sendHeadNotificationEmail, sendReturnStatusEmail } = require('./emailService');
const { resolveReportingWindow, getOrderTotalDiscount } = require('./dashboardAnalytics');

const toPaise = (v) => Math.max(0, Math.round((Number(v || 0) + Number.EPSILON) * 100));
const fromPaise = (p) => Math.round(Number(p) || 0) / 100;

const VALID_REASON_CATEGORIES = new Set([
  'damaged',
  'wrong_item',
  'missing_item',
  'quality_concern',
  'expired_item',
  'delivery_issue',
  'other',
]);

const DEFAULT_POLICY = {
  key: 'default',
  returnsEnabled: true,
  minEvidenceImages: 1,
  maxEvidenceImages: 5,
  maxImageSizeMB: 5,
  adminApprovalRequired: true,
  rejectionReasonRequired: true,
  autoSellableRestocking: 'after_inspection',
  customerNotificationsEnabled: true,
  productWiseEligibilityEnabled: true,
  customReturnReasons: [
    'Received damaged product',
    'Received incorrect product',
    'Leakage or broken packaging',
    'Expired product',
    'Quality-related issue',
    'Missing quantity',
    'Other',
  ],
  foodReportingWindowHours: 48,
  nonFoodReportingWindowDays: 7,
  nonReturnableCategories: [],
  openedFoodPhysicalReturnAllowed: false,
  autoQuarantineReturnedFood: true,
  allowFoodRestockOnlyIfUnopenedSealAndHeadApproved: true,
  preserveDefectComplaints: true,
  allowWalletCreditOption: true,
  requireCustomerConsentForWallet: true,
  allowReplacementOption: true,
  allowDirectRefundOption: true,
  defaultPickupCharge: 0,
  freePickupForDefectOrWrongItem: true,
  noPickupReasons: ['missing_item', 'expired_item'],
  evidenceRequiredReasons: ['damaged', 'wrong_item', 'quality_concern', 'expired_item'],
  defaultManagerRefundLimit: 2500,
  slaDecisionHours: 24,
  slaPickupHours: 48,
  policySummaryForCustomers:
    'Perishable organic food items damaged, expired, wrong, or missing on delivery can be reported within 48 hours for replacement, refund to original payment mode, or customer-chosen wallet credit. Opened food items are quarantined for safety and never resold.',
  managerReturnDuties: {},
  approvedByHead: true,
  updatedBy: 'Head',
  updatedByRole: 'head',
};

function isHeadRole(role) {
  return ['admin', 'head'].includes(String(role || '').toLowerCase());
}

function maskEmail(email = '') {
  const s = String(email || '').trim();
  const at = s.indexOf('@');
  if (at <= 1) return s ? '***' : '';
  return `${s[0]}***${s.slice(at - 1)}`;
}

function maskPhone(phone = '') {
  const digits = String(phone || '').replace(/\s+/g, '');
  if (!digits) return '';
  if (digits.length <= 4) return '****';
  return `${'*'.repeat(Math.max(4, digits.length - 4))}${digits.slice(-4)}`;
}

function maskPayoutReference(method, rawVal = '') {
  const clean = String(rawVal || '').trim();
  if (!clean) return '';
  if (method === 'upi' || clean.includes('@')) {
    const [u, d] = clean.split('@');
    if (!d) return `${clean.slice(0, 2)}***`;
    return `${u.slice(0, 2)}***@${d}`;
  }
  const last4 = clean.slice(-4);
  return `XXXX-${last4}`;
}

function isNonFoodCategory(category = '') {
  const c = String(category || '').toLowerCase();
  return ['utensil', 'brass', 'vessel', 'non-consumable', 'tool', 'accessory', 'pottery'].some((kw) => c.includes(kw));
}

function getBucketForStatus(status) {
  if (status === 'requested') return 'newRequests';
  if (['under_review', 'evidence_requested', 'escalated', 'reopened'].includes(status)) return 'pendingApproval';
  if (['approved', 'pickup_scheduled', 'pickup_failed'].includes(status)) return 'pickupPending';
  if (['pickup_waived', 'in_transit_return', 'received', 'inspection_pending', 'inspection_failed'].includes(status)) return 'inspectionPending';
  if (['resolved', 'replacement_pending', 'refund_failed'].includes(status)) return 'refundPending';
  if (['completed', 'closed', 'rejected'].includes(status)) return 'completed';
  return 'pendingApproval';
}

function clonePlain(obj) {
  return obj && typeof obj.toObject === 'function' ? obj.toObject() : JSON.parse(JSON.stringify(obj));
}

const ReturnService = {
  async getPolicy() {
    if (getIsConnected()) {
      try {
        const doc = await ReturnPolicyModel.findOne({ key: 'default' }).lean();
        if (doc) return { ...DEFAULT_POLICY, ...doc };
      } catch (e) {}
    }
    const localDB = Storage._getLocalDB();
    return { ...DEFAULT_POLICY, ...(localDB.returnPolicy || {}) };
  },

  async updatePolicy(updates = {}, actor = {}) {
    if (!isHeadRole(actor.role)) {
      const err = new Error('Only Head / Super Admin can configure Return & Food Safety Policy or manager duty limits.');
      err.statusCode = 403;
      throw err;
    }

    const current = await this.getPolicy();
    const merged = {
      ...current,
      key: 'default',
      returnsEnabled: updates.returnsEnabled !== undefined ? Boolean(updates.returnsEnabled) : current.returnsEnabled !== false,
      minEvidenceImages: Math.min(5, Math.max(0, Number(updates.minEvidenceImages ?? current.minEvidenceImages ?? 1))),
      maxEvidenceImages: Math.min(10, Math.max(1, Number(updates.maxEvidenceImages ?? current.maxEvidenceImages ?? 5))),
      maxImageSizeMB: Math.min(20, Math.max(1, Number(updates.maxImageSizeMB ?? current.maxImageSizeMB ?? 5))),
      adminApprovalRequired: updates.adminApprovalRequired !== undefined ? Boolean(updates.adminApprovalRequired) : current.adminApprovalRequired !== false,
      rejectionReasonRequired: updates.rejectionReasonRequired !== undefined ? Boolean(updates.rejectionReasonRequired) : current.rejectionReasonRequired !== false,
      autoSellableRestocking: ['after_inspection', 'on_approval'].includes(updates.autoSellableRestocking)
        ? updates.autoSellableRestocking
        : (current.autoSellableRestocking || 'after_inspection'),
      customerNotificationsEnabled: updates.customerNotificationsEnabled !== undefined
        ? Boolean(updates.customerNotificationsEnabled)
        : current.customerNotificationsEnabled !== false,
      productWiseEligibilityEnabled: updates.productWiseEligibilityEnabled !== undefined
        ? Boolean(updates.productWiseEligibilityEnabled)
        : current.productWiseEligibilityEnabled !== false,
      customReturnReasons: Array.isArray(updates.customReturnReasons)
        ? updates.customReturnReasons.map((r) => String(r).trim()).filter(Boolean)
        : (current.customReturnReasons || DEFAULT_POLICY.customReturnReasons),
      foodReportingWindowHours: Math.max(1, Number(updates.foodReportingWindowHours ?? current.foodReportingWindowHours) || 48),
      nonFoodReportingWindowDays: Math.max(1, Number(updates.nonFoodReportingWindowDays ?? current.nonFoodReportingWindowDays) || 7),
      nonReturnableCategories: Array.isArray(updates.nonReturnableCategories)
        ? updates.nonReturnableCategories.map((c) => String(c).trim()).filter(Boolean)
        : current.nonReturnableCategories,
      openedFoodPhysicalReturnAllowed: Boolean(
        updates.openedFoodPhysicalReturnAllowed !== undefined ? updates.openedFoodPhysicalReturnAllowed : current.openedFoodPhysicalReturnAllowed
      ),
      autoQuarantineReturnedFood: updates.autoQuarantineReturnedFood !== false,
      allowFoodRestockOnlyIfUnopenedSealAndHeadApproved: updates.allowFoodRestockOnlyIfUnopenedSealAndHeadApproved !== false,
      preserveDefectComplaints: updates.preserveDefectComplaints !== false,
      allowWalletCreditOption: updates.allowWalletCreditOption !== undefined ? Boolean(updates.allowWalletCreditOption) : current.allowWalletCreditOption,
      requireCustomerConsentForWallet: updates.requireCustomerConsentForWallet !== false,
      allowReplacementOption: updates.allowReplacementOption !== undefined ? Boolean(updates.allowReplacementOption) : current.allowReplacementOption,
      allowDirectRefundOption: updates.allowDirectRefundOption !== undefined ? Boolean(updates.allowDirectRefundOption) : current.allowDirectRefundOption,
      defaultPickupCharge: Math.max(0, Number(updates.defaultPickupCharge ?? current.defaultPickupCharge) || 0),
      freePickupForDefectOrWrongItem: updates.freePickupForDefectOrWrongItem !== undefined
        ? Boolean(updates.freePickupForDefectOrWrongItem)
        : current.freePickupForDefectOrWrongItem,
      noPickupReasons: Array.isArray(updates.noPickupReasons)
        ? updates.noPickupReasons.filter((r) => VALID_REASON_CATEGORIES.has(r))
        : current.noPickupReasons,
      evidenceRequiredReasons: Array.isArray(updates.evidenceRequiredReasons)
        ? updates.evidenceRequiredReasons.filter((r) => VALID_REASON_CATEGORIES.has(r))
        : current.evidenceRequiredReasons,
      defaultManagerRefundLimit: Math.max(0, Number(updates.defaultManagerRefundLimit ?? current.defaultManagerRefundLimit) || 2500),
      slaDecisionHours: Math.max(1, Number(updates.slaDecisionHours ?? current.slaDecisionHours) || 24),
      slaPickupHours: Math.max(1, Number(updates.slaPickupHours ?? current.slaPickupHours) || 48),
      policySummaryForCustomers: updates.policySummaryForCustomers !== undefined
        ? String(updates.policySummaryForCustomers).trim()
        : current.policySummaryForCustomers,
      managerReturnDuties: updates.managerReturnDuties && typeof updates.managerReturnDuties === 'object'
        ? updates.managerReturnDuties
        : current.managerReturnDuties,
      approvedByHead: true,
      updatedBy: actor.name || 'Head',
      updatedByRole: actor.role || 'head',
      updatedAt: new Date().toISOString(),
    };

    if (getIsConnected()) {
      try {
        await ReturnPolicyModel.findOneAndUpdate(
          { key: 'default' },
          { $set: merged },
          { upsert: true, new: true }
        );
      } catch (e) {}
    }
    const localDB = Storage._getLocalDB();
    localDB.returnPolicy = merged;
    Storage._saveLocalDB();

    await Storage.logAdminActivity({
      actionType: 'RETURN_POLICY_UPDATED',
      actorId: String(actor._id || actor.id || ''),
      actorName: actor.name || 'Head',
      actorRole: actor.role || 'head',
      entityType: 'ReturnPolicy',
      entityId: 'default',
      entityRef: 'Return & Refund Policy',
      summary: `Updated Returns & Food Safety Policy (Food window: ${merged.foodReportingWindowHours}h, Non-food: ${merged.nonFoodReportingWindowDays}d)`,
      details: { previousValues: current, newValues: merged },
    });

    return merged;
  },

  async resolveManagerReturnContext(user) {
    if (!user) return { allowed: false, duties: [], refundLimit: 0, isHead: false };
    if (isHeadRole(user.role)) {
      return {
        allowed: true,
        isHead: true,
        duties: ['view', 'review', 'pickup', 'inspection', 'refund', 'policy', 'reopen', 'rto'],
        refundLimit: Infinity,
      };
    }

    const assignedModules = Array.isArray(user.assignedModules) ? user.assignedModules : [];
    if (assignedModules.length > 0 && !assignedModules.includes('returns')) {
      return { allowed: false, duties: [], refundLimit: 0, isHead: false };
    }

    const policy = await this.getPolicy();
    const uid = String(user._id || user.id || '');
    const policyMap = policy.managerReturnDuties || {};
    const override = policyMap[uid] || {};

    const duties = Array.isArray(override.duties)
      ? override.duties
      : (Array.isArray(user.returnDuties) && user.returnDuties.length > 0
        ? user.returnDuties
        : ['view', 'review', 'pickup', 'inspection']);

    const refundLimit = override.refundLimit !== undefined
      ? Number(override.refundLimit)
      : (user.refundApprovalLimit !== undefined ? Number(user.refundApprovalLimit) : Number(policy.defaultManagerRefundLimit || 2500));

    return { allowed: true, isHead: false, duties, refundLimit };
  },

  async assertDuty(user, requiredDuty) {
    const ctx = await this.resolveManagerReturnContext(user);
    if (!ctx.allowed || (!ctx.isHead && requiredDuty && !ctx.duties.includes(requiredDuty))) {
      const err = new Error(`Access denied: Missing "${requiredDuty}" duty permission in Returns & Refunds.`);
      err.statusCode = 403;
      throw err;
    }
    return ctx;
  },

  async getAllReturnDocs() {
    if (getIsConnected()) {
      try {
        const docs = await ReturnRequestModel.find().sort({ createdAt: -1 }).lean();
        return docs;
      } catch (e) {}
    }
    const localDB = Storage._getLocalDB();
    return Array.isArray(localDB.returnRequests) ? localDB.returnRequests : [];
  },

  async saveReturnDoc(doc) {
    doc.updatedAt = new Date().toISOString();
    if (getIsConnected()) {
      try {
        if (mongoose.isValidObjectId(doc._id)) {
          const updated = await ReturnRequestModel.findByIdAndUpdate(doc._id, { $set: doc }, { new: true }).lean();
          if (updated) return updated;
        }
        const existing = await ReturnRequestModel.findOne({ returnNumber: doc.returnNumber });
        if (existing) {
          Object.assign(existing, doc);
          return clonePlain(await existing.save());
        }
        const created = new ReturnRequestModel(doc);
        return clonePlain(await created.save());
      } catch (e) {
        console.warn('ReturnService DB save fallback:', e.message);
      }
    }

    const localDB = Storage._getLocalDB();
    if (!Array.isArray(localDB.returnRequests)) localDB.returnRequests = [];
    const idx = localDB.returnRequests.findIndex(
      (r) => String(r._id) === String(doc._id) || String(r.returnNumber) === String(doc.returnNumber)
    );
    if (idx !== -1) {
      localDB.returnRequests[idx] = doc;
    } else {
      if (!doc._id) doc._id = 'ret_' + Date.now() + Math.random().toString(36).substring(2, 6);
      localDB.returnRequests.unshift(doc);
    }
    Storage._saveLocalDB();
    return doc;
  },

  async findReturnByIdOrNumber(idOrNum) {
    if (getIsConnected()) {
      try {
        const q = mongoose.isValidObjectId(idOrNum)
          ? { $or: [{ _id: idOrNum }, { returnNumber: idOrNum }] }
          : { returnNumber: idOrNum };
        const found = await ReturnRequestModel.findOne(q).lean();
        if (found) return found;
      } catch (e) {}
    }
    const localDB = Storage._getLocalDB();
    return (localDB.returnRequests || []).find(
      (r) => String(r._id) === String(idOrNum) || String(r.returnNumber) === String(idOrNum)
    ) || null;
  },

  async adjustProductVariantInventory({ productId, sku = '', variant = '', deltaStock = 0, deltaPendingReturn = 0, deltaNonSellable = 0 }) {
    if (!productId) return false;
    const matchVariant = (variants = []) => {
      if (!Array.isArray(variants) || variants.length === 0) return -1;
      const cleanSku = String(sku || '').trim().toLowerCase();
      const cleanVar = String(variant || '').trim().toLowerCase();
      if (cleanSku) {
        const bySku = variants.findIndex((v) => String(v?.sku || '').trim().toLowerCase() === cleanSku);
        if (bySku !== -1) return bySku;
      }
      if (cleanVar) {
        const byLabel = variants.findIndex((v) => {
          const lbl = String(v?.label || `${v?.weight || ''} ${v?.unit || ''}`.trim()).trim().toLowerCase();
          return lbl === cleanVar || lbl.includes(cleanVar) || cleanVar.includes(lbl);
        });
        if (byLabel !== -1) return byLabel;
      }
      return -1;
    };

    let updated = false;
    if (getIsConnected() && mongoose.isValidObjectId(productId)) {
      try {
        const p = await ProductModel.findById(productId);
        if (p) {
          if (deltaStock) {
            p.stock = Math.max(0, Number(p.stock || 0) + Number(deltaStock));
            p.inStock = p.stock > 0;
            p.stockStatus = p.stock > 0 ? 'In Stock' : 'Out of Stock';
          }
          if (deltaPendingReturn) {
            p.pendingReturnStock = Math.max(0, Number(p.pendingReturnStock || 0) + Number(deltaPendingReturn));
          }
          if (deltaNonSellable) {
            p.nonSellableStock = Math.max(0, Number(p.nonSellableStock || 0) + Number(deltaNonSellable));
          }
          const vIdx = matchVariant(p.variants);
          if (vIdx !== -1) {
            if (deltaStock) {
              p.variants[vIdx].stock = Math.max(0, Number(p.variants[vIdx].stock || 0) + Number(deltaStock));
            }
            if (deltaPendingReturn) {
              p.variants[vIdx].pendingReturnStock = Math.max(0, Number(p.variants[vIdx].pendingReturnStock || 0) + Number(deltaPendingReturn));
            }
            if (deltaNonSellable) {
              p.variants[vIdx].nonSellableStock = Math.max(0, Number(p.variants[vIdx].nonSellableStock || 0) + Number(deltaNonSellable));
            }
          }
          await p.save();
          updated = true;
        }
      } catch (e) {
        console.warn('adjustProductVariantInventory Mongo warning:', e.message);
      }
    }

    const localDB = Storage._getLocalDB();
    const pIdx = (localDB.products || []).findIndex((p) => String(p._id || p.id) === String(productId));
    if (pIdx !== -1) {
      const lp = localDB.products[pIdx];
      if (deltaStock) {
        lp.stock = Math.max(0, Number(lp.stock || 0) + Number(deltaStock));
        lp.inStock = lp.stock > 0;
        lp.stockStatus = lp.stock > 0 ? 'In Stock' : 'Out of Stock';
      }
      if (deltaPendingReturn) {
        lp.pendingReturnStock = Math.max(0, Number(lp.pendingReturnStock || 0) + Number(deltaPendingReturn));
      }
      if (deltaNonSellable) {
        lp.nonSellableStock = Math.max(0, Number(lp.nonSellableStock || 0) + Number(deltaNonSellable));
      }
      const vIdx = matchVariant(lp.variants);
      if (vIdx !== -1) {
        if (deltaStock) {
          lp.variants[vIdx].stock = Math.max(0, Number(lp.variants[vIdx].stock || 0) + Number(deltaStock));
        }
        if (deltaPendingReturn) {
          lp.variants[vIdx].pendingReturnStock = Math.max(0, Number(lp.variants[vIdx].pendingReturnStock || 0) + Number(deltaPendingReturn));
        }
        if (deltaNonSellable) {
          lp.variants[vIdx].nonSellableStock = Math.max(0, Number(lp.variants[vIdx].nonSellableStock || 0) + Number(deltaNonSellable));
        }
      }
      Storage._saveLocalDB();
      updated = true;
    }
    return updated;
  },

  async generateReturnNumber(orderNumber = '') {
    const existing = await this.getAllReturnDocs();
    const numSet = new Set(existing.map((r) => r.returnNumber));
    const cleanOrder = String(orderNumber || '').replace(/[^A-Za-z0-9]/g, '');
    if (cleanOrder) {
      const tail = cleanOrder.replace(/^AGRI?/i, '').slice(-8) || cleanOrder.slice(-6);
      let seq = 1;
      let candidate = `RET${tail}-${String(seq).padStart(2, '0')}`;
      while (numSet.has(candidate)) {
        seq++;
        candidate = `RET${tail}-${String(seq).padStart(2, '0')}`;
      }
      return candidate;
    }
    let seq = existing.length + 1;
    let candidate = `RET-${String(seq).padStart(4, '0')}`;
    while (numSet.has(candidate)) {
      seq++;
      candidate = `RET-${String(seq).padStart(4, '0')}`;
    }
    return candidate;
  },

  async generateCreditNoteNumber() {
    const yr = new Date().getFullYear();
    const existing = await this.getAllReturnDocs();
    const count = existing.filter((r) => r.creditNote?.number).length + 1;
    return `CN-${yr}-${String(count).padStart(4, '0')}`;
  },

  async appendCustomerNotification(doc, { eventTitle, message, reason = '', refundAmount = 0, refundMethod = '' }) {
    if (!Array.isArray(doc.notificationsSent)) doc.notificationsSent = [];
    doc.notificationsSent.push({
      event: eventTitle,
      channel: doc.customerEmail ? 'email_and_timeline' : 'timeline',
      sentAt: new Date().toISOString(),
      message,
    });
    if (doc.customerEmail) {
      sendReturnStatusEmail(doc.customerEmail, {
        customerName: doc.customerName || 'Valued Patron',
        returnNumber: doc.returnNumber,
        orderNumber: doc.orderNumber,
        eventTitle,
        message,
        reason,
        refundAmount,
        refundMethod,
      }).catch(() => {});
    }
  },

  sanitizeReturnForViewer(doc, dutyCtx) {
    const copy = clonePlain(doc);
    if (!dutyCtx?.isHead && !dutyCtx?.duties?.includes('refund')) {
      copy.customerEmail = maskEmail(copy.customerEmail);
      copy.customerPhone = maskPhone(copy.customerPhone);
      if (copy.refund) {
        copy.refund.payoutMaskedRef = copy.refund.payoutMaskedRef ? '****' : '';
      }
      copy.piiMasked = true;
    }
    return copy;
  },

  async notifyHeads(summary, actor, entityRef, details = {}) {
    try {
      const users = await Storage.getUsers();
      const headEmails = (users || [])
        .filter((u) => isHeadRole(u.role) && u.email && !u.isBlocked)
        .map((u) => u.email);
      if (headEmails.length > 0) {
        sendHeadNotificationEmail(headEmails, {
          subject: summary,
          summary,
          actorName: actor?.name || 'System',
          actorRole: actor?.role || 'manager',
          entityRef,
          details,
        }).catch(() => {});
      }
    } catch (e) {}
  },

  /**
   * 1-Paise accurate item-level refund calculation with discount/shipping/prior-refund capping.
   */
  computeItemRefundSummary({ order, selectedItems, allExistingReturns = [], noPickupRequired = false, policy, reasonCategory }) {
    const orderSubtotalPaise = (order.subtotal !== undefined && order.subtotal !== null)
      ? toPaise(order.subtotal)
      : toPaise(order.totalAmount || 0);
    const orderDiscountPaise = toPaise(getOrderTotalDiscount(order));
    const orderPaidCashPaise = toPaise(order.totalAmount || 0);
    const orderWalletPaise = toPaise(order.walletAmountApplied || 0);
    const totalEligibleOrderPaidPaise = orderPaidCashPaise + orderWalletPaise;

    // Prior refunds/active approved amounts on the same order (excluding rejected)
    const priorRefundedPaise = (allExistingReturns || [])
      .filter((r) => String(r.orderId) === String(order._id) && !['rejected'].includes(r.status))
      .reduce((acc, r) => acc + toPaise(r.refund?.approvedAmount || r.refund?.calculatedAmount || 0), 0);

    const remainingOrderRefundCapPaise = Math.max(0, totalEligibleOrderPaidPaise - priorRefundedPaise);

    // Track already claimed return quantities per item on this order
    const priorQtyByItemKey = {};
    (allExistingReturns || [])
      .filter((r) => String(r.orderId) === String(order._id) && !['rejected'].includes(r.status))
      .forEach((r) => {
        (r.items || []).forEach((it) => {
          const k = `${String(it.productId || '')}::${String(it.name || '').toLowerCase()}`;
          priorQtyByItemKey[k] = (priorQtyByItemKey[k] || 0) + (Number(it.returnQuantity) || 0);
        });
      });

    let totalCalculatedPaise = 0;
    const processedItems = [];

    for (const sel of selectedItems) {
      const orderItems = Array.isArray(order.items) ? order.items : [];
      const matched = orderItems.find(
        (oi) =>
          (sel.productId && String(oi.productId || oi._id || '') === String(sel.productId)) ||
          (sel.name && String(oi.name || '').toLowerCase() === String(sel.name).toLowerCase())
      ) || orderItems[0];

      if (!matched) continue;

      const orderedQty = Math.max(1, Number(matched.quantity || 1));
      const itemKey = `${String(matched.productId || '')}::${String(matched.name || '').toLowerCase()}`;
      const alreadyClaimed = priorQtyByItemKey[itemKey] || 0;
      const maxRemainingQty = Math.max(0, orderedQty - alreadyClaimed);
      const reqQty = Math.min(maxRemainingQty, Math.max(1, Number(sel.returnQuantity || orderedQty)));

      if (maxRemainingQty <= 0) {
        const err = new Error(`Full ordered quantity for "${matched.name}" already has an active/completed return.`);
        err.statusCode = 400;
        throw err;
      }

      const unitPricePaise = toPaise(matched.price || 0);
      const grossLinePaise = unitPricePaise * reqQty;
      const allocDiscountPaise = orderSubtotalPaise > 0
        ? Math.min(grossLinePaise, Math.round((grossLinePaise / orderSubtotalPaise) * orderDiscountPaise))
        : 0;
      const taxRate = Number(sel.taxPercent || matched.taxPercent || 5);
      const netExclDeliveryPaise = Math.max(0, grossLinePaise - allocDiscountPaise);
      const includedTaxPaise = Math.round(netExclDeliveryPaise - netExclDeliveryPaise / (1 + taxRate / 100));

      totalCalculatedPaise += netExclDeliveryPaise;

      processedItems.push({
        productId: String(matched.productId || sel.productId || ''),
        name: matched.name,
        variant: matched.unit || sel.variant || '',
        sku: matched.sku || sel.sku || '',
        batchNumber: matched.batchNumber || sel.batchNumber || '',
        category: matched.category || sel.category || '',
        image: matched.image || '',
        orderedQuantity: orderedQty,
        returnQuantity: reqQty,
        unitPrice: fromPaise(unitPricePaise),
        allocatedDiscount: fromPaise(allocDiscountPaise),
        taxAmount: fromPaise(includedTaxPaise),
        shippingAdjustment: 0,
        eligibleRefundAmount: fromPaise(netExclDeliveryPaise),
        disposition: 'quarantined',
        inventoryAdjusted: false,
        inventoryAdjustmentRef: '',
      });
    }

    // Delivery adjustment: include paid delivery fee on full defect/RTO return; deduct pickup charge only when applicable
    const defectReasons = new Set(['damaged', 'wrong_item', 'missing_item', 'expired_item', 'quality_concern', 'delivery_issue']);
    const pickupCharge = (!noPickupRequired && !(policy.freePickupForDefectOrWrongItem && defectReasons.has(reasonCategory)))
      ? Number(policy.defaultPickupCharge || 0)
      : 0;
    const pickupChargePaise = toPaise(pickupCharge);

    const cappedPaise = Math.min(remainingOrderRefundCapPaise, Math.max(0, totalCalculatedPaise - pickupChargePaise));

    // Proportionally clamp each item's eligibleRefundAmount if cap reduced it
    if (cappedPaise < totalCalculatedPaise && totalCalculatedPaise > 0) {
      let left = cappedPaise;
      processedItems.forEach((it, idx) => {
        if (idx === processedItems.length - 1) {
          it.eligibleRefundAmount = fromPaise(left);
        } else {
          const share = Math.round((toPaise(it.eligibleRefundAmount) / totalCalculatedPaise) * cappedPaise);
          it.eligibleRefundAmount = fromPaise(share);
          left = Math.max(0, left - share);
        }
      });
    }

    return {
      items: processedItems,
      calculatedRefundAmount: fromPaise(cappedPaise),
      pickupCharge,
      remainingOrderCap: fromPaise(remainingOrderRefundCapPaise),
    };
  },

  /**
   * Customer submits item-level / partial return request (or admin creates RTO/Return case).
   */
  async createReturnRequest(payload = {}, actor = null, { isAdminInitiated = false } = {}) {
    const policy = await this.getPolicy();
    const caseType = ['customer_return', 'cancellation', 'rto'].includes(payload.caseType)
      ? payload.caseType
      : 'customer_return';

    if (!isAdminInitiated && caseType === 'customer_return' && policy.returnsEnabled === false) {
      const err = new Error('Return requests are currently disabled. Please contact customer support.');
      err.statusCode = 403;
      throw err;
    }

    const orderRef = payload.orderId || payload.orderNumber;
    if (!orderRef) {
      const err = new Error('Order ID or Order Number is required.');
      err.statusCode = 400;
      throw err;
    }

    const orders = await Storage.getOrders();
    const order = (orders || []).find(
      (o) =>
        String(o._id) === String(orderRef) ||
        String(o.orderNumber || '').replace(/^#/, '') === String(orderRef).replace(/^#/, '')
    );

    if (!order) {
      const err = new Error('Order not found.');
      err.statusCode = 404;
      throw err;
    }

    if (!isAdminInitiated && actor) {
      const ownsById = order.user && actor._id && String(order.user) === String(actor._id);
      const ownsByEmail = order.customerDetails?.email && actor.email &&
        String(order.customerDetails.email).toLowerCase() === String(actor.email).toLowerCase();
      if (!ownsById && !ownsByEmail) {
        const err = new Error('You are not authorized to request a return on this order.');
        err.statusCode = 403;
        throw err;
      }
    }

    if (caseType === 'customer_return' && !['Delivered', 'Out for Delivery', 'Shipped', 'In Transit'].includes(order.currentStatus) && !isAdminInitiated) {
      if (order.currentStatus === 'Cancelled') {
        const err = new Error('Cancelled orders cannot have a post-delivery return request.');
        err.statusCode = 400;
        throw err;
      }
      if (order.currentStatus !== 'Delivered') {
        const err = new Error('Return requests can only be submitted after the order is Delivered (use Cancel before dispatch).');
        err.statusCode = 400;
        throw err;
      }
    }

    if (!isAdminInitiated) {
      if (['Approved', 'Refunded', 'Rejected'].includes(order.refundStatus) || ['Approved', 'Completed', 'Rejected'].includes(order.returnStatus)) {
        const err = new Error(`Refund/return request for Order #${String(order.orderNumber || '').replace(/^#/, '')} is already ${order.refundStatus || order.returnStatus}. You cannot submit another request.`);
        err.statusCode = 409;
        throw err;
      }
      const existingAll = await this.getAllReturnDocs();
      const lockedRet = existingAll.find(
        (r) =>
          (String(r.orderId) === String(order._id) || String(r.orderNumber || '').replace(/^#/, '') === String(order.orderNumber || '').replace(/^#/, '')) &&
          ['approved', 'pickup_waived', 'pickup_scheduled', 'in_transit_return', 'received', 'inspection_pending', 'resolved', 'replacement_pending', 'completed', 'closed', 'rejected'].includes(r.status)
      );
      if (lockedRet) {
        const err = new Error(`Return case ${lockedRet.returnNumber} is already ${lockedRet.status}. You cannot submit another request for this order.`);
        err.statusCode = 409;
        throw err;
      }
    }

    const reasonCategory = VALID_REASON_CATEGORIES.has(payload.reasonCategory) ? payload.reasonCategory : 'other';
    const preferredResolution = ['refund', 'replacement', 'wallet_credit'].includes(payload.preferredResolution)
      ? payload.preferredResolution
      : 'refund';

    // Strict "no forced wallet refunds": only allow wallet_credit if explicitly chosen by customer & enabled by policy
    if (preferredResolution === 'wallet_credit' && !policy.allowWalletCreditOption) {
      const err = new Error('Store wallet credit returns are currently disabled by store policy.');
      err.statusCode = 400;
      throw err;
    }
    if (preferredResolution === 'replacement' && !policy.allowReplacementOption) {
      const err = new Error('Replacement option is currently disabled by store policy.');
      err.statusCode = 400;
      throw err;
    }

    // Check product/category eligibility & reporting window (skip strict window rejection for admin RTO/escalation or preserved defects)
    const allProducts = await Storage.getProducts({ includeDrafts: true });
    const rawItems = Array.isArray(payload.items) && payload.items.length > 0
      ? payload.items
      : (order.items || []).map((it) => ({ productId: it.productId, name: it.name, returnQuantity: it.quantity || 1 }));

    const enrichedInputItems = rawItems.map((sel) => {
      const orderIt = (order.items || []).find(
        (oi) =>
          (sel.productId && String(oi.productId || oi._id || '') === String(sel.productId)) ||
          (sel.name && String(oi.name || '').toLowerCase() === String(sel.name).toLowerCase())
      );
      const prod = (allProducts || []).find(
        (p) =>
          (orderIt?.productId && String(p._id || p.id) === String(orderIt.productId)) ||
          (orderIt?.name && String(p.name || '').toLowerCase() === String(orderIt.name).toLowerCase())
      );
      return {
        ...sel,
        sku: sel.sku || orderIt?.sku || prod?.sku || '',
        batchNumber: sel.batchNumber || orderIt?.batchNumber || prod?.batchNumber || '',
        category: sel.category || orderIt?.category || prod?.category || '',
        taxPercent: prod?.taxPercent ?? 5,
        returnable: prod?.returnable !== false,
      };
    });

    if (!isAdminInitiated) {
      for (const item of enrichedInputItems) {
        if (item.returnable === false || (policy.nonReturnableCategories || []).some((c) => c.toLowerCase() === String(item.category || '').toLowerCase())) {
          const isDefect = ['damaged', 'wrong_item', 'missing_item', 'expired_item', 'quality_concern'].includes(reasonCategory);
          if (!(isDefect && policy.preserveDefectComplaints)) {
            const err = new Error(`"${item.name || item.category}" is marked non-returnable unless damaged/expired/wrong.`);
            err.statusCode = 400;
            throw err;
          }
        }
        const deliveredRef = order.deliveredAt || order.updatedAt || order.createdAt;
        const hoursSince = Math.max(0, (Date.now() - new Date(deliveredRef).getTime()) / 3600000);
        const maxHours = isNonFoodCategory(item.category)
          ? Number(policy.nonFoodReportingWindowDays || 7) * 24
          : Number(policy.foodReportingWindowHours || 48);
        if (hoursSince > maxHours) {
          const isFoodDefect = ['expired_item', 'quality_concern', 'damaged'].includes(reasonCategory);
          if (!(isFoodDefect && policy.preserveDefectComplaints)) {
            const err = new Error(`Reporting window of ${isNonFoodCategory(item.category) ? `${policy.nonFoodReportingWindowDays} days` : `${policy.foodReportingWindowHours} hours`} has expired.`);
            err.statusCode = 400;
            throw err;
          }
        }
      }
    }

    const noPickupRequired = Boolean(
      payload.noPickupRequired ||
      (policy.noPickupReasons || []).includes(reasonCategory) ||
      caseType === 'cancellation'
    );

    const allExistingReturns = await this.getAllReturnDocs();
    const { items, calculatedRefundAmount, pickupCharge } = this.computeItemRefundSummary({
      order,
      selectedItems: enrichedInputItems,
      allExistingReturns,
      noPickupRequired,
      policy,
      reasonCategory,
    });

    const isFoodDefect = ['quality_concern', 'expired_item', 'damaged'].includes(reasonCategory) &&
      items.some((it) => !isNonFoodCategory(it.category));

    const evidenceList = Array.isArray(payload.evidence)
      ? payload.evidence
          .filter((e) => e && (e.url || typeof e === 'string'))
          .slice(0, Math.min(10, Math.max(1, Number(policy.maxEvidenceImages) || 5)))
          .map((e) =>
            typeof e === 'string'
              ? { type: /\.(mp4|webm|mov)$/i.test(e) ? 'video' : 'image', url: e, uploadedAt: new Date().toISOString(), uploadedBy: actor?.name || 'Customer' }
              : { type: e.type === 'video' ? 'video' : 'image', url: String(e.url).trim(), uploadedAt: new Date().toISOString(), uploadedBy: actor?.name || 'Customer' }
          )
      : [];

    // Mandatory photograph validation on backend for customer return requests
    if (!isAdminInitiated && caseType === 'customer_return') {
      const minPhotos = Math.max(0, Number(policy.minEvidenceImages ?? 1));
      const maxPhotos = Math.max(1, Number(policy.maxEvidenceImages ?? 5));
      const imageCount = evidenceList.filter((e) => e.type === 'image').length;
      if (minPhotos > 0 && imageCount < minPhotos) {
        const err = new Error(`Please upload at least ${minPhotos} clear photograph${minPhotos > 1 ? 's' : ''} showing the product, packaging, and issue.`);
        err.statusCode = 400;
        throw err;
      }
      if (imageCount > maxPhotos) {
        const err = new Error(`You can upload a maximum of ${maxPhotos} photographs per return request.`);
        err.statusCode = 400;
        throw err;
      }
    }

    const cleanOrderNum = String(order.orderNumber || '').replace(/^#/, '');
    const returnNumber = await this.generateReturnNumber(cleanOrderNum);

    let refundMethod = 'none';
    if (preferredResolution === 'replacement') {
      refundMethod = 'replacement';
    } else if (preferredResolution === 'wallet_credit') {
      refundMethod = 'wallet_credit';
    } else if (String(order.paymentMethod || '').toUpperCase() === 'ONLINE') {
      refundMethod = 'original_payment';
    } else {
      refundMethod = 'cod_payout';
    }

    const payoutMaskedRef = payload.payoutDetails
      ? maskPayoutReference(payload.payoutMethod || 'upi', payload.payoutDetails)
      : '';

    const initialStatus = caseType === 'rto' ? 'in_transit_return' : 'requested';

    const doc = {
      _id: 'ret_' + Date.now() + Math.random().toString(36).substring(2, 6),
      returnNumber,
      caseType,
      orderId: String(order._id),
      orderNumber: cleanOrderNum,
      invoiceNumber: cleanOrderNum,
      userId: String(order.user || actor?._id || ''),
      customerName: order.customerDetails?.name || actor?.name || 'Customer',
      customerEmail: order.customerDetails?.email || actor?.email || '',
      customerPhone: order.customerDetails?.phone || actor?.phone || '',
      paymentMethod: order.paymentMethod || 'COD',
      orderPaymentStatus: order.paymentStatus || 'Pending',
      razorpayPaymentId: order.razorpayPaymentId || '',
      orderTotalAmount: Number(order.totalAmount || 0),
      deliveryDate: order.deliveredAt || order.createdAt || null,
      items,
      reasonCategory,
      reasonNotes: String(payload.reasonNotes || '').trim(),
      evidence: evidenceList,
      preferredResolution,
      noPickupRequired,
      pickupCharge,
      foodSafetyFlag: isFoodDefect,
      preserveDefectComplaint: isFoodDefect && Boolean(policy.preserveDefectComplaints),
      status: initialStatus,
      decision: {
        status: caseType === 'rto' ? 'approved' : 'pending',
        reason: caseType === 'rto' ? 'RTO flagged by logistics/admin' : '',
        decidedBy: caseType === 'rto' ? (actor?.name || 'Admin') : '',
        decidedByRole: caseType === 'rto' ? (actor?.role || 'admin') : '',
        decidedAt: caseType === 'rto' ? new Date().toISOString() : null,
      },
      assignedManager: { id: '', name: '' },
      pickup: {
        courier: caseType === 'rto' ? (order.courierPartner || 'Agrivedam Express') : '',
        awb: caseType === 'rto' ? (order.trackingNumber || '') : '',
        scheduledAt: null,
        pickedUpAt: null,
        waiverReason: noPickupRequired ? `No-pickup eligible (${reasonCategory})` : '',
        failureReason: '',
      },
      inspection: {
        status: 'not_started',
        skuVerified: false,
        batchVerified: false,
        quantityVerified: false,
        sealStatus: 'not_applicable',
        findings: '',
        photos: [],
        inspectedBy: '',
        inspectedAt: null,
      },
      refund: {
        method: refundMethod,
        status: preferredResolution === 'replacement' ? 'not_applicable' : 'pending',
        calculatedAmount: calculatedRefundAmount,
        approvedAmount: calculatedRefundAmount,
        gatewayRefundId: '',
        idempotencyKey: '',
        payoutMethod: payload.payoutMethod || '',
        payoutMaskedRef,
        failureReason: '',
        initiatedAt: null,
        settledAt: null,
      },
      replacement: {
        orderId: '',
        orderNumber: '',
        status: preferredResolution === 'replacement' ? 'pending' : 'none',
        trackingNumber: '',
        createdAt: null,
      },
      creditNote: { number: '', amount: 0, taxAmount: 0, issuedAt: null },
      notificationsSent: [],
      history: [{
        action: caseType === 'rto' ? 'RTO_LOGGED' : 'RETURN_REQUESTED',
        previousStatus: '',
        newStatus: initialStatus,
        previousRefundStatus: '',
        newRefundStatus: preferredResolution === 'replacement' ? 'not_applicable' : 'pending',
        amount: calculatedRefundAmount,
        reason: String(payload.reasonNotes || reasonCategory).trim(),
        actorId: String(actor?._id || ''),
        actorName: actor?.name || order.customerDetails?.name || 'Customer',
        actorRole: actor?.role || 'customer',
        timestamp: new Date().toISOString(),
      }],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      closedAt: null,
    };

    await this.appendCustomerNotification(doc, {
      eventTitle: caseType === 'rto' ? 'Return-to-Origin Registered' : 'Return Request Received',
      message: caseType === 'rto'
        ? `Undelivered parcel for Order #${cleanOrderNum} has been logged as RTO (${returnNumber}).`
        : `We have received your ${preferredResolution.replace('_', ' ')} request (${returnNumber}) for Order #${cleanOrderNum}. Our team will review it within ${policy.slaDecisionHours} hours.`,
      reason: reasonCategory,
    });

    const saved = await this.saveReturnDoc(doc);

    // Sync lightweight status link onto Order without touching existing order behavior
    await this.syncOrderReturnFields(saved);

    if (isFoodDefect) {
      await this.notifyHeads(
        `Food Safety Return Alert: ${returnNumber} (${reasonCategory}) on #${cleanOrderNum}`,
        actor || { name: doc.customerName, role: 'customer' },
        returnNumber,
        { reasonCategory, items: items.map((i) => ({ name: i.name, sku: i.sku, batch: i.batchNumber, qty: i.returnQuantity })) }
      );
    }

    await Storage.logAdminActivity({
      actionType: caseType === 'rto' ? 'RTO_CREATED' : 'RETURN_CREATED',
      actorId: String(actor?._id || ''),
      actorName: actor?.name || doc.customerName,
      actorRole: actor?.role || 'customer',
      entityType: 'Return',
      entityId: String(saved._id),
      entityRef: saved.returnNumber,
      summary: `${caseType === 'rto' ? 'Logged RTO' : 'Return requested'} ${saved.returnNumber} for Order #${saved.orderNumber} (${reasonCategory}, ₹${calculatedRefundAmount})`,
      details: { orderId: saved.orderId, caseType, reasonCategory, amount: calculatedRefundAmount, foodSafetyFlag: isFoodDefect },
    });

    return saved;
  },

  async syncCancellationCaseFromOrder(order) {
    if (!order || order.currentStatus !== 'Cancelled') return null;
    const orderIdStr = String(order._id || order.id || '');
    const orderNumStr = String(order.orderNumber || '');
    if (!orderIdStr && !orderNumStr) return null;

    const existingDocs = await this.getAllReturnDocs();
    const already = existingDocs.find(
      (r) =>
        r.caseType === 'cancellation' &&
        ((orderIdStr && String(r.orderId) === orderIdStr) || (orderNumStr && String(r.orderNumber) === orderNumStr))
    );
    if (already) return already;

    const orderItems = Array.isArray(order.items) ? order.items : [];
    const totalOrderRefund = fromPaise(toPaise(order.totalAmount || 0) + toPaise(order.walletAmountApplied || 0));
    const alreadyRefunded = order.refundStatus === 'Refunded';
    const alreadyRejected = order.refundStatus === 'Rejected';

    const items = orderItems.map((it) => {
      const qty = Math.max(1, Number(it.quantity || 1));
      const unitP = Number(it.price || 0);
      return {
        productId: String(it.productId || it._id || ''),
        name: it.name || 'Item',
        variant: it.unit || it.variant || '',
        sku: it.sku || '',
        batchNumber: it.batchNumber || '',
        category: it.category || '',
        image: it.image || '',
        orderedQuantity: qty,
        returnQuantity: qty,
        unitPrice: unitP,
        allocatedDiscount: 0,
        taxAmount: 0,
        shippingAdjustment: 0,
        eligibleRefundAmount: fromPaise(toPaise(unitP) * qty),
        disposition: 'approved_restock',
        inventoryAdjusted: false,
      };
    });

    const preferredResolution = order.refundMethod === 'wallet' ? 'wallet_credit' : 'refund';
    const methodMapped = order.refundMethod === 'wallet'
      ? 'wallet_credit'
      : (order.paymentMethod === 'Online' ? 'original_payment' : 'cod_payout');

    const retNumber = `CXL-${orderNumStr || Date.now()}`;
    const docPayload = {
      returnNumber: retNumber,
      caseType: 'cancellation',
      orderId: orderIdStr,
      orderNumber: orderNumStr || orderIdStr,
      invoiceNumber: order.invoiceNumber || '',
      userId: String(order.user || ''),
      customerName: order.customerDetails?.name || 'Customer',
      customerEmail: order.customerDetails?.email || '',
      customerPhone: order.customerDetails?.phone || '',
      paymentMethod: order.paymentMethod || 'COD',
      orderPaymentStatus: order.paymentStatus || 'Pending',
      razorpayPaymentId: order.razorpayPaymentId || order.paymentDetails?.razorpayPaymentId || '',
      orderTotalAmount: totalOrderRefund,
      items,
      reasonCategory: 'other',
      reasonNotes: order.cancellationReason || order.cancellationDetails?.reason || 'Cancelled order refund request',
      preferredResolution,
      noPickupRequired: true,
      pickupCharge: 0,
      foodSafetyFlag: false,
      preserveDefectComplaint: false,
      status: alreadyRefunded ? 'completed' : alreadyRejected ? 'rejected' : 'requested',
      decision: {
        status: alreadyRefunded ? 'approved' : alreadyRejected ? 'rejected' : 'pending',
        reason: alreadyRefunded ? 'Pre-synced settled cancellation refund' : (alreadyRejected ? 'Refund rejected' : ''),
      },
      refund: {
        method: methodMapped,
        status: alreadyRefunded ? 'processed' : alreadyRejected ? 'waived' : 'pending',
        calculatedAmount: totalOrderRefund,
        approvedAmount: alreadyRejected ? 0 : (Number(order.refundAmount) || totalOrderRefund),
        gatewayRefundId: alreadyRefunded ? (order.refundReference || '') : '',
        settledAt: order.refundedAt || null,
      },
      history: [{
        action: 'CANCELLATION_SYNCED',
        previousStatus: '',
        newStatus: alreadyRefunded ? 'completed' : alreadyRejected ? 'rejected' : 'requested',
        amount: totalOrderRefund,
        reason: order.cancellationReason || 'Order cancelled & queued for Admin refund review',
        actorId: String(order.cancellationDetails?.actorId || ''),
        actorName: order.cancellationDetails?.actorName || order.customerDetails?.name || 'Customer',
        actorRole: String(order.cancellationDetails?.initiatorType || 'Customer').toLowerCase(),
        timestamp: order.cancelledAt || order.createdAt || new Date().toISOString(),
      }],
    };

    if (getIsConnected()) {
      try {
        const created = await ReturnRequestModel.create(docPayload);
        return clonePlain(created);
      } catch (e) {}
    }
    const localDB = Storage._getLocalDB();
    if (!Array.isArray(localDB.returns)) localDB.returns = [];
    const localDoc = { _id: 'ret_cxl_' + Date.now(), ...docPayload, createdAt: order.cancelledAt || new Date().toISOString(), updatedAt: new Date().toISOString() };
    localDB.returns.unshift(localDoc);
    Storage._saveLocalDB();
    return localDoc;
  },

  async syncOrderReturnFields(retDoc) {
    try {
      const approvedLifecycleStatuses = new Set([
        'approved',
        'pickup_waived',
        'pickup_scheduled',
        'in_transit_return',
        'received',
        'inspection_pending',
        'resolved',
        'replacement_pending',
        'reopened',
      ]);
      const isPendingButApproved =
        retDoc.refund?.status === 'pending' && approvedLifecycleStatuses.has(retDoc.status);

      const refundMap = {
        not_applicable: 'None',
        pending: isPendingButApproved ? 'Approved' : 'Requested',
        initiated: 'Approved',
        processed: 'Refunded',
        failed: 'Requested',
        waived: retDoc.status === 'rejected' ? 'Rejected' : 'None',
      };
      const retMap = {
        requested: 'Requested',
        under_review: 'Requested',
        evidence_requested: 'Requested',
        escalated: 'Requested',
        approved: 'Approved',
        pickup_scheduled: 'Approved',
        pickup_waived: 'Approved',
        in_transit_return: 'Approved',
        received: 'Approved',
        inspection_pending: 'Approved',
        resolved: 'Approved',
        replacement_pending: 'Approved',
        completed: 'Completed',
        closed: 'Completed',
        rejected: 'Rejected',
      };
      const isMonetaryReturn = retDoc.refund?.method !== 'replacement' && retDoc.status !== 'rejected';
      const syncedReturnAmount = isMonetaryReturn
        ? (Number(retDoc.refund?.approvedAmount ?? retDoc.refund?.calculatedAmount) || 0)
        : 0;
      const syncedRefundAmount = isMonetaryReturn && retDoc.refund?.status !== 'not_applicable' && retDoc.refund?.status !== 'waived'
        ? (Number(retDoc.refund?.approvedAmount || 0))
        : 0;
      const isCancellationCase = retDoc.caseType === 'cancellation';
      const setPayload = {
        refundStatus: refundMap[retDoc.refund?.status] || 'None',
        refundAmount: syncedRefundAmount,
        refundReference: retDoc.refund?.gatewayRefundId || retDoc.creditNote?.number || '',
        ...(retDoc.refund?.status === 'processed' ? { refundedAt: new Date() } : {}),
        ...(retDoc.caseType === 'rto' ? { isRto: true, rtoReason: retDoc.reasonNotes || retDoc.reasonCategory } : {}),
      };
      if (!isCancellationCase) {
        setPayload.returnStatus = retMap[retDoc.status] || 'Requested';
        setPayload.returnAmount = syncedReturnAmount;
        setPayload.returnReason = `${retDoc.returnNumber}: ${retDoc.reasonCategory}`;
      }
      const localDB = Storage._getLocalDB();
      if (getIsConnected()) {
        await OrderModel.findByIdAndUpdate(retDoc.orderId, {
          $set: setPayload,
        }).catch(() => {});
      }
      const idx = (localDB.orders || []).findIndex((o) => String(o._id) === String(retDoc.orderId));
      if (idx !== -1) {
        Object.assign(localDB.orders[idx], setPayload);
        Storage._saveLocalDB();
      }
    } catch (e) {}
  },

  async addCustomerEvidence(idOrNum, payload = {}, user) {
    const doc = await this.findReturnByIdOrNumber(idOrNum);
    if (!doc) {
      const err = new Error('Return request not found.');
      err.statusCode = 404;
      throw err;
    }
    const owns = (user?._id && String(doc.userId) === String(user._id)) ||
      (user?.email && String(doc.customerEmail).toLowerCase() === String(user.email).toLowerCase());
    if (!owns && !isHeadRole(user?.role)) {
      const err = new Error('Not authorized to upload evidence for this return.');
      err.statusCode = 403;
      throw err;
    }

    const added = (Array.isArray(payload.evidence) ? payload.evidence : [])
      .filter((e) => e && (e.url || typeof e === 'string'))
      .map((e) =>
        typeof e === 'string'
          ? { type: /\.(mp4|webm|mov)$/i.test(e) ? 'video' : 'image', url: e, uploadedAt: new Date().toISOString(), uploadedBy: user?.name || 'Customer' }
          : { type: e.type === 'video' ? 'video' : 'image', url: String(e.url).trim(), uploadedAt: new Date().toISOString(), uploadedBy: user?.name || 'Customer' }
      );
    if (added.length === 0) {
      const err = new Error('Please upload at least one photo or video evidence item.');
      err.statusCode = 400;
      throw err;
    }

    const prevStatus = doc.status;
    doc.evidence = [...(doc.evidence || []), ...added].slice(0, 10);
    if (doc.status === 'evidence_requested') {
      doc.status = 'under_review';
    }
    doc.history.push({
      action: 'EVIDENCE_UPLOADED',
      previousStatus: prevStatus,
      newStatus: doc.status,
      reason: payload.note || `Customer added ${added.length} evidence file(s)`,
      actorId: String(user?._id || ''),
      actorName: user?.name || doc.customerName,
      actorRole: user?.role || 'customer',
      timestamp: new Date().toISOString(),
    });
    return await this.saveReturnDoc(doc);
  },

  async getCustomerReturns(user) {
    const all = await this.getAllReturnDocs();
    const uid = String(user?._id || '');
    const email = String(user?.email || '').toLowerCase();
    return all
      .filter((r) => (uid && String(r.userId) === uid) || (email && String(r.customerEmail || '').toLowerCase() === email))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  /**
   * Admin Dashboard Queue + Filters + SLA Alerts + Management Reports
   */
  async getAdminDashboardData(query = {}, user) {
    const dutyCtx = await this.assertDuty(user, 'view');
    const policy = await this.getPolicy();
    const allOrders = await Storage.getOrders();
    for (const ord of (allOrders || [])) {
      if (ord.currentStatus === 'Cancelled') {
        await this.syncCancellationCaseFromOrder(ord).catch(() => {});
      }
    }
    const allDocs = await this.getAllReturnDocs();
    const allProducts = await Storage.getProducts({ includeDrafts: true });

    // Date range resolution using dashboardAnalytics IST helper (default: all if no range/custom)
    let period = { range: query.range || 'all', label: 'All Dates' };
    let periodStart = null;
    let periodEnd = null;
    if (query.range && query.range !== 'all') {
      const win = resolveReportingWindow({ range: query.range, startDate: query.startDate, endDate: query.endDate });
      if (!win.error) {
        periodStart = win.start;
        periodEnd = win.end;
        period = { range: query.range, label: win.label, startDate: win.startDate, endDate: win.endDate };
      }
    }

    const inDateWindow = (d) => {
      if (!periodStart || !periodEnd) return true;
      const t = new Date(d.createdAt).getTime();
      return t >= periodStart.getTime() && t <= periodEnd.getTime();
    };

    const dateScopedDocs = allDocs.filter(inDateWindow);
    const dateScopedOrders = allOrders.filter((o) => {
      if (!periodStart || !periodEnd) return true;
      const t = new Date(o.createdAt).getTime();
      return t >= periodStart.getTime() && t <= periodEnd.getTime();
    });

    // Queue Bucket Counts across dateScopedDocs
    const queueCounts = {
      all: dateScopedDocs.length,
      newRequests: 0,
      pendingApproval: 0,
      pickupPending: 0,
      inspectionPending: 0,
      refundPending: 0,
      completed: 0,
    };
    dateScopedDocs.forEach((d) => {
      const b = getBucketForStatus(d.status);
      queueCounts[b] = (queueCounts[b] || 0) + 1;
    });

    // Apply all filters to table items
    const qSearch = String(query.search || '').trim().toLowerCase();
    const filtered = dateScopedDocs.filter((d) => {
      if (query.bucket && query.bucket !== 'all' && getBucketForStatus(d.status) !== query.bucket) return false;
      if (query.status && query.status !== 'all' && d.status !== query.status) return false;
      if (query.caseType && query.caseType !== 'all' && d.caseType !== query.caseType) return false;
      if (query.reason && query.reason !== 'all' && d.reasonCategory !== query.reason) return false;
      if (query.paymentMode && query.paymentMode !== 'all' && String(d.paymentMethod || '').toLowerCase() !== String(query.paymentMode).toLowerCase()) return false;
      if (query.refundMethod && query.refundMethod !== 'all' && (d.refund?.method || 'none') !== query.refundMethod) return false;
      if (query.category && query.category !== 'all') {
        const hasCat = (d.items || []).some((it) => String(it.category || '').toLowerCase() === String(query.category).toLowerCase());
        if (!hasCat) return false;
      }
      if (query.assignedManager && query.assignedManager !== 'all') {
        if (String(d.assignedManager?.id || '') !== String(query.assignedManager) && String(d.assignedManager?.name || '') !== String(query.assignedManager)) {
          return false;
        }
      }
      if (qSearch) {
        const hay = `${d.returnNumber} ${d.orderNumber} ${d.customerName} ${d.reasonCategory} ${d.reasonNotes} ${(d.items || []).map((i) => `${i.name} ${i.sku} ${i.batchNumber}`).join(' ')}`.toLowerCase();
        if (!hay.includes(qSearch)) return false;
      }
      return true;
    });

    // SLA Alerts (always check open queue across allDocs so nothing is missed)
    const nowMs = Date.now();
    const decisionSlaMs = Number(policy.slaDecisionHours || 24) * 3600000;
    const pickupSlaMs = Number(policy.slaPickupHours || 48) * 3600000;

    const overdueDecisions = allDocs.filter((d) =>
      ['requested', 'under_review', 'escalated', 'evidence_requested'].includes(d.status) &&
      (nowMs - new Date(d.createdAt).getTime()) > decisionSlaMs
    ).map((d) => d.returnNumber);

    const pickupDelays = allDocs.filter((d) =>
      ['approved', 'pickup_scheduled', 'pickup_failed'].includes(d.status) &&
      !d.noPickupRequired &&
      (nowMs - new Date(d.decision?.decidedAt || d.updatedAt || d.createdAt).getTime()) > pickupSlaMs
    ).map((d) => d.returnNumber);

    const failedRefunds = allDocs.filter((d) => d.refund?.status === 'failed' || d.status === 'refund_failed').map((d) => d.returnNumber);
    const unresolvedQualityComplaints = allDocs.filter((d) =>
      d.foodSafetyFlag && !['completed', 'closed', 'rejected'].includes(d.status)
    ).map((d) => d.returnNumber);

    // Date-based Summary Metrics & Reports (separate Customer Returns, Cancellations, RTO)
    const customerReturns = dateScopedDocs.filter((d) => d.caseType === 'customer_return');
    const rtoCases = dateScopedDocs.filter((d) => d.caseType === 'rto');
    const cancelledOrders = dateScopedOrders.filter((o) => o.currentStatus === 'Cancelled');
    const totalOrdersCount = dateScopedOrders.length;

    const totalRefundAmount = dateScopedDocs
      .filter((d) => d.refund?.status === 'processed')
      .reduce((s, d) => s + Number(d.refund?.approvedAmount || 0), 0);
    const pendingRefundAmount = dateScopedDocs
      .filter((d) => ['pending', 'initiated', 'failed'].includes(d.refund?.status))
      .reduce((s, d) => s + Number(d.refund?.approvedAmount || d.refund?.calculatedAmount || 0), 0);
    const replacementCount = dateScopedDocs.filter((d) => d.replacement?.orderId || d.preferredResolution === 'replacement').length;
    const returnRatePct = totalOrdersCount > 0
      ? Math.round((customerReturns.length / totalOrdersCount) * 1000) / 10
      : 0;

    // Reason-wise, Category-wise, Manager-wise & Product return rate reports
    const byReason = {};
    const byCategory = {};
    const byManager = {};
    const productStats = {};

    dateScopedDocs.forEach((d) => {
      byReason[d.reasonCategory] = (byReason[d.reasonCategory] || 0) + 1;
      const mgr = d.assignedManager?.name || d.decision?.decidedBy || 'Unassigned';
      if (!byManager[mgr]) byManager[mgr] = { manager: mgr, total: 0, approved: 0, rejected: 0, escalated: 0, refundTotal: 0 };
      byManager[mgr].total += 1;
      if (d.decision?.status === 'approved') byManager[mgr].approved += 1;
      if (d.decision?.status === 'rejected') byManager[mgr].rejected += 1;
      if (d.status === 'escalated') byManager[mgr].escalated += 1;
      if (d.refund?.status === 'processed') byManager[mgr].refundTotal = Math.round((byManager[mgr].refundTotal + Number(d.refund.approvedAmount || 0)) * 100) / 100;

      (d.items || []).forEach((it) => {
        const cat = it.category || 'Uncategorized';
        byCategory[cat] = (byCategory[cat] || 0) + Number(it.returnQuantity || 1);
        const pk = it.name;
        if (!productStats[pk]) productStats[pk] = { name: pk, sku: it.sku || '', returnedQty: 0, soldQty: 0, returnRatePct: 0 };
        productStats[pk].returnedQty += Number(it.returnQuantity || 1);
      });
    });

    dateScopedOrders.filter((o) => o.currentStatus !== 'Cancelled').forEach((o) => {
      (o.items || []).forEach((it) => {
        const pk = it.name;
        if (productStats[pk]) {
          productStats[pk].soldQty += Number(it.quantity || 1);
        }
      });
    });
    Object.values(productStats).forEach((p) => {
      p.returnRatePct = p.soldQty > 0 ? Math.round((p.returnedQty / p.soldQty) * 1000) / 10 : 0;
    });

    const sanitizedList = filtered.map((d) => this.sanitizeReturnForViewer(d, dutyCtx));

    // Distinct managers & categories for filter dropdowns
    const users = await Storage.getUsers();
    const managers = (users || [])
      .filter((u) => ['admin', 'head', 'manager'].includes(String(u.role || '').toLowerCase()))
      .map((u) => ({ id: String(u._id || u.id), name: u.name, role: u.role }));
    const categories = Array.from(new Set((allProducts || []).map((p) => p.category).filter(Boolean)));

    return {
      success: true,
      period,
      permissions: dutyCtx,
      queueCounts,
      summary: {
        totalCases: dateScopedDocs.length,
        customerReturnsCount: customerReturns.length,
        rtoCount: rtoCases.length,
        cancellationsCount: cancelledOrders.length,
        totalOrdersCount,
        returnRatePct,
        totalRefundAmount: Math.round(totalRefundAmount * 100) / 100,
        pendingRefundAmount: Math.round(pendingRefundAmount * 100) / 100,
        replacementCount,
        failedRefundsCount: failedRefunds.length,
      },
      alerts: {
        overdueDecisions,
        pickupDelays,
        failedRefunds,
        unresolvedQualityComplaints,
      },
      reports: {
        byReason: Object.entries(byReason).map(([reason, count]) => ({ reason, count })),
        byCategory: Object.entries(byCategory).map(([category, qty]) => ({ category, qty })),
        byManager: Object.values(byManager),
        byProduct: Object.values(productStats).sort((a, b) => b.returnedQty - a.returnedQty),
        refundReconciliation: {
          originalPaymentProcessed: Math.round(dateScopedDocs.filter((d) => d.refund?.method === 'original_payment' && d.refund?.status === 'processed').reduce((s, d) => s + Number(d.refund.approvedAmount || 0), 0) * 100) / 100,
          walletCreditProcessed: Math.round(dateScopedDocs.filter((d) => d.refund?.method === 'wallet_credit' && d.refund?.status === 'processed').reduce((s, d) => s + Number(d.refund.approvedAmount || 0), 0) * 100) / 100,
          codPayoutProcessed: Math.round(dateScopedDocs.filter((d) => d.refund?.method === 'cod_payout' && d.refund?.status === 'processed').reduce((s, d) => s + Number(d.refund.approvedAmount || 0), 0) * 100) / 100,
          creditNotesIssued: dateScopedDocs.filter((d) => d.creditNote?.number).length,
          creditNotesTotal: Math.round(dateScopedDocs.filter((d) => d.creditNote?.number).reduce((s, d) => s + Number(d.creditNote.amount || 0), 0) * 100) / 100,
        },
      },
      returns: sanitizedList,
      filterOptions: { managers, categories },
    };
  },

  /**
   * Stage 02: Decision Controls (approve / reject / request_evidence / escalate / reopen / assign manager)
   */
  async decideReturn(idOrNum, payload = {}, actor) {
    const isReopen = payload.action === 'reopen';
    const dutyCtx = await this.assertDuty(actor, isReopen ? 'reopen' : 'review');
    const doc = await this.findReturnByIdOrNumber(idOrNum);
    if (!doc) {
      const err = new Error('Return request not found.');
      err.statusCode = 404;
      throw err;
    }

    const action = String(payload.action || '').trim().toLowerCase();
    const reason = String(payload.reason || '').trim();
    if (['reject', 'request_evidence', 'escalate', 'reopen'].includes(action) && !reason) {
      const err = new Error(`A clear reason is mandatory to ${action.replace('_', ' ')} a return request.`);
      err.statusCode = 400;
      throw err;
    }

    const prevStatus = doc.status;
    let eventTitle = 'Return Status Updated';
    let custMsg = '';

    if (payload.assignedManagerId !== undefined) {
      const users = await Storage.getUsers();
      const mgr = (users || []).find((u) => String(u._id || u.id) === String(payload.assignedManagerId));
      doc.assignedManager = mgr ? { id: String(mgr._id || mgr.id), name: mgr.name } : { id: '', name: '' };
    }

    if (action === 'approve') {
      const targetAmt = payload.approvedAmount !== undefined ? Number(payload.approvedAmount) : Number(doc.refund?.calculatedAmount || 0);
      if (targetAmt > Number(doc.refund?.calculatedAmount || 0) && !dutyCtx.isHead) {
        const err = new Error('Cannot approve refund higher than calculated eligible amount without Head override.');
        err.statusCode = 403;
        throw err;
      }
      if (!dutyCtx.isHead && targetAmt > dutyCtx.refundLimit) {
        doc.status = 'escalated';
        doc.decision = {
          status: 'escalated',
          reason: `Amount ₹${targetAmt} exceeds manager approval limit (₹${dutyCtx.refundLimit}). Escalated to Head.`,
          decidedBy: actor.name || 'Manager',
          decidedByRole: actor.role || 'manager',
          decidedAt: new Date().toISOString(),
        };
        eventTitle = 'Escalated for Head Approval';
        custMsg = `Your return ${doc.returnNumber} has been escalated to our Head team for final approval.`;
      } else {
        doc.refund.approvedAmount = Math.max(0, targetAmt);
        doc.status = doc.noPickupRequired ? 'pickup_waived' : 'approved';
        doc.decision = {
          status: 'approved',
          reason: reason || 'Approved for resolution',
          decidedBy: actor.name || 'Manager',
          decidedByRole: actor.role || 'manager',
          decidedAt: new Date().toISOString(),
        };

        // Per-item decision support + idempotent Pending Returns / optional immediate restock
        const itemDecisions = Array.isArray(payload.itemDecisions) ? payload.itemDecisions : [];
        const approveAndRestock = Boolean(payload.approveAndRestock);
        for (let idx = 0; idx < (doc.items || []).length; idx++) {
          const item = doc.items[idx];
          const dec = itemDecisions.find(
            (d) =>
              (d.productId && String(d.productId) === String(item.productId)) ||
              (d.index !== undefined && Number(d.index) === idx)
          );
          if (dec && dec.action === 'reject') {
            item.itemStatus = 'rejected';
            item.rejectionReason = String(dec.rejectionReason || reason || 'Not eligible for return');
            item.approvedQuantity = 0;
            continue;
          }
          const approvedQty = Math.min(
            Math.max(1, Number(item.returnQuantity || 1)),
            Math.max(1, Number(dec?.approvedQuantity ?? item.returnQuantity ?? 1))
          );
          item.approvedQuantity = approvedQty;
          item.itemStatus = 'approved';

          if (approveAndRestock && !item.inventoryAdjusted && item.productId) {
            const restockedOk = await this.adjustProductVariantInventory({
              productId: item.productId,
              sku: item.sku,
              variant: item.variant,
              deltaStock: approvedQty,
              deltaPendingReturn: item.pendingReturnRecorded ? -approvedQty : 0,
            });
            if (restockedOk) {
              item.inventoryAdjusted = true;
              item.pendingReturnRecorded = false;
              item.restockedQuantity = approvedQty;
              item.disposition = 'approved_restock';
              item.itemStatus = 'restocked';
              item.inventoryAdjustmentRef = `INV-APPROVE-RESTOCK-${doc.returnNumber}-${item.sku || item.productId}`;
            }
          } else if (!item.pendingReturnRecorded && !item.inventoryAdjusted && item.productId) {
            const pendingOk = await this.adjustProductVariantInventory({
              productId: item.productId,
              sku: item.sku,
              variant: item.variant,
              deltaPendingReturn: approvedQty,
            });
            if (pendingOk) {
              item.pendingReturnRecorded = true;
            }
          }
        }

        eventTitle = 'Return Request Approved';
        custMsg = doc.noPickupRequired
          ? `Your return ${doc.returnNumber} has been approved without requiring reverse pickup.`
          : `Hi ${doc.customerName || 'Customer'}, your return request ${doc.returnNumber} for Order ${doc.orderNumber} has been approved. We will share the next steps for your return shortly.`;
      }
    } else if (action === 'reject') {
      doc.status = 'rejected';
      doc.refund.status = 'waived';
      for (const item of (doc.items || [])) {
        item.itemStatus = 'rejected';
        item.rejectionReason = reason;
        item.approvedQuantity = 0;
      }
      doc.decision = { status: 'rejected', reason, decidedBy: actor.name || 'Manager', decidedByRole: actor.role || 'manager', decidedAt: new Date().toISOString() };
      doc.closedAt = new Date().toISOString();
      eventTitle = 'Return Request Rejected';
      custMsg = `We're sorry, but your return request ${doc.returnNumber} for Order #${doc.orderNumber} could not be approved. Reason: ${reason}`;
    } else if (action === 'request_evidence') {
      doc.status = 'evidence_requested';
      doc.decision = { status: 'evidence_requested', reason, decidedBy: actor.name || 'Manager', decidedByRole: actor.role || 'manager', decidedAt: new Date().toISOString() };
      eventTitle = 'Additional Evidence Requested';
      custMsg = `Please upload clearer photos/video for ${doc.returnNumber}: ${reason}`;
    } else if (action === 'escalate') {
      doc.status = 'escalated';
      doc.decision = { status: 'escalated', reason, decidedBy: actor.name || 'Manager', decidedByRole: actor.role || 'manager', decidedAt: new Date().toISOString() };
      eventTitle = 'Escalated to Head';
      custMsg = `Your return ${doc.returnNumber} has been escalated for senior review.`;
      await this.notifyHeads(`Return Escalation: ${doc.returnNumber}`, actor, doc.returnNumber, { reason, orderNumber: doc.orderNumber });
    } else if (action === 'reopen') {
      if (!dutyCtx.isHead) {
        const err = new Error('Only Head can reopen a closed or rejected return case.');
        err.statusCode = 403;
        throw err;
      }
      doc.status = 'reopened';
      doc.closedAt = null;
      doc.decision.reason = reason;
      eventTitle = 'Return Case Reopened';
      custMsg = `Your return ${doc.returnNumber} has been reopened for review: ${reason}`;
      await this.notifyHeads(`Return Case Reopened: ${doc.returnNumber}`, actor, doc.returnNumber, { reason });
    } else if (action !== 'assign') {
      const err = new Error('Invalid decision action.');
      err.statusCode = 400;
      throw err;
    }

    doc.history.push({
      action: `DECISION_${action.toUpperCase()}`,
      previousStatus: prevStatus,
      newStatus: doc.status,
      amount: doc.refund?.approvedAmount || 0,
      reason: reason || `Assigned / decided by ${actor.name || 'Staff'}`,
      actorId: String(actor._id || ''),
      actorName: actor.name || 'Admin',
      actorRole: actor.role || 'admin',
      timestamp: new Date().toISOString(),
    });

    if (custMsg) {
      await this.appendCustomerNotification(doc, { eventTitle, message: custMsg, reason });
    }

    const saved = await this.saveReturnDoc(doc);
    await this.syncOrderReturnFields(saved);

    if (['approve', 'reject'].includes(action)) {
      const chatStatus = action === 'approve' ? 'approved' : 'rejected';
      await this.syncRefundChatStatusForOrder(saved.orderId, chatStatus, reason || eventTitle).catch(() => {});
    }

    await Storage.logAdminActivity({
      actionType: 'RETURN_DECISION',
      actorId: String(actor._id || ''),
      actorName: actor.name || 'Admin',
      actorRole: actor.role || 'admin',
      entityType: 'Return',
      entityId: String(saved._id),
      entityRef: saved.returnNumber,
      summary: `${saved.returnNumber} (${prevStatus} → ${saved.status}): ${reason || action}`,
      details: { previousStatus: prevStatus, newStatus: saved.status, reason, approvedAmount: saved.refund?.approvedAmount || 0 },
    });

    return this.sanitizeReturnForViewer(saved, dutyCtx);
  },

  /**
   * Stage 03: Reverse Pickup / AWB / No-Pickup Waiver
   */
  async updatePickup(idOrNum, payload = {}, actor) {
    const dutyCtx = await this.assertDuty(actor, 'pickup');
    const doc = await this.findReturnByIdOrNumber(idOrNum);
    if (!doc) {
      const err = new Error('Return request not found.');
      err.statusCode = 404;
      throw err;
    }

    const action = String(payload.action || 'schedule').toLowerCase();
    const prevStatus = doc.status;

    if (action === 'waive') {
      doc.noPickupRequired = true;
      doc.status = 'pickup_waived';
      doc.pickup.waiverReason = String(payload.reason || 'Approved no-pickup resolution').trim();
      doc.inspection.status = 'waived';
      await this.appendCustomerNotification(doc, {
        eventTitle: 'No Pickup Required',
        message: `You do not need to return the item for ${doc.returnNumber} (${doc.pickup.waiverReason}). Proceeding to resolution.`,
        reason: doc.pickup.waiverReason,
      });
    } else if (action === 'fail') {
      const reason = String(payload.reason || '').trim();
      if (!reason) {
        const err = new Error('Pickup failure reason is required.');
        err.statusCode = 400;
        throw err;
      }
      doc.status = 'pickup_failed';
      doc.pickup.failureReason = reason;
      await this.appendCustomerNotification(doc, {
        eventTitle: 'Reverse Pickup Attempt Failed',
        message: `Courier pickup attempt for ${doc.returnNumber} failed: ${reason}. We will re-attempt shortly.`,
        reason,
      });
    } else if (action === 'picked_up' || action === 'in_transit') {
      doc.status = 'in_transit_return';
      doc.pickup.pickedUpAt = new Date().toISOString();
      await this.appendCustomerNotification(doc, {
        eventTitle: 'Reverse Pickup Completed',
        message: `Courier picked up your return ${doc.returnNumber}${doc.pickup.awb ? ` (AWB: ${doc.pickup.awb})` : ''}.`,
      });
    } else if (action === 'received') {
      doc.status = 'inspection_pending';
      if (!doc.pickup.pickedUpAt) doc.pickup.pickedUpAt = new Date().toISOString();
      doc.inspection.status = 'pending';
    } else {
      // schedule + generate reverse AWB if missing
      doc.status = 'pickup_scheduled';
      doc.pickup.courier = String(payload.courier || doc.pickup.courier || 'Agrivedam Reverse Logistics').trim();
      doc.pickup.awb = String(payload.awb || doc.pickup.awb || `RAWB-${Date.now().toString().slice(-8)}`).trim();
      doc.pickup.scheduledAt = new Date().toISOString();
      doc.pickup.failureReason = '';
      await this.appendCustomerNotification(doc, {
        eventTitle: 'Reverse Pickup Scheduled',
        message: `Reverse pickup scheduled for ${doc.returnNumber} via ${doc.pickup.courier} (AWB: ${doc.pickup.awb}).`,
      });
    }

    doc.history.push({
      action: `PICKUP_${action.toUpperCase()}`,
      previousStatus: prevStatus,
      newStatus: doc.status,
      reason: payload.reason || doc.pickup.awb || 'Pickup updated',
      actorId: String(actor._id || ''),
      actorName: actor.name || 'Admin',
      actorRole: actor.role || 'admin',
      timestamp: new Date().toISOString(),
    });

    const saved = await this.saveReturnDoc(doc);
    await this.syncOrderReturnFields(saved);

    await Storage.logAdminActivity({
      actionType: 'RETURN_PICKUP_UPDATED',
      actorId: String(actor._id || ''),
      actorName: actor.name || 'Admin',
      actorRole: actor.role || 'admin',
      entityType: 'Return',
      entityId: String(saved._id),
      entityRef: saved.returnNumber,
      summary: `${saved.returnNumber} pickup updated (${prevStatus} → ${saved.status})`,
      details: { awb: saved.pickup.awb, courier: saved.pickup.courier, reason: payload.reason || '' },
    });

    return this.sanitizeReturnForViewer(saved, dutyCtx);
  },

  /**
   * Stage 04: Receive & Inspect + Quarantine / Food-Safe Batch Inventory Disposition
   */
  async recordInspection(idOrNum, payload = {}, actor) {
    const dutyCtx = await this.assertDuty(actor, 'inspection');
    const policy = await this.getPolicy();
    const doc = await this.findReturnByIdOrNumber(idOrNum);
    if (!doc) {
      const err = new Error('Return request not found.');
      err.statusCode = 404;
      throw err;
    }

    const outcome = ['passed', 'failed'].includes(payload.outcome) ? payload.outcome : 'passed';
    const sealStatus = ['unopened_intact', 'opened', 'tampered', 'damaged', 'not_applicable'].includes(payload.sealStatus)
      ? payload.sealStatus
      : 'opened';
    const findings = String(payload.findings || '').trim();
    if (outcome === 'failed' && !findings) {
      const err = new Error('Documented findings are mandatory when inspection fails.');
      err.statusCode = 400;
      throw err;
    }

    const requestedDisposition = ['quarantined', 'damaged', 'expired', 'disposal', 'approved_restock'].includes(payload.disposition)
      ? payload.disposition
      : 'quarantined';

    // Strict food safety rule: Never automatically resell returned food!
    const hasFoodItem = (doc.items || []).some((it) => !isNonFoodCategory(it.category));
    if (requestedDisposition === 'approved_restock') {
      if (outcome !== 'passed') {
        const err = new Error('Cannot restock items whose inspection did not pass.');
        err.statusCode = 400;
        throw err;
      }
      if (hasFoodItem) {
        if (!policy.allowFoodRestockOnlyIfUnopenedSealAndHeadApproved || sealStatus !== 'unopened_intact') {
          const err = new Error('Food safety rule: Returned food cannot be restocked unless packaging seal is completely unopened/intact and verified.');
          err.statusCode = 400;
          throw err;
        }
        if (!dutyCtx.isHead) {
          const err = new Error('Food safety rule: Restocking an unopened returned food batch requires Head approval.');
          err.statusCode = 403;
          throw err;
        }
      }
    }

    const prevStatus = doc.status;
    doc.inspection = {
      status: outcome,
      skuVerified: Boolean(payload.skuVerified),
      batchVerified: Boolean(payload.batchVerified),
      quantityVerified: Boolean(payload.quantityVerified),
      sealStatus,
      findings: findings || `Inspection ${outcome} (${requestedDisposition})`,
      photos: Array.isArray(payload.photos) ? payload.photos.filter(Boolean).slice(0, 6) : doc.inspection?.photos || [],
      inspectedBy: actor.name || 'Inspector',
      inspectedAt: new Date().toISOString(),
    };

    // Update batch/item disposition cleanly + anti-duplicate variant-aware restock / non-sellable stock guard
    const restockedRefs = [];
    for (const item of doc.items) {
      if (item.itemStatus === 'rejected') continue;
      if (payload.batchNumber && !item.batchNumber) item.batchNumber = String(payload.batchNumber).trim();
      item.disposition = requestedDisposition;

      const qty = Math.max(1, Number(item.approvedQuantity || item.returnQuantity || 1));
      if (!item.inventoryAdjusted && item.productId) {
        if (requestedDisposition === 'approved_restock') {
          const adjRef = `INV-RESTOCK-${doc.returnNumber}-${item.sku || item.productId}`;
          const restocked = await this.adjustProductVariantInventory({
            productId: item.productId,
            sku: item.sku,
            variant: item.variant,
            deltaStock: qty,
            deltaPendingReturn: item.pendingReturnRecorded ? -qty : 0,
          });
          if (restocked) {
            item.inventoryAdjusted = true;
            item.pendingReturnRecorded = false;
            item.restockedQuantity = qty;
            item.itemStatus = 'restocked';
            item.inventoryAdjustmentRef = adjRef;
            restockedRefs.push(`${item.name} (+${qty} sellable, batch: ${item.batchNumber || 'N/A'})`);
          }
        } else if (['damaged', 'expired', 'disposal', 'quarantined'].includes(requestedDisposition)) {
          const adjRef = `INV-NONSELL-${doc.returnNumber}-${item.sku || item.productId}`;
          const moved = await this.adjustProductVariantInventory({
            productId: item.productId,
            sku: item.sku,
            variant: item.variant,
            deltaPendingReturn: item.pendingReturnRecorded ? -qty : 0,
            deltaNonSellable: qty,
          });
          if (moved) {
            item.inventoryAdjusted = true;
            item.pendingReturnRecorded = false;
            item.nonSellableQuantity = qty;
            item.itemStatus = 'non_sellable';
            item.inventoryAdjustmentRef = adjRef;
            restockedRefs.push(`${item.name} (+${qty} non-sellable: ${requestedDisposition})`);
          }
        }
      }
    }

    doc.status = outcome === 'failed'
      ? 'inspection_failed'
      : (doc.preferredResolution === 'replacement' ? 'replacement_pending' : 'resolved');

    await this.appendCustomerNotification(doc, {
      eventTitle: outcome === 'passed' ? 'Return Inspection Passed' : 'Return Inspection Failed',
      message: outcome === 'passed'
        ? `Quality inspection completed for ${doc.returnNumber}. Proceeding to ${doc.preferredResolution === 'replacement' ? 'replacement dispatch' : 'refund settlement'}.`
        : `Inspection failed for ${doc.returnNumber}: ${doc.inspection.findings}. Our team will contact you.`,
      reason: doc.inspection.findings,
    });

    doc.history.push({
      action: `INSPECTION_${outcome.toUpperCase()}`,
      previousStatus: prevStatus,
      newStatus: doc.status,
      reason: `${requestedDisposition} | ${doc.inspection.findings}${restockedRefs.length ? ` | Restocked: ${restockedRefs.join('; ')}` : ''}`,
      actorId: String(actor._id || ''),
      actorName: actor.name || 'Inspector',
      actorRole: actor.role || 'manager',
      timestamp: new Date().toISOString(),
    });

    const saved = await this.saveReturnDoc(doc);
    await this.syncOrderReturnFields(saved);

    await Storage.logAdminActivity({
      actionType: 'RETURN_INSPECTED',
      actorId: String(actor._id || ''),
      actorName: actor.name || 'Inspector',
      actorRole: actor.role || 'manager',
      entityType: 'Return',
      entityId: String(saved._id),
      entityRef: saved.returnNumber,
      summary: `${saved.returnNumber} inspection ${outcome} (disposition: ${requestedDisposition})`,
      details: { outcome, disposition: requestedDisposition, sealStatus, restockedRefs },
    });

    return this.sanitizeReturnForViewer(saved, dutyCtx);
  },

  /**
   * Stage 05/06: Idempotent Refund / Wallet Credit / Failed Retry + Credit Note & Accounting Sync
   */
  async processRefund(idOrNum, payload = {}, actor) {
    const dutyCtx = await this.assertDuty(actor, 'refund');
    const policy = await this.getPolicy();
    const doc = await this.findReturnByIdOrNumber(idOrNum);
    if (!doc) {
      const err = new Error('Return request not found.');
      err.statusCode = 404;
      throw err;
    }

    if (doc.refund?.status === 'processed') {
      const err = new Error(`Idempotency guard: Refund for ${doc.returnNumber} is already settled (${doc.refund.gatewayRefundId || 'settled'}). Duplicate refunds are blocked.`);
      err.statusCode = 409;
      throw err;
    }

    const method = ['original_payment', 'wallet_credit', 'cod_payout'].includes(payload.method)
      ? payload.method
      : (doc.refund?.method && doc.refund.method !== 'none' ? doc.refund.method : (doc.paymentMethod === 'Online' ? 'original_payment' : 'cod_payout'));

    // Enforce no forced wallet refunds
    if (method === 'wallet_credit' && doc.preferredResolution !== 'wallet_credit' && !payload.customerWalletConsent) {
      const err = new Error('Wallet credit cannot be forced unless selected by the customer.');
      err.statusCode = 400;
      throw err;
    }

    const amount = payload.amount !== undefined
      ? Number(payload.amount)
      : Number(doc.refund?.approvedAmount || doc.refund?.calculatedAmount || 0);

    if (amount <= 0) {
      const err = new Error('Refund amount must be greater than ₹0.');
      err.statusCode = 400;
      throw err;
    }
    if (!dutyCtx.isHead && amount > dutyCtx.refundLimit) {
      const err = new Error(`Refund amount ₹${amount} exceeds your manager limit (₹${dutyCtx.refundLimit}). Escalate to Head.`);
      err.statusCode = 403;
      throw err;
    }

    // Re-check cumulative cap across entire order
    const orders = await Storage.getOrders();
    const order = (orders || []).find((o) => String(o._id) === String(doc.orderId));
    if (order) {
      const allReturns = await this.getAllReturnDocs();
      const otherRefundedPaise = allReturns
        .filter((r) => String(r.orderId) === String(order._id) && String(r._id) !== String(doc._id) && r.refund?.status === 'processed')
        .reduce((s, r) => s + toPaise(r.refund?.approvedAmount || 0), 0);
      const orderPaidPaise = toPaise(order.totalAmount || 0) + toPaise(order.walletAmountApplied || 0);
      if (otherRefundedPaise + toPaise(amount) > orderPaidPaise) {
        const err = new Error(`Refund ₹${amount} exceeds remaining eligible paid cap of ₹${fromPaise(Math.max(0, orderPaidPaise - otherRefundedPaise))} on Order #${doc.orderNumber}.`);
        err.statusCode = 400;
        throw err;
      }
    }

    const idempotencyKey = `ret_refund_${doc.returnNumber}_${toPaise(amount)}`;
    if (doc.refund?.idempotencyKey === idempotencyKey && doc.refund?.status === 'processed') {
      return this.sanitizeReturnForViewer(doc, dutyCtx);
    }

    const prevStatus = doc.status;
    const prevRefundStatus = doc.refund?.status || 'pending';
    doc.refund.method = method;
    doc.refund.approvedAmount = amount;
    doc.refund.idempotencyKey = idempotencyKey;
    doc.refund.initiatedAt = new Date().toISOString();

    if (payload.simulateFailure) {
      doc.refund.status = 'failed';
      doc.refund.failureReason = String(payload.failureReason || 'Gateway / bank payout failed').trim();
      doc.status = 'refund_failed';
      await this.notifyHeads(`Refund Failed Alert: ${doc.returnNumber}`, actor, doc.returnNumber, {
        amount,
        method,
        failureReason: doc.refund.failureReason,
      });
    } else if (method === 'wallet_credit') {
      if (!doc.userId) {
        const err = new Error('Customer account ID is required to issue wallet credit.');
        err.statusCode = 400;
        throw err;
      }
      const walletRef = `wt_ret_${doc.returnNumber}`;
      await Storage.creditWallet(doc.userId, amount, `Return Refund (${doc.returnNumber}) for Order #${doc.orderNumber}`, walletRef);
      doc.refund.status = 'processed';
      doc.refund.gatewayRefundId = walletRef;
      doc.refund.failureReason = '';
      doc.refund.settledAt = new Date().toISOString();
      doc.status = 'completed';
      doc.closedAt = new Date().toISOString();
    } else if (method === 'original_payment') {
      const rawGatewayId = String(payload.gatewayRefundId || '').trim();
      let gatewayId = /^cxl_req_/i.test(rawGatewayId) ? '' : rawGatewayId;
      const effectiveRazorpayPaymentId = String(doc.razorpayPaymentId || order?.razorpayPaymentId || '').trim();
      if (effectiveRazorpayPaymentId && !doc.razorpayPaymentId) {
        doc.razorpayPaymentId = effectiveRazorpayPaymentId;
      }

      if (!gatewayId && effectiveRazorpayPaymentId && process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
        const gwRes = await refundRazorpayPayment({
          paymentId: effectiveRazorpayPaymentId,
          amountPaise: toPaise(amount),
          notes: { returnNumber: doc.returnNumber, orderNumber: doc.orderNumber },
        });
        if (!gwRes.body.success) {
          doc.refund.status = 'failed';
          doc.refund.failureReason = gwRes.body.message || 'Razorpay refund failed';
          doc.status = 'refund_failed';
          doc.history.push({
            action: 'REFUND_FAILED',
            previousStatus: prevStatus,
            newStatus: doc.status,
            previousRefundStatus: prevRefundStatus,
            newRefundStatus: 'failed',
            amount,
            reason: doc.refund.failureReason,
            actorId: String(actor._id || ''),
            actorName: actor.name || 'Admin',
            actorRole: actor.role || 'admin',
            timestamp: new Date().toISOString(),
          });
          await this.saveReturnDoc(doc);
          await this.syncOrderReturnFields(doc);
          return this.sanitizeReturnForViewer(doc, dutyCtx);
        }
        gatewayId = gwRes.body.refundId;
      } else if (!gatewayId) {
        const isOnlinePaidOrder = String(doc.paymentMethod || '').toUpperCase() === 'ONLINE' && (Number(order?.totalAmount ?? doc.orderTotalAmount ?? 0) > 0);
        if (isOnlinePaidOrder && !effectiveRazorpayPaymentId) {
          const err = new Error('Original Razorpay Payment ID was not recorded on this order. Please enter a manual Gateway Refund Ref or switch to Verified Payout / Wallet Credit.');
          err.statusCode = 400;
          throw err;
        }
        gatewayId = `rfnd_${doc.returnNumber}_${Date.now().toString().slice(-6)}`;
      }
      doc.refund.status = payload.awaitWebhook ? 'initiated' : 'processed';
      doc.refund.gatewayRefundId = gatewayId;
      doc.refund.failureReason = '';
      if (!payload.awaitWebhook) {
        doc.refund.settledAt = new Date().toISOString();
        doc.status = 'completed';
        doc.closedAt = new Date().toISOString();
      }
    } else {
      // cod_payout
      const maskedRef = payload.payoutDetails
        ? maskPayoutReference(payload.payoutMethod || 'upi', payload.payoutDetails)
        : (doc.refund.payoutMaskedRef || 'VERIFIED-PAYOUT');
      doc.refund.payoutMethod = payload.payoutMethod || doc.refund.payoutMethod || 'upi';
      doc.refund.payoutMaskedRef = maskedRef;
      doc.refund.gatewayRefundId = String(payload.gatewayRefundId || `COD-PAYOUT-${doc.returnNumber}`).trim();
      doc.refund.status = 'processed';
      doc.refund.failureReason = '';
      doc.refund.settledAt = new Date().toISOString();
      doc.status = 'completed';
      doc.closedAt = new Date().toISOString();
    }

    // Generate linked Credit Note & Account ledger entry when processed
    if (doc.refund.status === 'processed' && !doc.creditNote?.number) {
      const cnNumber = await this.generateCreditNoteNumber();
      const taxTotal = Math.round((doc.items || []).reduce((s, it) => s + Number(it.taxAmount || 0), 0) * 100) / 100;
      doc.creditNote = {
        number: cnNumber,
        amount,
        taxAmount: taxTotal,
        issuedAt: new Date().toISOString(),
      };
      await this.recordCreditNoteLedger(doc, actor);
      await this.appendCustomerNotification(doc, {
        eventTitle: 'Refund Settled & Credit Note Issued',
        message: `Refund of ₹${amount} for ${doc.returnNumber} has been processed via ${method.replace('_', ' ')} (Ref: ${doc.refund.gatewayRefundId}, Credit Note: ${cnNumber}).`,
        refundAmount: amount,
        refundMethod: method,
      });
    }

    doc.history.push({
      action: doc.refund.status === 'failed' ? 'REFUND_FAILED' : 'REFUND_PROCESSED',
      previousStatus: prevStatus,
      newStatus: doc.status,
      previousRefundStatus: prevRefundStatus,
      newRefundStatus: doc.refund.status,
      amount,
      reason: doc.refund.status === 'failed' ? doc.refund.failureReason : `Ref: ${doc.refund.gatewayRefundId}${doc.creditNote?.number ? ` | CN: ${doc.creditNote.number}` : ''}`,
      actorId: String(actor._id || ''),
      actorName: actor.name || 'Admin',
      actorRole: actor.role || 'admin',
      timestamp: new Date().toISOString(),
    });

    const saved = await this.saveReturnDoc(doc);
    await this.syncOrderReturnFields(saved);

    await Storage.logAdminActivity({
      actionType: doc.refund.status === 'failed' ? 'REFUND_FAILED' : 'REFUND_PROCESSED',
      actorId: String(actor._id || ''),
      actorName: actor.name || 'Admin',
      actorRole: actor.role || 'admin',
      entityType: 'Return',
      entityId: String(saved._id),
      entityRef: saved.returnNumber,
      summary: `${saved.returnNumber} refund ${saved.refund.status}: ₹${amount} (${method})`,
      details: {
        amount,
        method,
        refundStatus: saved.refund.status,
        gatewayRefundId: saved.refund.gatewayRefundId,
        creditNoteNumber: saved.creditNote?.number || '',
      },
    });

    return this.sanitizeReturnForViewer(saved, dutyCtx);
  },

  async recordCreditNoteLedger(retDoc, actor) {
    try {
      const txPayload = {
        title: `Return Refund ${retDoc.creditNote.number} (${retDoc.returnNumber})`,
        type: 'expense',
        category: 'Miscellaneous',
        amount: Number(retDoc.creditNote.amount || 0),
        date: new Date(),
        paymentMode: retDoc.refund?.method === 'original_payment' ? 'UPI' : (retDoc.refund?.method === 'wallet_credit' ? 'Other' : 'Bank Transfer'),
        notes: `Linked Return: ${retDoc.returnNumber} | Order #${retDoc.orderNumber} | Tax Share: ₹${retDoc.creditNote.taxAmount || 0}`,
        referenceNo: retDoc.creditNote.number,
        createdBy: actor?.name || 'Admin',
      };
      if (getIsConnected()) {
        await new AccountTransactionModel(txPayload).save().catch(() => {});
      }
      const localDB = Storage._getLocalDB();
      if (!Array.isArray(localDB.accountTransactions)) localDB.accountTransactions = [];
      if (!localDB.accountTransactions.some((t) => t.referenceNo === retDoc.creditNote.number)) {
        localDB.accountTransactions.unshift({
          _id: 'tx_' + Date.now() + Math.random().toString(36).substring(2, 6),
          ...txPayload,
          date: new Date().toISOString(),
        });
        Storage._saveLocalDB();
      }
    } catch (e) {}
  },

  /**
   * Linked Replacement Consignment (avoids duplicate billing + idempotent stock reservation)
   */
  async createReplacement(idOrNum, actor) {
    const dutyCtx = await this.assertDuty(actor, 'review');
    const doc = await this.findReturnByIdOrNumber(idOrNum);
    if (!doc) {
      const err = new Error('Return request not found.');
      err.statusCode = 404;
      throw err;
    }
    if (doc.replacement?.orderId) {
      const err = new Error(`Replacement order ${doc.replacement.orderNumber} already exists for ${doc.returnNumber}.`);
      err.statusCode = 409;
      throw err;
    }

    const orders = await Storage.getOrders();
    const origOrder = (orders || []).find((o) => String(o._id) === String(doc.orderId));
    if (!origOrder) {
      const err = new Error('Original order not found for replacement creation.');
      err.statusCode = 404;
      throw err;
    }

    const replOrder = await Storage.createOrder({
      user: origOrder.user || doc.userId || 'guest',
      customerDetails: origOrder.customerDetails || {
        name: doc.customerName,
        email: doc.customerEmail,
        phone: doc.customerPhone,
        address: { street: 'Original Address', city: 'Jaipur', state: 'RJ', pincode: '302001' },
      },
      items: (doc.items || []).map((it) => ({
        productId: it.productId,
        sku: it.sku,
        batchNumber: it.batchNumber,
        name: it.name,
        price: it.unitPrice,
        quantity: it.returnQuantity,
        unit: it.variant || '1 Unit',
        image: it.image,
        category: it.category,
      })),
      subtotal: 0,
      discountAmount: 0,
      deliveryCharge: 0,
      walletAmountApplied: 0,
      totalAmount: 0,
      paymentMethod: 'COD',
      paymentStatus: 'Completed', // zero-charge replacement
      isReplacement: true,
      originalOrderId: String(origOrder._id),
      originalReturnId: doc.returnNumber,
    });

    const prevStatus = doc.status;
    doc.preferredResolution = 'replacement';
    doc.refund.method = 'replacement';
    doc.refund.status = 'not_applicable';
    doc.replacement = {
      orderId: String(replOrder._id),
      orderNumber: replOrder.orderNumber,
      status: 'pending',
      trackingNumber: replOrder.trackingNumber || '',
      createdAt: new Date().toISOString(),
    };
    doc.status = 'completed';
    doc.closedAt = new Date().toISOString();

    await this.appendCustomerNotification(doc, {
      eventTitle: 'Replacement Order Dispatched / Created',
      message: `Zero-cost replacement Order #${replOrder.orderNumber} (Tracking: ${replOrder.trackingNumber}) has been created for your return ${doc.returnNumber}.`,
    });

    doc.history.push({
      action: 'REPLACEMENT_CREATED',
      previousStatus: prevStatus,
      newStatus: 'completed',
      reason: `Replacement Order #${replOrder.orderNumber} (AWB: ${replOrder.trackingNumber})`,
      actorId: String(actor._id || ''),
      actorName: actor.name || 'Admin',
      actorRole: actor.role || 'admin',
      timestamp: new Date().toISOString(),
    });

    const saved = await this.saveReturnDoc(doc);
    await this.syncOrderReturnFields(saved);

    await Storage.logAdminActivity({
      actionType: 'REPLACEMENT_CREATED',
      actorId: String(actor._id || ''),
      actorName: actor.name || 'Admin',
      actorRole: actor.role || 'admin',
      entityType: 'Return',
      entityId: String(saved._id),
      entityRef: saved.returnNumber,
      summary: `Created replacement Order #${replOrder.orderNumber} for Return ${saved.returnNumber}`,
      details: { replacementOrderId: String(replOrder._id), replacementOrderNumber: replOrder.orderNumber },
    });

    return { returnRequest: this.sanitizeReturnForViewer(saved, dutyCtx), replacementOrder: replOrder };
  },

  /**
   * Verified Razorpay Webhook / Callback Reconciliation (Idempotent)
   */
  async handleRazorpayWebhook(rawBody, signature, parsedBody) {
    if (!verifyRazorpayWebhookSignature({ rawBody, signature })) {
      const err = new Error('Invalid payment gateway callback signature.');
      err.statusCode = 401;
      throw err;
    }

    const event = String(parsedBody?.event || '');
    const refundEntity = parsedBody?.payload?.refund?.entity || parsedBody?.refund || {};
    const gatewayRefundId = String(refundEntity.id || '');
    const returnNumber = String(refundEntity.notes?.returnNumber || parsedBody?.returnNumber || '');

    const all = await this.getAllReturnDocs();
    const doc = all.find(
      (r) =>
        (gatewayRefundId && r.refund?.gatewayRefundId === gatewayRefundId) ||
        (returnNumber && r.returnNumber === returnNumber)
    );
    if (!doc) {
      return { matched: false, message: 'No matching return request for callback.' };
    }

    // Idempotent: if already processed & closed, ignore repeat callback safely
    if (doc.refund?.status === 'processed' && (event === 'refund.processed' || refundEntity.status === 'processed')) {
      return { matched: true, duplicateIgnored: true, returnRequest: doc };
    }

    const prevStatus = doc.status;
    const prevRefundStatus = doc.refund?.status || '';

    if (event === 'refund.failed' || refundEntity.status === 'failed') {
      doc.refund.status = 'failed';
      doc.refund.failureReason = refundEntity.error_description || 'Gateway reported refund failure';
      doc.status = 'refund_failed';
    } else if (event === 'refund.processed' || refundEntity.status === 'processed') {
      doc.refund.status = 'processed';
      doc.refund.gatewayRefundId = gatewayRefundId || doc.refund.gatewayRefundId;
      doc.refund.settledAt = new Date().toISOString();
      doc.status = 'completed';
      doc.closedAt = new Date().toISOString();
      if (!doc.creditNote?.number) {
        doc.creditNote = {
          number: await this.generateCreditNoteNumber(),
          amount: Number(doc.refund.approvedAmount || doc.refund.calculatedAmount || 0),
          taxAmount: 0,
          issuedAt: new Date().toISOString(),
        };
        await this.recordCreditNoteLedger(doc, { name: 'Gateway Webhook', role: 'system' });
      }
    }

    doc.history.push({
      action: `GATEWAY_WEBHOOK_${event || refundEntity.status || 'UPDATE'}`,
      previousStatus: prevStatus,
      newStatus: doc.status,
      previousRefundStatus: prevRefundStatus,
      newRefundStatus: doc.refund.status,
      amount: doc.refund.approvedAmount || 0,
      reason: `Verified callback (${gatewayRefundId})`,
      actorId: 'razorpay_webhook',
      actorName: 'Razorpay Gateway',
      actorRole: 'system',
      timestamp: new Date().toISOString(),
    });

    const saved = await this.saveReturnDoc(doc);
    await this.syncOrderReturnFields(saved);
    return { matched: true, duplicateIgnored: false, returnRequest: saved };
  },

  async deleteReturnRequest(idOrNum, actor = {}) {
    const doc = await this.findReturnByIdOrNumber(idOrNum);
    if (!doc) {
      const err = new Error('Return request not found.');
      err.statusCode = 404;
      throw err;
    }

    if (getIsConnected()) {
      try {
        if (mongoose.isValidObjectId(doc._id)) {
          await ReturnRequestModel.findByIdAndDelete(doc._id);
        } else {
          await ReturnRequestModel.findOneAndDelete({ returnNumber: doc.returnNumber });
        }
      } catch (e) {
        console.warn('ReturnService DB delete warning:', e.message);
      }
    }

    const localDB = Storage._getLocalDB();
    if (Array.isArray(localDB.returnRequests)) {
      localDB.returnRequests = localDB.returnRequests.filter(
        (r) => String(r._id) !== String(doc._id) && String(r.returnNumber) !== String(doc.returnNumber)
      );
      Storage._saveLocalDB();
    }

    await Storage.logAdminActivity({
      actionType: 'RETURN_CASE_DELETED',
      actorId: String(actor._id || actor.id || ''),
      actorName: actor.name || 'Admin',
      actorRole: actor.role || 'admin',
      entityType: 'ReturnRequest',
      entityId: String(doc._id || ''),
      entityRef: doc.returnNumber || String(idOrNum),
      summary: `Deleted ${doc.caseType === 'rto' ? 'RTO' : 'Return'} case ${doc.returnNumber || idOrNum}`,
    }).catch(() => {});

    return true;
  },

  // ==========================================================
  // REFUND SUPPORT CHAT SYSTEM (Multi-Order Dropdown + Photo Sharing)
  // ==========================================================
  _isOrderLockedForRefund(order, linkedRet = null, existingChat = null) {
    const lockedOrderRefund = ['Approved', 'Refunded', 'Rejected'].includes(order?.refundStatus);
    const lockedOrderReturn = ['Approved', 'Completed', 'Rejected'].includes(order?.returnStatus);
    const lockedRetStatus = [
      'approved', 'pickup_waived', 'pickup_scheduled', 'in_transit_return',
      'received', 'inspection_pending', 'resolved', 'replacement_pending',
      'completed', 'closed', 'rejected',
    ].includes(linkedRet?.status);
    const lockedChatStatus = ['approved', 'rejected', 'closed'].includes(existingChat?.status);

    if (order?.refundStatus === 'Refunded' || linkedRet?.refund?.status === 'processed') {
      return { locked: true, state: 'refunded', reason: 'Refund already settled (Refunded).' };
    }
    if (lockedOrderRefund && order?.refundStatus === 'Rejected' || lockedOrderReturn && order?.returnStatus === 'Rejected' || linkedRet?.status === 'rejected' || existingChat?.status === 'rejected') {
      return { locked: true, state: 'rejected', reason: 'Refund request was Rejected. You cannot request again for this order.' };
    }
    if (lockedOrderRefund || lockedOrderReturn || lockedRetStatus || existingChat?.status === 'approved') {
      return { locked: true, state: 'approved', reason: 'Refund request is Approved. You cannot submit another request for this order.' };
    }
    if (lockedChatStatus) {
      return { locked: true, state: 'closed', reason: 'Case was closed by Admin.' };
    }
    return { locked: false, state: order?.refundStatus === 'Requested' ? 'requested' : 'open', reason: '' };
  },

  async _getAllRefundChatsRaw() {
    if (getIsConnected()) {
      try {
        const docs = await RefundChatModel.find().sort({ lastMessageAt: -1 }).lean();
        return docs;
      } catch (e) {
        console.warn('Fallback to localDB for _getAllRefundChatsRaw:', e.message);
      }
    }
    const localDB = Storage._getLocalDB();
    const list = Array.isArray(localDB.refundChats) ? [...localDB.refundChats] : [];
    return list.sort((a, b) => new Date(b.lastMessageAt || 0) - new Date(a.lastMessageAt || 0));
  },

  async _saveRefundChatDoc(doc) {
    const payload = { ...doc, lastMessageAt: doc.lastMessageAt || new Date().toISOString() };
    if (getIsConnected()) {
      try {
        const updated = await RefundChatModel.findOneAndUpdate(
          { orderId: String(payload.orderId) },
          { $set: payload },
          { upsert: true, new: true, setDefaultsOnInsert: true }
        ).lean();
        return updated;
      } catch (e) {
        console.warn('Fallback to localDB for _saveRefundChatDoc:', e.message);
      }
    }
    const localDB = Storage._getLocalDB();
    if (!Array.isArray(localDB.refundChats)) localDB.refundChats = [];
    const idx = localDB.refundChats.findIndex((c) => String(c.orderId) === String(payload.orderId));
    if (idx !== -1) {
      localDB.refundChats[idx] = { ...localDB.refundChats[idx], ...payload };
    } else {
      localDB.refundChats.unshift({ _id: 'rchat_' + Date.now(), ...payload });
    }
    Storage._saveLocalDB();
    return localDB.refundChats.find((c) => String(c.orderId) === String(payload.orderId));
  },

  async syncRefundChatStatusForOrder(orderId, chatStatus, note = '') {
    if (!orderId) return null;
    const msgEntry = {
      senderRole: 'system',
      senderName: 'Agrivedam Support',
      text: note || (chatStatus === 'approved' ? 'Refund request Approved by Admin.' : 'Refund request Rejected by Admin.'),
      mediaUrl: '',
      mediaType: '',
      createdAt: new Date().toISOString(),
    };
    if (getIsConnected()) {
      try {
        const updated = await RefundChatModel.findOneAndUpdate(
          { orderId: String(orderId) },
          {
            $set: { status: chatStatus, decisionNote: note || '', lastMessageAt: new Date() },
            $push: { messages: msgEntry },
          },
          { new: true }
        ).lean();
        if (updated) return updated;
      } catch (e) {}
    }
    const localDB = Storage._getLocalDB();
    if (Array.isArray(localDB.refundChats)) {
      const idx = localDB.refundChats.findIndex((c) => String(c.orderId) === String(orderId));
      if (idx !== -1) {
        localDB.refundChats[idx].status = chatStatus;
        localDB.refundChats[idx].decisionNote = note || '';
        localDB.refundChats[idx].lastMessageAt = new Date().toISOString();
        localDB.refundChats[idx].messages = [...(localDB.refundChats[idx].messages || []), msgEntry];
        Storage._saveLocalDB();
        return localDB.refundChats[idx];
      }
    }
    return null;
  },

  async getCustomerRefundChatOverview(user) {
    const orders = await Storage.getOrders({
      userId: user?._id,
      userEmail: user?.email,
      userPhone: user?.phone,
    });
    const returns = await this.getCustomerReturns(user);
    const chatsRaw = await this._getAllRefundChatsRaw();
    const uid = String(user?._id || '');
    const email = String(user?.email || '').toLowerCase();

    const myChats = chatsRaw.filter(
      (c) => (uid && String(c.userId) === uid) || (email && String(c.customerEmail || '').toLowerCase() === email)
    );

    const eligibleOrders = (orders || []).filter((o) => !o.customerHidden && !o.isReplacement);

    const items = eligibleOrders
      .map((ord) => {
        const oid = String(ord._id || ord.id || '');
        const onum = String(ord.orderNumber || '').replace(/^#/, '');
        const linkedRet = (returns || []).find(
          (r) => String(r.orderId) === oid || String(r.orderNumber || '').replace(/^#/, '') === onum
        ) || null;
        const existingChat = myChats.find(
          (c) => String(c.orderId) === oid || String(c.orderNumber || '').replace(/^#/, '') === onum
        ) || null;

        const hasCancelOrRefundRequest =
          ord.currentStatus === 'Cancelled' ||
          ['Requested', 'Approved', 'Refunded', 'Rejected'].includes(ord.refundStatus) ||
          ['Requested', 'Approved', 'Completed', 'Rejected'].includes(ord.returnStatus) ||
          Boolean(linkedRet) ||
          Boolean(existingChat);

        if (!hasCancelOrRefundRequest) return null;

        const lockInfo = this._isOrderLockedForRefund(ord, linkedRet, existingChat);
        const productSummary = (ord.items || [])
          .map((it) => `${it.name}${it.unit ? ` (${it.unit})` : ''}`)
          .join(', ');

        return {
          orderId: oid,
          orderNumber: onum,
          productSummary: productSummary || 'Order Item',
          totalAmount: Number(ord.totalAmount || 0),
          paymentMethod: ord.paymentMethod || 'COD',
          currentStatus: ord.currentStatus || 'Order Placed',
          refundStatus: ord.refundStatus || 'None',
          returnStatus: ord.returnStatus || 'None',
          returnNumber: linkedRet?.returnNumber || '',
          chatStatus: existingChat?.status || (lockInfo.locked ? lockInfo.state : 'none'),
          locked: lockInfo.locked,
          lockReason: lockInfo.reason,
          messages: Array.isArray(existingChat?.messages) ? existingChat.messages : [],
          lastMessageAt: existingChat?.lastMessageAt || ord.createdAt,
        };
      })
      .filter(Boolean);

    return { orders: items };
  },

  async postCustomerRefundChatMessage(orderIdOrNum, payload = {}, user) {
    const cleanRef = String(orderIdOrNum || '').replace(/^#/, '').trim();
    const orders = await Storage.getOrders({
      userId: user?._id,
      userEmail: user?.email,
      userPhone: user?.phone,
    });
    const order = (orders || []).find(
      (o) => String(o._id || o.id) === cleanRef || String(o.orderNumber || '').replace(/^#/, '') === cleanRef
    );
    if (!order) {
      const err = new Error('Order not found in your account.');
      err.statusCode = 404;
      throw err;
    }

    const oid = String(order._id || order.id);
    const onum = String(order.orderNumber || '').replace(/^#/, '');
    const returns = await this.getCustomerReturns(user);
    const linkedRet = (returns || []).find(
      (r) => String(r.orderId) === oid || String(r.orderNumber || '').replace(/^#/, '') === onum
    ) || null;
    const chats = await this._getAllRefundChatsRaw();
    const existingChat = chats.find((c) => String(c.orderId) === oid) || null;

    const lockInfo = this._isOrderLockedForRefund(order, linkedRet, existingChat);
    if (lockInfo.locked) {
      const err = new Error(lockInfo.reason || 'Refund request for this order is locked.');
      err.statusCode = 403;
      throw err;
    }

    const text = String(payload.text || '').trim();
    const mediaUrl = String(payload.mediaUrl || '').trim();
    const mediaType = mediaUrl ? (payload.mediaType === 'video' || /\.(mp4|webm|mov)$/i.test(mediaUrl) ? 'video' : 'image') : '';
    if (!text && !mediaUrl) {
      const err = new Error('Please type a message or attach a product photo.');
      err.statusCode = 400;
      throw err;
    }

    const msgObj = {
      senderRole: 'customer',
      senderName: user?.name || order.customerDetails?.name || 'Customer',
      text,
      mediaUrl,
      mediaType,
      createdAt: new Date().toISOString(),
    };

    const productSummary = (order.items || [])
      .map((it) => `${it.name}${it.unit ? ` (${it.unit})` : ''}`)
      .join(', ');

    const nextDoc = {
      orderId: oid,
      orderNumber: onum,
      returnId: linkedRet ? String(linkedRet._id || linkedRet.returnNumber) : (existingChat?.returnId || ''),
      userId: String(order.user || user?._id || ''),
      customerName: order.customerDetails?.name || user?.name || 'Customer',
      customerEmail: order.customerDetails?.email || user?.email || '',
      customerPhone: order.customerDetails?.phone || user?.phone || '',
      productSummary: productSummary || 'Order Item',
      status: 'open',
      messages: [...(existingChat?.messages || []), msgObj],
      lastMessageAt: new Date().toISOString(),
    };

    const savedChat = await this._saveRefundChatDoc(nextDoc);

    // Ensure Order reflects Refund: Requested when customer initiates refund chat
    if (!order.refundStatus || order.refundStatus === 'None') {
      if (getIsConnected()) {
        await OrderModel.findByIdAndUpdate(oid, {
          $set: { refundStatus: 'Requested', refundRequestedAt: order.refundRequestedAt || new Date(), refundAmount: order.totalAmount || 0 },
        }).catch(() => {});
      }
      const localDB = Storage._getLocalDB();
      const oIdx = (localDB.orders || []).findIndex((o) => String(o._id) === oid);
      if (oIdx !== -1) {
        localDB.orders[oIdx].refundStatus = 'Requested';
        localDB.orders[oIdx].refundRequestedAt = localDB.orders[oIdx].refundRequestedAt || new Date().toISOString();
        Storage._saveLocalDB();
      }
    }

    // If an open ReturnRequest exists, also attach uploaded photo/video to its evidence
    if (linkedRet && mediaUrl) {
      linkedRet.evidence = [...(linkedRet.evidence || []), {
        type: mediaType || 'image',
        url: mediaUrl,
        uploadedAt: new Date().toISOString(),
        uploadedBy: msgObj.senderName,
      }].slice(0, 10);
      await this.saveReturnDoc(linkedRet).catch(() => {});
    }

    return savedChat;
  },

  async getAdminRefundChats(adminUser) {
    await this.assertDuty(adminUser, 'view');
    const [chats, orders, returns] = await Promise.all([
      this._getAllRefundChatsRaw(),
      Storage.getOrders(),
      this.getAllReturnDocs(),
    ]);

    return (chats || []).map((c) => {
      const ord = (orders || []).find((o) => String(o._id) === String(c.orderId) || String(o.orderNumber || '').replace(/^#/, '') === String(c.orderNumber || '').replace(/^#/, '')) || null;
      const ret = (returns || []).find((r) => String(r.orderId) === String(c.orderId)) || null;
      return {
        ...c,
        totalAmount: ord ? Number(ord.totalAmount || 0) : (ret?.orderTotalAmount || 0),
        paymentMethod: ord?.paymentMethod || ret?.paymentMethod || 'COD',
        orderCurrentStatus: ord?.currentStatus || '',
        orderRefundStatus: ord?.refundStatus || 'Requested',
        returnNumber: ret?.returnNumber || '',
        returnId: ret ? String(ret._id) : (c.returnId || ''),
        returnStatus: ret?.status || '',
      };
    });
  },

  async postAdminRefundChatMessage(orderIdOrNum, payload = {}, adminUser) {
    await this.assertDuty(adminUser, 'review');
    const cleanRef = String(orderIdOrNum || '').replace(/^#/, '').trim();
    const chats = await this._getAllRefundChatsRaw();
    const chat = chats.find((c) => String(c.orderId) === cleanRef || String(c.orderNumber || '').replace(/^#/, '') === cleanRef);
    if (!chat) {
      const err = new Error('Refund chat thread not found (it may have been closed & deleted).');
      err.statusCode = 404;
      throw err;
    }

    const text = String(payload.text || '').trim();
    const mediaUrl = String(payload.mediaUrl || '').trim();
    const mediaType = mediaUrl ? (payload.mediaType === 'video' || /\.(mp4|webm|mov)$/i.test(mediaUrl) ? 'video' : 'image') : '';
    if (!text && !mediaUrl) {
      const err = new Error('Reply text or media attachment is required.');
      err.statusCode = 400;
      throw err;
    }

    const msgObj = {
      senderRole: 'admin',
      senderName: adminUser?.name || 'Agrivedam Admin',
      text,
      mediaUrl,
      mediaType,
      createdAt: new Date().toISOString(),
    };

    const nextDoc = {
      ...chat,
      messages: [...(chat.messages || []), msgObj],
      lastMessageAt: new Date().toISOString(),
    };
    return await this._saveRefundChatDoc(nextDoc);
  },

  async decideAdminRefundChat(orderIdOrNum, payload = {}, adminUser) {
    await this.assertDuty(adminUser, 'review');
    const action = String(payload.action || '').trim().toLowerCase();
    const reason = String(payload.reason || '').trim();
    if (!['approve', 'reject', 'close'].includes(action)) {
      const err = new Error('Invalid refund chat action. Expected approve, reject, or close.');
      err.statusCode = 400;
      throw err;
    }

    const cleanRef = String(orderIdOrNum || '').replace(/^#/, '').trim();
    const [chats, orders, returns] = await Promise.all([
      this._getAllRefundChatsRaw(),
      Storage.getOrders(),
      this.getAllReturnDocs(),
    ]);
    const chat = chats.find((c) => String(c.orderId) === cleanRef || String(c.orderNumber || '').replace(/^#/, '') === cleanRef);
    const ord = (orders || []).find(
      (o) => String(o._id) === (chat?.orderId || cleanRef) || String(o.orderNumber || '').replace(/^#/, '') === (chat?.orderNumber || cleanRef)
    );
    const oid = String(ord?._id || chat?.orderId || cleanRef);
    const linkedRet = (returns || []).find((r) => String(r.orderId) === oid);

    if (action === 'approve') {
      if (linkedRet) {
        await this.decideReturn(linkedRet._id, { action: 'approve', reason: reason || 'Approved by Admin in Refund Chat' }, adminUser);
      } else if (ord) {
        if (getIsConnected()) {
          await OrderModel.findByIdAndUpdate(oid, {
            $set: { refundStatus: 'Approved', returnStatus: 'Approved' },
          }).catch(() => {});
        }
        const localDB = Storage._getLocalDB();
        const oIdx = (localDB.orders || []).findIndex((o) => String(o._id) === oid);
        if (oIdx !== -1) {
          localDB.orders[oIdx].refundStatus = 'Approved';
          localDB.orders[oIdx].returnStatus = 'Approved';
          Storage._saveLocalDB();
        }
      }
      const updatedChat = await this.syncRefundChatStatusForOrder(oid, 'approved', reason || 'Refund request Approved by Admin.');
      return { action: 'approve', deleted: false, chat: updatedChat };
    }

    if (action === 'reject') {
      const rejReason = reason || 'Rejected by Admin after reviewing refund chat & evidence.';
      if (linkedRet) {
        await this.decideReturn(linkedRet._id, { action: 'reject', reason: rejReason }, adminUser);
      } else if (ord) {
        if (getIsConnected()) {
          await OrderModel.findByIdAndUpdate(oid, {
            $set: { refundStatus: 'Rejected', returnStatus: 'Rejected' },
          }).catch(() => {});
        }
        const localDB = Storage._getLocalDB();
        const oIdx = (localDB.orders || []).findIndex((o) => String(o._id) === oid);
        if (oIdx !== -1) {
          localDB.orders[oIdx].refundStatus = 'Rejected';
          localDB.orders[oIdx].returnStatus = 'Rejected';
          Storage._saveLocalDB();
        }
      }
      const updatedChat = await this.syncRefundChatStatusForOrder(oid, 'rejected', rejReason);
      return { action: 'reject', deleted: false, chat: updatedChat };
    }

    // action === 'close': cancel/finalize open request if still pending AND delete chat permanently from DB
    const closeReason = reason || 'Refund case closed & chat deleted by Admin.';
    if (linkedRet && !['approved', 'rejected', 'completed', 'closed', 'pickup_waived', 'pickup_scheduled', 'in_transit_return', 'received', 'inspection_pending', 'resolved'].includes(linkedRet.status)) {
      await this.decideReturn(linkedRet._id, { action: 'reject', reason: closeReason }, adminUser).catch(() => {});
    } else if (ord && (!ord.refundStatus || ord.refundStatus === 'Requested' || ord.refundStatus === 'None')) {
      const targetRefundStatus = ord.refundStatus === 'Requested' ? 'Rejected' : ord.refundStatus;
      if (ord.refundStatus === 'Requested') {
        if (getIsConnected()) {
          await OrderModel.findByIdAndUpdate(oid, {
            $set: { refundStatus: 'Rejected', returnStatus: 'Rejected' },
          }).catch(() => {});
        }
        const localDB = Storage._getLocalDB();
        const oIdx = (localDB.orders || []).findIndex((o) => String(o._id) === oid);
        if (oIdx !== -1) {
          localDB.orders[oIdx].refundStatus = targetRefundStatus;
          localDB.orders[oIdx].returnStatus = 'Rejected';
          Storage._saveLocalDB();
        }
      }
    }

    if (getIsConnected()) {
      await RefundChatModel.deleteOne({ orderId: oid }).catch(() => {});
    }
    const localDB = Storage._getLocalDB();
    if (Array.isArray(localDB.refundChats)) {
      localDB.refundChats = localDB.refundChats.filter((c) => String(c.orderId) !== oid);
      Storage._saveLocalDB();
    }

    await Storage.logAdminActivity({
      actionType: 'REFUND_CHAT_CLOSED_DELETED',
      actorId: String(adminUser?._id || ''),
      actorName: adminUser?.name || 'Admin',
      actorRole: adminUser?.role || 'admin',
      entityType: 'RefundChat',
      entityId: oid,
      entityRef: chat?.orderNumber || cleanRef,
      summary: `Closed & deleted refund chat for Order #${chat?.orderNumber || cleanRef}`,
    }).catch(() => {});

    return { action: 'close', deleted: true, orderId: oid };
  },
};

module.exports = ReturnService;
