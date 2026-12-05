const mongoose = require('mongoose');

const documentVersionSchema = new mongoose.Schema({
  version: { type: Number, required: true },
  fileName: { type: String, required: true },
  fileSizeBytes: { type: Number, required: true },
  storageKey: { type: String, required: true },
  sha256: { type: String, default: '' },
  uploadedBy: { type: String, default: 'Admin' },
  uploadedAt: { type: Date, default: Date.now },
  note: { type: String, default: '' },
});

const documentHistorySchema = new mongoose.Schema({
  action: { type: String, required: true },
  actorName: { type: String, default: 'Admin' },
  actorRole: { type: String, default: 'admin' },
  timestamp: { type: Date, default: Date.now },
  details: { type: String, default: '' },
});

const companyDocumentSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, default: '', trim: true },
  category: {
    type: String,
    enum: ['Statutory', 'Corporate', 'Compliance', 'Financial', 'Policy', 'Quality & Lab', 'Other'],
    default: 'Corporate',
  },
  financialYear: { type: String, default: '', trim: true },
  documentDate: { type: Date, default: Date.now },
  status: {
    type: String,
    enum: ['published', 'draft', 'private', 'archived'],
    default: 'draft',
  },
  displayOrder: { type: Number, default: 0 },
  fileName: { type: String, required: true },
  mimeType: { type: String, default: 'application/pdf' },
  fileSizeBytes: { type: Number, required: true },
  storageKey: { type: String, required: true },
  sha256: { type: String, default: '' },
  currentVersion: { type: Number, default: 1 },
  versions: [documentVersionSchema],
  editHistory: [documentHistorySchema],
  createdBy: { type: String, default: 'Admin' },
  updatedBy: { type: String, default: 'Admin' },
}, {
  timestamps: true,
});

module.exports = mongoose.model('CompanyDocument', companyDocumentSchema);
