'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Award,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  FileText,
  Gavel,
  Heart,
  Images,
  MapPin,
  MessageCircle,
  MessageCircleHeart,
  QrCode,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
  ArrowRight,
} from 'lucide-react';
import AppLayout from '@/components/layout/AppLayout';
import EventCountdownBanner from '@/components/dashboard/EventCountdownBanner';
import AttendanceTracker2026 from '@/components/dashboard/AttendanceTracker2026';
import AwardsModal from '@/components/dashboard/AwardsModal';
import AdminActivityCreatorModal from '@/components/events/AdminActivityCreatorModal';
import { db } from '@/lib/database';
import {
  canAccessTeamEmulation,
  isDirectOperator,
  isHighLevelLeader,
} from '@/lib/geofence';
import { useAuthStore } from '@/store/authStore';
import { useM4Store } from '@/store/m4Store';
import { useM5Store } from '@/store/m5Store';

export default function DashboardPage() {
  const rawUser = useAuthStore((s) => s.user);
  const rawTasks = useM4Store((s) => s.tasks);
  const rawSubmissions = useM4Store((s) => s.submissions);
  const rawGallery = useM4Store((s) => s.gallery);
  const rawSocialPosts = useM4Store((s) => s.socialPosts);
  const hydrateM4 = useM4Store((s) => s.hydrateFromNhost);

  const rawM5Events = useM5Store((s) => s.events);
  const rawEmulationRecords = useM5Store((s) => s.emulationRecords);
  const rawAwards = useM5Store((s) => s.awards);
  const hydrateM5 = useM5Store((s) => s.hydrateFromNhost);

  const [mounted, setMounted] = useState(false);
  const [awardsModal, setAwardsModal] = useState<{
    open: boolean;
    tab: 'thanh_doan' | 'ngttb';
  }>({ open: false, tab: 'thanh_doan' });
  const [createActivityOpen, setCreateActivityOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
    void hydrateM4();
    void hydrateM5();
  }, [hydrateM4, hydrateM5]);

  const user = mounted ? rawUser : null;
  const tasks = mounted ? rawTasks : [];
  const submissions = mounted ? rawSubmissions : [];
  const gallery = mounted ? rawGallery : [];
  const socialPosts = mounted ? rawSocialPosts : [];
  const m5Events = mounted ? rawM5Events : [];
  const emulationRecords = mounted ? rawEmulationRecords : [];
  const awards = mounted ? rawAwards : [];

  const currentRole = user?.role ?? 'GUEST';
  const isGuest = currentRole === 'GUEST';
  const isLeaderView = isHighLevelLeader(user);
  const isDirectOps = isDirectOperator(user);
  const isUnitUser = currentRole === 'CD' || currentRole === 'LD';
  const showTeamEmulation = canAccessTeamEmulation(user);
  const unitCode = user?.code || '';

  // Concise role stats
  const roleStats = useMemo(() => {
    const pendingReviews = submissions.filter((s) => s.status === 'Chờ duyệt').length;
    const completedSubs = submissions.filter((s) => s.status === 'Hoàn thành').length;
    const totalQrCheckins = m5Events.reduce(
      (sum, ev) => sum + (ev.attendance_logs?.length || 0),
      0
    );

    const mySubs = unitCode
      ? submissions.filter((s) => s.unit_code === unitCode)
      : [];
    const myDone = mySubs.filter((s) => s.status === 'Hoàn thành').length;
    const myPending = mySubs.filter((s) => s.status === 'Chờ duyệt').length;
    const myQrJoined = unitCode
      ? m5Events.reduce(
          (sum, ev) =>
            sum +
            (ev.attendance_logs || []).filter((l) => l.unitCode === unitCode).length,
          0
        )
      : 0;
    const myEmulation = unitCode
      ? emulationRecords.find((r) => r.unit_code === unitCode)
      : undefined;

    const fallbackAwardsCount =
      db.award_nominations_2026.thanh_doan_commendation_collectives.length +
      db.award_nominations_2026.thanh_doan_commendation_individuals.length +
      db.award_nominations_2026.nha_giao_tre_tieu_bieu_2026_candidates.length;

    return {
      pendingReviews,
      completedSubs,
      totalQrCheckins,
      myDone,
      myPending,
      myQrJoined,
      myEmulationScore: myEmulation?.approved_score || myEmulation?.self_score || 0,
      awardsCount: awards.length || fallbackAwardsCount,
    };
  }, [submissions, m5Events, unitCode, emulationRecords, awards.length]);

  const latestPosts = useMemo(() => socialPosts.slice(0, 3), [socialPosts]);

  const latestGallery = useMemo(() => {
    const prioritized = [...gallery].sort((a, b) =>
      (b.activity_date || '').localeCompare(a.activity_date || '')
    );
    return prioritized.slice(0, 4);
  }, [gallery]);

  return (
    <AppLayout pageTitle="Bảng điều khiển & Track Điểm danh 2026">
      <div id="top" className="mx-auto max-w-7xl space-y-5">
        {/* 1. Compact Header & Role Indicator */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {isLeaderView ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 border border-amber-300 px-3 py-0.5 text-[11px] font-bold text-amber-900">
                  <Eye className="h-3.5 w-3.5" />
                  Thường trực Đảng ủy • Theo dõi Tổng quan
                </span>
              ) : isDirectOps ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 border border-sky-300 px-3 py-0.5 text-[11px] font-bold text-[#0056A3]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Ban Thường vụ Đoàn phường
                </span>
              ) : isUnitUser ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 border border-emerald-300 px-3 py-0.5 text-[11px] font-bold text-emerald-800">
                  <Users className="h-3.5 w-3.5" />
                  {user?.name} ({user?.code})
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 border border-gray-300 px-3 py-0.5 text-[11px] font-bold text-gray-700">
                  <Sparkles className="h-3.5 w-3.5 text-[#0056A3]" />
                  Cổng thông tin Thanh niên Phường Tân Thới Hiệp
                </span>
              )}
            </div>
            <h1 className="mt-1.5 text-xl sm:text-2xl font-extrabold text-gray-900 tracking-tight">
              {isUnitUser
                ? 'Bảng theo dõi Hoạt động Chi đoàn'
                : isLeaderView
                ? 'Tổng quan Chỉ đạo & Tình hình Phong trào 2026'
                : 'Trung tâm Điều hành & Điểm danh Hoạt động 2026'}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isDirectOps && (
              <>
                <button
                  type="button"
                  onClick={() => setCreateActivityOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0056A3] px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#004480]"
                >
                  + Tạo Hoạt động GPS / QR
                </button>
                <Link
                  href="/tasks?tab=tasks"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-amber-600"
                >
                  <Clock className="h-3.5 w-3.5" />
                  Duyệt minh chứng ({roleStats.pendingReviews})
                </Link>
              </>
            )}
            {isUnitUser && unitCode && (
              <Link
                href={`/unit-card?code=${encodeURIComponent(unitCode)}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0056A3] px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#004480]"
              >
                <Users className="h-3.5 w-3.5" />
                Trang cá nhân CĐ
              </Link>
            )}
            <Link
              href="/feed"
              className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-bold text-gray-700 hover:bg-gray-50"
            >
              <MessageCircleHeart className="h-3.5 w-3.5 text-rose-500" />
              Mạng XH Chi đoàn
            </Link>
            <button
              type="button"
              onClick={() => setAwardsModal({ open: true, tab: 'thanh_doan' })}
              className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-bold text-gray-700 hover:bg-gray-50"
            >
              <Award className="h-3.5 w-3.5 text-amber-600" />
              Tuyên dương 2026
            </button>
          </div>
        </div>

        {/* 2. Live Real-Time Event Countdown Banner */}
        <EventCountdownBanner isGuest={isGuest} />

        {/* 3. Streamlined 4 KPI / Quick-Action Cards */}
        <section id="kpi" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {isUnitUser ? (
            <>
              <Link
                href="/tasks?tab=tasks"
                className="group rounded-2xl border border-gray-200/90 bg-white p-4 shadow-xs transition-all hover:border-[#0056A3]/40 hover:shadow-md"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-gray-500">
                  <span>Nhiệm vụ Chi đoàn</span>
                  <Camera className="h-4 w-4 text-[#0056A3]" />
                </div>
                <p className="mt-2 text-2xl font-extrabold text-gray-900 tabular-nums">
                  {roleStats.myDone}/{tasks.length}
                </p>
                <p className="mt-1 text-[11px] font-medium text-[#0056A3] group-hover:underline">
                  {roleStats.myPending > 0
                    ? `${roleStats.myPending} đang chờ duyệt • Nộp thêm →`
                    : 'Nộp minh chứng & Check-in GPS →'}
                </p>
              </Link>

              <Link
                href="/events"
                className="group rounded-2xl border border-gray-200/90 bg-white p-4 shadow-xs transition-all hover:border-[#0056A3]/40 hover:shadow-md"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-gray-500">
                  <span>Điểm danh QR Hoạt động</span>
                  <QrCode className="h-4 w-4 text-emerald-600" />
                </div>
                <p className="mt-2 text-2xl font-extrabold text-emerald-700 tabular-nums">
                  {roleStats.myQrJoined} lượt
                </p>
                <p className="mt-1 text-[11px] font-medium text-emerald-700 group-hover:underline">
                  Đăng ký Lễ hội Mùa Đông & Quét QR →
                </p>
              </Link>

              {showTeamEmulation ? (
                <Link
                  href="/emulation"
                  className="group rounded-2xl border border-gray-200/90 bg-white p-4 shadow-xs transition-all hover:border-[#0056A3]/40 hover:shadow-md"
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-gray-500">
                    <span>Thi đua &amp; Chuyên đề Đội</span>
                    <Trophy className="h-4 w-4 text-amber-500" />
                  </div>
                  <p className="mt-2 text-2xl font-extrabold text-amber-600 tabular-nums">
                    {roleStats.myEmulationScore || 'Chưa chấm'}
                  </p>
                  <p className="mt-1 text-[11px] font-medium text-gray-600 group-hover:underline">
                    Tự chấm điểm &amp; Chuyên đề Đội →
                  </p>
                </Link>
              ) : (
                <Link
                  href="/tasks?tab=gallery"
                  className="group rounded-2xl border border-gray-200/90 bg-white p-4 shadow-xs transition-all hover:border-[#0056A3]/40 hover:shadow-md"
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-gray-500">
                    <span>Kho Ảnh Hoạt động 2026</span>
                    <Images className="h-4 w-4 text-amber-500" />
                  </div>
                  <p className="mt-2 text-2xl font-extrabold text-amber-600 tabular-nums">
                    {gallery.length} ảnh
                  </p>
                  <p className="mt-1 text-[11px] font-medium text-gray-600 group-hover:underline">
                    Xem thư viện hình ảnh 2026 →
                  </p>
                </Link>
              )}

              <Link
                href="/feed"
                className="group rounded-2xl border border-gray-200/90 bg-white p-4 shadow-xs transition-all hover:border-[#0056A3]/40 hover:shadow-md"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-gray-500">
                  <span>Mạng xã hội Chi đoàn</span>
                  <MessageCircleHeart className="h-4 w-4 text-rose-500" />
                </div>
                <p className="mt-2 text-2xl font-extrabold text-rose-600 tabular-nums">
                  {socialPosts.length} bài viết
                </p>
                <p className="mt-1 text-[11px] font-medium text-rose-600 group-hover:underline">
                  Đăng tin hoạt động, Like & Bình luận →
                </p>
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/units"
                className="group rounded-2xl border border-gray-200/90 bg-white p-4 shadow-xs transition-all hover:border-[#0056A3]/40 hover:shadow-md"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-gray-500">
                  <span>Tổ chức & Bộ máy</span>
                  <Users className="h-4 w-4 text-[#0056A3]" />
                </div>
                <p className="mt-2 text-2xl font-extrabold text-gray-900 tabular-nums">
                  {db.metadata.administrative_context.total_subordinate_units} đơn vị
                </p>
                <p className="mt-1 text-[11px] text-gray-600 group-hover:text-[#0056A3]">
                  {db.metadata.administrative_context.total_union_members.toLocaleString('vi-VN')} ĐVTN • 26 KP, 16 Trường, 7 LĐ →
                </p>
              </Link>

              <Link
                href="/tasks?tab=tasks"
                className="group rounded-2xl border border-gray-200/90 bg-white p-4 shadow-xs transition-all hover:border-[#0056A3]/40 hover:shadow-md"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-gray-500">
                  <span>Minh chứng & Nhiệm vụ</span>
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                </div>
                <p className="mt-2 text-2xl font-extrabold text-emerald-700 tabular-nums">
                  {roleStats.completedSubs} đạt
                  {roleStats.pendingReviews > 0 && (
                    <span className="ml-1.5 text-sm font-bold text-amber-600">
                      • {roleStats.pendingReviews} chờ
                    </span>
                  )}
                </p>
                <p className="mt-1 text-[11px] text-gray-600 group-hover:text-[#0056A3]">
                  {isLeaderView ? 'Xem báo cáo kết quả →' : 'Duyệt minh chứng Chi đoàn →'}
                </p>
              </Link>

              <Link
                href="/events"
                className="group rounded-2xl border border-gray-200/90 bg-white p-4 shadow-xs transition-all hover:border-[#0056A3]/40 hover:shadow-md"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-gray-500">
                  <span>Hoạt động &amp; QR Check-in</span>
                  <QrCode className="h-4 w-4 text-[#0056A3]" />
                </div>
                <p className="mt-2 text-2xl font-extrabold text-[#0056A3] tabular-nums">
                  {m5Events.length || db.events_schedule.length} hoạt động
                </p>
                <p className="mt-1 text-[11px] text-gray-600 group-hover:text-[#0056A3]">
                  {roleStats.totalQrCheckins} lượt QR trực tuyến • Quản lý QR →
                </p>
              </Link>

              <Link
                href="/awards"
                className="group rounded-2xl border border-gray-200/90 bg-white p-4 shadow-xs transition-all hover:border-[#0056A3]/40 hover:shadow-md"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-gray-500">
                  <span>Thi đua & Khen thưởng</span>
                  <Award className="h-4 w-4 text-amber-500" />
                </div>
                <p className="mt-2 text-2xl font-extrabold text-amber-600 tabular-nums">
                  16/16 chỉ tiêu
                </p>
                <p className="mt-1 text-[11px] text-gray-600 group-hover:text-[#0056A3]">
                  {roleStats.awardsCount} hồ sơ tuyên dương 2026 →
                </p>
              </Link>
            </>
          )}
        </section>

        {/* 4. Track Điểm danh Hoạt động 2026 Dashboard (Google Drive + Nhost Live) */}
        <AttendanceTracker2026
          currentUnitCode={isUnitUser ? unitCode : undefined}
          isLeaderView={isLeaderView}
          isDirectOps={isDirectOps}
        />

        {/* 5. Compact Highlights & Quick Module Links (No Duplication!) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Mạng xã hội Chi đoàn preview (5 cols) */}
          <section className="lg:col-span-5 rounded-2xl border border-gray-200/90 bg-white p-4 sm:p-5 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-gray-100">
                <h2 className="text-sm sm:text-base font-bold text-gray-900 flex items-center gap-2">
                  <MessageCircleHeart className="h-4 w-4 text-rose-500" />
                  Mạng xã hội Chi đoàn mới nhất
                </h2>
                <Link
                  href="/feed"
                  className="text-xs font-bold text-[#0056A3] hover:underline flex items-center gap-1"
                >
                  Vào Mạng XH <ArrowRight className="h-3 w-3" />
                </Link>
              </div>

              <div className="mt-3 space-y-2.5">
                {latestPosts.map((post) => (
                  <Link
                    key={post.id}
                    href={`/unit-card?code=${encodeURIComponent(post.author_code)}`}
                    className="block rounded-xl border border-gray-100 bg-gray-50/70 p-3 hover:border-sky-200 hover:bg-sky-50/40 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-bold text-[#0056A3] truncate">
                        {post.author_unit || post.author_name}
                      </span>
                      <span className="shrink-0 text-gray-400">
                        {post.category}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-bold text-gray-900 line-clamp-1">
                      {post.title}
                    </p>
                    <div className="mt-1.5 flex items-center gap-3 text-[11px] text-gray-500">
                      <span className="inline-flex items-center gap-1">
                        <Heart className="h-3 w-3 text-rose-500" />
                        {post.likes?.length || 0}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MessageCircle className="h-3 w-3 text-sky-600" />
                        {post.comments?.length || 0} bình luận
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>

          {/* Kho Ảnh 2026 WebP + Quick Modules (7 cols) */}
          <section className="lg:col-span-7 rounded-2xl border border-gray-200/90 bg-white p-4 sm:p-5 shadow-xs flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-gray-100">
                <h2 className="text-sm sm:text-base font-bold text-gray-900 flex items-center gap-2">
                  <Images className="h-4 w-4 text-[#0056A3]" />
                  Kho Ảnh Hoạt động 2026 ({gallery.length} hình ảnh)
                </h2>
                <Link
                  href="/tasks?tab=gallery"
                  className="text-xs font-bold text-[#0056A3] hover:underline flex items-center gap-1"
                >
                  Xem tất cả ảnh <ArrowRight className="h-3 w-3" />
                </Link>
              </div>

              <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {latestGallery.map((g) => (
                  <Link
                    key={g.id}
                    href="/tasks?tab=gallery"
                    className="group relative overflow-hidden rounded-xl border border-gray-200 bg-gray-100 aspect-[4/3]"
                  >
                    <img
                      src={g.image_url}
                      alt={g.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-2">
                      <p className="text-[10px] font-bold text-white line-clamp-2 leading-tight">
                        {g.title}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            {/* Clean Quick Module Links (No inline table duplication) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-gray-100">
              <Link
                href="/map"
                className="flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50/70 px-3 py-2 text-xs font-bold text-gray-800 hover:bg-sky-50 hover:border-sky-200"
              >
                <MapPin className="h-4 w-4 text-[#0056A3] shrink-0" />
                <span className="truncate">Bản đồ 19 điểm</span>
              </Link>
              <Link
                href="/documents"
                className="flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50/70 px-3 py-2 text-xs font-bold text-gray-800 hover:bg-sky-50 hover:border-sky-200"
              >
                <FileText className="h-4 w-4 text-[#0056A3] shrink-0" />
                <span className="truncate">Văn bản NĐ 30</span>
              </Link>
              {showTeamEmulation ? (
                <Link
                  href="/emulation"
                  className="flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50/70 px-3 py-2 text-xs font-bold text-gray-800 hover:bg-sky-50 hover:border-sky-200"
                >
                  <ClipboardCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span className="truncate">Chuyên đề Đội</span>
                </Link>
              ) : (
                <Link
                  href="/units"
                  className="flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50/70 px-3 py-2 text-xs font-bold text-gray-800 hover:bg-sky-50 hover:border-sky-200"
                >
                  <Users className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span className="truncate">55 Đơn vị</span>
                </Link>
              )}
              {!isUnitUser && !isGuest ? (
                <Link
                  href="/governance"
                  className="flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50/70 px-3 py-2 text-xs font-bold text-gray-800 hover:bg-sky-50 hover:border-sky-200"
                >
                  <Gavel className="h-4 w-4 text-amber-600 shrink-0" />
                  <span className="truncate">Biểu quyết & UBKT</span>
                </Link>
              ) : (
                <Link
                  href="/events"
                  className="flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50/70 px-3 py-2 text-xs font-bold text-gray-800 hover:bg-sky-50 hover:border-sky-200"
                >
                  <QrCode className="h-4 w-4 text-[#0056A3] shrink-0" />
                  <span className="truncate">Hoạt động & QR</span>
                </Link>
              )}
            </div>
          </section>
        </div>
      </div>

      <AwardsModal
        isOpen={awardsModal.open}
        initialTab={awardsModal.tab}
        onClose={() => setAwardsModal((prev) => ({ ...prev, open: false }))}
      />

      <AdminActivityCreatorModal
        isOpen={createActivityOpen}
        onClose={() => setCreateActivityOpen(false)}
      />
    </AppLayout>
  );
}
