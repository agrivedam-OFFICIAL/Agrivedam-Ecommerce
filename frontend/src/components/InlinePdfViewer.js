"use client";

import React, { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';

const PDFJS_VERSION = '3.11.174';
const PDFJS_SCRIPT_URL = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_VERSION}/pdf.min.js`;
const PDFJS_WORKER_URL = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_VERSION}/pdf.worker.min.js`;

function loadPdfJs() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('PDF viewer unavailable on server'));
  }
  if (window.pdfjsLib) {
    return Promise.resolve(window.pdfjsLib);
  }
  if (window.__agrivedamPdfJsPromise) {
    return window.__agrivedamPdfJsPromise;
  }

  window.__agrivedamPdfJsPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${PDFJS_SCRIPT_URL}"]`);
    if (existing) {
      existing.addEventListener('load', () => {
        if (window.pdfjsLib) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_URL;
          resolve(window.pdfjsLib);
        } else {
          reject(new Error('PDF.js failed to initialize'));
        }
      });
      existing.addEventListener('error', () => reject(new Error('Failed to load PDF.js')));
      return;
    }

    const script = document.createElement('script');
    script.src = PDFJS_SCRIPT_URL;
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.onload = () => {
      if (window.pdfjsLib) {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_URL;
        resolve(window.pdfjsLib);
      } else {
        reject(new Error('PDF.js failed to initialize'));
      }
    };
    script.onerror = () => {
      window.__agrivedamPdfJsPromise = null;
      reject(new Error('Failed to load PDF.js'));
    };
    document.head.appendChild(script);
  });

  return window.__agrivedamPdfJsPromise;
}

/**
 * Renders PDF pages inline onto responsive full-width canvases so PDFs display
 * immediately with vertical-only scrolling on Android Chrome, iOS Safari, tablet, and desktop
 * (avoiding Chrome mobile's dark placeholder with filename + blue Open button).
 */
export default function InlinePdfViewer({ url, title = 'Document' }) {
  const containerRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let loadingTask = null;
    let pdfDoc = null;

    const container = containerRef.current;
    if (container) {
      container.innerHTML = '';
    }
    setLoading(true);
    setFallback(false);

    async function renderPdf() {
      try {
        const pdfjsLib = await loadPdfJs();
        if (cancelled) return;

        loadingTask = pdfjsLib.getDocument({
          url,
          withCredentials: false,
        });
        pdfDoc = await loadingTask.promise;
        if (cancelled) return;

        const targetEl = containerRef.current;
        if (!targetEl) return;

        const availableWidth = Math.max(260, Math.floor(targetEl.clientWidth || 720));
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
          if (cancelled) return;
          const page = await pdfDoc.getPage(pageNum);
          if (cancelled) return;

          const baseViewport = page.getViewport({ scale: 1 });
          const cssScale = availableWidth / baseViewport.width;
          const viewport = page.getViewport({ scale: cssScale * dpr });

          const canvas = document.createElement('canvas');
          canvas.width = Math.floor(viewport.width);
          canvas.height = Math.floor(viewport.height);
          canvas.setAttribute('aria-label', `${title} page ${pageNum}`);
          canvas.style.width = '100%';
          canvas.style.height = 'auto';
          canvas.style.display = 'block';
          canvas.style.backgroundColor = '#ffffff';
          canvas.style.borderRadius = '8px';
          canvas.style.boxShadow = '0 1px 4px rgba(0,0,0,0.08)';

          const ctx = canvas.getContext('2d');
          if (!ctx) continue;

          await page.render({
            canvasContext: ctx,
            viewport,
          }).promise;

          if (cancelled) return;
          targetEl.appendChild(canvas);
        }

        if (!cancelled) {
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          console.warn('Inline PDF render fallback:', err?.message || err);
          setFallback(true);
          setLoading(false);
        }
      }
    }

    renderPdf();

    return () => {
      cancelled = true;
      try {
        if (loadingTask) loadingTask.destroy();
        if (pdfDoc && typeof pdfDoc.destroy === 'function') pdfDoc.destroy();
      } catch {}
    };
  }, [url, title]);

  if (fallback) {
    return (
      <iframe
        src={`${url}#toolbar=0&navpanes=0&view=FitH`}
        title={title}
        className="w-full h-[72vh] rounded-lg border border-gray-200 bg-white block"
      />
    );
  }

  return (
    <div className="w-full">
      {loading && (
        <div className="flex items-center justify-center py-12 text-[#01422E] dark:text-[#EEDCCD]">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
      )}
      <div
        ref={containerRef}
        className="w-full flex flex-col gap-3 overflow-x-hidden"
      />
    </div>
  );
}
