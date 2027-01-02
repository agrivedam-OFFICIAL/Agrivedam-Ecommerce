"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { api } from '../../lib/api';
import {
  BLOG_LAYOUT_STYLES,
  IMAGE_RATIO_OPTIONS,
  createDefaultBlogLayout,
  normalizeBlogLayout,
} from '../../lib/blogLayout';
import BlogJournalClient from '../blog/BlogJournalClient';
import {
  GripVertical,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Save,
  Send,
  RotateCcw,
  Monitor,
  Tablet,
  Smartphone,
  X,
  CheckCircle2,
  Settings2,
} from 'lucide-react';

function LayoutWireframeIcon({ id }) {
  if (id === 'grid2') {
    return (
      <div className="grid grid-cols-2 gap-1 w-10 h-6">
        <div className="rounded-[2px] bg-current opacity-80" />
        <div className="rounded-[2px] bg-current opacity-80" />
      </div>
    );
  }
  if (id === 'grid3') {
    return (
      <div className="grid grid-cols-3 gap-0.5 w-10 h-6">
        <div className="rounded-[2px] bg-current opacity-80" />
        <div className="rounded-[2px] bg-current opacity-80" />
        <div className="rounded-[2px] bg-current opacity-80" />
      </div>
    );
  }
  if (id === 'horizontal') {
    return (
      <div className="flex flex-col gap-1 w-10 h-6">
        <div className="flex gap-1 flex-1">
          <div className="w-3.5 rounded-[1px] bg-current opacity-90" />
          <div className="flex-1 rounded-[1px] bg-current opacity-40" />
        </div>
        <div className="flex gap-1 flex-1">
          <div className="w-3.5 rounded-[1px] bg-current opacity-90" />
          <div className="flex-1 rounded-[1px] bg-current opacity-40" />
        </div>
      </div>
    );
  }
  if (id === 'image-left') {
    return (
      <div className="flex gap-1 w-10 h-6">
        <div className="w-4 rounded-[2px] bg-current opacity-90" />
        <div className="flex-1 flex flex-col justify-center gap-0.5">
          <div className="h-1.5 rounded-[1px] bg-current opacity-60" />
          <div className="h-1 rounded-[1px] bg-current opacity-35 w-4/5" />
        </div>
      </div>
    );
  }
  if (id === 'image-right') {
    return (
      <div className="flex gap-1 w-10 h-6">
        <div className="flex-1 flex flex-col justify-center gap-0.5">
          <div className="h-1.5 rounded-[1px] bg-current opacity-60" />
          <div className="h-1 rounded-[1px] bg-current opacity-35 w-4/5" />
        </div>
        <div className="w-4 rounded-[2px] bg-current opacity-90" />
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-0.5 w-10 h-6">
      <div className="flex-1 rounded-[2px] bg-current opacity-85" />
      <div className="h-1.5 rounded-[1px] bg-current opacity-40 w-2/3" />
    </div>
  );
}

export default function BlogLayoutBuilder({
  blogs = [],
  pageConfig = {},
  canEdit = false,
  onFeedback,
}) {
  const [layout, setLayout] = useState(() => createDefaultBlogLayout());
  const [publishedAt, setPublishedAt] = useState(null);
  const [hasUnsaved, setHasUnsaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [selectedKey, setSelectedKey] = useState('hero');
  const [deviceTab, setDeviceTab] = useState('desktop'); // 'desktop' | 'tablet' | 'mobile'
  const [dragIdx, setDragIdx] = useState(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewDevice, setPreviewDevice] = useState('desktop');

  const notify = (text, type = 'success') => {
    if (onFeedback) onFeedback({ text, type });
  };

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const res = await api.getBlogLayout(true);
        if (res?.success) {
          const initial = normalizeBlogLayout(res.layoutDraft || res.layoutPublished);
          setLayout(initial);
          setPublishedAt(res.layoutPublishedAt || null);
          if (initial.sections[0]) setSelectedKey(initial.sections[0].key);
        }
      } catch {
        notify('Could not load saved Blog Layout Builder config.', 'error');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const sections = layout.sections || [];
  const selectedSection = useMemo(
    () => sections.find((s) => s.key === selectedKey) || sections[0] || null,
    [sections, selectedKey]
  );

  const publishedBlogs = useMemo(
    () =>
      (Array.isArray(blogs) ? blogs : []).filter(
        (b) => b.isPublished !== false && b.status !== 'draft' && b.status !== 'unpublished'
      ),
    [blogs]
  );

  const contentCategories = useMemo(
    () => (Array.isArray(pageConfig.categories) ? pageConfig.categories : []).filter((c) => c.type !== 'product' && c.slug !== 'all-posts'),
    [pageConfig.categories]
  );

  const updateSection = (key, patch) => {
    setHasUnsaved(true);
    setLayout((prev) => ({
      ...prev,
      sections: prev.sections.map((s) => (s.key === key ? { ...s, ...patch } : s)),
    }));
  };

  const updateDeviceSetting = (key, dev, patch) => {
    setHasUnsaved(true);
    setLayout((prev) => ({
      ...prev,
      sections: prev.sections.map((s) =>
        s.key === key ? { ...s, [dev]: { ...(s[dev] || {}), ...patch } } : s
      ),
    }));
  };

  const moveSection = (fromIdx, toIdx) => {
    if (toIdx < 0 || toIdx >= sections.length || fromIdx === toIdx) return;
    setHasUnsaved(true);
    setLayout((prev) => {
      const copy = [...prev.sections];
      const [moved] = copy.splice(fromIdx, 1);
      copy.splice(toIdx, 0, moved);
      return { ...prev, sections: copy.map((s, i) => ({ ...s, order: i })) };
    });
  };

  const handleToggleManualBlog = (sec, blogId) => {
    const sid = String(blogId);
    const list = Array.isArray(sec.manualBlogIds) ? sec.manualBlogIds.map(String) : [];
    const next = list.includes(sid) ? list.filter((x) => x !== sid) : [...list, sid];
    updateSection(sec.key, { manualBlogIds: next });
  };

  const handleMoveManualBlog = (sec, idx, dir) => {
    const list = [...(sec.manualBlogIds || []).map(String)];
    const target = idx + dir;
    if (target < 0 || target >= list.length) return;
    const tmp = list[idx];
    list[idx] = list[target];
    list[target] = tmp;
    updateSection(sec.key, { manualBlogIds: list });
  };

  const handleSaveDraft = async () => {
    setBusy('draft');
    try {
      const res = await api.saveBlogLayoutDraft(layout);
      if (res?.success) {
        setHasUnsaved(false);
        notify(res.message || 'Draft saved! Live blog page unchanged until published.', 'success');
      } else {
        notify(res?.message || 'Failed to save draft.', 'error');
      }
    } finally {
      setBusy('');
    }
  };

  const handlePublish = async () => {
    setBusy('publish');
    try {
      const res = await api.publishBlogLayout(layout);
      if (res?.success) {
        setHasUnsaved(false);
        setPublishedAt(res.layoutPublishedAt || new Date().toISOString());
        notify('Blog layout published live!', 'success');
      } else {
        notify(res?.message || 'Failed to publish layout.', 'error');
      }
    } finally {
      setBusy('');
    }
  };

  const handleReset = async () => {
    setBusy('reset');
    try {
      await api.resetBlogLayoutDraft();
      const fresh = createDefaultBlogLayout();
      setLayout(fresh);
      setHasUnsaved(true);
      notify('Reset draft to default 10-section Agrivedam layout. Click Save Draft or Publish to persist.', 'success');
    } finally {
      setBusy('');
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-3xl border border-[#dfcbba] p-12 text-center text-xs text-gray-500">
        Loading Blog Layout Builder...
      </div>
    );
  }

  const devCfg = selectedSection ? (selectedSection[deviceTab] || selectedSection.desktop || {}) : {};

  return (
    <div className="space-y-5 text-xs">
      {/* Action Bar */}
      <div className="bg-white rounded-2xl border border-[#dfcbba] p-4 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
        <div className="space-y-0.5">
          <h2 className="font-serif font-bold text-base text-[#01422e]">Blog Layout Builder</h2>
          <p className="text-[11px] text-gray-500 flex items-center gap-2 flex-wrap">
            <span>Drag &amp; drop sections, configure Desktop / Tablet / Mobile layouts independently.</span>
            {publishedAt && (
              <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                <CheckCircle2 className="w-3 h-3" />
                Live: {new Date(publishedAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
              </span>
            )}
            {hasUnsaved && (
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold text-[10px]">
                Unsaved changes
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            disabled={!canEdit || Boolean(busy)}
            className="px-3 py-2 rounded-xl border border-gray-300 text-gray-700 font-bold inline-flex items-center gap-1.5 hover:bg-gray-50 cursor-pointer disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset to Default</span>
          </button>
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-[#f5efe6] text-[#01422e] border border-[#dfcbba] font-bold inline-flex items-center gap-1.5 hover:bg-[#e8dcc8] cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Preview Layout</span>
          </button>
          <button
            type="button"
            onClick={handleSaveDraft}
            disabled={!canEdit || Boolean(busy)}
            className="px-4 py-2 rounded-xl bg-white border-2 border-[#01422e] text-[#01422e] font-bold inline-flex items-center gap-1.5 hover:bg-[#f5efe6] cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{busy === 'draft' ? 'Saving...' : 'Save Draft'}</span>
          </button>
          <button
            type="button"
            onClick={handlePublish}
            disabled={!canEdit || Boolean(busy)}
            className="px-4 py-2 rounded-xl bg-[#01422e] text-agri-gold font-bold inline-flex items-center gap-1.5 hover:bg-[#025a3f] cursor-pointer disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{busy === 'publish' ? 'Publishing...' : 'Publish Layout'}</span>
          </button>
        </div>
      </div>

      {/* Main Split: Left Ordered Section Cards + Right Active Section Editor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Drag-and-Drop Section List */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-[#dfcbba] p-4 space-y-2 shadow-2xs">
          <div className="flex items-center justify-between px-1 pb-2 border-b border-gray-100">
            <span className="font-bold text-[#01422e] uppercase tracking-wider text-[10.5px]">
              Sections ({sections.length}) — Drag to reorder
            </span>
          </div>
          <div className="space-y-1.5">
            {sections.map((sec, idx) => {
              const active = sec.key === selectedKey;
              return (
                <div
                  key={sec.id || sec.key}
                  draggable={canEdit}
                  onDragStart={() => setDragIdx(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragIdx !== null && dragIdx !== idx) moveSection(dragIdx, idx);
                    setDragIdx(null);
                  }}
                  onClick={() => setSelectedKey(sec.key)}
                  className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border transition cursor-pointer ${
                    active
                      ? 'bg-[#01422e] text-white border-[#01422e]'
                      : 'bg-[#fcfbf9] text-[#01422e] border-[#dfcbba]/70 hover:bg-[#f5efe6]'
                  } ${sec.visible === false ? 'opacity-55' : ''}`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <GripVertical className={`w-4 h-4 shrink-0 ${active ? 'text-agri-gold' : 'text-gray-400'}`} />
                    <span className={`w-5 h-5 rounded-md text-[10px] font-bold flex items-center justify-center shrink-0 ${active ? 'bg-white/15 text-agri-gold' : 'bg-[#01422e]/10 text-[#01422e]'}`}>
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="font-bold truncate">{sec.title}</p>
                      <p className={`text-[10px] truncate ${active ? 'text-white/75' : 'text-gray-500'}`}>
                        Manage layout &amp; settings • {sec.desktop?.layout}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button type="button" disabled={idx === 0 || !canEdit} onClick={() => moveSection(idx, idx - 1)} className={`p-1 rounded cursor-pointer disabled:opacity-30 ${active ? 'hover:bg-white/15' : 'hover:bg-gray-200'}`}>
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button type="button" disabled={idx === sections.length - 1 || !canEdit} onClick={() => moveSection(idx, idx + 1)} className={`p-1 rounded cursor-pointer disabled:opacity-30 ${active ? 'hover:bg-white/15' : 'hover:bg-gray-200'}`}>
                      <ArrowDown className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={!canEdit}
                      onClick={() => updateSection(sec.key, { visible: sec.visible === false })}
                      className={`p-1 rounded cursor-pointer ${sec.visible === false ? 'text-rose-400' : active ? 'text-emerald-300' : 'text-emerald-700'}`}
                      title={sec.visible === false ? 'Show section' : 'Hide section'}
                    >
                      {sec.visible === false ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Active Section Editor */}
        {selectedSection && (
          <div className="lg:col-span-7 bg-white rounded-3xl border border-[#dfcbba] p-5 space-y-5 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <Settings2 className="w-4 h-4 text-[#01422e]" />
                <h3 className="font-serif font-bold text-base text-[#01422e]">{selectedSection.title}</h3>
              </div>
              <label className="inline-flex items-center gap-1.5 font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedSection.visible !== false}
                  onChange={(e) => updateSection(selectedSection.key, { visible: e.target.checked })}
                  className="accent-[#01422e]"
                />
                <span>{selectedSection.visible !== false ? 'Visible' : 'Hidden'}</span>
              </label>
            </div>

            {/* Section Heading & Description */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Section Heading</label>
                <input
                  type="text"
                  value={selectedSection.title || ''}
                  onChange={(e) => updateSection(selectedSection.key, { title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 font-serif font-bold"
                />
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">Description / Subtitle</label>
                <input
                  type="text"
                  value={selectedSection.subtitle || ''}
                  onChange={(e) => updateSection(selectedSection.key, { subtitle: e.target.value })}
                  placeholder="Optional subtitle"
                  className="w-full px-3 py-2 rounded-xl border border-gray-300"
                />
              </div>
            </div>

            {/* Newsletter Fields */}
            {selectedSection.kind === 'newsletter' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-[#fcfbf9] border border-[#dfcbba]">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Email Input Placeholder</label>
                  <input
                    type="text"
                    value={selectedSection.newsletterPlaceholder || ''}
                    onChange={(e) => updateSection(selectedSection.key, { newsletterPlaceholder: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Button Text</label>
                  <input
                    type="text"
                    value={selectedSection.newsletterButtonText || ''}
                    onChange={(e) => updateSection(selectedSection.key, { newsletterButtonText: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white"
                  />
                </div>
              </div>
            )}

            {/* Colours & Container Width */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              <div>
                <label className="block text-[10.5px] font-bold text-gray-600 mb-1">Background</label>
                <div className="flex gap-1">
                  <input type="color" value={selectedSection.bgColor || (selectedSection.theme === 'dark' ? '#01422E' : '#EEDCCD')} onChange={(e) => updateSection(selectedSection.key, { bgColor: e.target.value })} className="w-8 h-8 rounded border border-gray-300 cursor-pointer" />
                  <button type="button" onClick={() => updateSection(selectedSection.key, { bgColor: '' })} className="text-[10px] underline text-gray-500 cursor-pointer">Auto</button>
                </div>
              </div>
              <div>
                <label className="block text-[10.5px] font-bold text-gray-600 mb-1">Heading Colour</label>
                <div className="flex gap-1">
                  <input type="color" value={selectedSection.headingColor || '#01422E'} onChange={(e) => updateSection(selectedSection.key, { headingColor: e.target.value })} className="w-8 h-8 rounded border border-gray-300 cursor-pointer" />
                  <button type="button" onClick={() => updateSection(selectedSection.key, { headingColor: '' })} className="text-[10px] underline text-gray-500 cursor-pointer">Auto</button>
                </div>
              </div>
              <div>
                <label className="block text-[10.5px] font-bold text-gray-600 mb-1">Text Colour</label>
                <div className="flex gap-1">
                  <input type="color" value={selectedSection.textColor || '#01422E'} onChange={(e) => updateSection(selectedSection.key, { textColor: e.target.value })} className="w-8 h-8 rounded border border-gray-300 cursor-pointer" />
                  <button type="button" onClick={() => updateSection(selectedSection.key, { textColor: '' })} className="text-[10px] underline text-gray-500 cursor-pointer">Auto</button>
                </div>
              </div>
              <div>
                <label className="block text-[10.5px] font-bold text-gray-600 mb-1">Theme</label>
                <select value={selectedSection.theme || 'light'} onChange={(e) => updateSection(selectedSection.key, { theme: e.target.value })} className="w-full px-2 py-1.5 rounded-lg border border-gray-300 bg-white">
                  <option value="light">Light</option>
                  <option value="dark">Dark Green</option>
                </select>
              </div>
              <div>
                <label className="block text-[10.5px] font-bold text-gray-600 mb-1">Section Width</label>
                <select value={selectedSection.containerWidth || 'contained'} onChange={(e) => updateSection(selectedSection.key, { containerWidth: e.target.value })} className="w-full px-2 py-1.5 rounded-lg border border-gray-300 bg-white">
                  <option value="contained">Contained</option>
                  <option value="full">Full Width</option>
                </select>
              </div>
            </div>

            {/* Article Assignment (Connected to Existing Manage Blogs) */}
            {selectedSection.kind === 'articles' && (
              <div className="p-4 rounded-2xl bg-[#fcfbf9] border border-[#dfcbba] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-[#01422e]">Article Source (from Manage Blogs — Published Only)</span>
                  <div className="flex gap-1.5">
                    <button type="button" onClick={() => updateSection(selectedSection.key, { sourceMode: 'auto' })} className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${selectedSection.sourceMode !== 'manual' ? 'bg-[#01422e] text-agri-gold' : 'bg-white border border-gray-300 text-gray-700'}`}>Auto by Category</button>
                    <button type="button" onClick={() => updateSection(selectedSection.key, { sourceMode: 'manual' })} className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${selectedSection.sourceMode === 'manual' ? 'bg-[#01422e] text-agri-gold' : 'bg-white border border-gray-300 text-gray-700'}`}>Manual Selection</button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {selectedSection.sourceMode !== 'manual' && (
                    <div>
                      <label className="block text-[10.5px] font-bold text-gray-600 mb-1">Linked Category</label>
                      <select
                        value={selectedSection.categorySlug || ''}
                        onChange={(e) => updateSection(selectedSection.key, { categorySlug: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white"
                      >
                        <option value="">All / Latest Published</option>
                        {contentCategories.map((c) => (
                          <option key={c.id || c.slug} value={c.slug}>{c.label}</option>
                        ))}
                      </select>
                    </div>
                  )}
                  <div>
                    <label className="block text-[10.5px] font-bold text-gray-600 mb-1">Max Visible Articles</label>
                    <input
                      type="number"
                      min="1"
                      max="24"
                      value={selectedSection.maxItems ?? 3}
                      onChange={(e) => updateSection(selectedSection.key, { maxItems: Number(e.target.value) })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white font-mono"
                    />
                  </div>
                  <div className="flex items-end gap-2">
                    <label className="inline-flex items-center gap-1.5 font-bold cursor-pointer pb-1.5">
                      <input type="checkbox" checked={selectedSection.showViewAll !== false} onChange={(e) => updateSection(selectedSection.key, { showViewAll: e.target.checked })} className="accent-[#01422e]" />
                      <span>Show View All</span>
                    </label>
                  </div>
                </div>

                {selectedSection.sourceMode === 'manual' && (
                  <div className="space-y-2 pt-2 border-t border-gray-200">
                    {(selectedSection.manualBlogIds || []).length > 0 && (
                      <div className="space-y-1">
                        {selectedSection.manualBlogIds.map((bid, idx) => {
                          const b = publishedBlogs.find((x) => String(x._id || x.id) === String(bid));
                          if (!b) return null;
                          return (
                            <div key={bid} className="flex items-center justify-between gap-2 bg-white px-2.5 py-1.5 rounded-lg border border-[#dfcbba]">
                              <span className="font-semibold truncate">{idx + 1}. {b.title}</span>
                              <div className="flex gap-1 shrink-0">
                                <button type="button" disabled={idx === 0} onClick={() => handleMoveManualBlog(selectedSection, idx, -1)} className="p-1 bg-gray-100 rounded disabled:opacity-30 cursor-pointer"><ArrowUp className="w-3 h-3" /></button>
                                <button type="button" disabled={idx === selectedSection.manualBlogIds.length - 1} onClick={() => handleMoveManualBlog(selectedSection, idx, 1)} className="p-1 bg-gray-100 rounded disabled:opacity-30 cursor-pointer"><ArrowDown className="w-3 h-3" /></button>
                                <button type="button" onClick={() => handleToggleManualBlog(selectedSection, bid)} className="p-1 bg-red-50 text-red-600 rounded cursor-pointer"><X className="w-3 h-3" /></button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                    <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto pt-1">
                      {publishedBlogs.map((b) => {
                        const bid = String(b._id || b.id);
                        const active = (selectedSection.manualBlogIds || []).map(String).includes(bid);
                        return (
                          <button key={bid} type="button" onClick={() => handleToggleManualBlog(selectedSection, bid)} className={`px-2.5 py-1 rounded-lg border cursor-pointer ${active ? 'bg-[#01422e] text-agri-gold border-[#01422e] font-bold' : 'bg-white border-gray-300 text-gray-700'}`}>
                            {b.title}
                          </button>
                        );
                      })}
                      {publishedBlogs.length === 0 && <span className="text-gray-400 italic">No published articles yet.</span>}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Independent Desktop / Tablet / Mobile Layout Controls */}
            <div className="space-y-3 pt-2 border-t border-gray-100">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-[#01422e]">Device-Specific Layout Settings</span>
                <div className="flex gap-1 bg-[#f5efe6] p-1 rounded-xl">
                  {[
                    { id: 'desktop', label: 'Desktop', icon: Monitor },
                    { id: 'tablet', label: 'Tablet', icon: Tablet },
                    { id: 'mobile', label: 'Mobile', icon: Smartphone },
                  ].map((d) => {
                    const Icon = d.icon;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setDeviceTab(d.id)}
                        className={`px-2.5 py-1 rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer ${
                          deviceTab === d.id ? 'bg-[#01422e] text-agri-gold' : 'text-[#01422e]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{d.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Visual Layout Style Picker */}
              <div>
                <p className="text-[10.5px] font-bold text-gray-600 mb-1.5">Layout Style ({deviceTab})</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {BLOG_LAYOUT_STYLES.map((st) => {
                    const active = devCfg.layout === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() =>
                          updateDeviceSetting(selectedSection.key, deviceTab, {
                            layout: st.id,
                            columns: st.cols,
                            ...(st.id === 'image-left' ? { imagePosition: 'left' } : {}),
                            ...(st.id === 'image-right' ? { imagePosition: 'right' } : {}),
                          })
                        }
                        className={`p-2.5 rounded-xl border flex flex-col items-center gap-1.5 cursor-pointer transition ${
                          active
                            ? 'bg-[#01422e] text-agri-gold border-[#01422e]'
                            : 'bg-[#fcfbf9] text-[#01422e] border-[#dfcbba] hover:bg-[#f5efe6]'
                        }`}
                      >
                        <LayoutWireframeIcon id={st.id} />
                        <span className="text-[10.5px] font-bold">{st.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Numeric / Select Controls */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div>
                  <label className="block text-[10px] font-bold text-gray-600 mb-0.5">Columns</label>
                  <select value={devCfg.columns ?? 3} onChange={(e) => updateDeviceSetting(selectedSection.key, deviceTab, { columns: Number(e.target.value) })} className="w-full px-2 py-1.5 rounded-lg border border-gray-300 bg-white">
                    {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-gray-600 mb-0.5">Image Aspect Ratio</label>
                  <select value={devCfg.imageRatio || '16/10'} onChange={(e) => updateDeviceSetting(selectedSection.key, deviceTab, { imageRatio: e.target.value })} className="w-full px-2 py-1.5 rounded-lg border border-gray-300 bg-white">
                    {IMAGE_RATIO_OPTIONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-gray-600 mb-0.5">Image Position</label>
                  <select value={devCfg.imagePosition || 'top'} onChange={(e) => updateDeviceSetting(selectedSection.key, deviceTab, { imagePosition: e.target.value })} className="w-full px-2 py-1.5 rounded-lg border border-gray-300 bg-white">
                    <option value="top">Top</option>
                    <option value="left">Left</option>
                    <option value="right">Right</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-gray-600 mb-0.5">Min Height (px)</label>
                  <input type="number" min="0" max="800" value={devCfg.minHeight ?? 0} onChange={(e) => updateDeviceSetting(selectedSection.key, deviceTab, { minHeight: Number(e.target.value) })} className="w-full px-2 py-1.5 rounded-lg border border-gray-300 font-mono" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-gray-600 mb-0.5">Top Spacing (px)</label>
                  <input type="number" min="0" max="120" value={devCfg.padTop ?? 24} onChange={(e) => updateDeviceSetting(selectedSection.key, deviceTab, { padTop: Number(e.target.value) })} className="w-full px-2 py-1.5 rounded-lg border border-gray-300 font-mono" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-gray-600 mb-0.5">Bottom Spacing (px)</label>
                  <input type="number" min="0" max="120" value={devCfg.padBottom ?? 24} onChange={(e) => updateDeviceSetting(selectedSection.key, deviceTab, { padBottom: Number(e.target.value) })} className="w-full px-2 py-1.5 rounded-lg border border-gray-300 font-mono" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-gray-600 mb-0.5">Card Gap (px)</label>
                  <input type="number" min="0" max="48" value={devCfg.cardGap ?? 16} onChange={(e) => updateDeviceSetting(selectedSection.key, deviceTab, { cardGap: Number(e.target.value) })} className="w-full px-2 py-1.5 rounded-lg border border-gray-300 font-mono" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-gray-600 mb-0.5">Corner Radius (px)</label>
                  <input type="number" min="0" max="36" value={devCfg.cardRadius ?? 16} onChange={(e) => updateDeviceSetting(selectedSection.key, deviceTab, { cardRadius: Number(e.target.value) })} className="w-full px-2 py-1.5 rounded-lg border border-gray-300 font-mono" />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 font-bold text-[#01422e] cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={Boolean(devCfg.horizontalScroll)}
                  onChange={(e) => updateDeviceSetting(selectedSection.key, deviceTab, { horizontalScroll: e.target.checked })}
                  className="accent-[#01422e]"
                />
                <span>Enable horizontal scrolling ({deviceTab})</span>
              </label>
            </div>
          </div>
        )}
      </div>

      {/* Live 3-Device Preview Modal */}
      {previewOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex flex-col">
          <div className="bg-[#01422e] text-white px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="font-serif font-bold text-sm text-agri-gold">Live Blog Layout Preview</span>
              <div className="flex gap-1 bg-white/10 p-1 rounded-xl">
                {[
                  { id: 'desktop', label: 'Desktop', icon: Monitor },
                  { id: 'tablet', label: 'Tablet', icon: Tablet },
                  { id: 'mobile', label: 'Mobile', icon: Smartphone },
                ].map((d) => {
                  const Icon = d.icon;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setPreviewDevice(d.id)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                        previewDevice === d.id ? 'bg-agri-gold text-[#01422e]' : 'text-white hover:bg-white/10'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{d.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              className="p-2 rounded-full hover:bg-white/15 text-white cursor-pointer"
              aria-label="Close preview"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 flex justify-center">
            <div
              className={`bg-white rounded-2xl overflow-hidden shadow-2xl h-fit transition-all ${
                previewDevice === 'mobile'
                  ? 'w-[390px] max-w-full'
                  : previewDevice === 'tablet'
                  ? 'w-[768px] max-w-full'
                  : 'w-full max-w-[1360px]'
              }`}
            >
              <BlogJournalClient
                initialBlogs={publishedBlogs}
                initialConfig={pageConfig}
                initialLayout={layout}
                isPreview
                previewDevice={previewDevice}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
