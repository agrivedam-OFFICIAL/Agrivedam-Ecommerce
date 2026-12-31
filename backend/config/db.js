const mongoose = require('mongoose');

let isConnected = false;

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/agrivedam', {
      serverSelectionTimeoutMS: 2500,
    });
    isConnected = true;
    console.log(`[MongoDB Connected]: ${conn.connection.host}`);

    // Ensure user indexes allow mobile-only users AND multiple staff/manager accounts
    try {
      const usersCol = conn.connection.collection('users');
      const indexes = await usersCol.indexes();
      const UserModel = require('../models/User');
      let needsSync = false;

      const emailIdx = indexes.find((idx) => idx.name === 'email_1');
      if (emailIdx && !emailIdx.sparse) {
        await usersCol.dropIndex('email_1');
        needsSync = true;
        console.log('[MongoDB] Dropping non-sparse users.email_1 index for upgrade');
      }

      // Scope unique_verified_phone_normalized strictly to role='user' so multiple
      // managers/heads can be created even if they share a phone or company number.
      const phoneIdx = indexes.find((idx) => idx.name === 'unique_verified_phone_normalized');
      if (phoneIdx && phoneIdx.partialFilterExpression?.role !== 'user') {
        await usersCol.dropIndex('unique_verified_phone_normalized');
        needsSync = true;
        console.log('[MongoDB] Upgrading users.unique_verified_phone_normalized index to role=user only');
      }

      // Drop any stray unique index on non-unique staff fields that would block multiple managers.
      const blockedUniqueFields = ['role', 'employeeId', 'assignedModules', 'roleCategories', 'phone'];
      for (const idx of indexes) {
        if (!idx.unique || idx.name === '_id_' || idx.name === 'email_1' || idx.name === 'unique_verified_phone_normalized') continue;
        const keyFields = Object.keys(idx.key || {});
        if (keyFields.length === 1 && blockedUniqueFields.includes(keyFields[0])) {
          await usersCol.dropIndex(idx.name);
          console.log(`[MongoDB] Dropped restrictive unique index users.${idx.name} blocking multiple staff accounts`);
        }
      }

      if (needsSync || !phoneIdx) {
        await UserModel.syncIndexes();
        console.log('[MongoDB] Synced users indexes cleanly');
      }
    } catch (idxErr) {
      console.warn('[MongoDB] Users index check skipped:', idxErr.message);
    }

    return true;
  } catch (error) {
    console.warn(`[MongoDB Warning]: Could not connect to MongoDB server (${error.message}). Utilizing persistent fallback engine.`);
    isConnected = false;
    return false;
  }
};

const getIsConnected = () => isConnected;

module.exports = { connectDB, getIsConnected };
