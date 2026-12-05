"use client";

import React, { useState, useEffect, useRef } from 'react';
import { X, Crop, Maximize2, Minimize2, Check, AlertCircle, Sparkles } from 'lucide-react';

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), type, quality);
    } catch (e) {
      resolve(null);
    }
  });
}

function formatBytes(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function calcAspectRatio(w, h) {
  if (!w || !h) return '';
  const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
  const d = gcd(w, h);
  const rw = Math.round(w / d);
  const rh = Math.round(h / d);
  return rw > 25 || rh > 25 ? `${(w / h).toFixed(2)}:1` : `${rw}:${rh}`;
}

export default function ImageProcessorModal({ file, purpose = 'product_primary', onCancel, onConfirm }) {
  const [imgEl, setImgEl] = useState(null);
  const [objectUrl, setObjectUrl] = useState('');
  const [meta, setMeta] = useState({ width: 0, height: 0, sizeBytes: 0, aspectRatio: '' });
  const [mode, setMode] = useState('contain'); // 'contain' (no crop, preserves packaging text) | 'crop' | 'original'
  const [targetSize, setTargetSize] = useState(1200);
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0); // -50 to 50 %
  const [offsetY, setOffsetY] = useState(0); // -50 to 50 %
  const [padColor, setPadColor] = useState('#ffffff');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(''), 5000);
    return () => clearTimeout(t);
  }, [error]);
  const previewCanvasRef = useRef(null);

  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setObjectUrl(url);
    const img = new window.Image();
    img.onload = () => {
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      setImgEl(img);
      setMeta({
        width: w,
        height: h,
        sizeBytes: file.size,
        aspectRatio: calcAspectRatio(w, h),
      });
      if (w < 400 || h < 400) {
        setError(`Low resolution (${w}×${h}px). Minimum 400×400px required (1200×1200px recommended).`);
      } else if (file.size > 5 * 1024 * 1024) {
        setError(`File size (${formatBytes(file.size)}) exceeds the 5 MB limit.`);
      } else {
        setError('');
      }
      // Default to 'contain' when non-square so packaging text is NEVER silently cropped
      setMode(Math.abs(w - h) <= 4 ? 'original' : 'contain');
    };
    img.onerror = () => {
      setError('Could not decode image file. Please select a valid JPG, PNG, WebP, or AVIF image.');
    };
    img.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const drawProcessed = (canvas, outSize) => {
    if (!canvas || !imgEl) return { outW: 0, outH: 0 };
    const ctx = canvas.getContext('2d');
    const srcW = imgEl.naturalWidth;
    const srcH = imgEl.naturalHeight;

    if (mode === 'original') {
      const scale = Math.min(1, outSize / Math.max(srcW, srcH));
      const outW = Math.round(srcW * scale);
      const outH = Math.round(srcH * scale);
      canvas.width = outW;
      canvas.height = outH;
      ctx.clearRect(0, 0, outW, outH);
      ctx.drawImage(imgEl, 0, 0, outW, outH);
      return { outW, outH };
    }

    canvas.width = outSize;
    canvas.height = outSize;
    ctx.fillStyle = padColor;
    ctx.fillRect(0, 0, outSize, outSize);

    if (mode === 'contain') {
      const scale = Math.min(outSize / srcW, outSize / srcH);
      const drawW = srcW * scale;
      const drawH = srcH * scale;
      const dx = (outSize - drawW) / 2;
      const dy = (outSize - drawH) / 2;
      ctx.drawImage(imgEl, dx, dy, drawW, drawH);
    } else {
      // 'crop' (cover square with explicit user zoom & pan)
      const baseScale = Math.max(outSize / srcW, outSize / srcH) * zoom;
      const drawW = srcW * baseScale;
      const drawH = srcH * baseScale;
      const maxPanX = Math.max(0, (drawW - outSize) / 2);
      const maxPanY = Math.max(0, (drawH - outSize) / 2);
      const dx = (outSize - drawW) / 2 + (offsetX / 50) * maxPanX;
      const dy = (outSize - drawH) / 2 + (offsetY / 50) * maxPanY;
      ctx.drawImage(imgEl, dx, dy, drawW, drawH);
    }
    return { outW: outSize, outH: outSize };
  };

  useEffect(() => {
    if (!imgEl || !previewCanvasRef.current) return;
    drawProcessed(previewCanvasRef.current, 320);
  }, [imgEl, mode, zoom, offsetX, offsetY, padColor]);

  const handleApply = async () => {
    if (!imgEl || error) return;
    setProcessing(true);
    try {
      const outCanvas = document.createElement('canvas');
      const { outW, outH } = drawProcessed(outCanvas, targetSize);

      const webpBlob = await canvasToBlob(outCanvas, 'image/webp', 0.88);
      const avifBlob = await canvasToBlob(outCanvas, 'image/avif', 0.82);

      const c800 = document.createElement('canvas');
      drawProcessed(c800, Math.min(800, targetSize));
      const thumb800 = await canvasToBlob(c800, 'image/webp', 0.85);

      const c400 = document.createElement('canvas');
      drawProcessed(c400, Math.min(400, targetSize));
      const thumb400 = await canvasToBlob(c400, 'image/webp', 0.82);

      const formData = new FormData();
      formData.append('file', file);
      formData.append('purpose', purpose);
      formData.append('width', String(outW));
      formData.append('height', String(outH));
      if (webpBlob) formData.append('webpFile', webpBlob, 'optimized.webp');
      if (avifBlob && avifBlob.type === 'image/avif') formData.append('avifFile', avifBlob, 'optimized.avif');
      if (thumb800) formData.append('thumb800', thumb800, 'thumb800.webp');
      if (thumb400) formData.append('thumb400', thumb400, 'thumb400.webp');

      await onConfirm(formData, {
        fitMode: mode === 'contain' ? 'contain' : 'cover',
        width: outW,
        height: outH,
      });
    } catch (e) {
      setError('Failed to process image: ' + (e.message || 'Unknown error'));
    } finally {
      setProcessing(false);
    }
  };

  if (!file) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
      <div className="bg-white rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl border border-[#dfcbba]">
        <div className="bg-[#01422e] text-white px-5 py-4 flex items-center justify-between">
          <div>
            <h3 className="font-serif font-bold text-base text-agri-gold flex items-center gap-2">
              <Crop className="w-4 h-4" />
              <span>Image Preview, Crop &amp; Optimization</span>
            </h3>
            <p className="text-[11px] text-white/80">
              Original: {meta.width}×{meta.height}px • {formatBytes(meta.sizeBytes)} • Ratio {meta.aspectRatio || '—'}
            </p>
          </div>
          <button type="button" onClick={onCancel} className="p-1.5 rounded-full hover:bg-white/10 text-white/80 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-start">
            <div className="sm:col-span-6 flex flex-col items-center">
              <div className="w-64 h-64 rounded-2xl border-2 border-[#dfcbba] bg-[#f7f4ee] overflow-hidden flex items-center justify-center shadow-inner">
                <canvas ref={previewCanvasRef} className="max-w-full max-h-full object-contain" />
              </div>
              <span className="text-[10px] text-gray-500 mt-2 font-medium">
                Live storefront output preview (no stretching)
              </span>
            </div>

            <div className="sm:col-span-6 space-y-3">
              <div>
                <label className="block font-bold text-gray-800 mb-1.5">Framing Mode (Protects Packaging Text)</label>
                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => setMode('contain')}
                    className={`w-full px-3 py-2 rounded-xl border text-left font-bold flex items-center gap-2 cursor-pointer ${
                      mode === 'contain' ? 'bg-emerald-50 border-[#01422e] text-[#01422e]' : 'bg-white border-gray-200 text-gray-700'
                    }`}
                  >
                    <Minimize2 className="w-3.5 h-3.5" />
                    <div>
                      <div>Contain / Pad to Square (Safe)</div>
                      <div className="text-[10px] font-normal text-gray-500">Keeps full packaging text visible with clean padding</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMode('crop')}
                    className={`w-full px-3 py-2 rounded-xl border text-left font-bold flex items-center gap-2 cursor-pointer ${
                      mode === 'crop' ? 'bg-emerald-50 border-[#01422e] text-[#01422e]' : 'bg-white border-gray-200 text-gray-700'
                    }`}
                  >
                    <Crop className="w-3.5 h-3.5" />
                    <div>
                      <div>Manual Square Crop (1:1)</div>
                      <div className="text-[10px] font-normal text-gray-500">Adjust zoom and position explicitly</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMode('original')}
                    className={`w-full px-3 py-2 rounded-xl border text-left font-bold flex items-center gap-2 cursor-pointer ${
                      mode === 'original' ? 'bg-emerald-50 border-[#01422e] text-[#01422e]' : 'bg-white border-gray-200 text-gray-700'
                    }`}
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    <div>
                      <div>Resize Proportionally (Original Ratio)</div>
                      <div className="text-[10px] font-normal text-gray-500">Zero cropping, preserves original aspect ratio</div>
                    </div>
                  </button>
                </div>
              </div>

              {mode === 'contain' && (
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-gray-50 border border-gray-200">
                  <span className="font-bold text-gray-700">Padding Background:</span>
                  <div className="flex items-center gap-1.5">
                    {['#ffffff', '#fcfaf7', '#f5efe6'].map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setPadColor(c)}
                        className={`w-6 h-6 rounded-full border-2 cursor-pointer ${padColor === c ? 'border-[#01422e] scale-110' : 'border-gray-300'}`}
                        style={{ backgroundColor: c }}
                        title={c}
                      />
                    ))}
                  </div>
                </div>
              )}

              {mode === 'crop' && (
                <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 space-y-2">
                  <div>
                    <label className="flex justify-between font-bold text-gray-700">
                      <span>Zoom</span>
                      <span>{zoom.toFixed(2)}x</span>
                    </label>
                    <input type="range" min="1" max="2.5" step="0.05" value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="w-full accent-[#01422e]" />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-semibold text-gray-600">Pan X</label>
                      <input type="range" min="-50" max="50" value={offsetX} onChange={(e) => setOffsetX(Number(e.target.value))} className="w-full accent-[#01422e]" />
                    </div>
                    <div>
                      <label className="block font-semibold text-gray-600">Pan Y</label>
                      <input type="range" min="-50" max="50" value={offsetY} onChange={(e) => setOffsetY(Number(e.target.value))} className="w-full accent-[#01422e]" />
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="block font-bold text-gray-700 mb-1">Output Resolution</label>
                <select
                  value={targetSize}
                  onChange={(e) => setTargetSize(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white font-semibold"
                >
                  <option value={1200}>1200 × 1200 px (Recommended Storefront)</option>
                  <option value={1000}>1000 × 1000 px (Standard)</option>
                  <option value={800}>800 × 800 px (Compact)</option>
                </select>
              </div>

              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[10px] text-emerald-900 flex items-start gap-1.5">
                <Sparkles className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-700" />
                <span>Original file will be preserved securely while optimized WebP/AVIF responsive sizes are generated.</span>
              </div>
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-2">
          <button type="button" onClick={onCancel} className="px-4 py-2 rounded-xl border border-gray-300 text-gray-700 text-xs font-bold hover:bg-gray-100 cursor-pointer">
            Cancel
          </button>
          <button
            type="button"
            disabled={processing || Boolean(error)}
            onClick={handleApply}
            className="px-5 py-2 rounded-xl bg-[#01422e] hover:bg-[#025a3f] text-agri-gold text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Check className="w-4 h-4" />
            <span>{processing ? 'Optimizing & Uploading...' : 'Confirm & Upload'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
