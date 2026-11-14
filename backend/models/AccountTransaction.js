const mongoose = require('mongoose');

const AccountTransactionSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
  },
  type: {
    type: String,
    enum: ['expense', 'income'],
    default: 'expense',
  },
  category: {
    type: String,
    enum: ['Raw Material', 'Packaging', 'Shipping & Logistics', 'Marketing', 'Farm Operations', 'Salaries & Wages', 'Other Income', 'Miscellaneous'],
    default: 'Miscellaneous',
  },
  amount: {
    type: Number,
    required: true,
    min: 0,
  },
  date: {
    type: Date,
    default: Date.now,
  },
  paymentMode: {
    type: String,
    enum: ['Bank Transfer', 'UPI', 'Cash', 'Cheque', 'Card', 'Other'],
    default: 'UPI',
  },
  notes: {
    type: String,
    default: '',
    trim: true,
  },
  referenceNo: {
    type: String,
    default: '',
    trim: true,
  },
  createdBy: {
    type: String,
    default: 'Admin',
  }
}, { timestamps: true });

module.exports = mongoose.models.AccountTransaction || mongoose.model('AccountTransaction', AccountTransactionSchema);
