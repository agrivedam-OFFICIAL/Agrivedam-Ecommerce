const mongoose = require('mongoose');

const returnPolicySchema = new mongoose.Schema({
  key: { type: String, default: 'default', unique: true },
  foodReportingWindowHours: { type: Number, default: 48 },
  nonFoodReportingWindowDays: { type: Number, default: 7 },
  nonReturnableCategories: { type: [String], default: [] },
  openedFoodPhysicalReturnAllowed: { type: Boolean, default: false },
  autoQuarantineReturnedFood: { type: Boolean, default: true },
  allowFoodRestockOnlyIfUnopenedSealAndHeadApproved: { type: Boolean, default: true },
  preserveDefectComplaints: { type: Boolean, default: true },
  allowWalletCreditOption: { type: Boolean, default: true },
  requireCustomerConsentForWallet: { type: Boolean, default: true },
  allowReplacementOption: { type: Boolean, default: true },
  allowDirectRefundOption: { type: Boolean, default: true },
  defaultPickupCharge: { type: Number, default: 0 },
  freePickupForDefectOrWrongItem: { type: Boolean, default: true },
  noPickupReasons: { type: [String], default: ['missing_item', 'expired_item'] },
  evidenceRequiredReasons: { type: [String], default: ['damaged', 'wrong_item', 'quality_concern', 'expired_item'] },
  defaultManagerRefundLimit: { type: Number, default: 2500 },
  slaDecisionHours: { type: Number, default: 24 },
  slaPickupHours: { type: Number, default: 48 },
  policySummaryForCustomers: {
    type: String,
    default: 'Perishable organic food items damaged, expired, wrong, or missing on delivery can be reported within 48 hours for replacement, refund to original payment mode, or customer-chosen wallet credit. Opened food items are quarantined for safety and never resold.',
  },
  managerReturnDuties: {
    type: mongoose.Schema.Types.Mixed,
    default: {}, // { [managerId]: { duties: ['view','review','pickup','inspection','refund'], refundLimit: 2500 } }
  },
  approvedByHead: { type: Boolean, default: true },
  updatedBy: { type: String, default: 'Head' },
  updatedByRole: { type: String, default: 'head' },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.models.ReturnPolicy || mongoose.model('ReturnPolicy', returnPolicySchema);
