"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function DeprecatedNavbarPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/admin');
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#fbf8f5] text-stone-500 text-xs">
      <p>Redirecting to Admin Dashboard...</p>
    </div>
  );
}
