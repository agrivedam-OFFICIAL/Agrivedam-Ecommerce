"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { api } from '../../lib/api';
import {
  BLOG_LAYOUT_STYLES,
  IMAGE_RATIO_OPTIONS,
  createDefaultBlogLayout,
  normalizeBlogLayout,
  getBlogMediaRecommendation,
} from '../../lib/blogLayout';
import { compressImageForUpload } from '../../lib/homeLayout';
import BlogJournalClient from '../blog/BlogJournalClient';
import BlogImageUploader from './BlogImageUploader';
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
  Plus,
  Upload,
  Edit3,
  Trash2,
  Image as ImageIcon,
  FileText,
  LayoutGrid,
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

function normSlug(val) {
  return String(val || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const SECTION_LABELS = {
  latest: { add: 'Article', titleLabel: 'Title *', descLabel: 'Excerpt (optional)' },
  benefits: { add: 'Benefit Card', titleLabel: 'Benefit Title *', descLabel: 'Benefit Description' },
  myths: { add: 'Myth vs Fact', titleLabel: 'Myth Statement *', descLabel: 'Fact Explanation' },
  comparisons: { add: 'Comparison', titleLabel: 'Comparison Title *', descLabel: 'Comparison Summary' },
  traditional: { add: 'Story', titleLabel: 'Title *', descLabel: 'Description' },
  recipes: { add: 'Recipe', titleLabel: 'Recipe Name *', descLabel: 'Recipe Description' },
};

export default function BlogLayoutBuilder({
  blogs = [],
  pageConfig = {},
  onPageConfigChange,
  onOpenCreateArticle,
  onOpenEditArticle,
  canEdit = false,
  onFeedback,
}) {
  const [layout, setLayout] = useState(() => createDefaultBlogLayout());
  const [publishedAt, setPublishedAt] = useState(null);
  const [hasUnsaved, setHasUnsaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [selectedKey, setSelectedKey] = useState('hero');
  const [editorTab, setEditorTab] = useState('content'); // 'content' | 'layout' | 'visibility' — ALWAYS default 'content'
  const [deviceTab, setDeviceTab] = useState('desktop');
  const [dragIdx, setDragIdx] = useState(null);
  const [cardDragIdx, setCardDragIdx] = useState(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewDevice, setPreviewDevice] = useState('desktop');

  // Add Article modal inside section
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [multiUploadOpen, setMultiUploadOpen] = useState(false);
  const [multiUploading, setMultiUploading] = useState(false);
  const [uploadedBatch, setUploadedBatch] = useState([]); // [{ url, name, assignedBlogId }]
  const [extraMediaUrls, setExtraMediaUrls] = useState([]);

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
        notify('Could not load saved Blog Sections configuration.', 'error');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  // Warn before browser close/reload with unsaved changes
  useEffect(() => {
    const handler = (e) => {
      if (!hasUnsaved) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [hasUnsaved]);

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
    () =>
      (Array.isArray(pageConfig.categories) ? pageConfig.categories : [])
        .filter((c) => c.type !== 'product')
        .sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0)),
    [pageConfig.categories]
  );

  // Reusable Media Library gathered from existing uploads + new uploads
  const mediaLibrary = useMemo(() => {
    const set = new Set();
    if (pageConfig.hero?.desktopImageUrl) set.add(pageConfig.hero.desktopImageUrl);
    if (pageConfig.hero?.mobileImageUrl) set.add(pageConfig.hero.mobileImageUrl);
    if (pageConfig.farmBanner?.desktopImageUrl) set.add(pageConfig.farmBanner.desktopImageUrl);
    if (pageConfig.farmBanner?.mobileImageUrl) set.add(pageConfig.farmBanner.mobileImageUrl);
    for (const b of blogs) {
      if (b.mediaUrl && !/\.(mp4|webm|mov|m4v)(\?|$)/i.test(b.mediaUrl)) set.add(b.mediaUrl);
      if (b.mobileMediaUrl) set.add(b.mobileMediaUrl);
    }
    for (const s of sections) {
      const ovs = s.cardOverrides || {};
      Object.values(ovs).forEach((o) => {
        if (o?.imageUrl) set.add(o.imageUrl);
      });
    }
    for (const u of extraMediaUrls) set.add(u);
    return Array.from(set).filter(Boolean);
  }, [blogs, pageConfig, sections, extraMediaUrls]);

  const handleSelectSection = (nextKey) => {
    if (nextKey === selectedKey) return;
    if (hasUnsaved && typeof window !== 'undefined') {
      const proceed = window.confirm('You have unsaved changes. Switch sections anyway?');
      if (!proceed) return;
    }
    setSelectedKey(nextKey);
    setEditorTab('content'); // Always default to Content & Images!
  };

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

  const updateCardOverride = (secKey, blogId, patch) => {
    const sid = String(blogId);
    setHasUnsaved(true);
    setLayout((prev) => ({
      ...prev,
      sections: prev.sections.map((s) => {
        if (s.key !== secKey) return s;
        const cur = s.cardOverrides && typeof s.cardOverrides === 'object' ? s.cardOverrides : {};
        return {
          ...s,
          cardOverrides: {
            ...cur,
            [sid]: { ...(cur[sid] || {}), ...patch },
          },
        };
      }),
    }));
  };

  const updateHeroField = (patch) => {
    setHasUnsaved(true);
    if (onPageConfigChange) {
      onPageConfigChange({
        ...pageConfig,
        hero: { ...(pageConfig.hero || {}), ...patch },
      });
    }
  };

  const updateFarmField = (patch) => {
    setHasUnsaved(true);
    if (onPageConfigChange) {
      onPageConfigChange({
        ...pageConfig,
        farmBanner: { ...(pageConfig.farmBanner || {}), ...patch },
      });
    }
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

  // Resolve cards shown inside the currently selected article section
  const activeSectionCards = useMemo(() => {
    if (!selectedSection || selectedSection.kind !== 'articles') return [];
    const byId = new Map(publishedBlogs.map((b) => [String(b._id || b.id), b]));
    if (selectedSection.sourceMode === 'manual') {
      return (selectedSection.manualBlogIds || [])
        .map((id) => byId.get(String(id)))
        .filter(Boolean);
    }
    // Auto by category
    const catSlug = normSlug(selectedSection.categorySlug);
    if (!catSlug) {
      return publishedBlogs.slice(0, Math.max(1, Number(selectedSection.maxItems) || 3));
    }
    return publishedBlogs
      .filter((b) => {
        const list = [
          ...(Array.isArray(b.contentCategories) ? b.contentCategories : []),
          ...(Array.isArray(b.productCategories) ? b.productCategories : []),
          ...(Array.isArray(b.sectionKeys) ? b.sectionKeys : []),
          ...(b.category ? [b.category] : []),
        ].map(normSlug);
        return list.includes(catSlug);
      })
      .slice(0, Math.max(1, Number(selectedSection.maxItems) || 3));
  }, [selectedSection, publishedBlogs]);

  const handleLinkExistingBlog = (blogId) => {
    if (!selectedSection) return;
    const sid = String(blogId);
    const current = Array.isArray(selectedSection.manualBlogIds) ? selectedSection.manualBlogIds.map(String) : [];
    if (current.includes(sid)) {
      notify('Article is already linked in this section.', 'error');
      return;
    }
    updateSection(selectedSection.key, {
      sourceMode: 'manual',
      manualBlogIds: [...current, sid],
    });
    setAddModalOpen(false);
    notify('Article linked to section! Remember to click Save Changes.', 'success');
  };

  const handleRemoveCard = (blogId) => {
    if (!selectedSection) return;
    const sid = String(blogId);
    // Removing a card ONLY unlinks it from the section; never deletes the original article!
    if (selectedSection.sourceMode === 'manual') {
      updateSection(selectedSection.key, {
        manualBlogIds: (selectedSection.manualBlogIds || []).filter((id) => String(id) !== sid),
      });
    } else {
      // Switch to manual snapshot excluding this card so the user sees instant removal without deleting the article
      const remaining = activeSectionCards
        .filter((b) => String(b._id || b.id) !== sid)
        .map((b) => String(b._id || b.id));
      updateSection(selectedSection.key, {
        sourceMode: 'manual',
        manualBlogIds: remaining,
      });
    }
    notify('Card removed from section (original article preserved).', 'success');
  };

  const handleMoveCard = (fromIdx, toIdx) => {
    if (!selectedSection || fromIdx === toIdx || toIdx < 0 || toIdx >= activeSectionCards.length) return;
    const ids = activeSectionCards.map((b) => String(b._id || b.id));
    const [moved] = ids.splice(fromIdx, 1);
    ids.splice(toIdx, 0, moved);
    updateSection(selectedSection.key, {
      sourceMode: 'manual',
      manualBlogIds: ids,
    });
  };

  // Multi-image batch upload handler
  const handleBatchUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    setMultiUploading(true);
    const results = [];
    for (const rawFile of files) {
      try {
        const optimized = rawFile.type?.startsWith('image/')
          ? await compressImageForUpload(rawFile, { maxWidth: 1600, quality: 0.85 })
          : rawFile;
        // eslint-disable-next-line no-await-in-loop
        const res = await api.uploadFile(optimized, { purpose: 'blog_media' });
        if (res?.success && res.url) {
          results.push({ url: res.url, name: rawFile.name, assignedBlogId: '' });
          setExtraMediaUrls((prev) => [res.url, ...prev]);
        }
      } catch {}
    }
    setUploadedBatch((prev) => [...prev, ...results]);
    setMultiUploading(false);
    if (results.length > 0) {
      notify(`Uploaded ${results.length} image(s)! Assign each to an article card below.`, 'success');
    } else {
      notify('No images could be uploaded.', 'error');
    }
  };

  const handleApplyBatchAssignments = () => {
    if (!selectedSection) return;
    let applied = 0;
    for (const item of uploadedBatch) {
      if (item.assignedBlogId) {
        updateCardOverride(selectedSection.key, item.assignedBlogId, { imageUrl: item.url });
        applied++;
      }
    }
    setUploadedBatch([]);
    setMultiUploadOpen(false);
    if (applied > 0) notify(`Assigned ${applied} image(s) to cards. Click Save Changes to persist.`, 'success');
  };

  const handleSaveChanges = async () => {
    setBusy('save');
    try {
      const [layoutRes, cfgRes] = await Promise.all([
        api.saveBlogLayoutDraft(layout),
        api.updateBlogPageConfig({
          hero: pageConfig.hero || {},
          farmBanner: pageConfig.farmBanner || {},
        }),
      ]);
      if (layoutRes?.success && cfgRes?.success) {
        setHasUnsaved(false);
        notify('All section content, images & layout draft saved!', 'success');
      } else {
        notify(layoutRes?.message || cfgRes?.message || 'Save failed.', 'error');
      }
    } catch {
      notify('Error saving changes.', 'error');
    } finally {
      setBusy('');
    }
  };

  const handlePublish = async () => {
    setBusy('publish');
    try {
      await api.updateBlogPageConfig({
        hero: pageConfig.hero || {},
        farmBanner: pageConfig.farmBanner || {},
      });
      const res = await api.publishBlogLayout(layout);
      if (res?.success) {
        setHasUnsaved(false);
        setPublishedAt(res.layoutPublishedAt || new Date().toISOString());
        notify('Blog sections published live!', 'success');
      } else {
        notify(res?.message || 'Failed to publish.', 'error');
      }
    } catch {
      notify('Error publishing changes.', 'error');
    } finally {
      setBusy('');
    }
  };

  const handleReset = async () => {
    setBusy('reset');
    try {
      await api.resetBlogLayoutDraft();
      setLayout(createDefaultBlogLayout());
      setHasUnsaved(true);
      notify('Draft reset to default Agrivedam blog layout. Click Save Changes or Publish.', 'success');
    } finally {
      setBusy('');
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-3xl border border-[#dfcbba] p-12 text-center text-xs text-gray-500">
        Loading Blog Sections Editor...
      </div>
    );
  }

  const devCfg = selectedSection ? (selectedSection[deviceTab] || selectedSection.desktop || {}) : {};
  const secLabels = SECTION_LABELS[selectedSection?.key] || SECTION_LABELS.benefits;
  const primaryBannerDevice = deviceTab === 'tablet' ? 'tablet' : 'desktop';
  const heroPrimarySpec = getBlogMediaRecommendation({ section: selectedSection, device: primaryBannerDevice, acceptVideo: false });
  const heroMobileSpec = getBlogMediaRecommendation({ section: selectedSection, device: 'mobile', acceptVideo: false });
  const farmPrimarySpec = getBlogMediaRecommendation({ section: selectedSection, device: primaryBannerDevice, acceptVideo: true });
  const farmMobileSpec = getBlogMediaRecommendation({ section: selectedSection, device: 'mobile', acceptVideo: false });
  const articleCardSpec = getBlogMediaRecommendation({ section: selectedSection, device: deviceTab, acceptVideo: selectedSection?.key === 'traditional' });
  const batchUploadSpec = getBlogMediaRecommendation({ section: selectedSection, device: deviceTab, acceptVideo: false });

  const renderDeviceSwitch = () => (
    <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-[#f5efe6] border border-[#dfcbba]">
      {[
        { id: 'desktop', label: 'Desktop', icon: Monitor },
        { id: 'tablet', label: 'Tablet', icon: Tablet },
        { id: 'mobile', label: 'Mobile', icon: Smartphone },
      ].map((d) => {
        const Icon = d.icon;
        const active = deviceTab === d.id;
        return (
          <button
            key={d.id}
            type="button"
            onClick={() => setDeviceTab(d.id)}
            className={`px-2 py-1 rounded-md text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer transition ${
              active ? 'bg-[#01422e] text-white' : 'text-[#01422e] hover:bg-white/60'
            }`}
          >
            <Icon className="w-3 h-3" />
            <span>{d.label}</span>
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="space-y-4 text-xs">
      {/* Main Split: Left Ordered Section List + Right 3-Tab Editor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Blog Sections List (Drag & Drop + Toggle) */}
        <div className="lg:col-span-4 xl:col-span-3 bg-white rounded-3xl border border-[#dfcbba] p-4 space-y-2 shadow-2xs">
          <div className="flex items-center justify-between px-1 pb-2 border-b border-gray-100">
            <h2 className="font-serif font-bold text-sm text-[#01422e]">Blog Sections</h2>
            {hasUnsaved && (
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold text-[9.5px]">
                Unsaved
              </span>
            )}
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
                  onClick={() => handleSelectSection(sec.key)}
                  className={`flex items-center justify-between gap-2 px-2.5 py-2.5 rounded-xl border transition cursor-pointer ${
                    active
                      ? 'bg-[#EEDCCD]/65 border-[#01422e] text-[#01422e]'
                      : 'bg-[#fcfbf9] border-gray-200/80 text-gray-800 hover:bg-[#f5efe6]'
                  } ${sec.visible === false ? 'opacity-55' : ''}`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <GripVertical className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                    <span className="font-bold truncate">{sec.title}</span>
                  </div>
                  <button
                    type="button"
                    disabled={!canEdit}
                    onClick={(e) => {
                      e.stopPropagation();
                      updateSection(sec.key, { visible: sec.visible === false });
                    }}
                    className={`w-9 h-5 rounded-full p-0.5 transition shrink-0 cursor-pointer flex items-center ${
                      sec.visible !== false ? 'bg-[#01422e] justify-end' : 'bg-gray-300 justify-start'
                    }`}
                    title={sec.visible !== false ? 'Visible (click to hide)' : 'Hidden (click to show)'}
                  >
                    <span className="w-4 h-4 rounded-full bg-white shadow-xs block" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: 3-Tab Section Editor */}
        {selectedSection && (
          <div className="lg:col-span-8 xl:col-span-9 bg-white rounded-3xl border border-[#dfcbba] p-5 sm:p-6 space-y-5 shadow-2xs">
            {/* Header + Preview + Primary Save / Publish Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h3 className="font-serif font-bold text-xl text-[#01422e]">{selectedSection.title}</h3>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1 ${
                  selectedSection.visible !== false
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-gray-100 text-gray-500 border border-gray-200'
                }`}>
                  {selectedSection.visible !== false ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                  {selectedSection.visible !== false ? 'Visible' : 'Hidden'}
                </span>
                {publishedAt && (
                  <span className="text-[10px] text-emerald-700 font-semibold inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    Published
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewOpen(true)}
                  className="px-3.5 py-2 rounded-xl bg-white border border-gray-300 text-[#01422e] font-bold inline-flex items-center gap-1.5 hover:bg-gray-50 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Preview</span>
                </button>
                <button
                  type="button"
                  disabled={!canEdit || Boolean(busy)}
                  onClick={handleSaveChanges}
                  className="px-4 py-2 rounded-xl bg-[#01422e] text-white font-bold inline-flex items-center gap-1.5 hover:bg-[#025a3f] cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{busy === 'save' ? 'Saving...' : 'Save Changes'}</span>
                </button>
                <button
                  type="button"
                  disabled={!canEdit || Boolean(busy)}
                  onClick={handlePublish}
                  className="px-4 py-2 rounded-xl bg-agri-gold text-[#01422e] font-bold inline-flex items-center gap-1.5 hover:brightness-95 cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{busy === 'publish' ? 'Publishing...' : 'Publish Changes'}</span>
                </button>
              </div>
            </div>

            {/* 3 Tabs: Content & Images (DEFAULT) | Layout | Visibility */}
            <div className="flex items-center gap-1.5 border-b border-gray-200 pb-0">
              {[
                { id: 'content', label: 'Content & Images', icon: FileText },
                { id: 'layout', label: 'Layout', icon: LayoutGrid },
                { id: 'visibility', label: 'Visibility', icon: Eye },
              ].map((t) => {
                const Icon = t.icon;
                const active = editorTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setEditorTab(t.id)}
                    className={`px-4 py-2.5 rounded-t-xl font-bold inline-flex items-center gap-1.5 transition cursor-pointer border-b-2 -mb-[1px] ${
                      active
                        ? 'bg-[#01422e] text-white border-[#01422e]'
                        : 'bg-gray-50 text-gray-700 border-transparent hover:bg-[#f5efe6]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {/* ==================== TAB 1: CONTENT & IMAGES (DEFAULT) ==================== */}
            {editorTab === 'content' && (
              <div className="space-y-5">
                {/* Shared Section Heading & Subtitle */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Section Heading *</label>
                    <input
                      type="text"
                      value={selectedSection.title || ''}
                      onChange={(e) => updateSection(selectedSection.key, { title: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 font-serif font-bold"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Subtitle (optional)</label>
                    <input
                      type="text"
                      value={selectedSection.subtitle || ''}
                      onChange={(e) => updateSection(selectedSection.key, { subtitle: e.target.value })}
                      placeholder="Short supporting line"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300"
                    />
                  </div>
                </div>

                {/* --- HERO BANNER (Shares pageConfig.hero with Blog Hero & SEO) --- */}
                {selectedSection.kind === 'hero' && (
                  <div className="space-y-4 p-4 rounded-2xl bg-[#fcfbf9] border border-[#dfcbba]">
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-1.5">
                      <p className="text-[11px] font-semibold text-emerald-800">
                        Synced with <strong>Blog Hero &amp; SEO</strong> — changes here update the same shared Hero Banner data. Default desktop layout: 50:50 split image &amp; text.
                      </p>
                      {renderDeviceSwitch()}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <BlogImageUploader
                        label="Upload Desktop Image"
                        value={pageConfig.hero?.desktopImageUrl || ''}
                        alt={pageConfig.hero?.imageAlt || ''}
                        mediaLibrary={mediaLibrary}
                        spec={heroPrimarySpec}
                        onChange={(url) => updateHeroField({ desktopImageUrl: url })}
                        onAltChange={(alt) => updateHeroField({ imageAlt: alt })}
                      />
                      <BlogImageUploader
                        label="Upload Mobile Image"
                        value={pageConfig.hero?.mobileImageUrl || ''}
                        alt={pageConfig.hero?.imageAlt || ''}
                        mediaLibrary={mediaLibrary}
                        spec={heroMobileSpec}
                        onChange={(url) => updateHeroField({ mobileImageUrl: url })}
                        onAltChange={(alt) => updateHeroField({ imageAlt: alt })}
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-gray-700 mb-1">Badge / Eyebrow</label>
                        <input type="text" value={pageConfig.hero?.badge || ''} onChange={(e) => updateHeroField({ badge: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white" />
                      </div>
                      <div>
                        <label className="block font-bold text-gray-700 mb-1">Hero Heading (H1)</label>
                        <input type="text" value={pageConfig.hero?.heading || ''} onChange={(e) => updateHeroField({ heading: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white font-serif font-bold" />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block font-bold text-gray-700 mb-1">Hero Description</label>
                        <textarea rows={2} value={pageConfig.hero?.description || ''} onChange={(e) => updateHeroField({ description: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white" />
                      </div>
                      <div>
                        <label className="block font-bold text-gray-700 mb-1">Button Text</label>
                        <input type="text" value={pageConfig.hero?.ctaText || ''} onChange={(e) => updateHeroField({ ctaText: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white" />
                      </div>
                      <div>
                        <label className="block font-bold text-gray-700 mb-1">Button Link</label>
                        <input type="text" value={pageConfig.hero?.ctaLink || ''} onChange={(e) => updateHeroField({ ctaLink: e.target.value })} placeholder="/products" className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white font-mono" />
                      </div>
                    </div>
                  </div>
                )}

                {/* --- SEARCH & CATEGORY NAVIGATION --- */}
                {selectedSection.kind === 'search_nav' && (
                  <div className="space-y-4 p-4 rounded-2xl bg-[#fcfbf9] border border-[#dfcbba]">
                    <div className="flex flex-wrap items-center gap-4">
                      <label className="inline-flex items-center gap-2 font-bold text-[#01422e] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedSection.showSearch !== false}
                          onChange={(e) => updateSection(selectedSection.key, { showSearch: e.target.checked })}
                          className="accent-[#01422e]"
                        />
                        <span>Show Search Bar</span>
                      </label>
                    </div>
                    <div>
                      <label className="block font-bold text-gray-700 mb-1">Search Bar Placeholder</label>
                      <input
                        type="text"
                        value={selectedSection.searchPlaceholder ?? 'Search articles, topics, or ingredients...'}
                        onChange={(e) => updateSection(selectedSection.key, { searchPlaceholder: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white"
                      />
                    </div>
                    <div>
                      <p className="font-bold text-gray-700 mb-2">Visible Categories (order managed in Categories tab)</p>
                      <div className="flex flex-wrap gap-1.5">
                        {contentCategories.map((c) => {
                          const list = Array.isArray(selectedSection.selectedCategorySlugs) ? selectedSection.selectedCategorySlugs : [];
                          const allOn = list.length === 0;
                          const checked = allOn || list.includes(c.slug);
                          return (
                            <label
                              key={c.id || c.slug}
                              className={`px-3 py-1.5 rounded-full border cursor-pointer font-semibold ${
                                checked ? 'bg-[#01422e] text-[#EEDCCD] border-[#01422e]' : 'bg-white border-gray-300 text-gray-600'
                              }`}
                            >
                              <input
                                type="checkbox"
                                className="hidden"
                                checked={checked}
                                onChange={() => {
                                  const base = allOn ? contentCategories.map((x) => x.slug) : [...list];
                                  const next = base.includes(c.slug)
                                    ? base.filter((x) => x !== c.slug)
                                    : [...base, c.slug];
                                  updateSection(selectedSection.key, { selectedCategorySlugs: next });
                                }}
                              />
                              {c.label}
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* --- FARM TO KITCHEN (Shares pageConfig.farmBanner) --- */}
                {selectedSection.kind === 'farm_banner' && (
                  <div className="space-y-4 p-4 rounded-2xl bg-[#fcfbf9] border border-[#dfcbba]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#01422e]">Media Specs Device</span>
                      {renderDeviceSwitch()}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <BlogImageUploader
                        label="Upload Desktop Image / Video"
                        acceptVideo
                        value={pageConfig.farmBanner?.desktopImageUrl || ''}
                        alt={pageConfig.farmBanner?.imageAlt || ''}
                        mediaLibrary={mediaLibrary}
                        spec={farmPrimarySpec}
                        onChange={(url) => updateFarmField({ desktopImageUrl: url, visible: true })}
                        onAltChange={(alt) => updateFarmField({ imageAlt: alt })}
                      />
                      <BlogImageUploader
                        label="Upload Mobile Image"
                        value={pageConfig.farmBanner?.mobileImageUrl || ''}
                        alt={pageConfig.farmBanner?.imageAlt || ''}
                        mediaLibrary={mediaLibrary}
                        spec={farmMobileSpec}
                        onChange={(url) => updateFarmField({ mobileImageUrl: url, visible: true })}
                        onAltChange={(alt) => updateFarmField({ imageAlt: alt })}
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-gray-700 mb-1">Heading</label>
                        <input type="text" value={pageConfig.farmBanner?.heading || ''} onChange={(e) => updateFarmField({ heading: e.target.value, visible: true })} className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white font-serif font-bold" />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block font-bold text-gray-700 mb-1">Button Text</label>
                          <input type="text" value={pageConfig.farmBanner?.ctaText || ''} onChange={(e) => updateFarmField({ ctaText: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white" />
                        </div>
                        <div>
                          <label className="block font-bold text-gray-700 mb-1">Button Link</label>
                          <input type="text" value={pageConfig.farmBanner?.ctaLink || ''} onChange={(e) => updateFarmField({ ctaLink: e.target.value })} placeholder="/farm-life" className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white font-mono" />
                        </div>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block font-bold text-gray-700 mb-1">Description</label>
                        <textarea rows={2} value={pageConfig.farmBanner?.description || ''} onChange={(e) => updateFarmField({ description: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white" />
                      </div>
                    </div>
                  </div>
                )}

                {/* --- NEWSLETTER --- */}
                {selectedSection.kind === 'newsletter' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-2xl bg-[#fcfbf9] border border-[#dfcbba]">
                    <div>
                      <label className="block font-bold text-gray-700 mb-1">Email Input Placeholder</label>
                      <input type="text" value={selectedSection.newsletterPlaceholder || ''} onChange={(e) => updateSection(selectedSection.key, { newsletterPlaceholder: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white" />
                    </div>
                    <div>
                      <label className="block font-bold text-gray-700 mb-1">Subscription Button Text</label>
                      <input type="text" value={selectedSection.newsletterButtonText || ''} onChange={(e) => updateSection(selectedSection.key, { newsletterButtonText: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white" />
                    </div>
                  </div>
                )}

                {/* --- ARTICLE-BASED SECTIONS (Latest, Benefits, Myths, Comparisons, Traditional, Recipes) --- */}
                {selectedSection.kind === 'articles' && (
                  <div className="space-y-4">
                    {/* Source Mode Radio + Category Picker */}
                    <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#fcfbf9] border border-[#dfcbba]">
                      <div className="flex flex-wrap items-center gap-4">
                        <span className="font-bold text-gray-700">Source mode:</span>
                        <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                          <input
                            type="radio"
                            name={`src_${selectedSection.key}`}
                            checked={selectedSection.sourceMode === 'manual'}
                            onChange={() =>
                              updateSection(selectedSection.key, {
                                sourceMode: 'manual',
                                manualBlogIds:
                                  selectedSection.manualBlogIds?.length > 0
                                    ? selectedSection.manualBlogIds
                                    : activeSectionCards.map((b) => String(b._id || b.id)),
                              })
                            }
                            className="accent-[#01422e]"
                          />
                          <span>Manual Selection</span>
                        </label>
                        <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                          <input
                            type="radio"
                            name={`src_${selectedSection.key}`}
                            checked={selectedSection.sourceMode !== 'manual'}
                            onChange={() => updateSection(selectedSection.key, { sourceMode: 'auto' })}
                            className="accent-[#01422e]"
                          />
                          <span>Automatic by Category</span>
                        </label>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        {selectedSection.sourceMode !== 'manual' && (
                          <select
                            value={selectedSection.categorySlug || ''}
                            onChange={(e) => updateSection(selectedSection.key, { categorySlug: e.target.value })}
                            className="px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white font-semibold"
                          >
                            <option value="">All / Latest Published</option>
                            {contentCategories
                              .filter((c) => c.slug !== 'all-posts')
                              .map((c) => (
                                <option key={c.id || c.slug} value={c.slug}>{c.label}</option>
                              ))}
                          </select>
                        )}
                        <div className="flex items-center gap-1">
                          <span className="text-[10.5px] font-bold text-gray-500">Max:</span>
                          <input
                            type="number"
                            min="1"
                            max="24"
                            value={selectedSection.maxItems ?? 3}
                            onChange={(e) => updateSection(selectedSection.key, { maxItems: Number(e.target.value) })}
                            className="w-14 px-2 py-1 rounded-lg border border-gray-300 bg-white font-mono text-center"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Article Cards Toolbar */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h4 className="font-serif font-bold text-sm text-[#01422e]">
                          Article Cards ({activeSectionCards.length})
                        </h4>
                        {renderDeviceSwitch()}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setAddModalOpen(true)}
                          className="px-3.5 py-1.5 rounded-xl bg-[#01422e] text-white font-bold inline-flex items-center gap-1.5 hover:bg-[#025a3f] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5 text-agri-gold" />
                          <span>Add Article</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setMultiUploadOpen(true)}
                          className="px-3.5 py-1.5 rounded-xl bg-white border border-gray-300 text-[#01422e] font-bold inline-flex items-center gap-1.5 hover:bg-[#f5efe6] cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload Images</span>
                        </button>
                      </div>
                    </div>

                    {/* Cards Grid (Direct Image Upload, Override Fields, Drag to Reorder, Edit & Remove) */}
                    {activeSectionCards.length === 0 ? (
                      <div className="rounded-2xl border-2 border-dashed border-[#dfcbba] bg-[#fcfbf9] p-8 text-center space-y-2">
                        <ImageIcon className="w-7 h-7 mx-auto text-gray-400" />
                        <p className="font-semibold text-gray-700">No articles in this section yet.</p>
                        <p className="text-[11px] text-gray-500">
                          Click <strong>+ Add Article</strong> to link an existing post or create a new one, or switch to Automatic by Category.
                        </p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
                        {activeSectionCards.map((blog, cIdx) => {
                          const bid = String(blog._id || blog.id);
                          const ov = (selectedSection.cardOverrides && selectedSection.cardOverrides[bid]) || {};
                          const displayImg = ov.imageUrl !== undefined ? ov.imageUrl : (blog.mediaUrl || '');
                          const displayTitle = ov.title !== undefined ? ov.title : (blog.title || '');
                          const displayDesc = ov.excerpt !== undefined ? ov.excerpt : (blog.excerpt || '');
                          const displayLink = ov.link !== undefined ? ov.link : `/blogs/${blog.slug || bid}`;

                          return (
                            <div
                              key={bid}
                              draggable={canEdit}
                              onDragStart={() => setCardDragIdx(cIdx)}
                              onDragOver={(e) => e.preventDefault()}
                              onDrop={() => {
                                if (cardDragIdx !== null && cardDragIdx !== cIdx) handleMoveCard(cardDragIdx, cIdx);
                                setCardDragIdx(null);
                              }}
                              className="p-3 rounded-2xl border border-[#dfcbba] bg-[#fcfbf9] space-y-2.5 flex flex-col justify-between"
                            >
                              <div className="space-y-2.5">
                                <div className="flex items-center justify-between text-[10px] text-gray-500">
                                  <span className="inline-flex items-center gap-1 font-bold">
                                    <GripVertical className="w-3 h-3" /> Card {cIdx + 1}
                                  </span>
                                  <div className="flex gap-0.5">
                                    <button type="button" disabled={cIdx === 0} onClick={() => handleMoveCard(cIdx, cIdx - 1)} className="p-0.5 rounded bg-gray-100 disabled:opacity-30 cursor-pointer"><ArrowUp className="w-3 h-3" /></button>
                                    <button type="button" disabled={cIdx === activeSectionCards.length - 1} onClick={() => handleMoveCard(cIdx, cIdx + 1)} className="p-0.5 rounded bg-gray-100 disabled:opacity-30 cursor-pointer"><ArrowDown className="w-3 h-3" /></button>
                                  </div>
                                </div>

                                <BlogImageUploader
                                  compact
                                  acceptVideo={selectedSection.key === 'traditional'}
                                  value={displayImg}
                                  alt={ov.imageAlt || blog.imageAlt || displayTitle}
                                  mediaLibrary={mediaLibrary}
                                  spec={articleCardSpec}
                                  onChange={(url) => updateCardOverride(selectedSection.key, bid, { imageUrl: url })}
                                />

                                <div>
                                  <label className="block text-[10.5px] font-bold text-gray-700 mb-0.5">{secLabels.titleLabel}</label>
                                  <input
                                    type="text"
                                    value={displayTitle}
                                    onChange={(e) => updateCardOverride(selectedSection.key, bid, { title: e.target.value })}
                                    className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white font-semibold"
                                  />
                                </div>

                                {selectedSection.key === 'myths' ? (
                                  <>
                                    <div>
                                      <label className="block text-[10.5px] font-bold text-rose-700 mb-0.5">Myth</label>
                                      <input
                                        type="text"
                                        value={ov.myth ?? ''}
                                        onChange={(e) => updateCardOverride(selectedSection.key, bid, { myth: e.target.value })}
                                        placeholder="Enter common myth..."
                                        className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[10.5px] font-bold text-emerald-700 mb-0.5">Fact</label>
                                      <textarea
                                        rows={2}
                                        value={ov.fact ?? displayDesc}
                                        onChange={(e) => updateCardOverride(selectedSection.key, bid, { fact: e.target.value })}
                                        placeholder="Enter evidence-based fact..."
                                        className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white"
                                      />
                                    </div>
                                  </>
                                ) : (
                                  <div>
                                    <label className="block text-[10.5px] font-bold text-gray-700 mb-0.5">{secLabels.descLabel}</label>
                                    <textarea
                                      rows={2}
                                      value={displayDesc}
                                      onChange={(e) => updateCardOverride(selectedSection.key, bid, { excerpt: e.target.value })}
                                      className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white"
                                    />
                                  </div>
                                )}

                                <div>
                                  <label className="block text-[10px] font-bold text-gray-500 mb-0.5">Article Link</label>
                                  <input
                                    type="text"
                                    value={displayLink}
                                    onChange={(e) => updateCardOverride(selectedSection.key, bid, { link: e.target.value })}
                                    className="w-full px-2 py-1 rounded-lg border border-gray-200 bg-white font-mono text-[10.5px]"
                                  />
                                </div>
                              </div>

                              <div className="flex gap-1.5 pt-1 border-t border-gray-200/70">
                                <button
                                  type="button"
                                  onClick={() => onOpenEditArticle && onOpenEditArticle(blog)}
                                  className="flex-1 py-1.5 rounded-lg bg-white border border-gray-300 hover:bg-gray-50 font-bold text-[#01422e] inline-flex items-center justify-center gap-1 cursor-pointer"
                                >
                                  <Edit3 className="w-3 h-3" /> Edit Article
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveCard(bid)}
                                  className="px-2.5 py-1.5 rounded-lg bg-white border border-red-200 hover:bg-red-50 font-bold text-red-600 inline-flex items-center justify-center gap-1 cursor-pointer"
                                  title="Remove from section only (keeps original article)"
                                >
                                  <Trash2 className="w-3 h-3" /> Remove
                                </button>
                              </div>
                            </div>
                          );
                        })}

                        {/* Quick Add Another Card Tile */}
                        <button
                          type="button"
                          onClick={() => setAddModalOpen(true)}
                          className="min-h-[200px] rounded-2xl border-2 border-dashed border-[#01422e]/30 hover:border-[#01422e] bg-[#fcfbf9] hover:bg-[#f5efe6] flex flex-col items-center justify-center gap-1.5 text-[#01422e] font-bold cursor-pointer transition"
                        >
                          <Plus className="w-5 h-5" />
                          <span>Add another {secLabels.add.toLowerCase()}</span>
                        </button>
                      </div>
                    )}
                    <p className="text-[10.5px] text-gray-500">
                      Removing a card only unlinks it from this section — original articles remain safely in Manage Blogs. Images are saved permanently to media storage.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* ==================== TAB 2: LAYOUT (Hidden until clicked!) ==================== */}
            {editorTab === 'layout' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  <div>
                    <label className="block text-[10.5px] font-bold text-gray-600 mb-1">Background</label>
                    <div className="flex items-center gap-1">
                      <input type="color" value={selectedSection.bgColor || (selectedSection.theme === 'dark' ? '#01422E' : '#EEDCCD')} onChange={(e) => updateSection(selectedSection.key, { bgColor: e.target.value })} className="w-8 h-8 rounded border border-gray-300 cursor-pointer" />
                      <button type="button" onClick={() => updateSection(selectedSection.key, { bgColor: '' })} className="text-[10px] underline text-gray-500 cursor-pointer">Auto</button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-bold text-gray-600 mb-1">Heading Colour</label>
                    <div className="flex items-center gap-1">
                      <input type="color" value={selectedSection.headingColor || '#01422E'} onChange={(e) => updateSection(selectedSection.key, { headingColor: e.target.value })} className="w-8 h-8 rounded border border-gray-300 cursor-pointer" />
                      <button type="button" onClick={() => updateSection(selectedSection.key, { headingColor: '' })} className="text-[10px] underline text-gray-500 cursor-pointer">Auto</button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-bold text-gray-600 mb-1">Text Colour</label>
                    <div className="flex items-center gap-1">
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
                    <label className="block text-[10.5px] font-bold text-gray-600 mb-1">Width</label>
                    <select value={selectedSection.containerWidth || 'contained'} onChange={(e) => updateSection(selectedSection.key, { containerWidth: e.target.value })} className="w-full px-2 py-1.5 rounded-lg border border-gray-300 bg-white">
                      <option value="contained">Contained</option>
                      <option value="full">Full Width</option>
                    </select>
                  </div>
                </div>

                {/* Independent Desktop / Tablet / Mobile Switcher */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-100">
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

                {/* Visual 6-Style Picker */}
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

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-bold text-gray-600 mb-0.5">Columns</label>
                    <select value={devCfg.columns ?? 3} onChange={(e) => updateDeviceSetting(selectedSection.key, deviceTab, { columns: Number(e.target.value) })} className="w-full px-2 py-1.5 rounded-lg border border-gray-300 bg-white">
                      {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-gray-600 mb-0.5">Image Ratio</label>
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

                <div className="flex flex-wrap gap-5 pt-1">
                  <label className="inline-flex items-center gap-2 font-bold text-[#01422e] cursor-pointer">
                    <input type="checkbox" checked={Boolean(devCfg.horizontalScroll)} onChange={(e) => updateDeviceSetting(selectedSection.key, deviceTab, { horizontalScroll: e.target.checked })} className="accent-[#01422e]" />
                    <span>Horizontal scrolling ({deviceTab})</span>
                  </label>
                  <label className="inline-flex items-center gap-2 font-bold text-[#01422e] cursor-pointer">
                    <input type="checkbox" checked={selectedSection.showViewAll !== false} onChange={(e) => updateSection(selectedSection.key, { showViewAll: e.target.checked })} className="accent-[#01422e]" />
                    <span>Show View All button</span>
                  </label>
                </div>

                <div className="pt-3 border-t border-gray-100">
                  <button type="button" onClick={handleReset} disabled={!canEdit || Boolean(busy)} className="px-3 py-1.5 rounded-xl border border-gray-300 text-gray-700 font-bold inline-flex items-center gap-1.5 hover:bg-gray-50 cursor-pointer">
                    <RotateCcw className="w-3.5 h-3.5" /> Reset Draft to Default Layout
                  </button>
                </div>
              </div>
            )}

            {/* ==================== TAB 3: VISIBILITY ==================== */}
            {editorTab === 'visibility' && (
              <div className="space-y-3 p-4 rounded-2xl bg-[#fcfbf9] border border-[#dfcbba]">
                <label className="flex items-center justify-between p-3 rounded-xl bg-white border border-gray-200 cursor-pointer">
                  <div>
                    <p className="font-bold text-[#01422e]">Master Section Visibility</p>
                    <p className="text-[11px] text-gray-500">Turn off to hide this section on all devices.</p>
                  </div>
                  <input type="checkbox" checked={selectedSection.visible !== false} onChange={(e) => updateSection(selectedSection.key, { visible: e.target.checked })} className="w-4 h-4 accent-[#01422e]" />
                </label>

                {[
                  { key: 'showOnDesktop', label: 'Show on Desktop (≥ 1024 px)', icon: Monitor },
                  { key: 'showOnTablet', label: 'Show on Tablet (640–1023 px)', icon: Tablet },
                  { key: 'showOnMobile', label: 'Show on Mobile (< 640 px)', icon: Smartphone },
                ].map((d) => {
                  const Icon = d.icon;
                  return (
                    <label key={d.key} className="flex items-center justify-between p-3 rounded-xl bg-white border border-gray-200 cursor-pointer">
                      <span className="inline-flex items-center gap-2 font-bold text-gray-800">
                        <Icon className="w-4 h-4 text-[#01422e]" />
                        {d.label}
                      </span>
                      <input type="checkbox" checked={selectedSection[d.key] !== false} onChange={(e) => updateSection(selectedSection.key, { [d.key]: e.target.checked })} className="w-4 h-4 accent-[#01422e]" />
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ADD ARTICLE MODAL (Create New OR Link Existing) */}
      {addModalOpen && selectedSection && (
        <div className="fixed inset-0 z-[65] bg-black/60 flex items-center justify-center p-4" onClick={() => setAddModalOpen(false)}>
          <div className="bg-white rounded-3xl max-w-xl w-full max-h-[82vh] overflow-y-auto p-5 space-y-4 border border-[#dfcbba] shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h4 className="font-serif font-bold text-base text-[#01422e]">Add to &ldquo;{selectedSection.title}&rdquo;</h4>
              <button type="button" onClick={() => setAddModalOpen(false)} className="p-1 text-gray-400 hover:text-gray-700 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <button
              type="button"
              onClick={() => {
                setAddModalOpen(false);
                if (onOpenCreateArticle) onOpenCreateArticle(selectedSection.categorySlug || '');
              }}
              className="w-full py-3 rounded-xl bg-[#01422e] text-agri-gold font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Create New Article
            </button>
            <div className="space-y-2 pt-2 border-t border-gray-100">
              <p className="font-bold text-gray-700">Or select an existing published article:</p>
              <div className="space-y-1.5 max-h-60 overflow-y-auto">
                {publishedBlogs.map((b) => {
                  const bid = String(b._id || b.id);
                  const already = activeSectionCards.some((x) => String(x._id || x.id) === bid);
                  return (
                    <button
                      key={bid}
                      type="button"
                      disabled={already}
                      onClick={() => handleLinkExistingBlog(bid)}
                      className="w-full p-2.5 rounded-xl border border-gray-200 hover:bg-[#f5efe6] flex items-center gap-3 text-left disabled:opacity-45 cursor-pointer"
                    >
                      <div className="w-12 h-8 rounded bg-gray-100 overflow-hidden shrink-0">
                        {b.mediaUrl && <img src={b.mediaUrl} alt="" className="w-full h-full object-cover" />}
                      </div>
                      <span className="font-semibold text-[#01422e] flex-1 truncate">{b.title}</span>
                      <span className="text-[10px] font-bold">{already ? 'Added' : 'Select →'}</span>
                    </button>
                  );
                })}
                {publishedBlogs.length === 0 && (
                  <p className="text-gray-400 italic py-4 text-center">No published articles yet.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MULTI-IMAGE UPLOAD & ASSIGN TO CARDS MODAL */}
      {multiUploadOpen && selectedSection && (
        <div className="fixed inset-0 z-[65] bg-black/60 flex items-center justify-center p-4" onClick={() => setMultiUploadOpen(false)}>
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-5 space-y-4 border border-[#dfcbba] shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h4 className="font-serif font-bold text-base text-[#01422e]">Upload Multiple Images &amp; Assign to Cards</h4>
              <button type="button" onClick={() => setMultiUploadOpen(false)} className="p-1 text-gray-400 hover:text-gray-700 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#01422e]">Recommended for:</span>
                {renderDeviceSwitch()}
              </div>
              <label className="w-full py-6 rounded-2xl border-2 border-dashed border-[#01422e]/35 hover:border-[#01422e] bg-[#fcfbf9] flex flex-col items-center justify-center gap-1.5 text-[#01422e] font-bold cursor-pointer">
                <Upload className="w-5 h-5" />
                <span>{multiUploading ? 'Optimising & uploading images...' : 'Select one or multiple images (JPG / PNG / WebP / AVIF)'}</span>
                <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" onChange={handleBatchUpload} disabled={multiUploading} className="sr-only" />
              </label>
              <div
                data-testid="batch-media-spec-hint"
                className="rounded-lg bg-[#f5efe6]/70 border border-[#dfcbba]/80 px-3 py-2 text-[11px] leading-snug text-[#01422e]/90 space-y-0.5"
              >
                <p className="font-semibold text-[#01422e]">
                  {batchUploadSpec.deviceLabel} · {batchUploadSpec.layoutLabel}
                </p>
                <p>
                  <span className="font-semibold">Size:</span> {batchUploadSpec.dimensions}
                  {' · '}
                  <span className="font-semibold">Ratio:</span> {batchUploadSpec.aspectRatio}
                </p>
                <p>
                  <span className="font-semibold">Formats:</span> {batchUploadSpec.imageFormats} (max {batchUploadSpec.imageMaxSize})
                </p>
              </div>
            </div>

            {uploadedBatch.length > 0 && (
              <div className="space-y-2">
                {uploadedBatch.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-3 p-2.5 rounded-xl bg-[#fcfbf9] border border-gray-200">
                    <img src={item.url} alt="" className="w-16 h-10 rounded-lg object-cover shrink-0 border" />
                    <span className="flex-1 truncate text-[11px] font-medium">{item.name}</span>
                    <select
                      value={item.assignedBlogId}
                      onChange={(e) => setUploadedBatch((prev) => prev.map((x, j) => (j === idx ? { ...x, assignedBlogId: e.target.value } : x)))}
                      className="px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white max-w-[200px]"
                    >
                      <option value="">Assign to card...</option>
                      {activeSectionCards.map((b) => (
                        <option key={b._id || b.id} value={String(b._id || b.id)}>{b.title}</option>
                      ))}
                    </select>
                  </div>
                ))}
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setUploadedBatch([])} className="px-4 py-2 rounded-xl border border-gray-300 font-bold cursor-pointer">Clear</button>
                  <button type="button" onClick={handleApplyBatchAssignments} className="px-5 py-2 rounded-xl bg-[#01422e] text-agri-gold font-bold cursor-pointer">Assign Images to Cards</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* LIVE 3-DEVICE PREVIEW MODAL */}
      {previewOpen && (
        <div className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-xs flex flex-col">
          <div className="bg-[#01422e] text-white px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="font-serif font-bold text-sm text-agri-gold">Live Blog Preview</span>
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
            <button type="button" onClick={() => setPreviewOpen(false)} className="p-2 rounded-full hover:bg-white/15 text-white cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 flex justify-center">
            <div className={`bg-white rounded-2xl overflow-hidden shadow-2xl h-fit transition-all ${previewDevice === 'mobile' ? 'w-[390px] max-w-full' : previewDevice === 'tablet' ? 'w-[768px] max-w-full' : 'w-full max-w-[1360px]'}`}>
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
