const jwt = require('jsonwebtoken');
const Storage = require('../services/storage');
const {
  ADMIN_ROLES,
  HEAD_ROLES,
  normalizeModuleKey,
  isHeadRole,
  isAdminRole,
  hasEffectivePermission,
  resolveUserStatus,
  isUserAccessExpired,
} = require('../utils/rbac');

function parseCookieHeader(cookieHeader, name) {
  if (!cookieHeader || typeof cookieHeader !== 'string') return '';
  const pairs = cookieHeader.split(';');
  for (const part of pairs) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    if (k === name) return decodeURIComponent(part.slice(idx + 1).trim());
  }
  return '';
}

const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.headers.cookie) {
    token = parseCookieHeader(req.headers.cookie, 'agrivedam_session');
  }
  if (token) {
    try {
      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET || 'agrivedam_super_secret_jwt_key_2026_vedic_purity'
      );

      const rawUser = await Storage.getUserById(decoded.id);
      if (!rawUser) {
        return res.status(401).json({ success: false, message: 'User not found or session invalid' });
      }

      const status = resolveUserStatus(rawUser);
      if (status !== 'active' || rawUser.isBlocked) {
        return res.status(403).json({
          success: false,
          code: 'ACCOUNT_INACTIVE',
          message: `Account is ${status}. Access revoked by Administrator.`,
        });
      }

      if (isUserAccessExpired(rawUser)) {
        return res.status(403).json({
          success: false,
          code: 'ACCESS_EXPIRED',
          message: 'Your temporary administrative access has expired. Contact a Head Administrator.',
        });
      }

      // Immediate session invalidation on permission, status, or password change
      const currentTv = Number(rawUser.tokenVersion || 0);
      const tokenTv = Number(decoded.tv !== undefined ? decoded.tv : 0);
      if (tokenTv !== currentTv) {
        return res.status(401).json({
          success: false,
          code: 'SESSION_REVOKED',
          message: 'Your session was invalidated after a permission, status, or security update. Please sign in again.',
        });
      }

      req.user = await Storage.attachEffectivePermissions(rawUser);
      req.sessionId = String(decoded.sid || '');
      req.requestId = `REQ-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
      return next();
    } catch (error) {
      return res.status(401).json({ success: false, message: 'Not authorized, token failed or expired' });
    }
  }
  return res.status(401).json({ success: false, message: 'Not authorized, no token provided' });
};

const adminOnly = (req, res, next) => {
  if (req.user && isAdminRole(req.user.role)) {
    return next();
  }
  return res.status(403).json({ success: false, message: 'Not authorized as Admin, Head, or Manager' });
};

const headOnly = async (req, res, next) => {
  if (req.user && isHeadRole(req.user.role)) {
    return next();
  }
  if (req.user && isAdminRole(req.user.role)) {
    await Storage.logAdminActivity({
      actionType: 'UNAUTHORIZED_HEAD_ACTION',
      module: 'settings',
      outcome: 'Denied',
      reason: 'Head Administrator authority required',
      sessionId: req.sessionId || '',
      requestId: req.requestId || '',
      ipAddress: String(req.ip || ''),
      actorId: String(req.user._id || ''),
      actorName: req.user.name || 'Manager',
      actorRole: req.user.role || 'manager',
      entityType: 'Route',
      entityRef: `${req.method} ${req.originalUrl}`,
      summary: `Denied Manager "${req.user.name}" from Head-only endpoint ${req.method} ${req.originalUrl}`,
    }).catch(() => {});
  }
  return res.status(403).json({ success: false, message: 'Head Administrator authority required' });
};

const requirePermission = (moduleKey, action = 'view') => async (req, res, next) => {
  if (!req.user || !isAdminRole(req.user.role)) {
    return res.status(403).json({ success: false, message: 'Not authorized' });
  }
  if (isHeadRole(req.user.role)) {
    return next();
  }

  const normMod = normalizeModuleKey(moduleKey);
  const normAction = String(action || 'view').toLowerCase();

  if (!hasEffectivePermission(req.user, [], normMod, normAction)) {
    await Storage.logAdminActivity({
      actionType: 'PERMISSION_DENIED',
      module: normMod,
      outcome: 'Denied',
      reason: `Missing "${normMod}:${normAction}" duty permission`,
      sessionId: req.sessionId || '',
      requestId: req.requestId || '',
      ipAddress: String(req.ip || ''),
      actorId: String(req.user._id || ''),
      actorName: req.user.name || 'Manager',
      actorRole: req.user.role || 'manager',
      entityType: 'PermissionGate',
      entityRef: `${normMod}:${normAction} -> ${req.method} ${req.originalUrl}`,
      summary: `Denied Manager "${req.user.name}" on ${normMod}:${normAction} (${req.method} ${req.originalUrl})`,
    }).catch(() => {});

    return res.status(403).json({
      success: false,
      message: `Access Denied: You do not have "${normAction}" permission for the "${normMod}" module.`,
    });
  }
  return next();
};

const requireModule = (moduleKey) => requirePermission(moduleKey, 'view');

module.exports = {
  protect,
  adminOnly,
  headOnly,
  requireModule,
  requirePermission,
  ADMIN_ROLES,
  HEAD_ROLES,
};
