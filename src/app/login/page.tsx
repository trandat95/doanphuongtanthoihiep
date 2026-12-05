'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  User,
  LogIn,
  Eye,
  EyeOff,
  Lock,
  AlertCircle,
  Shield,
  Sparkles,
  Building2,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { db } from '@/lib/database';

const QUICK_ACCOUNTS = [
  { code: 'pbttt', role: 'Lãnh đạo (Xem)', tier: 'Cấp 1', label: 'Phó Bí thư TT Đảng ủy (High-level)' },
  { code: 'bithudoan', role: 'Điều hành', tier: 'Cấp 1', label: 'Phạm Hữu Lộc (Bí thư Đoàn phường)' },
  { code: 'phobithudoan', role: 'Điều hành', tier: 'Cấp 1', label: 'Võ Thị Thùy Dương (Phó Bí thư ĐP)' },
  { code: 'cdkp1', role: 'CĐ KP 1', tier: 'Cấp 2', label: 'Chi đoàn KP 1 (cdkp1..cdkp26)' },
  { code: 'cdthptvtt', role: 'Trường học', tier: 'Cấp 2', label: 'Đoàn Trường THPT Võ Trường Toản' },
  { code: 'ldthnt', role: 'Liên đội', tier: 'Cấp 2', label: 'Liên đội TH Nguyễn Trãi' },
];

export default function LoginPage() {
  const router = useRouter();
  const { isAuthenticated, hasHydrated, loginWithPassword, loginAsGuest } = useAuthStore();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('123456');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (hasHydrated && isAuthenticated) {
      router.replace('/dashboard');
    }
  }, [hasHydrated, isAuthenticated, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    const result = await loginWithPassword(identifier, password);
    if (!result.ok) {
      setError(result.error ?? 'Đăng nhập không thành công.');
      setIsSubmitting(false);
      return;
    }

    router.push('/dashboard');
  };

  const handleGuestAccess = () => {
    loginAsGuest();
    router.push('/dashboard');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0056A3] via-[#0066BE] to-[#003F7A] flex items-center justify-center p-3.5 sm:p-6">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 rounded-2xl sm:rounded-3xl bg-white shadow-2xl overflow-hidden">
        {/* Left Brand Panel */}
        <div className="lg:col-span-5 bg-gradient-to-br from-[#004B8D] via-[#0056A3] to-[#0284C7] text-white p-6 sm:p-10 flex flex-col justify-between relative overflow-hidden">
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-sky-300/20 blur-2xl" />
          <div className="pointer-events-none absolute -left-16 -bottom-16 h-64 w-64 rounded-full bg-amber-300/15 blur-2xl" />

          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[11px] sm:text-xs font-semibold tracking-wide text-sky-100 ring-1 ring-white/25">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              <span>{db.metadata.parent_organization}</span>
            </div>

            <div className="mt-5 flex items-center gap-3.5">
              <img
                src="/images/logo-tth.webp"
                alt="Logo Phường Tân Thới Hiệp"
                className="h-12 w-12 sm:h-14 sm:w-14 shrink-0 rounded-full bg-white p-1 object-contain shadow-md"
              />
              <div>
                <h1 className="text-lg sm:text-2xl font-extrabold uppercase tracking-tight leading-snug">
                  Đoàn Phường Tân Thới Hiệp
                </h1>
                <p className="text-xs sm:text-sm text-sky-100/90 mt-0.5">
                  Hệ thống Điều hành Hoạt động Số
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <img
                src="/images/logo-doan.webp"
                alt="Đoàn TNCS Hồ Chí Minh"
                className="h-8 w-8 rounded-full bg-white p-0.5 object-contain shadow-xs"
              />
              <img
                src="/images/logo-hoi-lhtn.webp"
                alt="Hội LHTN Việt Nam"
                className="h-8 w-8 rounded-full bg-white p-0.5 object-contain shadow-xs"
              />
              <img
                src="/images/logo-doi.webp"
                alt="Đội TNTP Hồ Chí Minh"
                className="h-8 w-8 rounded-full bg-white p-0.5 object-contain shadow-xs"
              />
              <img
                src="/images/logo-95nam.webp"
                alt="95 năm Thành lập Đoàn"
                className="h-8 w-8 rounded-full bg-white p-0.5 object-contain shadow-xs"
              />
              <img
                src="/images/logo-daihoi.webp"
                alt="Logo Đại hội Đoàn"
                className="h-8 w-8 rounded-full bg-white p-0.5 object-contain shadow-xs"
              />
              <span className="text-[11px] sm:text-xs text-sky-100/85">
                Đoàn – Hội – Đội • 95 năm Đoàn TNCS HCM
              </span>
            </div>

            <p className="mt-4 hidden sm:block text-sm leading-relaxed text-sky-100/90">
              {db.metadata.administrative_context.description}
            </p>
          </div>

          <div className="relative z-10 mt-6 grid grid-cols-2 gap-3 pt-5 border-t border-white/15">
            <div className="rounded-2xl bg-white/10 p-3 sm:p-3.5">
              <p className="text-xl sm:text-2xl font-bold">
                {db.metadata.administrative_context.total_union_members.toLocaleString('vi-VN')}
              </p>
              <p className="text-[11px] sm:text-xs text-sky-100/80 mt-0.5">
                Đoàn viên toàn phường
              </p>
            </div>
            <div className="rounded-2xl bg-white/10 p-3 sm:p-3.5">
              <p className="text-xl sm:text-2xl font-bold">
                {db.metadata.administrative_context.total_subordinate_units}
              </p>
              <p className="text-[11px] sm:text-xs text-sky-100/80 mt-0.5">
                Đơn vị cơ sở trực thuộc
              </p>
            </div>
          </div>
        </div>

        {/* Right Login Form */}
        <div className="relative overflow-hidden lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-center bg-white">
          <img
            src="/images/logo-daihoi.webp"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-10 -right-10 h-60 w-60 object-contain opacity-[0.045]"
          />
          <div className="relative z-10 max-w-md w-full mx-auto">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0056A3]">
              <Shield className="h-4 w-4" />
              <span>Cổng xác thực nội bộ & công khai</span>
            </div>
            <h2 className="mt-2 text-xl sm:text-2xl font-bold text-gray-900">
              Đăng nhập hệ thống
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm text-gray-500">
              Nhập mã đơn vị (Chi đoàn, Liên đội) hoặc mã cán bộ Đoàn phường để truy cập bàn làm việc.
            </p>

            {error && (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs sm:text-sm text-red-700">
                <AlertCircle className="h-5 w-5 shrink-0 text-red-500 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="identifier"
                  className="block text-sm font-semibold text-gray-700 mb-1.5"
                >
                  Tên đăng nhập / Mã đơn vị
                </label>
                <div className="relative">
                  <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
                    <User className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    id="identifier"
                    type="text"
                    value={identifier}
                    onChange={(e) => {
                      setIdentifier(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="VD: cdkp1, cdkp2, pbttt, bithudoan, cdthptvtt..."
                    className="min-h-[46px] w-full rounded-xl border border-gray-300 bg-gray-50/60 py-3 pl-11 pr-4 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#0056A3] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0056A3]/20 transition-all"
                    required
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="password"
                    className="block text-sm font-semibold text-gray-700"
                  >
                    Mật khẩu
                  </label>
                  <span className="text-[11px] font-medium text-[#0056A3]">
                    Mặc định ban đầu: <code className="font-mono font-bold">123456</code>
                  </span>
                </div>
                <div className="relative">
                  <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
                    <Lock className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="Nhập mật khẩu (mặc định: 123456)"
                    className="min-h-[46px] w-full rounded-xl border border-gray-300 bg-gray-50/60 py-3 pl-11 pr-11 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#0056A3] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0056A3]/20 transition-all"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-gray-400 hover:text-gray-600"
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#0056A3] px-4 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#0070D2] focus:outline-none focus:ring-2 focus:ring-[#0056A3] focus:ring-offset-2 disabled:opacity-60"
              >
                <LogIn className="h-4 w-4" />
                <span>{isSubmitting ? 'Đang xác thực...' : 'Đăng nhập hệ thống'}</span>
              </button>
            </form>

            {/* Quick demo accounts */}
            <div className="mt-6">
              <p className="text-xs font-medium text-gray-500 mb-2.5 flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5 text-[#0056A3]" />
                <span>Chọn nhanh theo phân cấp (Cấp 1 Quản lý Vận hành & Cấp 2 Cơ sở):</span>
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {QUICK_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.code}
                    type="button"
                    onClick={() => {
                      setIdentifier(acc.code);
                      setPassword('123456');
                      setError(null);
                    }}
                    className="min-h-[48px] rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-left text-xs transition-colors hover:border-[#0056A3]/40 hover:bg-sky-50"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate font-bold text-[#0056A3]">{acc.code}</span>
                      <span
                        className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold ${
                          acc.tier === 'Cấp 1'
                            ? 'bg-sky-100 text-[#0056A3]'
                            : 'bg-slate-200/80 text-slate-700'
                        }`}
                      >
                        {acc.role}
                      </span>
                    </div>
                    <p className="truncate text-[11px] text-gray-600 mt-0.5">{acc.label}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-gray-100">
              <button
                type="button"
                onClick={handleGuestAccess}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs sm:text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 hover:text-[#0056A3]"
              >
                <Eye className="h-4 w-4 text-gray-500" />
                <span>Xem Cổng thông tin công khai (Khách - GUEST)</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
