const jwt = require('jsonwebtoken');
const Storage = require('../services/storage');

const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'agrivedam_super_secret_jwt_key_2026_vedic_purity');
      const user = await Storage.getUserById(decoded.id);
      if (!user) {
        return res.status(401).json({ success: false, message: 'User not found' });
      }
      if (user.isBlocked) {
        return res.status(403).json({ success: false, message: 'Your account is temporary blocked', isBlocked: true });
      }
      req.user = user;
      return next();
    } catch (error) {
      return res.status(401).json({ success: false, message: 'Not authorized, token failed' });
    }
  }

  if (!token) {
    return res.status(401).json({ success: false, message: 'Not authorized, no token provided' });
  }
};

const adminOnly = (req, res, next) => {
  if (req.user && (req.user.role === 'admin' || String(req.user.role).toLowerCase() === 'admin')) {
    return next();
  }
  return res.status(403).json({ success: false, message: 'Access denied: Admin privileges required' });
};

module.exports = {
  protect,
  adminOnly,
  requireAuth: protect,
  requireAdmin: adminOnly
};
