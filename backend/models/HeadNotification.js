const mongoose = require('mongoose');

const headNotificationSchema = new mongoose.Schema({
  notificationId: {
    type: String,
    default: () => `NTF-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`,
  },
  category: {
    type: String,
    default: 'governance', // governance | pricing | refund | export | security
  },
  severity: {
    type: String,
    enum: ['info', 'warning', 'critical'],
    default: 'warning',
  },
  title: {
    type: String,
    required: true,
  },
  message: {
    type: String,
    required: true,
  },
  actorId: {
    type: String,
    default: '',
  },
  actorName: {
    type: String,
    default: 'System',
  },
  actorRole: {
    type: String,
    default: '',
  },
  entityType: {
    type: String,
    default: '',
  },
  entityId: {
    type: String,
    default: '',
  },
  entityRef: {
    type: String,
    default: '',
  },
  details: {
    type: mongoose.Schema.Types.Mixed,
    default: {},
  },
  readBy: {
    type: [String],
    default: [],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

headNotificationSchema.index({ createdAt: -1 });

module.exports = mongoose.models.HeadNotification || mongoose.model('HeadNotification', headNotificationSchema);
