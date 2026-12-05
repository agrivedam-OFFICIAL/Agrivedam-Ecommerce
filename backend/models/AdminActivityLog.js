const mongoose = require('mongoose');

const adminActivityLogSchema = new mongoose.Schema({
  eventId: {
    type: String,
    default: () => `EVT-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`,
    trim: true,
  },
  actionType: {
    type: String,
    required: true,
    trim: true,
  },
  module: {
    type: String,
    default: 'general',
    trim: true,
  },
  outcome: {
    type: String,
    enum: ['Success', 'Denied', 'Failed'],
    default: 'Success',
  },
  reason: {
    type: String,
    default: '',
  },
  sessionId: {
    type: String,
    default: '',
  },
  requestId: {
    type: String,
    default: '',
  },
  ipAddress: {
    type: String,
    default: '',
  },
  actorId: {
    type: String,
    default: '',
  },
  actorName: {
    type: String,
    default: 'Admin',
  },
  actorRole: {
    type: String,
    default: 'admin',
  },
  entityType: {
    type: String,
    default: 'Order',
  },
  entityId: {
    type: String,
    default: '',
  },
  entityRef: {
    type: String,
    default: '',
  },
  summary: {
    type: String,
    required: true,
  },
  details: {
    type: mongoose.Schema.Types.Mixed,
    default: {},
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

adminActivityLogSchema.index({ createdAt: -1 });
adminActivityLogSchema.index({ actionType: 1, createdAt: -1 });
adminActivityLogSchema.index({ module: 1, createdAt: -1 });
adminActivityLogSchema.index({ actorId: 1, createdAt: -1 });
adminActivityLogSchema.index({ outcome: 1, createdAt: -1 });

// Enforce tamper-resistance: audit logs are strictly append-only
function blockAuditModification(next) {
  next(new Error('Audit logs are strictly append-only and cannot be modified or deleted.'));
}
adminActivityLogSchema.pre('updateOne', blockAuditModification);
adminActivityLogSchema.pre('findOneAndUpdate', blockAuditModification);
adminActivityLogSchema.pre('deleteOne', blockAuditModification);
adminActivityLogSchema.pre('findOneAndDelete', blockAuditModification);
adminActivityLogSchema.pre('deleteMany', blockAuditModification);

module.exports = mongoose.models.AdminActivityLog || mongoose.model('AdminActivityLog', adminActivityLogSchema);
