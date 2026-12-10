"use client";

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { RefundChatPanel } from '../../components/CustomerRefundChatModal';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';

function RefundChatPageContent() {
  const searchParams = useSearchParams();
  const initialOrderId = searchParams.get('orderId') || '';
  const fromPage = searchParams.get('from') || 'orders';
  const backHref = fromPage === 'profile' ? '/profile?tab=orders' : '/orders';

  const { user, setAuthModalOpen, setAuthModalMessage } = useAuth();
  const [orders, setOrders] = useState([]);
  const [myReturns, setMyReturns] = useState([]);

  const fetchOrdersData = async () => {
    try {
      const [ordRes, retRes] = await Promise.all([
        api.getOrders().catch(() => ({ success: false, orders: [] })),
        api.getMyReturns().catch(() => ({ success: false, returns: [] })),
      ]);
      if (ordRes?.success && Array.isArray(ordRes.orders)) {
        setOrders(ordRes.orders);
      }
      if (retRes?.success && Array.isArray(retRes.returns)) {
        setMyReturns(retRes.returns);
      }
    } catch {
      // ignore fallback errors
    }
  };

  useEffect(() => {
    if (user) {
      fetchOrdersData();
    }
  }, [user]);

  if (!user) {
    return (
      <div className="min-h-[100dvh] flex flex-col bg-[#fcfbf9]">
        <div className="px-4 py-3.5 bg-[#01422e] text-white flex items-center justify-between gap-2">
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Orders</span>
          </Link>
          <span className="font-serif font-bold text-base text-agri-gold">Chat for Refund</span>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-4">
          <p className="text-sm font-semibold text-gray-700">Please sign in to access your refund chat history.</p>
          <button
            type="button"
            onClick={() => {
              if (setAuthModalMessage) setAuthModalMessage('Sign in to chat regarding your order refunds.');
              setAuthModalOpen(true);
            }}
            className="px-6 py-2.5 rounded-full bg-[#01422e] text-agri-gold text-xs font-bold cursor-pointer"
          >
            Sign In
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-40 h-[100dvh] w-full flex flex-col overflow-hidden bg-[#fcfbf9]">
      <RefundChatPanel
        isPage={true}
        isOpen={true}
        initialOrderId={initialOrderId}
        fallbackOrders={orders}
        fallbackReturns={myReturns}
        onUpdated={fetchOrdersData}
        backHref={backHref}
      />
    </div>
  );
}

export default function RefundChatPage() {
  return (
    <Suspense fallback={<div className="h-[100dvh] bg-[#fcfbf9] flex items-center justify-center text-xs text-gray-500">Loading Refund Chat...</div>}>
      <RefundChatPageContent />
    </Suspense>
  );
}
