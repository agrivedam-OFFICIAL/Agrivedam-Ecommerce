const mongoose = require('mongoose');

const roleCategorySchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  slug: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
  },
  description: {
    type: String,
    default: '',
    trim: true,
  },
  // Map of { [moduleKey]: { view, add, edit, delete, export, approve } }
  modulePermissions: {
    type: mongoose.Schema.Types.Mixed,
    default: {},
  },
  isReusableTemplate: {
    type: Boolean,
    default: true,
  },
  isArchived: {
    type: Boolean,
    default: false,
  },
  createdBy: {
    type: String,
    default: '',
  },
  createdByName: {
    type: String,
    default: '',
  },
  updatedBy: {
    type: String,
    default: '',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.models.RoleCategory || mongoose.model('RoleCategory', roleCategorySchema);
