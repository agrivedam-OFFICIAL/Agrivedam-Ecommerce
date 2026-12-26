"use client";

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import OtpAuthFlow from '../../components/OtpAuthFlow';
import { useAuth } from '../../context/AuthContext';

export default function LoginPage() {
  const router = useRouter();
  const { isAuthenticated, isAdmin } = useAuth();

  const redirectAfterAuth = () => {
    if (typeof window !== 'undefined') {
      const target = sessionStorage.getItem('agrivedam_post_auth_redirect');
      if (target) {
        sessionStorage.removeItem('agrivedam_post_auth_redirect');
        router.push(target);
        return;
      }
    }
    router.push('/profile');
  };

  useEffect(() => {
    if (isAuthenticated) {
      if (isAdmin) router.push('/admin');
      else redirectAfterAuth();
    }
  }, [isAuthenticated, isAdmin, router]);

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-[#FBF6F1] dark:bg-[#0C1410] py-8 sm:py-14 px-4 sm:px-6 transition-colors duration-200 font-body">
        <div className="max-w-md mx-auto">
          {/* Original Green Agrivedam Logo */}
          <div className="text-center mb-6">
            <Link href="/" className="inline-block transition-transform hover:scale-105">
              <div className="flex items-center justify-center gap-2">
                <Image
                  src="/logo.png"
                  alt="Agrivedam Logo"
                  width={52}
                  height={52}
                  className="h-10 sm:h-12 w-auto object-contain flex-shrink-0"
                  priority
                />
                <span className="font-agrivedam-logo text-2xl sm:text-3xl text-[#01422E] dark:text-[#EEDCCD] leading-none">
                  AGRIVEDAM
                </span>
              </div>
            </Link>
            <p className="font-agrivedam-tagline text-[10px] sm:text-xs uppercase text-[#B8862D] font-semibold mt-1">
              For Better Tomorrow
            </p>
          </div>

          <div className="bg-[#EEDCCD] dark:bg-[#101A15] rounded-3xl shadow-xl border border-[#01422E]/15 dark:border-[#EEDCCD]/20 p-6 sm:p-8 transition-colors">
            <OtpAuthFlow onSuccess={redirectAfterAuth} />
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
