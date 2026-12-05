"use client";

import React, { useState, useEffect } from 'react';
import { api } from '../../../lib/api';
import { X, History, Bell, RefreshCw } from 'lucide-react';

export default function ProductActivityModal({ isOpen, onClose, productId, productName }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen || !productId) return;
    async function load() {
      setLoading(true);
      try {
        const res = await api.getProductActivity(productId, 50);
        if (res?.success) setLogs(res.logs || []);
      } catch (e) {
        console.error('Failed to load product activity:', e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [isOpen, productId]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs">
      <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl border border-[#dfcbba]">
        <div className="bg-[#01422e] text-white px-5 py-4 flex items-center justify-between">
          <div>
            <h3 className="font-serif font-bold text-base text-agri-gold flex items-center gap-2">
              <History className="w-4 h-4" />
              <span>Activity History: {productName || 'Product'}</span>
            </h3>
            <p className="text-[11px] text-white/75">
              Authorized edits, previous/new values, moderation reasons &amp; Head notifications
            </p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-full hover:bg-white/10 text-white/80 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 divide-y divide-gray-100 text-xs">
          {loading ? (
            <div className="py-12 text-center text-gray-500 flex items-center justify-center gap-2">
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Loading activity history...</span>
            </div>
          ) : logs.length === 0 ? (
            <div className="py-12 text-center text-gray-500">
              No edit history recorded yet for this product.
            </div>
          ) : (
            logs.map((log) => (
              <div key={log._id} className="py-3 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full bg-[#f5efe6] text-[#01422e] border border-[#dfcbba] text-[10px] font-bold">
                      {log.actionType}
                    </span>
                    <span className="font-bold text-gray-900">{log.actorName || 'Admin'}</span>
                    <span className="px-1.5 py-0.5 rounded bg-gray-100 text-gray-600 text-[10px] uppercase font-bold">
                      {log.actorRole || 'admin'}
                    </span>
                    {log.details?.notifiedHeads && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[9px] font-bold">
                        <Bell className="w-2.5 h-2.5" />
                        Heads Notified
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-gray-400">
                    {new Date(log.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                  </span>
                </div>

                <p className="text-gray-700 font-medium">{log.summary}</p>

                {log.details?.moderationReason && (
                  <p className="text-[11px] text-rose-700 font-semibold">
                    Moderation Reason: {log.details.moderationReason}
                  </p>
                )}

                {(log.details?.previousValues || log.details?.newValues) && (
                  <div className="p-2 rounded-xl bg-gray-50 border border-gray-100 text-[10px] font-mono text-gray-600 space-y-0.5 overflow-x-auto">
                    {log.details.previousValues && Object.keys(log.details.previousValues).length > 0 && (
                      <div><span className="text-rose-700 font-bold">Prev:</span> {JSON.stringify(log.details.previousValues)}</div>
                    )}
                    {log.details.newValues && Object.keys(log.details.newValues).length > 0 && (
                      <div><span className="text-emerald-700 font-bold">New:</span> {JSON.stringify(log.details.newValues)}</div>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
