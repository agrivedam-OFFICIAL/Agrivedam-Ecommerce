const mongoose = require('mongoose');

const orderCounterSchema = new mongoose.Schema({
  dateKey: {
    type: String,
    required: true,
    unique: true,
    trim: true,
  },
  seq: {
    type: Number,
    default: 0,
  },
}, { timestamps: true });

module.exports = mongoose.models.OrderCounter || mongoose.model('OrderCounter', orderCounterSchema);
