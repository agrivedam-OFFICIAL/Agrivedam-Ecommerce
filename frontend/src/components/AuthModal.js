"use client";

import React from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { ShieldAlert, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import OtpAuthFlow from './OtpAuthFlow';

export default function AuthModal() {
  const router = useRouter();
  const {
    authModalOpen,
    setAuthModalOpen,
    authModalMessage,
    setAuthModalMessage,
  } = useAuth();

  const handleClose = () => {
    setAuthModalOpen(false);
    if (setAuthModalMessage) setAuthModalMessage('');
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('agrivedam_post_auth_redirect');
    }
  };

  const handleSuccess = () => {
    let redirectPath = '';
    if (typeof window !== 'undefined') {
      redirectPath = sessionStorage.getItem('agrivedam_post_auth_redirect') || '';
      sessionStorage.removeItem('agrivedam_post_auth_redirect');
    }
    setAuthModalOpen(false);
    if (setAuthModalMessage) setAuthModalMessage('');
    if (redirectPath) {
      router.push(redirectPath);
    }
  };

  if (!authModalOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Login or Sign up"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fadeIn"
    >
      {/* Desktop: centred popup | Mobile: responsive bottom sheet */}
      <div className="bg-[#EEDCCD] dark:bg-[#0C1410] w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-6 sm:p-7 pb-8 sm:pb-7 relative shadow-2xl border border-[#01422E]/15 dark:border-[#EEDCCD]/20 overflow-y-auto max-h-[92dvh]">
        {/* Mobile grab indicator */}
        <div aria-hidden="true" className="sm:hidden w-10 h-1 rounded-full bg-[#01422E]/25 dark:bg-[#EEDCCD]/25 mx-auto mb-3" />

        <button
          type="button"
          onClick={handleClose}
          className="absolute top-4 right-4 p-2 text-[#01422E]/65 hover:text-[#01422E] dark:text-[#EEDCCD]/70 dark:hover:text-[#EEDCCD] rounded-full hover:bg-white/50 dark:hover:bg-white/10 transition cursor-pointer"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Original Green Agrivedam Logo */}
        <div className="flex flex-col items-center mb-4">
          <div className="flex items-center gap-2">
            <Image
              src="/logo.png"
              alt="Agrivedam Logo"
              width={40}
              height={40}
              className="h-9 w-auto object-contain"
            />
            <span className="font-agrivedam-logo text-xl text-[#01422E] dark:text-[#EEDCCD] tracking-wide">
              AGRIVEDAM
            </span>
          </div>
        </div>

        {/* Custom context notice (e.g. from Checkout / Cart / Blocked state) */}
        {authModalMessage && (
          <div
            className={`mb-4 p-3 rounded-xl text-xs flex items-start gap-2 border ${
              authModalMessage.toLowerCase().includes('blocked')
                ? 'bg-red-50 border-red-200 text-red-700'
                : 'bg-white/75 dark:bg-[#14211B] border-[#01422E]/20 dark:border-[#EEDCCD]/20 text-[#01422E] dark:text-[#EEDCCD]'
            }`}
          >
            <ShieldAlert className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span>{authModalMessage}</span>
          </div>
        )}

        <OtpAuthFlow onSuccess={handleSuccess} onLinkNavigate={handleClose} />
      </div>
    </div>
  );
}
