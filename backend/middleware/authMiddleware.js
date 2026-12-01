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

const ADMIN_ROLES = ['admin', 'head', 'manager'];
const HEAD_ROLES = ['admin', 'head'];

const normalizeRole = (role) => String(role || 'user').toLowerCase();

const adminOnly = (req, res, next) => {
  if (req.user && ADMIN_ROLES.includes(normalizeRole(req.user.role))) {
    return next();
  }
  return res.status(403).json({ success: false, message: 'Access denied: Admin privileges required' });
};

const headOnly = (req, res, next) => {
  if (req.user && HEAD_ROLES.includes(normalizeRole(req.user.role))) {
    return next();
  }
  return res.status(403).json({ success: false, message: 'Access denied: Head privileges required' });
};

const requireModule = (moduleKey) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Not authorized' });
  }
  const role = normalizeRole(req.user.role);
  if (HEAD_ROLES.includes(role)) {
    return next();
  }
  if (role === 'manager') {
    const modules = Array.isArray(req.user.assignedModules) ? req.user.assignedModules : [];
    if (!modules.length || modules.includes(moduleKey)) {
      return next();
    }
  }
  return res.status(403).json({ success: false, message: `Access denied: Missing permission for ${moduleKey}` });
};

module.exports = {
  protect,
  adminOnly,
  headOnly,
  requireModule,
  ADMIN_ROLES,
  HEAD_ROLES,
  requireAuth: protect,
  requireAdmin: adminOnly
};
