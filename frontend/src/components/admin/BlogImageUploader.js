"use client";

import React, { useRef, useState } from 'react';
import { api } from '../../lib/api';
import { compressImageForUpload } from '../../lib/homeLayout';
import { Upload, Image as ImageIcon, Trash2, X, Check, AlertCircle, FolderOpen } from 'lucide-react';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export default function BlogImageUploader({
  value = '',
  alt = '',
  onChange,
  onAltChange,
  acceptVideo = false,
  mediaLibrary = [],
  label = 'Upload Image',
  compact = false,
  aspectClass = 'aspect-[16/10]',
  spec = null,
}) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [libraryOpen, setLibraryOpen] = useState(false);

  const handleFile = async (e) => {
    const rawFile = e.target.files?.[0];
    e.target.value = '';
    if (!rawFile) return;

    const isVid = rawFile.type?.startsWith('video/') || /\.(mp4|webm|mov|m4v)$/i.test(rawFile.name || '');
    if (!isVid && rawFile.size > MAX_IMAGE_BYTES) {
      setError(`Image exceeds 5 MB (${(rawFile.size / (1024 * 1024)).toFixed(1)} MB).`);
      return;
    }

    setUploading(true);
    setError('');
    try {
      const fileToSend =
        !isVid && rawFile.type?.startsWith('image/')
          ? await compressImageForUpload(rawFile, { maxWidth: 1600, quality: 0.85 })
          : rawFile;
      const res = await api.uploadFile(fileToSend, { purpose: 'blog_media' });
      if (res?.success && res.url) {
        onChange(res.url, isVid ? 'video' : 'image');
      } else {
        setError(res?.message || 'Upload failed.');
      }
    } catch {
      setError('Upload failed. Please check your connection.');
    } finally {
      setUploading(false);
    }
  };

  const isVideoUrl = /\.(mp4|webm|mov|m4v)(\?|$)/i.test(String(value || ''));

  return (
    <div className="space-y-1.5">
      {/* Preview box */}
      <div className={`relative w-full ${aspectClass} rounded-xl overflow-hidden border border-[#dfcbba] bg-[#fcfbf9] group`}>
        {value ? (
          isVideoUrl ? (
            <video src={value} muted playsInline controls className="w-full h-full object-cover" />
          ) : (
            <img src={value} alt={alt || label} className="w-full h-full object-cover block" />
          )
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 gap-1">
            <ImageIcon className="w-5 h-5" />
            <span className="text-[10px]">No image yet</span>
          </div>
        )}

        {uploading && (
          <div className="absolute inset-0 bg-black/55 text-white flex items-center justify-center text-[11px] font-bold">
            Optimising &amp; uploading...
          </div>
        )}

        {value && !uploading && (
          <button
            type="button"
            onClick={() => onChange('', 'image')}
            title="Remove image"
            className="absolute top-1.5 right-1.5 p-1 rounded-full bg-black/65 hover:bg-red-600 text-white cursor-pointer transition"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-wrap gap-1.5">
        <label className="flex-1 min-w-[96px] inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#f5efe6] hover:bg-[#e8dcc8] border border-[#dfcbba] text-[#01422e] text-[11px] font-bold cursor-pointer transition">
          <Upload className="w-3 h-3" />
          <span>{uploading ? 'Uploading...' : value ? 'Change Image' : label}</span>
          <input
            ref={inputRef}
            type="file"
            accept={acceptVideo ? 'image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm' : 'image/jpeg,image/png,image/webp,image/avif'}
            onChange={handleFile}
            disabled={uploading}
            className="sr-only"
          />
        </label>

        {mediaLibrary.length > 0 && (
          <button
            type="button"
            onClick={() => setLibraryOpen(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-gray-50 border border-gray-300 text-gray-700 text-[11px] font-semibold cursor-pointer"
            title="Choose from existing uploads"
          >
            <FolderOpen className="w-3 h-3" />
            <span>{compact ? 'Library' : 'Select Existing'}</span>
          </button>
        )}
      </div>

      {spec && (
        <div
          data-testid="media-spec-hint"
          className="rounded-lg bg-[#f5efe6]/70 border border-[#dfcbba]/80 px-2.5 py-1.5 text-[10.5px] leading-snug text-[#01422e]/90 space-y-0.5"
        >
          <p className="font-semibold text-[#01422e]">
            {spec.deviceLabel} · {spec.layoutLabel}
          </p>
          <p>
            <span className="font-semibold">Size:</span> {spec.dimensions}
            {' · '}
            <span className="font-semibold">Ratio:</span> {spec.aspectRatio}
          </p>
          <p>
            <span className="font-semibold">{spec.acceptVideo ? 'Image:' : 'Formats:'}</span>{' '}
            {spec.imageFormats} (max {spec.imageMaxSize})
          </p>
          {spec.acceptVideo && spec.videoFormats && (
            <p>
              <span className="font-semibold">Video:</span> {spec.videoFormats} (max {spec.videoMaxSize})
            </p>
          )}
        </div>
      )}

      {!compact && onAltChange && (
        <input
          type="text"
          value={alt}
          onChange={(e) => onAltChange(e.target.value)}
          placeholder="Image ALT text (SEO)"
          className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white text-[11px]"
        />
      )}

      {error && (
        <p className="text-[10.5px] text-red-700 flex items-center gap-1 font-semibold">
          <AlertCircle className="w-3 h-3 shrink-0" />
          <span>{error}</span>
        </p>
      )}

      {/* Existing Media Library Picker Modal */}
      {libraryOpen && (
        <div
          className="fixed inset-0 z-[70] bg-black/65 flex items-center justify-center p-4"
          onClick={() => setLibraryOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full max-h-[80vh] overflow-y-auto p-5 space-y-3 border border-[#dfcbba] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h4 className="font-serif font-bold text-sm text-[#01422e]">Select Previously Uploaded Image</h4>
              <button type="button" onClick={() => setLibraryOpen(false)} className="p-1 text-gray-400 hover:text-gray-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
              {mediaLibrary.map((url, idx) => {
                const selected = url === value;
                return (
                  <button
                    key={`${url}-${idx}`}
                    type="button"
                    onClick={() => {
                      onChange(url, /\.(mp4|webm|mov|m4v)(\?|$)/i.test(url) ? 'video' : 'image');
                      setLibraryOpen(false);
                    }}
                    className={`relative aspect-[16/10] rounded-lg overflow-hidden border-2 cursor-pointer ${
                      selected ? 'border-[#01422e] ring-2 ring-agri-gold' : 'border-gray-200 hover:border-[#01422e]/60'
                    }`}
                  >
                    <img src={url} alt={`Upload ${idx + 1}`} className="w-full h-full object-cover" />
                    {selected && (
                      <span className="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#01422e] text-agri-gold flex items-center justify-center">
                        <Check className="w-3 h-3" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
