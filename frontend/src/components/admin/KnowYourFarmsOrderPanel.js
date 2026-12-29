"use client";

import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  GripVertical,
  Layers,
} from 'lucide-react';
import { KYF_SECTION_META, mergeKyfLayout } from '../../lib/knowYourFarmsLayout';

/**
 * Drag-and-drop Section Ordering & Visibility panel for Know Your Farms,
 * matching Agrivedam's Homepage Layout & SEO control card styling.
 */
export default function KnowYourFarmsOrderPanel({ layout, onChange }) {
  const [dragKey, setDragKey] = useState(null);
  const current = mergeKyfLayout(layout);

  const moveOrder = (idx, dir) => {
    const copy = [...current.sectionOrder];
    const target = idx + dir;
    if (target < 0 || target >= copy.length) return;
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    onChange({ ...current, sectionOrder: copy });
  };

  const handleDropOrder = (targetKey) => {
    if (!dragKey || dragKey === targetKey) {
      setDragKey(null);
      return;
    }
    const copy = current.sectionOrder.filter((k) => k !== dragKey);
    const targetIdx = copy.indexOf(targetKey);
    if (targetIdx === -1) {
      copy.push(dragKey);
    } else {
      copy.splice(targetIdx, 0, dragKey);
    }
    setDragKey(null);
    onChange({ ...current, sectionOrder: copy });
  };

  const toggleVisibility = (key) => {
    onChange({
      ...current,
      visibility: {
        ...current.visibility,
        [key]: current.visibility[key] === false,
      },
    });
  };

  return (
    <div className="bg-white rounded-3xl p-5 sm:p-6 border border-agri-cream-dark shadow-xs space-y-3">
      <div className="pb-2 border-b border-gray-100">
        <h3 className="font-bold text-sm text-[#01422e] flex items-center gap-1.5">
          <Layers className="w-4 h-4 text-amber-700" />
          <span>Section Ordering &amp; Visibility (Drag &amp; Drop)</span>
        </h3>
        <p className="text-[11px] text-gray-500 mt-0.5">
          Header/Navbar and Footer stay pinned. Drag rows or use arrows to reorder sections on{' '}
          <code className="font-mono text-[#01422e]">/know-your-farms</code> (and{' '}
          <code className="font-mono text-[#01422e]">/farm-life</code>), or click the eye icon to show/hide.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
        {current.sectionOrder.map((key, idx) => {
          const meta = KYF_SECTION_META[key] || { label: key, tag: '', desc: '' };
          const isVisible = current.visibility[key] !== false;
          const isDragging = dragKey === key;

          return (
            <div
              key={key}
              draggable
              onDragStart={() => setDragKey(key)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDropOrder(key)}
              onDragEnd={() => setDragKey(null)}
              className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border cursor-grab active:cursor-grabbing transition ${
                isDragging
                  ? 'border-[#01422e] bg-[#EEDCCD]/40'
                  : isVisible
                  ? 'border-[#dfcbba] bg-[#fcfbf9]'
                  : 'border-gray-200 bg-gray-50 opacity-75'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <GripVertical className="w-4 h-4 text-gray-400 flex-shrink-0" />
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#01422e] text-[#EEDCCD] flex-shrink-0">
                  {idx + 1}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#01422e] truncate">{meta.label}</p>
                  <p className="text-[10px] text-gray-500 truncate">
                    {meta.tag ? `${meta.tag} — ` : ''}{meta.desc}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => moveOrder(idx, -1)}
                  disabled={idx === 0}
                  aria-label={`Move ${meta.label} up`}
                  className="p-1 rounded border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-30 cursor-pointer"
                >
                  <ArrowUp className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => moveOrder(idx, 1)}
                  disabled={idx === current.sectionOrder.length - 1}
                  aria-label={`Move ${meta.label} down`}
                  className="p-1 rounded border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-30 cursor-pointer"
                >
                  <ArrowDown className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => toggleVisibility(key)}
                  aria-label={`${isVisible ? 'Hide' : 'Show'} ${meta.label}`}
                  title={isVisible ? 'Hide section' : 'Show section'}
                  className={`p-1 rounded border cursor-pointer ${
                    isVisible
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-white border-gray-300 text-gray-400'
                  }`}
                >
                  {isVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
