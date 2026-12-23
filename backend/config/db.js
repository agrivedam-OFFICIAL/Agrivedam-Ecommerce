const mongoose = require('mongoose');

let isConnected = false;

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/agrivedam', {
      serverSelectionTimeoutMS: 2500,
    });
    isConnected = true;
    console.log(`[MongoDB Connected]: ${conn.connection.host}`);

    // Ensure email_1 index on users is sparse so mobile-only users without email never collide on null
    try {
      const usersCol = conn.connection.collection('users');
      const indexes = await usersCol.indexes();
      const emailIdx = indexes.find((idx) => idx.name === 'email_1');
      if (emailIdx && !emailIdx.sparse) {
        await usersCol.dropIndex('email_1');
        const UserModel = require('../models/User');
        await UserModel.syncIndexes();
        console.log('[MongoDB] Upgraded users.email_1 index to sparse unique');
      }
    } catch (idxErr) {
      console.warn('[MongoDB] Sparse index check skipped:', idxErr.message);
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
