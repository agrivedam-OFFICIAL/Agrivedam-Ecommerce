"use client";

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import AdminHeader from '../../../components/AdminHeader';
import FeedbackBanner from '../../../components/FeedbackBanner';
import ConfirmModal from '../../../components/ConfirmModal';
import { api } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';
import {
  ShieldCheck,
  UserPlus,
  Users,
  Layers,
  Bell,
  Lock,
  Mail,
  KeyRound,
  CheckCircle2,
  XCircle,
  Edit3,
  Trash2,
  Ban,
  Archive,
  RotateCcw,
  Eye,
  AlertTriangle,
  Copy,
  RefreshCw,
} from 'lucide-react';

const STATUS_BADGES = {
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  suspended: 'bg-amber-50 text-amber-800 border-amber-200',
  blocked: 'bg-red-50 text-red-700 border-red-200',
  deactivated: 'bg-stone-100 text-stone-700 border-stone-300',
  deletion_requested: 'bg-purple-50 text-purple-700 border-purple-200',
};

const ACTIONS_LIST = ['view', 'add', 'edit', 'delete', 'export', 'approve'];

function buildEmptyMatrix(modules = []) {
  const out = {};
  modules.forEach((m) => {
    out[m.key] = { view: false, add: false, edit: false, delete: false, export: false, approve: false };
  });
  return out;
}

function mergeCategoriesAndOverrides(modules, categories, selectedCategoryIds, directOverrides) {
  const effective = buildEmptyMatrix(modules);
  const selected = new Set((selectedCategoryIds || []).map((x) => String(x).toLowerCase()));
  (categories || []).forEach((cat) => {
    if (cat.isArchived) return;
    const hit =
      selected.has(String(cat._id || '').toLowerCase()) ||
      selected.has(String(cat.slug || '').toLowerCase()) ||
      selected.has(String(cat.name || '').toLowerCase());
    if (!hit) return;
    modules.forEach((m) => {
      const row = cat.modulePermissions?.[m.key] || {};
      ACTIONS_LIST.forEach((a) => {
        if (row[a]) effective[m.key][a] = true;
      });
    });
  });

  if (directOverrides && typeof directOverrides === 'object') {
    modules.forEach((m) => {
      const ov = directOverrides[m.key];
      if (!ov || typeof ov !== 'object') return;
      ACTIONS_LIST.forEach((a) => {
        if (ov[a] !== undefined) effective[m.key][a] = Boolean(ov[a]);
      });
    });
  }
  if (effective.customers) {
    effective.customers.delete = false;
    effective.customers.approve = false;
  }
  return effective;
}

export default function AccessControlPage() {
  const { isHead, adminUser, user } = useAuth();
  const currentActor = adminUser || user;

  const [activeTab, setActiveTab] = useState('directory');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ text: '', type: '' });

  const [modules, setModules] = useState([]);
  const [heads, setHeads] = useState([]);
  const [managers, setManagers] = useState([]);
  const [activeHeadCount, setActiveHeadCount] = useState(1);
  const [categories, setCategories] = useState([]);
  const [securitySettings, setSecuritySettings] = useState({
    officialCompanyEmail: '',
    headAlertPrefs: {
      inAppEnabled: true,
      emailEnabled: true,
      alertOnRoleChange: true,
      alertOnBlockOrDelete: true,
      alertOnPriceOrTax: true,
      alertOnRefunds: true,
      alertOnExports: true,
      alertOnFailedAuth: true,
    },
  });
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  // Add Head State
  const [showAddHeadModal, setShowAddHeadModal] = useState(false);
  const [headForm, setHeadForm] = useState({
    currentPassword: '',
    otp: '',
    name: '',
    email: '',
    phone: '',
    employeeId: '',
    password: '',
    sendInvite: true,
  });
  const [headOtpInfo, setHeadOtpInfo] = useState('');
  const [submittingHead, setSubmittingHead] = useState(false);
  const [issuedInviteInfo, setIssuedInviteInfo] = useState(null);

  // Create / Edit Manager State
  const [editingManagerId, setEditingManagerId] = useState(null);
  const [managerForm, setManagerForm] = useState({
    name: '',
    employeeId: '',
    email: '',
    phone: '',
    password: '',
    accountStatus: 'active',
    accessExpiresAt: '',
    roleCategories: [],
    modulePermissions: {},
    saveAsTemplate: false,
    templateName: '',
  });
  const [submittingManager, setSubmittingManager] = useState(false);

  // Custom Category Editor State
  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const [catForm, setCatForm] = useState({
    name: '',
    description: '',
    modulePermissions: {},
  });
  const [submittingCat, setSubmittingCat] = useState(false);

  // Reset Approval Result Banner
  const [issuedResetInfo, setIssuedResetInfo] = useState(null);

  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmText: 'Confirm',
    type: 'warning',
    onConfirm: null,
  });

  const loadAll = useCallback(async () => {
    if (!isHead) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const [schemaRes, staffRes, catRes, secRes, notifRes] = await Promise.all([
        api.getAccessMatrixSchema(),
        api.getStaffAccounts(),
        api.getRoleCategories(true),
        api.getSecuritySettings(),
        api.getHeadNotifications(80),
      ]);
      if (schemaRes?.success && Array.isArray(schemaRes.modules)) {
        setModules(schemaRes.modules);
      }
      if (staffRes?.success) {
        setHeads(staffRes.heads || []);
        setManagers(staffRes.managers || []);
        setActiveHeadCount(Number(staffRes.activeHeadCount || 0));
      }
      if (catRes?.success) {
        setCategories(catRes.categories || []);
      }
      if (secRes?.success && secRes.settings) {
        setSecuritySettings(secRes.settings);
      }
      if (notifRes?.success) {
        setNotifications(notifRes.notifications || []);
        setUnreadCount(Number(notifRes.unreadCount || 0));
      }
    } catch (err) {
      setFeedback({ text: 'Failed to load access control data.', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [isHead]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const effectivePreview = useMemo(() => {
    return mergeCategoriesAndOverrides(
      modules,
      categories,
      managerForm.roleCategories,
      managerForm.modulePermissions
    );
  }, [modules, categories, managerForm.roleCategories, managerForm.modulePermissions]);

  const previewVisibleModules = useMemo(() => {
    return modules.filter((m) => Boolean(effectivePreview?.[m.key]?.view));
  }, [modules, effectivePreview]);

  // Head creation OTP request
  const handleRequestHeadOtp = async () => {
    if (!headForm.currentPassword) {
      setFeedback({ text: 'Please enter your current Head password first to verify your identity.', type: 'error' });
      return;
    }
    setSubmittingHead(true);
    try {
      const res = await api.requestHeadCreationOtp({ currentPassword: headForm.currentPassword });
      if (res?.success) {
        setHeadOtpInfo(res.message);
        setFeedback({ text: res.message, type: 'success' });
      } else {
        setFeedback({ text: res?.message || 'Failed to issue Official Company Email OTP.', type: 'error' });
      }
    } finally {
      setSubmittingHead(false);
    }
  };

  const handleCreateHead = async (e) => {
    e.preventDefault();
    setSubmittingHead(true);
    try {
      const res = await api.createHeadAdmin(headForm);
      if (res?.success) {
        setFeedback({ text: res.message, type: 'success' });
        if (res.head?.invitationToken) {
          setIssuedInviteInfo({
            name: res.head.name,
            email: res.head.email,
            role: 'Head Administrator',
            token: res.head.invitationToken,
            expiresAt: res.head.invitationExpiresAt,
          });
        }
        setShowAddHeadModal(false);
        setHeadForm({ currentPassword: '', otp: '', name: '', email: '', phone: '', employeeId: '', password: '', sendInvite: true });
        setHeadOtpInfo('');
        await loadAll();
      } else {
        setFeedback({ text: res?.message || 'Head creation failed.', type: 'error' });
      }
    } finally {
      setSubmittingHead(false);
    }
  };

  // Manager Form Helpers
  const startNewManager = () => {
    setEditingManagerId(null);
    setManagerForm({
      name: '',
      employeeId: '',
      email: '',
      phone: '',
      password: '',
      accountStatus: 'active',
      accessExpiresAt: '',
      roleCategories: [],
      modulePermissions: {},
      saveAsTemplate: false,
      templateName: '',
    });
    setActiveTab('manager-editor');
  };

  const startEditManager = (mgr) => {
    setEditingManagerId(mgr._id);
    setManagerForm({
      name: mgr.name || '',
      employeeId: mgr.employeeId || '',
      email: mgr.email || '',
      phone: mgr.phone || '',
      password: '',
      accountStatus: mgr.accountStatus || 'active',
      accessExpiresAt: mgr.accessExpiresAt ? String(mgr.accessExpiresAt).slice(0, 10) : '',
      roleCategories: Array.isArray(mgr.roleCategories) ? mgr.roleCategories : [],
      modulePermissions: mgr.modulePermissions && Object.keys(mgr.modulePermissions).length > 0
        ? mgr.modulePermissions
        : {},
      saveAsTemplate: false,
      templateName: '',
    });
    setActiveTab('manager-editor');
  };

  const toggleManagerCategory = (catId) => {
    setManagerForm((prev) => {
      const exists = prev.roleCategories.includes(catId);
      const nextCats = exists
        ? prev.roleCategories.filter((c) => c !== catId)
        : [...prev.roleCategories, catId];
      return { ...prev, roleCategories: nextCats };
    });
  };

  const toggleManagerPerm = (modKey, action) => {
    setManagerForm((prev) => {
      const prevRow = prev.modulePermissions?.[modKey] || {};
      const currentVal = prevRow[action] !== undefined
        ? Boolean(prevRow[action])
        : Boolean(effectivePreview?.[modKey]?.[action]);
      const nextVal = !currentVal;
      const nextRow = { ...prevRow, [action]: nextVal };
      if (action !== 'view' && nextVal) nextRow.view = true;
      if (action === 'view' && !nextVal) {
        ACTIONS_LIST.forEach((a) => { nextRow[a] = false; });
      }
      return {
        ...prev,
        modulePermissions: { ...prev.modulePermissions, [modKey]: nextRow },
      };
    });
  };

  const setManagerRowPreset = (modKey, mode) => {
    setManagerForm((prev) => {
      const nextRow = {};
      if (mode === 'deny') {
        ACTIONS_LIST.forEach((a) => { nextRow[a] = false; });
      } else if (mode === 'view') {
        ACTIONS_LIST.forEach((a) => { nextRow[a] = a === 'view'; });
      } else if (mode === 'full') {
        ACTIONS_LIST.forEach((a) => {
          nextRow[a] = modKey === 'customers' && (a === 'delete' || a === 'approve') ? false : true;
        });
      }
      return {
        ...prev,
        modulePermissions: { ...prev.modulePermissions, [modKey]: nextRow },
      };
    });
  };

  const handleSaveManager = async (e) => {
    e.preventDefault();
    setSubmittingManager(true);
    try {
      const payload = {
        name: managerForm.name,
        employeeId: managerForm.employeeId,
        email: managerForm.email,
        phone: managerForm.phone,
        accountStatus: managerForm.accountStatus,
        accessExpiresAt: managerForm.accessExpiresAt || null,
        roleCategories: managerForm.roleCategories,
        modulePermissions: managerForm.modulePermissions,
      };
      let res;
      if (editingManagerId) {
        res = await api.updateManagerAccess(editingManagerId, payload);
      } else {
        res = await api.createManagerAccount({
          ...payload,
          password: managerForm.password,
          saveAsTemplate: managerForm.saveAsTemplate,
          templateName: managerForm.templateName,
          templatePermissions: effectivePreview,
        });
      }
      if (res?.success) {
        setFeedback({ text: res.message, type: 'success' });
        await loadAll();
        setActiveTab('directory');
      } else {
        setFeedback({ text: res?.message || 'Failed to save Manager access.', type: 'error' });
      }
    } finally {
      setSubmittingManager(false);
    }
  };

  const handleStaffLifecycle = (staff, nextStatus) => {
    setConfirmModal({
      isOpen: true,
      title: `Change status to "${nextStatus.toUpperCase()}"?`,
      message: `Account "${staff.name}" (${staff.email}) will immediately transition to ${nextStatus} and any active sessions will be logged out immediately.`,
      confirmText: `Set ${nextStatus}`,
      type: nextStatus === 'active' ? 'success' : 'warning',
      onConfirm: async () => {
        const res = await api.updateStaffStatus(staff._id, {
          status: nextStatus,
          reason: `Head status transition to ${nextStatus}`,
        });
        setConfirmModal((p) => ({ ...p, isOpen: false }));
        if (res?.success) {
          setFeedback({ text: res.message, type: 'success' });
          await loadAll();
        } else {
          setFeedback({ text: res?.message || 'Status update failed.', type: 'error' });
        }
      },
    });
  };

  const handleDeleteStaff = (staff) => {
    setConfirmModal({
      isOpen: true,
      title: `Delete ${staff.role} account permanently?`,
      message: `Remove "${staff.name}" (${staff.email}) cleanly? Audit trail & financial records will remain intact.`,
      confirmText: 'Delete Account',
      type: 'danger',
      onConfirm: async () => {
        const res = await api.deleteStaffAccount(staff._id, 'Removed by Head Administrator');
        setConfirmModal((p) => ({ ...p, isOpen: false }));
        if (res?.success) {
          setFeedback({ text: res.message, type: 'success' });
          await loadAll();
        } else {
          setFeedback({ text: res?.message || 'Deletion failed.', type: 'error' });
        }
      },
    });
  };

  const handleApproveReset = async (mgr) => {
    const res = await api.approveManagerPasswordReset(mgr._id, { expiresMinutes: 30 });
    if (res?.success) {
      setIssuedResetInfo(res);
      setFeedback({ text: res.message, type: 'success' });
      await loadAll();
    } else {
      setFeedback({ text: res?.message || 'Could not authorize password reset.', type: 'error' });
    }
  };

  // Custom Category Handlers
  const startNewCategory = () => {
    setEditingCategoryId(null);
    setCatForm({ name: '', description: '', modulePermissions: buildEmptyMatrix(modules) });
  };

  const startEditCategory = (cat) => {
    setEditingCategoryId(cat._id);
    setCatForm({
      name: cat.name || '',
      description: cat.description || '',
      modulePermissions: cat.modulePermissions || buildEmptyMatrix(modules),
    });
  };

  const toggleCatPerm = (modKey, action) => {
    setCatForm((prev) => {
      const row = prev.modulePermissions?.[modKey] || {};
      const nextVal = !row[action];
      const nextRow = { ...row, [action]: nextVal };
      if (action !== 'view' && nextVal) nextRow.view = true;
      if (action === 'view' && !nextVal) {
        ACTIONS_LIST.forEach((a) => { nextRow[a] = false; });
      }
      return { ...prev, modulePermissions: { ...prev.modulePermissions, [modKey]: nextRow } };
    });
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    setSubmittingCat(true);
    try {
      const res = editingCategoryId
        ? await api.updateRoleCategory(editingCategoryId, catForm)
        : await api.createRoleCategory(catForm);
      if (res?.success) {
        setFeedback({ text: res.message, type: 'success' });
        startNewCategory();
        await loadAll();
      } else {
        setFeedback({ text: res?.message || 'Category save failed.', type: 'error' });
      }
    } finally {
      setSubmittingCat(false);
    }
  };

  const handleToggleArchiveCategory = async (cat) => {
    const res = await api.updateRoleCategory(cat._id, { isArchived: !cat.isArchived });
    if (res?.success) {
      setFeedback({ text: `Category "${cat.name}" ${!cat.isArchived ? 'archived' : 'restored'}.`, type: 'success' });
      await loadAll();
    } else {
      setFeedback({ text: res?.message || 'Failed to update category.', type: 'error' });
    }
  };

  const handleSaveSecuritySettings = async (e) => {
    e.preventDefault();
    const res = await api.updateSecuritySettings(securitySettings);
    if (res?.success) {
      setFeedback({ text: res.message, type: 'success' });
      setSecuritySettings(res.settings);
    } else {
      setFeedback({ text: res?.message || 'Failed to save security settings.', type: 'error' });
    }
  };

  const handleMarkNotifRead = async (id) => {
    await api.markHeadNotificationRead(id);
    setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
  };

  const handleMarkAllRead = async () => {
    await api.markAllHeadNotificationsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  if (!isHead) {
    return (
      <>
        <AdminHeader title="Access Control & Hierarchy" subtitle="Restricted to Head Administrators" />
        <main className="p-6 max-w-2xl mx-auto">
          <div className="bg-white rounded-3xl border border-red-200 p-8 text-center shadow-sm">
            <ShieldCheck className="w-12 h-12 text-red-500 mx-auto mb-3" />
            <h2 className="font-serif text-xl font-bold text-[#01422e] mb-2">Head Administrator Access Required</h2>
            <p className="text-sm text-stone-600">
              Managers cannot view or alter hierarchy, roles, staff accounts, or system permissions. Contact a Head Administrator for duty changes.
            </p>
          </div>
        </main>
      </>
    );
  }

  const pendingResetManagers = managers.filter((m) => m.resetRequest?.requested);

  return (
    <>
      <AdminHeader
        title="Admin Hierarchy & Access Control"
        subtitle="Manage Head Administrators, unlimited Manager duty categories, action-level permissions & security alerts"
      />

      <main className="p-4 sm:p-6 lg:p-8 space-y-6">
        {feedback.text && (
          <FeedbackBanner feedback={feedback} onClose={() => setFeedback({ text: '', type: '' })} />
        )}

        {/* Top Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-[#dfcbba] p-4 shadow-2xs">
            <p className="text-[11px] font-bold text-stone-500 uppercase">Active Heads</p>
            <p className="text-2xl font-serif font-bold text-[#01422e] mt-1">{activeHeadCount}</p>
            <p className="text-[11px] text-emerald-700 mt-0.5">Official email OTP protected</p>
          </div>
          <div className="bg-white rounded-2xl border border-[#dfcbba] p-4 shadow-2xs">
            <p className="text-[11px] font-bold text-stone-500 uppercase">Managers</p>
            <p className="text-2xl font-serif font-bold text-[#01422e] mt-1">{managers.length}</p>
            <p className="text-[11px] text-stone-500 mt-0.5">
              {managers.filter((m) => m.accountStatus === 'active').length} active • default-deny matrix
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-[#dfcbba] p-4 shadow-2xs">
            <p className="text-[11px] font-bold text-stone-500 uppercase">Reset Requests</p>
            <p className="text-2xl font-serif font-bold text-amber-700 mt-1">{pendingResetManagers.length}</p>
            <p className="text-[11px] text-stone-500 mt-0.5">Head-approved reset tokens</p>
          </div>
          <div className="bg-white rounded-2xl border border-[#dfcbba] p-4 shadow-2xs">
            <p className="text-[11px] font-bold text-stone-500 uppercase">Unread Alerts</p>
            <p className="text-2xl font-serif font-bold text-rose-700 mt-1">{unreadCount}</p>
            <p className="text-[11px] text-stone-500 mt-0.5">Real-time governance notices</p>
          </div>
        </div>

        {/* Navigation Tabs + Primary Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-[#dfcbba] shadow-2xs">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'directory', label: 'Heads & Managers', icon: Users },
              { id: 'manager-editor', label: editingManagerId ? 'Edit Manager Matrix' : 'Create Manager', icon: UserPlus },
              { id: 'categories', label: 'Custom Categories', icon: Layers },
              { id: 'security', label: `Security & Alerts${unreadCount ? ` (${unreadCount})` : ''}`, icon: Bell },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                    activeTab === t.id
                      ? 'bg-[#01422e] text-white shadow-sm'
                      : 'bg-[#fcfbf9] text-stone-700 hover:bg-agri-cream border border-[#dfcbba]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowAddHeadModal(true)}
              className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              + Add Head
            </button>
            <button
              onClick={startNewManager}
              className="px-3.5 py-2 rounded-xl bg-[#01422e] hover:bg-agri-green-light text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5 text-agri-gold" />
              + Create Manager
            </button>
          </div>
        </div>

        {/* Issued Expiring Invitation Token Banner */}
        {issuedInviteInfo && (
          <div className="bg-emerald-50 border border-emerald-300 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs space-y-1">
              <p className="font-bold text-emerald-900">
                Expiring Activation Invitation Issued for {issuedInviteInfo.name} ({issuedInviteInfo.role})
              </p>
              <p className="text-emerald-800">
                Expires at {new Date(issuedInviteInfo.expiresAt).toLocaleString('en-IN')}. Share securely; recipient opens &quot;Activate Invitation Token?&quot; on /admin to set their private password &amp; enroll MFA.
              </p>
              <div className="font-mono text-xs bg-white px-3 py-1.5 rounded-lg border border-emerald-200 inline-block mt-1">
                {issuedInviteInfo.token}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(issuedInviteInfo.token);
                  setFeedback({ text: 'Invitation token copied to clipboard.', type: 'success' });
                }}
                className="px-3 py-1.5 rounded-lg bg-[#01422e] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" /> Copy Invite
              </button>
              <button
                onClick={() => setIssuedInviteInfo(null)}
                className="px-3 py-1.5 rounded-lg bg-white border border-emerald-300 text-xs font-semibold cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Issued Reset Token Modal/Banner */}
        {issuedResetInfo && (
          <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs space-y-1">
              <p className="font-bold text-amber-900">
                Single-Use Password Reset Token Approved for {issuedResetInfo.name} ({issuedResetInfo.email})
              </p>
              <p className="text-amber-800">
                Expires at {new Date(issuedResetInfo.expiresAt).toLocaleString('en-IN')}. Share this token securely; manager uses &quot;Have Manager Reset Token?&quot; on the admin login portal.
              </p>
              <div className="font-mono text-xs bg-white px-3 py-1.5 rounded-lg border border-amber-200 inline-block mt-1">
                {issuedResetInfo.resetToken}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(issuedResetInfo.resetToken);
                  setFeedback({ text: 'Reset token copied to clipboard.', type: 'success' });
                }}
                className="px-3 py-1.5 rounded-lg bg-amber-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" /> Copy Token
              </button>
              <button
                onClick={() => setIssuedResetInfo(null)}
                className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-xs font-semibold cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* TAB 1: HEADS & MANAGERS DIRECTORY */}
        {activeTab === 'directory' && (
          <div className="space-y-6">
            {/* Heads Card */}
            <div className="bg-white rounded-3xl border border-[#dfcbba] overflow-hidden shadow-2xs">
              <div className="px-6 py-4 bg-[#faf7f2] border-b border-[#dfcbba] flex items-center justify-between">
                <div>
                  <h2 className="font-serif font-bold text-base text-[#01422e]">Head Administrators ({heads.length})</h2>
                  <p className="text-[11px] text-stone-500">Full unrestricted store & security authority. At least one active Head is always protected.</p>
                </div>
                <button onClick={loadAll} className="p-2 rounded-xl border border-[#dfcbba] bg-white hover:bg-stone-50 text-stone-600 cursor-pointer">
                  <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#fcfbf9] border-b border-stone-200 text-stone-600 uppercase text-[10px]">
                    <tr>
                      <th className="px-5 py-3">Head Admin</th>
                      <th className="px-5 py-3">Employee ID</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3">Created By</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {heads.map((h) => {
                      const isSelf = String(h._id) === String(currentActor?._id);
                      const isLastActive = activeHeadCount <= 1 && h.accountStatus === 'active';
                      return (
                        <tr key={h._id} className="hover:bg-[#fcfbf9]">
                          <td className="px-5 py-3.5">
                            <div className="font-bold text-[#01422e]">{h.name} {isSelf && <span className="text-[10px] text-amber-700">(You)</span>}</div>
                            <div className="text-stone-500">{h.email}</div>
                          </td>
                          <td className="px-5 py-3.5 font-mono text-stone-600">{h.employeeId || 'HEAD'}</td>
                          <td className="px-5 py-3.5">
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase ${STATUS_BADGES[h.accountStatus] || STATUS_BADGES.active}`}>
                              {h.accountStatus}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-stone-500">{h.createdByName || 'Bootstrap'}</td>
                          <td className="px-5 py-3.5 text-right space-x-2">
                            {h.accountStatus === 'active' ? (
                              <button
                                disabled={isLastActive}
                                onClick={() => handleStaffLifecycle(h, 'suspended')}
                                title={isLastActive ? 'Last active Head cannot be suspended' : 'Suspend Head'}
                                className="px-2.5 py-1 rounded-lg border border-amber-300 text-amber-800 hover:bg-amber-50 disabled:opacity-40 cursor-pointer text-[11px] font-semibold"
                              >
                                Suspend
                              </button>
                            ) : (
                              <button
                                onClick={() => handleStaffLifecycle(h, 'active')}
                                className="px-2.5 py-1 rounded-lg border border-emerald-300 text-emerald-700 hover:bg-emerald-50 cursor-pointer text-[11px] font-semibold"
                              >
                                Activate
                              </button>
                            )}
                            <button
                              disabled={isSelf || isLastActive}
                              onClick={() => handleDeleteStaff(h)}
                              className="px-2.5 py-1 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 disabled:opacity-40 cursor-pointer text-[11px] font-semibold"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Managers Card */}
            <div className="bg-white rounded-3xl border border-[#dfcbba] overflow-hidden shadow-2xs">
              <div className="px-6 py-4 bg-[#faf7f2] border-b border-[#dfcbba]">
                <h2 className="font-serif font-bold text-base text-[#01422e]">Manager Accounts ({managers.length})</h2>
                <p className="text-[11px] text-stone-500">Strict default-deny RBAC: managers only access modules & buttons explicitly granted below.</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#fcfbf9] border-b border-stone-200 text-stone-600 uppercase text-[10px]">
                    <tr>
                      <th className="px-5 py-3">Manager & ID</th>
                      <th className="px-5 py-3">Assigned Modules</th>
                      <th className="px-5 py-3">Status & Expiry</th>
                      <th className="px-5 py-3">Reset Status</th>
                      <th className="px-5 py-3 text-right">Governance Controls</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {managers.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-6 py-8 text-center text-stone-500">
                          No Manager accounts created yet. Click <strong>+ Create Manager</strong> to provision role-based staff access.
                        </td>
                      </tr>
                    ) : (
                      managers.map((m) => (
                        <tr key={m._id} className="hover:bg-[#fcfbf9]">
                          <td className="px-5 py-3.5">
                            <div className="font-bold text-[#01422e]">{m.name}</div>
                            <div className="text-stone-500">{m.email} {m.phone ? `• ${m.phone}` : ''}</div>
                            {m.employeeId && <span className="inline-block mt-0.5 text-[10px] font-mono bg-stone-100 px-1.5 py-0.5 rounded">{m.employeeId}</span>}
                          </td>
                          <td className="px-5 py-3.5 max-w-xs">
                            <div className="flex flex-wrap gap-1">
                              {(m.assignedModules || []).length === 0 ? (
                                <span className="text-[10px] font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded-full">0 Modules (All Denied)</span>
                              ) : (
                                (m.assignedModules || []).map((mod) => (
                                  <span key={mod} className="text-[10px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-full">
                                    {mod}
                                  </span>
                                ))
                              )}
                            </div>
                          </td>
                          <td className="px-5 py-3.5">
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase ${STATUS_BADGES[m.accountStatus] || STATUS_BADGES.active}`}>
                              {m.accountStatus}
                            </span>
                            {m.accessExpiresAt && (
                              <div className="text-[10px] text-stone-500 mt-1">
                                Expires: {new Date(m.accessExpiresAt).toLocaleDateString('en-IN')}
                              </div>
                            )}
                          </td>
                          <td className="px-5 py-3.5">
                            {m.resetRequest?.requested ? (
                              <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                                Reset Requested
                              </span>
                            ) : m.resetRequest?.hasApprovedToken ? (
                              <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full">
                                Token Active
                              </span>
                            ) : (
                              <span className="text-[11px] text-stone-400">Normal</span>
                            )}
                          </td>
                          <td className="px-5 py-3.5 text-right whitespace-nowrap space-x-1.5">
                            <button
                              onClick={() => startEditManager(m)}
                              className="px-2.5 py-1 rounded-lg bg-[#01422e] text-white text-[11px] font-semibold hover:bg-agri-green-light cursor-pointer"
                            >
                              Edit Matrix
                            </button>
                            <button
                              onClick={() => handleApproveReset(m)}
                              className="px-2.5 py-1 rounded-lg border border-blue-200 text-blue-700 hover:bg-blue-50 text-[11px] font-semibold cursor-pointer"
                            >
                              Approve Reset
                            </button>
                            {m.accountStatus === 'active' ? (
                              <button
                                onClick={() => handleStaffLifecycle(m, 'suspended')}
                                className="px-2.5 py-1 rounded-lg border border-amber-300 text-amber-800 hover:bg-amber-50 text-[11px] font-semibold cursor-pointer"
                              >
                                Suspend
                              </button>
                            ) : (
                              <button
                                onClick={() => handleStaffLifecycle(m, 'active')}
                                className="px-2.5 py-1 rounded-lg border border-emerald-300 text-emerald-700 hover:bg-emerald-50 text-[11px] font-semibold cursor-pointer"
                              >
                                Activate
                              </button>
                            )}
                            <button
                              onClick={() => handleStaffLifecycle(m, 'blocked')}
                              className="px-2 py-1 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-[11px] font-semibold cursor-pointer"
                            >
                              Block
                            </button>
                            <button
                              onClick={() => handleDeleteStaff(m)}
                              className="px-2 py-1 rounded-lg bg-red-600 text-white hover:bg-red-700 text-[11px] font-semibold cursor-pointer"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: CREATE / EDIT MANAGER & PERMISSION MATRIX */}
        {activeTab === 'manager-editor' && (
          <form onSubmit={handleSaveManager} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white rounded-3xl border border-[#dfcbba] p-6 space-y-4 shadow-2xs">
                <h2 className="font-serif font-bold text-base text-[#01422e]">
                  {editingManagerId ? 'Update Manager Profile & Permissions' : 'Create New Manager Account'}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block font-bold text-stone-700 mb-1">Employee Name *</label>
                    <input
                      type="text"
                      value={managerForm.name}
                      onChange={(e) => setManagerForm((p) => ({ ...p, name: e.target.value }))}
                      placeholder="e.g. Priya Sharma"
                      className="w-full px-3 py-2.5 rounded-xl border border-[#dfcbba]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-stone-700 mb-1">Employee ID</label>
                    <input
                      type="text"
                      value={managerForm.employeeId}
                      onChange={(e) => setManagerForm((p) => ({ ...p, employeeId: e.target.value }))}
                      placeholder="AGR-EMP-001"
                      className="w-full px-3 py-2.5 rounded-xl border border-[#dfcbba] font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-stone-700 mb-1">Individual Email *</label>
                    <input
                      type="email"
                      value={managerForm.email}
                      disabled={Boolean(editingManagerId)}
                      onChange={(e) => setManagerForm((p) => ({ ...p, email: e.target.value }))}
                      placeholder="priya@agrivedam.com"
                      className="w-full px-3 py-2.5 rounded-xl border border-[#dfcbba] disabled:bg-stone-100"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-stone-700 mb-1">Mobile Number</label>
                    <input
                      type="text"
                      value={managerForm.phone}
                      onChange={(e) => setManagerForm((p) => ({ ...p, phone: e.target.value }))}
                      placeholder="+91 98XXXXXXXX"
                      className="w-full px-3 py-2.5 rounded-xl border border-[#dfcbba]"
                    />
                  </div>
                  {!editingManagerId && (
                    <div>
                      <label className="block font-bold text-stone-700 mb-1">Initial Temporary Password *</label>
                      <input
                        type="password"
                        value={managerForm.password}
                        onChange={(e) => setManagerForm((p) => ({ ...p, password: e.target.value }))}
                        placeholder="Minimum 6 characters"
                        minLength={6}
                        className="w-full px-3 py-2.5 rounded-xl border border-[#dfcbba]"
                        required
                      />
                    </div>
                  )}
                  <div>
                    <label className="block font-bold text-stone-700 mb-1">Account Status</label>
                    <select
                      value={managerForm.accountStatus}
                      onChange={(e) => setManagerForm((p) => ({ ...p, accountStatus: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-xl border border-[#dfcbba] bg-white"
                    >
                      <option value="active">Active</option>
                      <option value="suspended">Suspended</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-stone-700 mb-1">Access Expiry Date (Optional)</label>
                    <input
                      type="date"
                      value={managerForm.accessExpiresAt}
                      onChange={(e) => setManagerForm((p) => ({ ...p, accessExpiresAt: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-xl border border-[#dfcbba]"
                    />
                  </div>
                </div>

                {/* Multi-Category Selection */}
                <div className="pt-3 border-t border-stone-100">
                  <label className="block text-xs font-bold text-stone-700 mb-2">
                    Assigned Duty Categories (Multi-select merges category grants)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {categories.filter((c) => !c.isArchived).length === 0 ? (
                      <span className="text-xs text-stone-400">No custom categories created yet (assign custom matrix directly below or create categories in Tab 3).</span>
                    ) : (
                      categories
                        .filter((c) => !c.isArchived)
                        .map((cat) => {
                          const checked = managerForm.roleCategories.includes(cat._id) || managerForm.roleCategories.includes(cat.slug);
                          return (
                            <button
                              type="button"
                              key={cat._id}
                              onClick={() => toggleManagerCategory(cat._id)}
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                                checked
                                  ? 'bg-[#01422e] text-white border-[#01422e]'
                                  : 'bg-[#fcfbf9] text-stone-700 border-[#dfcbba]'
                              }`}
                            >
                              {checked ? '✓ ' : '+ '}
                              {cat.name}
                            </button>
                          );
                        })
                    )}
                  </div>
                </div>

                {!editingManagerId && (
                  <div className="pt-3 border-t border-stone-100 flex flex-col sm:flex-row sm:items-center gap-3 text-xs">
                    <label className="inline-flex items-center gap-2 font-bold text-stone-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={managerForm.saveAsTemplate}
                        onChange={(e) => setManagerForm((p) => ({ ...p, saveAsTemplate: e.target.checked }))}
                      />
                      Save this permission matrix as reusable Category Template
                    </label>
                    {managerForm.saveAsTemplate && (
                      <input
                        type="text"
                        value={managerForm.templateName}
                        onChange={(e) => setManagerForm((p) => ({ ...p, templateName: e.target.value }))}
                        placeholder="e.g. Accounts Specialist"
                        className="px-3 py-1.5 rounded-xl border border-[#dfcbba] flex-1"
                        required
                      />
                    )}
                  </div>
                )}
              </div>

              {/* Granular Module Permission Matrix */}
              <div className="bg-white rounded-3xl border border-[#dfcbba] overflow-hidden shadow-2xs">
                <div className="px-6 py-4 bg-[#faf7f2] border-b border-[#dfcbba]">
                  <h3 className="font-serif font-bold text-base text-[#01422e]">Action-Level Module Permission Matrix</h3>
                  <p className="text-[11px] text-stone-500">Default state is Deny. Customers Delete/Block & Hierarchy changes remain strictly Head-only.</p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[#fcfbf9] border-b border-stone-200 text-stone-600 uppercase text-[10px]">
                      <tr>
                        <th className="px-4 py-3">Module</th>
                        {ACTIONS_LIST.map((a) => (
                          <th key={a} className="px-3 py-3 text-center">{a}</th>
                        ))}
                        <th className="px-3 py-3 text-right">Quick</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {modules.map((mod) => {
                        const row = effectivePreview?.[mod.key] || {};
                        return (
                          <tr key={mod.key} className="hover:bg-[#fcfbf9]">
                            <td className="px-4 py-3">
                              <div className="font-bold text-[#01422e]">{mod.label}</div>
                              <div className="text-[10px] text-stone-500">{mod.description}</div>
                            </td>
                            {ACTIONS_LIST.map((action) => {
                              const locked = mod.key === 'customers' && (action === 'delete' || action === 'approve');
                              return (
                                <td key={action} className="px-3 py-3 text-center">
                                  <input
                                    type="checkbox"
                                    disabled={locked}
                                    checked={Boolean(row[action])}
                                    onChange={() => toggleManagerPerm(mod.key, action)}
                                    className="w-4 h-4 accent-[#01422e] cursor-pointer disabled:opacity-30"
                                  />
                                </td>
                              );
                            })}
                            <td className="px-3 py-3 text-right whitespace-nowrap space-x-1">
                              <button
                                type="button"
                                onClick={() => setManagerRowPreset(mod.key, 'deny')}
                                className="px-2 py-0.5 rounded bg-stone-100 text-[10px] font-bold text-stone-700 cursor-pointer"
                              >
                                Deny
                              </button>
                              <button
                                type="button"
                                onClick={() => setManagerRowPreset(mod.key, 'view')}
                                className="px-2 py-0.5 rounded bg-blue-50 text-[10px] font-bold text-blue-700 cursor-pointer"
                              >
                                View
                              </button>
                              <button
                                type="button"
                                onClick={() => setManagerRowPreset(mod.key, 'full')}
                                className="px-2 py-0.5 rounded bg-emerald-50 text-[10px] font-bold text-emerald-700 cursor-pointer"
                              >
                                Full
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Live Effective-Access & Restricted Dashboard Preview */}
            <div className="space-y-4">
              <div className="bg-[#01422e] text-white rounded-3xl p-6 shadow-md space-y-4 sticky top-4">
                <div className="flex items-center gap-2 text-agri-gold text-xs font-bold uppercase tracking-wider">
                  <Eye className="w-4 h-4" /> Restricted Dashboard Preview
                </div>
                <p className="text-xs text-white/80">
                  Only the modules listed below will appear in this Manager&apos;s sidebar and dashboard shortcuts:
                </p>
                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                  {previewVisibleModules.length === 0 ? (
                    <div className="p-4 rounded-2xl bg-white/10 text-xs text-red-200 border border-red-400/30">
                      All modules denied — Manager will see an empty restricted workspace until permissions are granted.
                    </div>
                  ) : (
                    previewVisibleModules.map((mod) => {
                      const grantedActions = ACTIONS_LIST.filter((a) => effectivePreview?.[mod.key]?.[a]);
                      return (
                        <div key={mod.key} className="p-3 rounded-2xl bg-white/10 border border-white/15">
                          <div className="text-xs font-bold text-white">{mod.label}</div>
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {grantedActions.map((a) => (
                              <span key={a} className="px-1.5 py-0.5 rounded bg-agri-gold text-[#01422e] text-[9px] font-extrabold uppercase">
                                {a}
                              </span>
                            ))}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="pt-3 border-t border-white/15 flex flex-col gap-2">
                  <button
                    type="submit"
                    disabled={submittingManager}
                    className="w-full py-3 rounded-xl bg-agri-gold text-[#01422e] font-extrabold text-xs hover:brightness-105 cursor-pointer disabled:opacity-50"
                  >
                    {submittingManager
                      ? 'Saving Access...'
                      : editingManagerId
                        ? 'Save Matrix & Apply Immediately'
                        : 'Create Manager & Send Invitation'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('directory')}
                    className="w-full py-2 rounded-xl bg-white/10 text-white text-xs font-semibold hover:bg-white/20 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </form>
        )}

        {/* TAB 3: CUSTOM DUTY CATEGORIES */}
        {activeTab === 'categories' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white rounded-3xl border border-[#dfcbba] p-5 space-y-3 shadow-2xs">
              <div className="flex items-center justify-between">
                <h2 className="font-serif font-bold text-base text-[#01422e]">Custom Role Categories ({categories.length})</h2>
                <button
                  onClick={startNewCategory}
                  className="px-2.5 py-1 rounded-lg bg-[#01422e] text-white text-[11px] font-bold cursor-pointer"
                >
                  + New
                </button>
              </div>
              <div className="space-y-2.5">
                {categories.map((c) => (
                  <div key={c._id} className={`p-3 rounded-2xl border ${c.isArchived ? 'bg-stone-50 border-stone-200 opacity-70' : 'bg-[#fcfbf9] border-[#dfcbba]'}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-xs text-[#01422e]">
                          {c.name} {c.isArchived && <span className="text-[10px] text-stone-500">(Archived)</span>}
                        </div>
                        <div className="text-[11px] text-stone-500">{c.description || 'Reusable manager duty template'}</div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => startEditCategory(c)}
                          className="p-1.5 rounded-lg bg-white border border-[#dfcbba] text-stone-700 hover:bg-stone-50 cursor-pointer"
                          title="Edit Category"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleToggleArchiveCategory(c)}
                          className="p-1.5 rounded-lg bg-white border border-[#dfcbba] text-amber-700 hover:bg-amber-50 cursor-pointer"
                          title={c.isArchived ? 'Restore Category' : 'Archive Category'}
                        >
                          {c.isArchived ? <RotateCcw className="w-3.5 h-3.5" /> : <Archive className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
                {categories.length === 0 && (
                  <p className="text-xs text-stone-500 py-4 text-center">No categories yet. Create templates like Accounts, Inventory, Operations, or Content.</p>
                )}
              </div>
            </div>

            <form onSubmit={handleSaveCategory} className="lg:col-span-2 bg-white rounded-3xl border border-[#dfcbba] p-6 space-y-4 shadow-2xs">
              <h3 className="font-serif font-bold text-base text-[#01422e]">
                {editingCategoryId ? `Edit Category "${catForm.name}"` : 'Create Unlimited Custom Category'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">Category Name *</label>
                  <input
                    type="text"
                    value={catForm.name}
                    onChange={(e) => setCatForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="e.g. Accounts, Dispatch, Marketing"
                    className="w-full px-3 py-2.5 rounded-xl border border-[#dfcbba]"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-stone-700 mb-1">Description</label>
                  <input
                    type="text"
                    value={catForm.description}
                    onChange={(e) => setCatForm((p) => ({ ...p, description: e.target.value }))}
                    placeholder="Scope & team duties"
                    className="w-full px-3 py-2.5 rounded-xl border border-[#dfcbba]"
                  />
                </div>
              </div>

              <div className="overflow-x-auto border border-[#dfcbba] rounded-2xl">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#faf7f2] border-b border-[#dfcbba] text-stone-600 uppercase text-[10px]">
                    <tr>
                      <th className="px-4 py-2.5">Module</th>
                      {ACTIONS_LIST.map((a) => (
                        <th key={a} className="px-3 py-2.5 text-center">{a}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {modules.map((mod) => (
                      <tr key={mod.key}>
                        <td className="px-4 py-2.5 font-bold text-[#01422e]">{mod.label}</td>
                        {ACTIONS_LIST.map((a) => (
                          <td key={a} className="px-3 py-2.5 text-center">
                            <input
                              type="checkbox"
                              disabled={mod.key === 'customers' && (a === 'delete' || a === 'approve')}
                              checked={Boolean(catForm.modulePermissions?.[mod.key]?.[a])}
                              onChange={() => toggleCatPerm(mod.key, a)}
                              className="w-4 h-4 accent-[#01422e] cursor-pointer disabled:opacity-30"
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <button
                type="submit"
                disabled={submittingCat}
                className="px-5 py-2.5 rounded-xl bg-[#01422e] hover:bg-agri-green-light text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {submittingCat ? 'Saving...' : editingCategoryId ? 'Update Category & Sync Managers' : 'Save Custom Category'}
              </button>
            </form>
          </div>
        )}

        {/* TAB 4: SECURITY SETTINGS & HEAD NOTIFICATIONS */}
        {activeTab === 'security' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form onSubmit={handleSaveSecuritySettings} className="bg-white rounded-3xl border border-[#dfcbba] p-6 space-y-4 shadow-2xs">
              <h2 className="font-serif font-bold text-base text-[#01422e]">Official Company Email & Head Alerts</h2>
              <div className="text-xs">
                <label className="block font-bold text-stone-700 mb-1">Registered Official Company Email (Receives Head Creation OTPs)</label>
                <input
                  type="email"
                  value={securitySettings.officialCompanyEmail || ''}
                  onChange={(e) => setSecuritySettings((p) => ({ ...p, officialCompanyEmail: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#dfcbba]"
                  required
                />
              </div>
              <div className="space-y-2.5 pt-2 border-t border-stone-100 text-xs">
                <p className="font-bold text-stone-700">Automated Head Notification Triggers</p>
                {[
                  { key: 'inAppEnabled', label: 'Enable In-App Head Alert Feed' },
                  { key: 'emailEnabled', label: 'Enable Email Alerts to Active Heads for Critical Events' },
                  { key: 'alertOnRoleChange', label: 'Privilege / Role / Head Account Changes' },
                  { key: 'alertOnBlockOrDelete', label: 'Staff / Customer Blocks, Suspensions & Deletions' },
                  { key: 'alertOnPriceOrTax', label: 'Product Pricing, Tax & GST Updates' },
                  { key: 'alertOnRefunds', label: 'Return Approvals & Refund Issuance' },
                  { key: 'alertOnExports', label: 'Sensitive Report & Statement Exports' },
                  { key: 'alertOnFailedAuth', label: 'Unauthorized Access Denials & Failed Login Attempts' },
                ].map((item) => (
                  <label key={item.key} className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(securitySettings.headAlertPrefs?.[item.key])}
                      onChange={(e) =>
                        setSecuritySettings((p) => ({
                          ...p,
                          headAlertPrefs: { ...(p.headAlertPrefs || {}), [item.key]: e.target.checked },
                        }))
                      }
                      className="w-4 h-4 accent-[#01422e]"
                    />
                    <span className="text-stone-700 font-medium">{item.label}</span>
                  </label>
                ))}
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#01422e] hover:bg-agri-green-light text-white text-xs font-bold cursor-pointer"
              >
                Save Security & Alert Preferences
              </button>
            </form>

            <div className="bg-white rounded-3xl border border-[#dfcbba] p-6 space-y-4 shadow-2xs">
              <div className="flex items-center justify-between">
                <h2 className="font-serif font-bold text-base text-[#01422e]">Head Alert Center</h2>
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllRead}
                    className="px-3 py-1 rounded-lg bg-[#fcfbf9] border border-[#dfcbba] text-xs font-bold text-[#01422e] cursor-pointer"
                  >
                    Mark All Read
                  </button>
                )}
              </div>
              <div className="space-y-2.5 max-h-[480px] overflow-y-auto pr-1">
                {notifications.length === 0 ? (
                  <p className="text-xs text-stone-500 text-center py-8">No security notifications recorded yet.</p>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n._id || n.notificationId}
                      className={`p-3.5 rounded-2xl border text-xs ${
                        n.isRead ? 'bg-stone-50 border-stone-200 opacity-75' : 'bg-amber-50/50 border-amber-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className={`inline-block text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full mr-2 ${
                            n.severity === 'critical' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800'
                          }`}>
                            {n.severity}
                          </span>
                          <span className="font-bold text-[#01422e]">{n.title}</span>
                          <p className="text-stone-600 mt-1">{n.message}</p>
                          <p className="text-[10px] text-stone-400 mt-1">
                            Actor: {n.actorName} ({n.actorRole || 'system'}) • {new Date(n.createdAt).toLocaleString('en-IN')}
                          </p>
                        </div>
                        {!n.isRead && (
                          <button
                            onClick={() => handleMarkNotifRead(n._id)}
                            className="px-2 py-1 rounded bg-white border border-amber-300 text-[10px] font-bold text-amber-900 cursor-pointer shrink-0"
                          >
                            Mark Read
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ADD HEAD MODAL */}
      {showAddHeadModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 border border-[#dfcbba] shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif font-bold text-lg text-[#01422e]">Create New Head Administrator</h3>
              <button onClick={() => setShowAddHeadModal(false)} className="text-stone-400 hover:text-stone-700 cursor-pointer">
                ✕
              </button>
            </div>
            <p className="text-xs text-stone-600">
              Creating an additional Head requires your current Head password plus a single-use OTP sent to <strong>{securitySettings.officialCompanyEmail}</strong>.
            </p>
            <form onSubmit={handleCreateHead} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-stone-700 mb-1">Your Current Head Password (Re-auth) *</label>
                <div className="flex gap-2">
                  <input
                    type="password"
                    value={headForm.currentPassword}
                    onChange={(e) => setHeadForm((p) => ({ ...p, currentPassword: e.target.value }))}
                    className="flex-1 px-3 py-2 rounded-xl border border-[#dfcbba]"
                    required
                  />
                  <button
                    type="button"
                    onClick={handleRequestHeadOtp}
                    disabled={submittingHead}
                    className="px-3 py-2 rounded-xl bg-amber-600 text-white font-bold cursor-pointer disabled:opacity-50"
                  >
                    Send Official OTP
                  </button>
                </div>
                {headOtpInfo && <p className="text-[11px] text-emerald-700 mt-1 font-semibold">{headOtpInfo}</p>}
              </div>
              <div>
                <label className="block font-bold text-stone-700 mb-1">Official Company Email OTP *</label>
                <input
                  type="text"
                  value={headForm.otp}
                  onChange={(e) => setHeadForm((p) => ({ ...p, otp: e.target.value }))}
                  placeholder="6-digit OTP"
                  className="w-full px-3 py-2 rounded-xl border border-[#dfcbba] font-mono text-center tracking-widest font-bold"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">New Head Name *</label>
                  <input
                    type="text"
                    value={headForm.name}
                    onChange={(e) => setHeadForm((p) => ({ ...p, name: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-[#dfcbba]"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-stone-700 mb-1">Employee ID</label>
                  <input
                    type="text"
                    value={headForm.employeeId}
                    onChange={(e) => setHeadForm((p) => ({ ...p, employeeId: e.target.value }))}
                    placeholder="AGR-HEAD-002"
                    className="w-full px-3 py-2 rounded-xl border border-[#dfcbba]"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold text-stone-700 mb-1">New Head Email *</label>
                <input
                  type="email"
                  value={headForm.email}
                  onChange={(e) => setHeadForm((p) => ({ ...p, email: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-[#dfcbba]"
                  required
                />
              </div>
              <div>
                <label className="inline-flex items-center gap-2 font-bold text-stone-700 cursor-pointer mb-2">
                  <input
                    type="checkbox"
                    checked={Boolean(headForm.sendInvite)}
                    onChange={(e) => setHeadForm((p) => ({ ...p, sendInvite: e.target.checked }))}
                  />
                  Issue expiring activation invitation (new Head sets own private password)
                </label>
                {!headForm.sendInvite && (
                  <>
                    <label className="block font-bold text-stone-700 mb-1">New Head Password *</label>
                    <input
                      type="password"
                      value={headForm.password}
                      onChange={(e) => setHeadForm((p) => ({ ...p, password: e.target.value }))}
                      minLength={6}
                      className="w-full px-3 py-2 rounded-xl border border-[#dfcbba]"
                      required={!headForm.sendInvite}
                    />
                  </>
                )}
              </div>
              <button
                type="submit"
                disabled={submittingHead}
                className="w-full py-2.5 rounded-xl bg-[#01422e] text-white font-bold cursor-pointer disabled:opacity-50"
              >
                {submittingHead ? 'Verifying & Activating...' : 'Verify OTP & Create Head'}
              </button>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmText={confirmModal.confirmText}
        type={confirmModal.type}
        onConfirm={confirmModal.onConfirm}
        onCancel={() => setConfirmModal((p) => ({ ...p, isOpen: false }))}
      />
    </>
  );
}
