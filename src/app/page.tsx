'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';

export default function HomePage() {
  const router = useRouter();
  const { isAuthenticated, hasHydrated } = useAuthStore();

  useEffect(() => {
    if (!hasHydrated) return;
    router.replace(isAuthenticated ? '/dashboard' : '/login');
  }, [hasHydrated, isAuthenticated, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="flex flex-col items-center gap-3">
        <div className="h-12 w-12 rounded-2xl bg-[#0056A3] text-white flex items-center justify-center font-bold text-lg animate-pulse">
          TTH
        </div>
        <p className="text-sm font-medium text-gray-500">
          Đang tải Hệ thống Điều hành Hoạt động Số...
        </p>
      </div>
    </div>
  );
}
