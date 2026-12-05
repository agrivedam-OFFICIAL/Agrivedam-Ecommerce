"use client";

import React from 'react';
import AdminHeader from '../AdminHeader';
import { ShieldAlert } from 'lucide-react';

export default function ModuleAccessDenied({ moduleTitle = 'Module' }) {
  return (
    <>
      <AdminHeader title={moduleTitle} subtitle="Restricted Access" />
      <main className="p-6 max-w-2xl mx-auto">
        <div className="bg-white rounded-3xl border border-red-200 p-8 text-center shadow-xs">
          <ShieldAlert className="w-11 h-11 text-red-500 mx-auto mb-3" />
          <h2 className="font-serif text-lg font-bold text-[#01422e] mb-1">Access Denied</h2>
          <p className="text-xs text-stone-600">
            Your current role does not have permission to view or operate <strong>{moduleTitle}</strong>. Contact a Head Administrator to request access.
          </p>
        </div>
      </main>
    </>
  );
}
