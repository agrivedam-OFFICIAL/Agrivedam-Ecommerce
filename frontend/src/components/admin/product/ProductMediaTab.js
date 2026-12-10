"use client";

import React, { useState } from 'react';
import { api } from '../../../lib/api';
import ImageProcessorModal from './ImageProcessorModal';
import {
  Upload,
  Trash2,
  RefreshCw,
  Video,
  Link as LinkIcon,
  Image as ImageIcon,
  GripVertical,
  AlertCircle,
  Info,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react';

function formatBytes(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function ProductMediaTab({
  primaryImage,
  setPrimaryImage,
  hoverImage,
  setHoverImage,
  galleryImages,
  setGalleryImages,
  productVideo,
  setProductVideo,
  productName,
  onError,
}) {
  const [pendingCrop, setPendingCrop] = useState(null); // { file, target: 'primary' | 'hover' | 'gallery' | 'replace_gallery', replaceIndex }
  const [uploadingField, setUploadingField] = useState('');
  const [dragIndex, setDragIndex] = useState(null);
  const [videoMode, setVideoMode] = useState(productVideo?.embedUrl ? 'url' : 'upload');

  const handleSelectImageFile = (e, target, replaceIndex = -1) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/avif'];
    if (!allowed.includes(file.type.toLowerCase()) && !/\.(jpe?g|png|webp|avif)$/i.test(file.name)) {
      onError('Wrong image format! Allowed formats: JPG, PNG, WebP, AVIF.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      onError('Image exceeds maximum 5 MB file size limit.');
      return;
    }
    onError('');
    setPendingCrop({ file, target, replaceIndex });
  };

  const handleConfirmProcessedImage = async (formData, clientMeta) => {
    if (!pendingCrop) return;
    const { target, replaceIndex } = pendingCrop;
    setUploadingField(target);
    try {
      const res = await api.uploadFile(formData);
      if (!res || !res.success || !res.url) {
        onError(res?.message || 'Image upload failed validation on server.');
        setPendingCrop(null);
        return;
      }

      const mediaObj = {
        url: res.url,
        originalUrl: res.originalUrl || res.url,
        webpUrl: res.webpUrl || '',
        avifUrl: res.avifUrl || '',
        responsiveUrls: res.responsiveUrls || {},
        width: res.width || clientMeta.width || 0,
        height: res.height || clientMeta.height || 0,
        sizeBytes: res.sizeBytes || 0,
        aspectRatio: res.aspectRatio || '1:1',
        fitMode: clientMeta.fitMode || 'contain',
        alt: target === 'primary' ? (primaryImage?.alt || productName || '') : (target === 'hover' ? (hoverImage?.alt || `${productName} alternate view`) : `${productName} view`),
      };

      if (target === 'primary') {
        setPrimaryImage(mediaObj);
      } else if (target === 'hover') {
        setHoverImage(mediaObj);
      } else if (target === 'replace_gallery' && replaceIndex >= 0) {
        setGalleryImages((prev) => prev.map((g, idx) => (idx === replaceIndex ? { ...mediaObj, order: idx } : g)));
      } else {
        setGalleryImages((prev) => [...prev, { ...mediaObj, order: prev.length }]);
      }
      setPendingCrop(null);
    } catch (err) {
      onError('Upload error: ' + err.message);
    } finally {
      setUploadingField('');
    }
  };

  const handleVideoFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!['video/mp4', 'video/webm'].includes(file.type.toLowerCase()) && !/\.(mp4|webm)$/i.test(file.name)) {
      onError('Wrong video format! Only MP4 and WebM are allowed.');
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      onError('Product video exceeds maximum 25 MB limit.');
      return;
    }

    // Validate duration & dimensions in browser before upload
    const tempUrl = URL.createObjectURL(file);
    const vid = document.createElement('video');
    vid.preload = 'metadata';
    vid.onloadedmetadata = async () => {
      const duration = Math.round(vid.duration || 0);
      const vw = vid.videoWidth || 0;
      const vh = vid.videoHeight || 0;
      URL.revokeObjectURL(tempUrl);

      if (duration > 60) {
        onError(`Video duration (${duration}s) exceeds maximum 60 seconds limit.`);
        return;
      }

      setUploadingField('video');
      onError('');
      try {
        const res = await api.uploadFile(file, { purpose: 'product_video', width: vw, height: vh });
        if (res && res.success && res.url) {
          setProductVideo((prev) => ({
            ...prev,
            sourceType: 'upload',
            url: res.url,
            embedUrl: '',
            width: vw,
            height: vh,
            durationSeconds: duration,
            sizeBytes: res.sizeBytes || file.size,
            format: res.format || 'mp4',
          }));
        } else {
          onError(res?.message || 'Video upload rejected by server.');
        }
      } catch (err) {
        onError('Video upload failed.');
      } finally {
        setUploadingField('');
      }
    };
    vid.onerror = () => {
      URL.revokeObjectURL(tempUrl);
      onError('Invalid or corrupted video file.');
    };
    vid.src = tempUrl;
  };

  const handleVideoThumbnailUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      onError('Video thumbnail exceeds 2 MB limit.');
      return;
    }
    setUploadingField('video_thumb');
    onError('');
    try {
      const res = await api.uploadFile(file, { purpose: 'product_video_thumb' });
      if (res && res.success && res.url) {
        setProductVideo((prev) => ({ ...prev, thumbnailUrl: res.url }));
      } else {
        onError(res?.message || 'Thumbnail upload failed.');
      }
    } catch (err) {
      onError('Thumbnail upload failed.');
    } finally {
      setUploadingField('');
    }
  };

  const handleGalleryDrop = (targetIdx) => {
    if (dragIndex === null || dragIndex === targetIdx) return;
    setGalleryImages((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(dragIndex, 1);
      copy.splice(targetIdx, 0, moved);
      return copy.map((g, i) => ({ ...g, order: i }));
    });
    setDragIndex(null);
  };

  const moveGalleryItem = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= galleryImages.length) return;
    setGalleryImages((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy.map((g, i) => ({ ...g, order: i }));
    });
  };

  const hasPrimary = Boolean(primaryImage?.url && primaryImage.url !== '/logo.png');
  const hasHover = Boolean(hoverImage?.url);

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Media Guidelines Banner */}
      <div className="p-3.5 rounded-2xl bg-[#f5efe6] border border-[#dfcbba] text-xs text-[#01422e] flex items-start gap-2.5">
        <Info className="w-4 h-4 shrink-0 mt-0.5 text-agri-gold-dark" />
        <div className="space-y-0.5">
          <p className="font-bold">Product Media Roles &amp; Responsive Storefront Guides</p>
          <p className="text-[11px] text-gray-700 leading-relaxed">
            <strong>Primary Image</strong> is required for product cards &amp; PDP. <strong>Hover Image</strong> shows only on desktop card hover (without layout shift).{' '}
            <strong>Gallery Images</strong> are additional PDP views (drag-and-drop to reorder). Originals are preserved securely and served as optimized WebP/AVIF.
          </p>
        </div>
      </div>

      {/* Row 1: Primary Image + Hover Image */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* PRIMARY IMAGE CARD */}
        <div className="p-4 rounded-2xl bg-[#fcfaf7] border border-[#dfcbba] space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-extrabold text-[#01422e] uppercase tracking-wider flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-agri-gold-dark" />
                <span>Primary Image <span className="text-red-500">*</span></span>
              </span>
              <p className="text-[10px] text-gray-500">Default product card &amp; main view</p>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
              Required
            </span>
          </div>

          <div className="text-[10px] bg-white px-2.5 py-1.5 rounded-xl border border-gray-200 text-gray-600 font-medium">
            Guide: <strong>1200×1200 px (1:1 Square)</strong> • Auto-fits Mobile/Tablet/Desktop cards &amp; PDP zoom • Min 400×400 px • Max <strong>5 MB</strong>
          </div>

          {hasPrimary ? (
            <div className="space-y-2.5">
              <div className="relative w-full h-48 rounded-2xl overflow-hidden border border-gray-200 bg-white flex items-center justify-center">
                <img
                  src={primaryImage.url}
                  alt={primaryImage.alt || productName || 'Primary'}
                  className={`w-full h-full ${primaryImage.fitMode === 'cover' ? 'object-cover' : 'object-contain p-2'}`}
                />
                <span className="absolute top-2 left-2 bg-[#01422e] text-agri-gold text-[9px] font-bold px-2 py-0.5 rounded-full">
                  Primary • {primaryImage.fitMode === 'cover' ? 'Cover' : 'Contain (Safe)'}
                </span>
              </div>

              {/* Metadata & Fit Toggle */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-gray-600 bg-white px-2.5 py-1.5 rounded-xl border border-gray-200">
                <span>
                  {primaryImage.width > 0 ? `${primaryImage.width}×${primaryImage.height}px` : 'Dimensions N/A'}
                  {primaryImage.sizeBytes > 0 ? ` • ${formatBytes(primaryImage.sizeBytes)}` : ''}
                  {primaryImage.aspectRatio ? ` • ${primaryImage.aspectRatio}` : ''}
                </span>
                <select
                  value={primaryImage.fitMode || 'contain'}
                  onChange={(e) => setPrimaryImage((prev) => ({ ...prev, fitMode: e.target.value }))}
                  className="text-[10px] font-bold bg-gray-50 border border-gray-200 rounded px-1.5 py-0.5 cursor-pointer"
                >
                  <option value="contain">Contain (No Crop)</option>
                  <option value="cover">Cover (Fill Box)</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <label className="flex-1 py-2 px-3 rounded-xl bg-[#01422e] hover:bg-[#025a3f] text-agri-gold text-xs font-bold text-center cursor-pointer transition flex items-center justify-center gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Replace Primary</span>
                  <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(e) => handleSelectImageFile(e, 'primary')} className="hidden" />
                </label>
                <button
                  type="button"
                  onClick={() => setPrimaryImage({ url: '', originalUrl: '', webpUrl: '', avifUrl: '', responsiveUrls: {}, width: 0, height: 0, sizeBytes: 0, aspectRatio: '', fitMode: 'contain', alt: '' })}
                  className="p-2 rounded-xl bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 cursor-pointer"
                  title="Remove Primary Image"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <label className="flex flex-col items-center justify-center gap-2 h-48 border-2 border-dashed border-[#01422e]/40 hover:border-[#01422e] rounded-2xl bg-white hover:bg-emerald-50/30 transition cursor-pointer p-4 text-center">
              <Upload className="w-6 h-6 text-[#01422e]" />
              <span className="text-xs font-bold text-[#01422e]">
                {uploadingField === 'primary' ? 'Uploading...' : '+ Upload Primary Image'}
              </span>
              <span className="text-[10px] text-gray-500">Default product card (1200×1200 px)</span>
              <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(e) => handleSelectImageFile(e, 'primary')} className="hidden" />
            </label>
          )}
        </div>

        {/* HOVER IMAGE CARD */}
        <div className="p-4 rounded-2xl bg-[#fcfaf7] border border-[#dfcbba] space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-extrabold text-[#01422e] uppercase tracking-wider flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-agri-gold-dark" />
                <span>Hover Image</span>
              </span>
              <p className="text-[10px] text-gray-500">Secondary card image on desktop hover</p>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
              Optional
            </span>
          </div>

          <div className="text-[10px] bg-white px-2.5 py-1.5 rounded-xl border border-gray-200 text-gray-600 font-medium">
            Guide: <strong>1200×1200 px (1:1 Square)</strong> • Auto-fits all screen sizes • Max <strong>5 MB</strong> • Empty = keeps Primary
          </div>

          {hasHover ? (
            <div className="space-y-2.5">
              <div className="relative w-full h-48 rounded-2xl overflow-hidden border border-gray-200 bg-white flex items-center justify-center">
                <img
                  src={hoverImage.url}
                  alt={hoverImage.alt || `${productName} hover`}
                  className={`w-full h-full ${hoverImage.fitMode === 'cover' ? 'object-cover' : 'object-contain p-2'}`}
                />
                <span className="absolute top-2 left-2 bg-amber-500 text-white text-[9px] font-bold px-2 py-0.5 rounded-full">
                  Hover Card Image
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-gray-600 bg-white px-2.5 py-1.5 rounded-xl border border-gray-200">
                <span>
                  {hoverImage.width > 0 ? `${hoverImage.width}×${hoverImage.height}px` : 'Dimensions N/A'}
                  {hoverImage.sizeBytes > 0 ? ` • ${formatBytes(hoverImage.sizeBytes)}` : ''}
                  {hoverImage.aspectRatio ? ` • ${hoverImage.aspectRatio}` : ''}
                </span>
                <select
                  value={hoverImage.fitMode || 'contain'}
                  onChange={(e) => setHoverImage((prev) => ({ ...prev, fitMode: e.target.value }))}
                  className="text-[10px] font-bold bg-gray-50 border border-gray-200 rounded px-1.5 py-0.5 cursor-pointer"
                >
                  <option value="contain">Contain (No Crop)</option>
                  <option value="cover">Cover (Fill Box)</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <label className="flex-1 py-2 px-3 rounded-xl bg-white hover:bg-gray-50 text-[#01422e] border border-[#01422e] text-xs font-bold text-center cursor-pointer transition flex items-center justify-center gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Replace Hover</span>
                  <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(e) => handleSelectImageFile(e, 'hover')} className="hidden" />
                </label>
                <button
                  type="button"
                  onClick={() => setHoverImage({ url: '', originalUrl: '', webpUrl: '', avifUrl: '', responsiveUrls: {}, width: 0, height: 0, sizeBytes: 0, aspectRatio: '', fitMode: 'contain', alt: '' })}
                  className="p-2 rounded-xl bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 cursor-pointer"
                  title="Remove Hover Image"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <label className="flex flex-col items-center justify-center gap-2 h-48 border-2 border-dashed border-gray-300 hover:border-[#01422e] rounded-2xl bg-white hover:bg-amber-50/20 transition cursor-pointer p-4 text-center">
              <Upload className="w-6 h-6 text-gray-500" />
              <span className="text-xs font-bold text-[#01422e]">
                {uploadingField === 'hover' ? 'Uploading...' : '+ Upload Hover Image'}
              </span>
              <span className="text-[10px] text-gray-500">Secondary card image shown on hover</span>
              <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(e) => handleSelectImageFile(e, 'hover')} className="hidden" />
            </label>
          )}
        </div>
      </div>

      {/* Row 2: GALLERY IMAGES (Other product views with Drag & Drop Reorder) */}
      <div className="p-4 rounded-2xl bg-[#fcfaf7] border border-[#dfcbba] space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="text-xs font-extrabold text-[#01422e] uppercase tracking-wider">
              Gallery Images ({galleryImages.length} / 8)
            </span>
            <p className="text-[10px] text-gray-500">
              Other product views (ingredients back label, packaging, lifestyle). Drag &amp; drop cards to reorder.
            </p>
          </div>
          {galleryImages.length < 8 && (
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#01422e] text-agri-gold rounded-xl text-xs font-bold cursor-pointer hover:bg-[#025a3f] transition self-start sm:self-auto">
              <Upload className="w-3.5 h-3.5" />
              <span>+ Upload Gallery Image</span>
              <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(e) => handleSelectImageFile(e, 'gallery')} className="hidden" />
            </label>
          )}
        </div>

        <div className="text-[10px] bg-white px-2.5 py-1.5 rounded-xl border border-gray-200 text-gray-600 font-medium">
          Guide: <strong>1200×1200 px (1:1 Square)</strong> • Auto-fits Mobile/Tablet/Desktop PDP gallery • Up to <strong>8 images</strong> • Max <strong>5 MB</strong>
        </div>

        {galleryImages.length === 0 ? (
          <div className="py-6 text-center text-[11px] text-gray-400 bg-white rounded-xl border border-dashed border-gray-200">
            No additional gallery images added yet. Click &quot;+ Upload Gallery Image&quot; to add more product angles.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {galleryImages.map((g, idx) => (
              <div
                key={`${g.url}_${idx}`}
                draggable
                onDragStart={() => setDragIndex(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleGalleryDrop(idx)}
                className={`p-2 rounded-2xl bg-white border transition space-y-2 shadow-2xs cursor-grab active:cursor-grabbing ${
                  dragIndex === idx ? 'border-agri-gold ring-2 ring-agri-gold/40 opacity-70' : 'border-gray-200 hover:border-[#01422e]/50'
                }`}
              >
                <div className="relative w-full aspect-square rounded-xl overflow-hidden bg-gray-50 border border-gray-100">
                  <img
                    src={g.url}
                    alt={g.alt || `Gallery ${idx + 1}`}
                    className={`w-full h-full ${g.fitMode === 'cover' ? 'object-cover' : 'object-contain p-1'}`}
                  />
                  <span className="absolute top-1.5 left-1.5 bg-black/65 text-white text-[9px] font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5">
                    <GripVertical className="w-2.5 h-2.5" />
                    #{idx + 1}
                  </span>
                </div>

                <div className="text-[9px] text-gray-500 truncate text-center">
                  {g.width > 0 ? `${g.width}×${g.height}` : 'Gallery'} {g.sizeBytes > 0 ? `• ${formatBytes(g.sizeBytes)}` : ''}
                </div>

                <div className="flex items-center justify-between gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveGalleryItem(idx, -1)}
                    className="p-1 rounded bg-gray-100 hover:bg-gray-200 disabled:opacity-30 cursor-pointer"
                    title="Move Left"
                  >
                    <ArrowLeft className="w-3 h-3" />
                  </button>
                  <label className="flex-1 py-1 text-center rounded bg-blue-50 hover:bg-blue-100 text-blue-700 text-[10px] font-bold cursor-pointer">
                    Replace
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      onChange={(e) => handleSelectImageFile(e, 'replace_gallery', idx)}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setGalleryImages((prev) => prev.filter((_, i) => i !== idx).map((item, i) => ({ ...item, order: i })))}
                    className="p-1 rounded bg-red-50 hover:bg-red-100 text-red-600 cursor-pointer"
                    title="Delete"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === galleryImages.length - 1}
                    onClick={() => moveGalleryItem(idx, 1)}
                    className="p-1 rounded bg-gray-100 hover:bg-gray-200 disabled:opacity-30 cursor-pointer"
                    title="Move Right"
                  >
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Row 3: PRODUCT VIDEO (OPTIONAL) */}
      <div className="p-4 rounded-2xl bg-[#fcfaf7] border border-[#dfcbba] space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="text-xs font-extrabold text-[#01422e] uppercase tracking-wider flex items-center gap-1.5">
              <Video className="w-4 h-4 text-agri-gold-dark" />
              <span>Product Video (Optional)</span>
            </span>
            <p className="text-[10px] text-gray-500">
              Show supported formats, dimensions, duration &amp; file size. Plays inline on PDP with lazy loading &amp; thumbnail.
            </p>
          </div>
          {(productVideo?.url || productVideo?.embedUrl) && (
            <button
              type="button"
              onClick={() => setProductVideo({ sourceType: 'none', url: '', embedUrl: '', thumbnailUrl: '', width: 0, height: 0, durationSeconds: 0, sizeBytes: 0, format: '' })}
              className="px-2.5 py-1 rounded-lg bg-red-50 text-red-600 text-[10px] font-bold hover:bg-red-100 border border-red-200 cursor-pointer self-start"
            >
              Remove Video
            </button>
          )}
        </div>

        <div className="text-[10px] bg-white px-2.5 py-1.5 rounded-xl border border-gray-200 text-gray-600 font-medium">
          Specs: Formats <strong>MP4 / WebM</strong> or approved embed (YouTube / Vimeo) • Recommended <strong>1080×1080 px (1:1) or 1280×720 px (16:9)</strong> — auto-scales on Mobile &amp; Desktop • Max <strong>60 sec</strong> • Max <strong>25 MB</strong>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#01422e] text-agri-gold rounded-xl text-xs font-bold cursor-pointer hover:bg-[#025a3f] transition">
            <Upload className="w-3.5 h-3.5" />
            <span>{uploadingField === 'video' ? 'Uploading Video...' : '+ Upload Video'}</span>
            <input type="file" accept="video/mp4,video/webm" onChange={handleVideoFileChange} disabled={uploadingField === 'video'} className="hidden" />
          </label>

          <button
            type="button"
            onClick={() => setVideoMode('url')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer transition ${
              videoMode === 'url' ? 'bg-amber-50 border-agri-gold text-[#01422e]' : 'bg-white border-gray-300 text-gray-700'
            }`}
          >
            <LinkIcon className="w-3.5 h-3.5" />
            <span>Add Video URL</span>
          </button>

          <label className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-gray-300 hover:border-[#01422e] text-[#01422e] rounded-xl text-xs font-bold cursor-pointer transition">
            <ImageIcon className="w-3.5 h-3.5" />
            <span>{uploadingField === 'video_thumb' ? 'Uploading Thumb...' : 'Set Thumbnail'}</span>
            <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={handleVideoThumbnailUpload} className="hidden" />
          </label>
        </div>

        <p className="text-[10.5px] text-amber-800 font-medium">
          <strong>Note:</strong> Video: <strong>1080×1080</strong> or <strong>1280×720 px</strong> (MP4/WebM, max 60 sec / 25 MB) • Video Thumbnail Image: <strong>1200×1200 px</strong> (1:1) or <strong>1280×720 px</strong> (16:9), JPG/PNG/WebP/AVIF, max 5 MB.
        </p>

        {videoMode === 'url' && (
          <div className="space-y-1.5">
            <input
              type="text"
              value={productVideo?.embedUrl || ''}
              onChange={(e) => {
                const val = e.target.value;
                setProductVideo((prev) => ({
                  ...prev,
                  sourceType: val.trim() ? 'url' : (prev.url ? 'upload' : 'none'),
                  embedUrl: val,
                  url: val.trim() ? '' : prev.url,
                }));
              }}
              placeholder="Paste YouTube, Vimeo, or direct MP4/WebM video URL..."
              className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs bg-white focus:outline-hidden focus:border-[#01422e]"
            />
          </div>
        )}

        {(productVideo?.url || productVideo?.embedUrl || productVideo?.thumbnailUrl) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {(productVideo.url || productVideo.embedUrl) && (
              <div className="p-2.5 bg-white rounded-xl border border-gray-200 space-y-1.5">
                <span className="text-[10px] font-bold text-gray-600 block">Video Preview</span>
                {productVideo.url ? (
                  <video
                    src={productVideo.url}
                    poster={productVideo.thumbnailUrl || primaryImage?.url || undefined}
                    controls
                    preload="metadata"
                    className="w-full max-h-40 rounded-lg bg-black"
                  />
                ) : (
                  <div className="text-[11px] font-mono text-emerald-800 bg-emerald-50 p-2 rounded-lg break-all">
                    Embed URL: {productVideo.embedUrl}
                  </div>
                )}
                {(productVideo.durationSeconds > 0 || productVideo.sizeBytes > 0) && (
                  <p className="text-[10px] text-gray-500">
                    {productVideo.width > 0 ? `${productVideo.width}×${productVideo.height}px • ` : ''}
                    {productVideo.durationSeconds > 0 ? `${productVideo.durationSeconds}s • ` : ''}
                    {productVideo.sizeBytes > 0 ? formatBytes(productVideo.sizeBytes) : ''}
                  </p>
                )}
              </div>
            )}

            {productVideo.thumbnailUrl && (
              <div className="p-2.5 bg-white rounded-xl border border-gray-200 space-y-1.5">
                <span className="text-[10px] font-bold text-gray-600 block">Video Thumbnail</span>
                <img src={productVideo.thumbnailUrl} alt="Video thumbnail" className="w-full max-h-40 object-contain rounded-lg bg-gray-50" />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Interactive Crop / Contain / Optimize Modal */}
      {pendingCrop && (
        <ImageProcessorModal
          file={pendingCrop.file}
          purpose={pendingCrop.target === 'hover' ? 'product_hover' : pendingCrop.target === 'primary' ? 'product_primary' : 'product_gallery'}
          onCancel={() => setPendingCrop(null)}
          onConfirm={handleConfirmProcessedImage}
        />
      )}
    </div>
  );
}
