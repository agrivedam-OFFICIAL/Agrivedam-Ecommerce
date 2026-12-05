const ADMIN_ROLES = ['admin', 'head', 'manager'];
const HEAD_ROLES = ['admin', 'head'];
const LIFECYCLE_STATUSES = ['active', 'suspended', 'blocked', 'deactivated', 'deletion_requested'];
const ACTIONS = ['view', 'add', 'edit', 'delete', 'export', 'approve'];

const MODULES = [
  {
    key: 'dashboard',
    label: 'Dashboard Overview',
    description: 'Executive KPI cards, charts & live alert summary',
    aliases: ['overview'],
  },
  {
    key: 'sales',
    label: 'Sales & Accounts / GST',
    description: 'Revenue statements, GST ledger, exports & accounting entries',
    aliases: ['accounts', 'accounting'],
  },
  {
    key: 'products',
    label: 'Products & Inventory',
    description: 'Product catalog, stock levels, categories & customer reviews',
    aliases: ['inventory', 'feedback', 'categories'],
  },
  {
    key: 'orders',
    label: 'Orders & Shipping',
    description: 'Order fulfillment, AWB shipments & tracking updates',
    aliases: ['shipping'],
  },
  {
    key: 'returns',
    label: 'Returns & Refunds',
    description: 'Return requests, pickup, QC inspection & refunds',
    aliases: [],
  },
  {
    key: 'customers',
    label: 'Customer Accounts',
    description: 'View & export customer directory (Block/Delete restricted to Head)',
    aliases: ['users'],
  },
  {
    key: 'media_farms',
    label: 'Homepage, Hero & About Us',
    description: 'Hero banners, Only For You, Categories & About Us farms media',
    aliases: ['hero', 'about', 'only-for-you', 'farms', 'media'],
  },
  {
    key: 'content',
    label: 'Blogs, Offers, Coupons & Docs',
    description: 'Blogs, promotional offers, coupons, policies, delivery & company filings',
    aliases: ['blogs', 'documents', 'policies', 'coupons', 'offers', 'delivery', 'navbar'],
  },
  {
    key: 'settings',
    label: 'Settings & Activity Logs',
    description: 'Store configuration, audit history & governance alerts',
    aliases: ['audit', 'activity-logs'],
  },
];

const ALIAS_TO_MODULE = (() => {
  const map = {};
  for (const mod of MODULES) {
    map[mod.key] = mod.key;
    for (const alias of mod.aliases) {
      map[alias] = mod.key;
    }
  }
  return map;
})();

function normalizeModuleKey(key) {
  const k = String(key || '').trim().toLowerCase();
  return ALIAS_TO_MODULE[k] || k;
}

function emptyActionSet(defaultVal = false) {
  const out = {};
  for (const action of ACTIONS) {
    out[action] = Boolean(defaultVal);
  }
  return out;
}

function createEmptyMatrix(defaultVal = false) {
  const matrix = {};
  for (const mod of MODULES) {
    matrix[mod.key] = emptyActionSet(defaultVal);
  }
  return matrix;
}

function normalizePermissionMatrix(rawMatrix = {}) {
  const result = createEmptyMatrix(false);
  if (!rawMatrix || typeof rawMatrix !== 'object') return result;

  for (const [rawKey, rawActions] of Object.entries(rawMatrix)) {
    const modKey = normalizeModuleKey(rawKey);
    if (!result[modKey]) continue;

    if (typeof rawActions === 'boolean') {
      result[modKey] = emptyActionSet(rawActions);
      continue;
    }

    if (rawActions && typeof rawActions === 'object') {
      for (const action of ACTIONS) {
        if (rawActions[action] !== undefined) {
          result[modKey][action] = Boolean(rawActions[action]);
        }
      }
      // If any write/action permission is granted, ensure view is enabled unless explicitly false
      const hasAnyAction = ACTIONS.some((a) => a !== 'view' && result[modKey][a] === true);
      if (hasAnyAction && rawActions.view === undefined) {
        result[modKey].view = true;
      }
    }
  }

  return result;
}

function normalizeSparseOverrides(rawMatrix = {}) {
  const out = {};
  if (!rawMatrix || typeof rawMatrix !== 'object') return out;
  for (const [rawKey, rawActions] of Object.entries(rawMatrix)) {
    const modKey = normalizeModuleKey(rawKey);
    if (!MODULES.some((m) => m.key === modKey)) continue;
    if (typeof rawActions === 'boolean') {
      out[modKey] = emptyActionSet(rawActions);
    } else if (rawActions && typeof rawActions === 'object') {
      const modObj = {};
      for (const action of ACTIONS) {
        if (rawActions[action] !== undefined) {
          modObj[action] = Boolean(rawActions[action]);
        }
      }
      if (Object.keys(modObj).length > 0) {
        out[modKey] = modObj;
      }
    }
  }
  return out;
}

function isHeadRole(role) {
  return HEAD_ROLES.includes(String(role || '').toLowerCase());
}

function isAdminRole(role) {
  return ADMIN_ROLES.includes(String(role || '').toLowerCase());
}

/**
 * Computes effective permissions for a user across assigned custom categories + direct user overrides.
 * Strict default-deny for Managers. Heads always receive full permissions.
 */
function computeEffectivePermissions(user = {}, allCategories = []) {
  const role = String(user?.role || '').toLowerCase();
  if (HEAD_ROLES.includes(role)) {
    return createEmptyMatrix(true);
  }

  if (role !== 'manager') {
    return createEmptyMatrix(false);
  }

  const effective = createEmptyMatrix(false);
  const categoryIdsOrSlugs = Array.isArray(user.roleCategories)
    ? user.roleCategories.map((c) => String(c || '').trim().toLowerCase()).filter(Boolean)
    : [];

  // 1. Merge permissions from assigned non-archived categories
  let appliedAnyCategory = false;
  if (categoryIdsOrSlugs.length > 0 && Array.isArray(allCategories)) {
    for (const cat of allCategories) {
      if (!cat || cat.isArchived) continue;
      const catId = String(cat._id || cat.id || '').toLowerCase();
      const catSlug = String(cat.slug || '').toLowerCase();
      const catName = String(cat.name || '').trim().toLowerCase();
      if (
        categoryIdsOrSlugs.includes(catId) ||
        categoryIdsOrSlugs.includes(catSlug) ||
        categoryIdsOrSlugs.includes(catName)
      ) {
        appliedAnyCategory = true;
        const catPerms = normalizePermissionMatrix(cat.modulePermissions || {});
        for (const mod of MODULES) {
          for (const action of ACTIONS) {
            if (catPerms[mod.key]?.[action]) {
              effective[mod.key][action] = true;
            }
          }
        }
      }
    }
  }

  // 2. Apply explicit per-module overrides saved directly on the user record
  const rawOverrides = user.modulePermissions;
  const hasExplicitOverrides =
    rawOverrides &&
    typeof rawOverrides === 'object' &&
    Object.keys(rawOverrides).length > 0;

  if (hasExplicitOverrides) {
    for (const [rawKey, val] of Object.entries(rawOverrides)) {
      const modKey = normalizeModuleKey(rawKey);
      if (!effective[modKey]) continue;

      if (typeof val === 'boolean') {
        effective[modKey] = emptyActionSet(val);
      } else if (val && typeof val === 'object') {
        for (const action of ACTIONS) {
          if (val[action] !== undefined) {
            effective[modKey][action] = Boolean(val[action]);
          }
        }
      }
    }
  } else if (!appliedAnyCategory && Array.isArray(user.assignedModules) && user.assignedModules.length > 0) {
    // Legacy compatibility only if Manager has pre-existing assignedModules and no new matrix/categories
    for (const rawMod of user.assignedModules) {
      const modKey = normalizeModuleKey(rawMod);
      if (effective[modKey]) {
        effective[modKey].view = true;
        effective[modKey].add = true;
        effective[modKey].edit = true;
        effective[modKey].export = true;
        // Do not auto-grant delete/approve on legacy arrays
      }
    }
  }

  // Enforce hard security ceiling: Managers never get delete on customers or access governance
  if (effective.customers) {
    effective.customers.delete = false;
    effective.customers.approve = false;
  }

  return effective;
}

function getEffectiveAssignedModules(effectiveMatrix = {}) {
  return MODULES.filter((m) => Boolean(effectiveMatrix?.[m.key]?.view)).map((m) => m.key);
}

function hasEffectivePermission(user = {}, allCategories = [], moduleKey, action = 'view') {
  const role = String(user?.role || '').toLowerCase();
  if (HEAD_ROLES.includes(role)) return true;
  if (role !== 'manager') return false;

  const matrix = user.effectivePermissions
    ? user.effectivePermissions
    : computeEffectivePermissions(user, allCategories);

  const normMod = normalizeModuleKey(moduleKey);
  const normAction = String(action || 'view').toLowerCase();
  return Boolean(matrix?.[normMod]?.[normAction]);
}

function resolveUserStatus(user = {}) {
  if (!user) return 'blocked';
  const raw = String(user.accountStatus || '').toLowerCase();
  if (LIFECYCLE_STATUSES.includes(raw)) {
    if (user.isBlocked && raw === 'active') return 'blocked';
    return raw;
  }
  return user.isBlocked ? 'blocked' : 'active';
}

function isUserAccessExpired(user = {}) {
  if (!user || !user.accessExpiresAt) return false;
  const exp = new Date(user.accessExpiresAt).getTime();
  return Number.isFinite(exp) && Date.now() > exp;
}

module.exports = {
  ADMIN_ROLES,
  HEAD_ROLES,
  LIFECYCLE_STATUSES,
  ACTIONS,
  MODULES,
  normalizeModuleKey,
  emptyActionSet,
  createEmptyMatrix,
  normalizePermissionMatrix,
  normalizeSparseOverrides,
  isHeadRole,
  isAdminRole,
  computeEffectivePermissions,
  getEffectiveAssignedModules,
  hasEffectivePermission,
  resolveUserStatus,
  isUserAccessExpired,
};
