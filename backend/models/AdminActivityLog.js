const mongoose = require('mongoose');

const adminActivityLogSchema = new mongoose.Schema({
  actionType: {
    type: String,
    required: true,
    trim: true,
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

module.exports = mongoose.model('AdminActivityLog', adminActivityLogSchema);
