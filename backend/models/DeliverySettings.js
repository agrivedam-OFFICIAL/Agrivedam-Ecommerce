const mongoose = require('mongoose');

const DeliverySettingsSchema = new mongoose.Schema({
  freeDeliveryThreshold: {
    type: Number,
    default: 999
  },
  standardDeliveryCharge: {
    type: Number,
    default: 70
  }
}, { timestamps: true });

module.exports = mongoose.models.DeliverySettings || mongoose.model('DeliverySettings', DeliverySettingsSchema);
