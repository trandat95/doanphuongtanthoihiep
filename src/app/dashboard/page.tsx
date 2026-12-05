'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Users,
  Building2,
  Award,
  Target,
  Calendar,
  MapPin,
  Sparkles,
  FileText,
  CheckCircle2,
  Clock,
  Share2,
  Eye,
  Lock,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Search,
  Wallet,
  Trophy,
  ThumbsUp,
  MessageSquare,
  Images,
  X,
  ZoomIn,
} from 'lucide-react';
import AppLayout from '@/components/layout/AppLayout';
import KpiChart from '@/components/dashboard/KpiChart';
import { useAuthStore } from '@/store/authStore';
import { db } from '@/lib/database';

const INITIATIVE_IMAGES: Record<number, string> = {
  0: '/images/act-tthc.webp',
  1: '/images/act-tthc.webp',
  2: '/images/act-cayxoai.webp',
  3: '/images/act-kgvhhcm.webp',
};

const GALLERY_PHOTOS = [
  {
    src: '/images/cover-2026.webp',
    title: 'Chủ đề Công tác năm 2026',
    caption: 'Đổi mới mạnh mẽ phương thức hoạt động của Đoàn — Tuổi trẻ Phường Tân Thới Hiệp',
  },
  {
    src: '/images/act-tthc.webp',
    title: 'Đội hình Bình dân học vụ số',
    caption: 'Hướng dẫn người dân cài App Công dân số & kích hoạt Sổ sức khỏe điện tử trên VNeID tại KP6',
  },
  {
    src: '/images/act-kgvhhcm.webp',
    title: 'Không gian Văn hóa Hồ Chí Minh',
    caption: 'Lễ Khánh thành Không gian Văn hóa Hồ Chí Minh phường Tân Thới Hiệp (14/7/2026)',
  },
  {
    src: '/images/act-cayxoai.webp',
    title: 'Công trình Thanh niên Xanh & An toàn',
    caption: 'Phối hợp Chi đoàn Điện lực An Phú Đông lắp đặt đèn năng lượng mặt trời phục vụ cộng đồng',
  },
  {
    src: '/images/act-nhansu.webp',
    title: 'Kiện toàn Nhân sự Thường trực',
    caption: 'Lễ công bố và trao quyết định cán bộ Đoàn phường Tân Thới Hiệp năm 2026',
  },
  {
    src: '/images/act-hienmau.webp',
    title: 'Ngày hội Hiến máu Tình nguyện',
    caption: 'Đông đảo đoàn viên, thanh niên và người dân phường tham gia hiến máu nhân đạo',
  },
];

export default function DashboardPage() {
  const router = useRouter();
  const { user, isAuthenticated, hasHydrated } = useAuthStore();
  const [selectedMapCategory, setSelectedMapCategory] = useState<string>('Tất cả');
  const [expandedEvents, setExpandedEvents] = useState<Record<string, boolean>>({});
  const [docSearch, setDocSearch] = useState('');
  const [docScopeFilter, setDocScopeFilter] = useState<'Tất cả' | 'Công khai' | 'Nội bộ'>('Tất cả');
  const [eventScopeFilter, setEventScopeFilter] = useState<'Tất cả' | 'Công khai' | 'Nội bộ'>('Tất cả');
  const [showAllDocs, setShowAllDocs] = useState(false);
  const [lightboxPhoto, setLightboxPhoto] = useState<{
    src: string;
    title: string;
    caption: string;
  } | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxPhoto(null);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (hasHydrated && !isAuthenticated) {
      router.replace('/login');
    }
  }, [hasHydrated, isAuthenticated, router]);

  const mapCategories = useMemo(() => {
    const unique = Array.from(new Set(db.map_locations.map((loc) => loc.category)));
    return ['Tất cả', ...unique];
  }, []);

  const filteredLocations = useMemo(() => {
    if (selectedMapCategory === 'Tất cả') return db.map_locations;
    return db.map_locations.filter((loc) => loc.category === selectedMapCategory);
  }, [selectedMapCategory]);

  const visibleEvents = useMemo(() => {
    if (user?.role === 'GUEST') {
      return db.events_schedule.filter((evt) => evt.is_public);
    }
    if (eventScopeFilter === 'Công khai') {
      return db.events_schedule.filter((evt) => evt.is_public);
    }
    if (eventScopeFilter === 'Nội bộ') {
      return db.events_schedule.filter((evt) => !evt.is_public);
    }
    return db.events_schedule;
  }, [user?.role, eventScopeFilter]);

  const roleDocuments = useMemo(() => {
    if (user?.role === 'GUEST') {
      return db.documents_repository.filter((doc) => doc.scope === 'Công khai');
    }
    return db.documents_repository;
  }, [user?.role]);

  const filteredDocuments = useMemo(() => {
    const q = docSearch.trim().toLowerCase();
    return roleDocuments.filter((doc) => {
      const matchesScope =
        user?.role === 'GUEST' ||
        docScopeFilter === 'Tất cả' ||
        doc.scope === docScopeFilter;
      const matchesQuery =
        !q ||
        doc.doc_number.toLowerCase().includes(q) ||
        doc.title.toLowerCase().includes(q) ||
        doc.type.toLowerCase().includes(q);
      return matchesScope && matchesQuery;
    });
  }, [roleDocuments, docSearch, docScopeFilter, user?.role]);

  const displayedDocuments = showAllDocs
    ? filteredDocuments
    : filteredDocuments.slice(0, 6);

  const executiveSummary = useMemo(() => {
    const kpDues = db.units.khu_pho_branches.reduce(
      (sum, u) => sum + (u.dues_6m_vnd || 0),
      0
    );
    const schoolDues = db.units.school_youth_unions.reduce(
      (sum, u) => sum + (u.dues_6m_vnd || 0),
      0
    );
    const hcsnDues = db.units.hcsn_llvt_dn_units.reduce(
      (sum, u) => sum + (u.dues_6m_vnd || 0),
      0
    );
    const kpWithCongress = db.units.khu_pho_branches.filter(
      (u) => Boolean(u.congress_2026_2027?.time)
    ).length;
    const ngttb = db.award_nominations_2026.nha_giao_tre_tieu_bieu_2026_candidates;
    return {
      totalDues: kpDues + schoolDues + hcsnDues,
      kpWithCongress,
      kpTotal: db.units.khu_pho_branches.length,
      collectivesCount: db.award_nominations_2026.thanh_doan_commendation_collectives.length,
      individualsCount: db.award_nominations_2026.thanh_doan_commendation_individuals.length,
      ngttbTotal: ngttb.length,
      ngttbRankA: ngttb.filter((c) => c.rank === 'A').length,
    };
  }, []);

  const myUnitDetails = useMemo(() => {
    if (!user) return null;
    const code = user.code.toUpperCase();
    const kp = db.units.khu_pho_branches.find((u) => u.code.toUpperCase() === code);
    if (kp) {
      return {
        kind: 'KP' as const,
        code: kp.code,
        name: kp.name,
        memberCount: kp.member_count,
        dues6m: kp.dues_6m_vnd,
        extraLabel: 'Đại hội 2026–2027',
        extraValue: `${kp.congress_2026_2027.time} • ${kp.congress_2026_2027.location}`,
        bchRule:
          kp.member_count < 9
            ? 'Chi đoàn dưới 9 ĐV: Cơ cấu Bí thư (hoặc Bí thư & PBT)'
            : 'Chi đoàn từ 9 ĐV trở lên: Bầu BCH 3–5 ủy viên',
      };
    }
    const school = db.units.school_youth_unions.find((u) => u.code.toUpperCase() === code);
    if (school) {
      return {
        kind: 'SCHOOL' as const,
        code: school.code,
        name: school.name,
        memberCount: school.member_count,
        dues6m: school.dues_6m_vnd,
        extraLabel: 'Cấp học',
        extraValue: school.level,
        bchRule:
          school.member_count < 9
            ? 'Chi đoàn dưới 9 ĐV: Cơ cấu Bí thư (hoặc Bí thư & PBT)'
            : 'Chi đoàn từ 9 ĐV trở lên: Bầu BCH 3–5 ủy viên',
      };
    }
    const hcsn = db.units.hcsn_llvt_dn_units.find((u) => u.code.toUpperCase() === code);
    if (hcsn) {
      return {
        kind: 'HCSN' as const,
        code: hcsn.code,
        name: hcsn.name,
        memberCount: hcsn.member_count,
        dues6m: hcsn.dues_6m_vnd,
        extraLabel: 'Quyết định thành lập',
        extraValue: hcsn.established_decision,
        bchRule: `${hcsn.party_members} Đảng viên đang sinh hoạt tại Chi đoàn`,
      };
    }
    const ld = db.units.lien_doi_units.find((u) => u.code.toUpperCase() === code);
    if (ld) {
      return {
        kind: 'LD' as const,
        code: ld.code,
        name: ld.name,
        pioneersCount: ld.pioneers_count,
        childrenCount: ld.children_count,
        chiDoiCount: ld.chi_doi_count,
        tptTeachers: ld.tpt_teachers,
      };
    }
    return null;
  }, [user]);

  if (!hasHydrated || !isAuthenticated || !user) {
    return (
      <div className="min-h-screen bg-slate-50 p-4 sm:p-10">
        <div className="mx-auto max-w-7xl space-y-6 animate-pulse">
          <div className="h-10 w-56 rounded-xl bg-gray-200" />
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-28 rounded-2xl bg-gray-200" />
            ))}
          </div>
          <div className="h-72 rounded-2xl bg-gray-200" />
        </div>
      </div>
    );
  }

  const isExecutive = user.role === 'TT' || user.role === 'BTV';
  const greetingTitle =
    user.role === 'GUEST'
      ? `Xin chào ${user.name}`
      : `Xin chào đồng chí ${user.name}`;

  const statCards = [
    {
      label: 'Tổng Đoàn viên',
      value: db.metadata.administrative_context.total_union_members.toLocaleString('vi-VN'),
      sub: `${db.metadata.administrative_context.total_youth_union_members_lhtn} Hội viên LHTN`,
      icon: Users,
      cardClass:
        'bg-gradient-to-br from-sky-50 via-white to-blue-100/80 border-sky-200/90 hover:border-sky-400',
      accent: 'bg-[#0056A3] text-white shadow-xs',
      watermark: '/images/logo-doan.webp',
    },
    {
      label: 'Chi đoàn trực thuộc',
      value: `${
        db.units.khu_pho_branches.length +
        db.units.school_youth_unions.length +
        db.units.hcsn_llvt_dn_units.length
      }`,
      sub: `${db.units.khu_pho_branches.length} KP • ${db.units.school_youth_unions.length} Trường • ${db.units.hcsn_llvt_dn_units.length} HCSN`,
      icon: Building2,
      cardClass:
        'bg-gradient-to-br from-indigo-50 via-white to-violet-100/80 border-indigo-200/90 hover:border-indigo-400',
      accent: 'bg-indigo-600 text-white shadow-xs',
      watermark: '/images/logo-tth.webp',
    },
    {
      label: 'Liên đội & Thiếu nhi',
      value: `${db.units.lien_doi_units.length} Liên đội`,
      sub: `${db.metadata.administrative_context.total_pioneers_and_children.toLocaleString('vi-VN')} đội viên, thiếu nhi`,
      icon: Award,
      cardClass:
        'bg-gradient-to-br from-amber-50 via-white to-orange-100/80 border-amber-200/90 hover:border-amber-400',
      accent: 'bg-amber-500 text-white shadow-xs',
      watermark: '/images/logo-doi.webp',
    },
    {
      label: 'Chỉ tiêu năm 2026',
      value: `${db.kpi_targets_2026.length}/${db.kpi_targets_2026.length}`,
      sub: '100% đạt & vượt kế hoạch',
      icon: Target,
      cardClass:
        'bg-gradient-to-br from-emerald-50 via-white to-teal-100/80 border-emerald-200/90 hover:border-emerald-400',
      accent: 'bg-emerald-600 text-white shadow-xs',
      watermark: '/images/logo-95nam.webp',
    },
  ];

  const toggleEvent = (id: string) => {
    setExpandedEvents((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <AppLayout pageTitle="Tổng quan điều hành">
      <div id="top" className="mx-auto max-w-7xl space-y-5 sm:space-y-6">
        {/* Personalized Greeting Banner (Clean Vibrant Gradient — No Text Overlap) */}
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#004A8F] via-[#0062BD] to-[#0284C7] p-5 sm:p-6 text-white shadow-md">
          <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-sky-300/20 blur-2xl" />
          <div className="pointer-events-none absolute left-1/3 -bottom-16 h-44 w-44 rounded-full bg-amber-300/15 blur-2xl" />
          <div className="relative z-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-3.5 sm:gap-4">
              <div className="hidden sm:flex items-center gap-2 shrink-0">
                <img
                  src="/images/logo-doan.webp"
                  alt="Logo Đoàn TNCS Hồ Chí Minh"
                  className="h-14 w-14 rounded-full bg-white p-1 object-contain shadow-md"
                />
                <img
                  src="/images/logo-95nam.webp"
                  alt="95 năm Thành lập Đoàn"
                  className="h-14 w-14 rounded-full bg-white p-1 object-contain shadow-md"
                />
              </div>
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] sm:text-xs font-medium text-sky-100">
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  <span>{user.roleName}</span>
                </span>
                <h2 className="mt-2 text-lg font-bold sm:text-2xl leading-snug">
                  {greetingTitle}
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-sky-100/90 line-clamp-2">
                  {user.position}
                </p>
              </div>
            </div>

            {/* 4 Fanpage Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2.5 shrink-0">
              <div className="rounded-xl bg-white/15 px-3 py-2 backdrop-blur-xs">
                <p className="text-[10px] uppercase tracking-wider text-sky-100">
                  Theo dõi Fanpage
                </p>
                <p className="mt-0.5 text-sm sm:text-base font-bold flex items-center gap-1">
                  <ThumbsUp className="h-3.5 w-3.5 text-amber-300" />
                  <span>{db.metadata.fanpage.followers.toLocaleString('vi-VN')}</span>
                </p>
              </div>
              <div className="rounded-xl bg-white/15 px-3 py-2 backdrop-blur-xs">
                <p className="text-[10px] uppercase tracking-wider text-sky-100">
                  Lượt xem 2026
                </p>
                <p className="mt-0.5 text-sm sm:text-base font-bold flex items-center gap-1">
                  <Eye className="h-3.5 w-3.5 text-amber-300" />
                  <span>{(db.metadata.fanpage.views_2026 / 1_000_000).toFixed(1)}M</span>
                </p>
              </div>
              <div className="rounded-xl bg-white/15 px-3 py-2 backdrop-blur-xs">
                <p className="text-[10px] uppercase tracking-wider text-sky-100">
                  Bài đăng 2026
                </p>
                <p className="mt-0.5 text-sm sm:text-base font-bold">
                  {db.metadata.fanpage.posts_2026.toLocaleString('vi-VN')} tin bài
                </p>
              </div>
              <div className="rounded-xl bg-white/15 px-3 py-2 backdrop-blur-xs">
                <p className="text-[10px] uppercase tracking-wider text-sky-100">
                  Tương tác 2026
                </p>
                <p className="mt-0.5 text-sm sm:text-base font-bold flex items-center gap-1">
                  <MessageSquare className="h-3.5 w-3.5 text-amber-300" />
                  <span>{(db.metadata.fanpage.interactions_2026 / 1_000).toFixed(1)}K</span>
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Summary Stat Cards (Colorful Gradients + Larger Clear Watermark Emblems) */}
        <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className={`group relative overflow-hidden rounded-2xl border p-3.5 sm:p-5 shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md ${card.cardClass}`}
              >
                <img
                  src={card.watermark}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-3 -right-3 h-24 w-24 sm:h-28 sm:w-28 object-contain opacity-[0.18] transition-transform duration-200 group-hover:scale-110"
                />
                <div className="relative z-10 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-gray-600 leading-tight">
                      {card.label}
                    </p>
                    <p className="mt-1.5 text-lg sm:text-2xl font-extrabold text-gray-900">
                      {card.value}
                    </p>
                  </div>
                  <div className={`shrink-0 rounded-xl p-2 sm:p-2.5 ${card.accent}`}>
                    <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                  </div>
                </div>
                <p className="relative z-10 mt-2 text-[11px] sm:text-xs font-medium text-gray-600 line-clamp-2">
                  {card.sub}
                </p>
              </div>
            );
          })}
        </section>

        {/* High-level Executive Summary (TT / BTV only, Richer Color & Clearer Backdrop) */}
        {isExecutive && (
          <section className="relative overflow-hidden rounded-2xl border border-sky-200 bg-gradient-to-r from-sky-100/90 via-blue-50 to-indigo-100/80 p-4 sm:p-5 shadow-xs">
            <img
              src="/images/act-nhansu.webp"
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-[0.16]"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-sky-50/90 via-sky-50/80 to-indigo-100/75" />
            <div className="relative z-10">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-[#0056A3]" />
                  <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wide text-[#0056A3]">
                    Điều hành High-level (Thường trực & Ban Thường vụ)
                  </h3>
                </div>
                <span className="text-[11px] font-medium text-sky-800">
                  Tổng hợp trực tiếp từ 48 Chi đoàn & hồ sơ thi đua 2026
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <div className="rounded-xl bg-white/90 backdrop-blur-xs p-3 border border-sky-100 shadow-2xs">
                  <p className="text-[11px] text-gray-500 flex items-center gap-1">
                    <Wallet className="h-3.5 w-3.5 text-[#0056A3]" />
                    <span>Đoàn phí 6 tháng (48 CĐ)</span>
                  </p>
                  <p className="mt-1 text-base sm:text-lg font-extrabold text-gray-900">
                    {executiveSummary.totalDues.toLocaleString('vi-VN')} đ
                  </p>
                </div>
                <div className="rounded-xl bg-white/90 backdrop-blur-xs p-3 border border-sky-100 shadow-2xs">
                  <p className="text-[11px] text-gray-500">Lịch Đại hội 2026–2027</p>
                  <p className="mt-1 text-base sm:text-lg font-extrabold text-emerald-700">
                    {executiveSummary.kpWithCongress}/{executiveSummary.kpTotal} KP
                  </p>
                </div>
                <div className="rounded-xl bg-white/90 backdrop-blur-xs p-3 border border-sky-100 shadow-2xs">
                  <p className="text-[11px] text-gray-500">Bằng khen Thành Đoàn</p>
                  <p className="mt-1 text-base sm:text-lg font-extrabold text-gray-900">
                    {executiveSummary.collectivesCount} TT • {executiveSummary.individualsCount} CN
                  </p>
                </div>
                <div className="rounded-xl bg-white/90 backdrop-blur-xs p-3 border border-sky-100 shadow-2xs">
                  <p className="text-[11px] text-gray-500">Nhà giáo trẻ tiêu biểu</p>
                  <p className="mt-1 text-base sm:text-lg font-extrabold text-[#0056A3]">
                    {executiveSummary.ngttbTotal} hồ sơ ({executiveSummary.ngttbRankA} Rank A)
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Personal Unit Card (CD / LD only, Richer Color & Clearer Backdrop) */}
        {myUnitDetails && (
          <section className="relative overflow-hidden rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-100/90 via-teal-50 to-sky-100/80 p-4 sm:p-5 shadow-xs">
            <img
              src="/images/act-tthc.webp"
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-[0.16]"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-emerald-50/90 via-emerald-50/80 to-teal-100/75" />
            <div className="relative z-10">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {myUnitDetails.kind === 'LD' ? (
                    <img
                      src="/images/logo-doi.webp"
                      alt="Huy hiệu Đội"
                      className="h-6 w-6 rounded-full bg-white p-0.5 object-contain border border-emerald-200"
                    />
                  ) : (
                    <Building2 className="h-4 w-4 text-emerald-700" />
                  )}
                  <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wide text-emerald-800">
                    Thông tin Đơn vị của bạn ({myUnitDetails.code})
                  </h3>
                </div>
                <span className="rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-200">
                  {myUnitDetails.name}
                </span>
              </div>

              {myUnitDetails.kind === 'LD' ? (
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <div className="rounded-xl bg-white/90 backdrop-blur-xs p-3 border border-emerald-100">
                    <p className="text-[11px] text-gray-500">Đội viên</p>
                    <p className="mt-1 text-base sm:text-lg font-extrabold text-gray-900">
                      {myUnitDetails.pioneersCount.toLocaleString('vi-VN')} em
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/90 backdrop-blur-xs p-3 border border-emerald-100">
                    <p className="text-[11px] text-gray-500">Thiếu nhi / Nhi đồng</p>
                    <p className="mt-1 text-base sm:text-lg font-extrabold text-gray-900">
                      {myUnitDetails.childrenCount.toLocaleString('vi-VN')} em
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/90 backdrop-blur-xs p-3 border border-emerald-100">
                    <p className="text-[11px] text-gray-500">Số Chi đội</p>
                    <p className="mt-1 text-base sm:text-lg font-extrabold text-emerald-700">
                      {myUnitDetails.chiDoiCount} Chi đội
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/90 backdrop-blur-xs p-3 border border-emerald-100">
                    <p className="text-[11px] text-gray-500">Giáo viên TPT Đội</p>
                    <p className="mt-1 text-base sm:text-lg font-extrabold text-[#0056A3]">
                      {myUnitDetails.tptTeachers} đ/c
                    </p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-xl bg-white/90 backdrop-blur-xs p-3 border border-emerald-100">
                    <p className="text-[11px] text-gray-500">Quân số Đoàn viên</p>
                    <p className="mt-1 text-base sm:text-lg font-extrabold text-gray-900">
                      {myUnitDetails.memberCount} đoàn viên
                    </p>
                    <p className="mt-1 text-[11px] text-emerald-700 font-medium">
                      {myUnitDetails.bchRule}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/90 backdrop-blur-xs p-3 border border-emerald-100">
                    <p className="text-[11px] text-gray-500">Đoàn phí 6 tháng</p>
                    <p className="mt-1 text-base sm:text-lg font-extrabold text-[#0056A3]">
                      {myUnitDetails.dues6m.toLocaleString('vi-VN')} đ
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/90 backdrop-blur-xs p-3 border border-emerald-100">
                    <p className="text-[11px] text-gray-500">{myUnitDetails.extraLabel}</p>
                    <p className="mt-1 text-xs sm:text-sm font-bold text-gray-800 leading-snug">
                      {myUnitDetails.extraValue}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* KPI Chart + KPI Summary */}
        <section id="kpi" className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-8 rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-6 shadow-xs">
            <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-gray-900">
                  Biểu đồ Tiến độ 16 Chỉ tiêu Năm 2026
                </h3>
                <p className="text-xs text-gray-500">
                  Đường đứt nét xanh lá biểu thị mốc kế hoạch 100% (vuốt ngang trên điện thoại)
                </p>
              </div>
              <span className="inline-flex w-fit items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>16/16 chỉ tiêu đạt</span>
              </span>
            </div>
            <KpiChart targets={db.kpi_targets_2026} />
          </div>

          <div className="lg:col-span-4 rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-6 shadow-xs flex flex-col">
            <h3 className="text-sm sm:text-base font-bold text-gray-900">
              Chi tiết chỉ tiêu nổi bật
            </h3>
            <p className="text-xs text-gray-500 mb-3">
              Dữ liệu tổng hợp từ {db.metadata.organization}
            </p>
            <div className="flex-1 space-y-2.5 overflow-y-auto max-h-72 pr-1">
              {db.kpi_targets_2026.map((kpi) => (
                <div
                  key={kpi.id}
                  className="rounded-xl border border-gray-100 bg-gray-50/70 p-3 transition-colors hover:bg-sky-50/50"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-gray-800">
                      {kpi.id}. {kpi.target_name}
                    </p>
                    <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      {kpi.rate}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-gray-500">
                    Thực hiện: <span className="text-gray-700">{kpi.actual}</span>
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Upcoming Events + Map Locations */}
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Upcoming Events */}
          <div
            id="events"
            className="lg:col-span-7 rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-6 shadow-xs"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-[#0056A3]" />
                <h3 className="text-sm sm:text-base font-bold text-gray-900">
                  Sự kiện & Lịch công tác trọng điểm
                </h3>
              </div>
              <div className="flex items-center gap-1.5">
                {user.role !== 'GUEST' &&
                  (['Tất cả', 'Công khai', 'Nội bộ'] as const).map((scope) => (
                    <button
                      key={scope}
                      type="button"
                      onClick={() => setEventScopeFilter(scope)}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        eventScopeFilter === scope
                          ? 'bg-[#0056A3] text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {scope}
                    </button>
                  ))}
                <span className="ml-1 text-xs font-medium text-gray-500">
                  ({visibleEvents.length})
                </span>
              </div>
            </div>

            <div className="space-y-3.5">
              {visibleEvents.map((evt) => {
                const isOpen = Boolean(expandedEvents[evt.id]);
                const hasDetails = Boolean(
                  (evt.activities && evt.activities.length > 0) ||
                    (evt.agenda && evt.agenda.length > 0) ||
                    (evt.assigned_units && evt.assigned_units.length > 0)
                );
                const daysDiff = Math.ceil(
                  (new Date(evt.start_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
                );
                const countdownText =
                  daysDiff > 0
                    ? `Còn ${daysDiff} ngày`
                    : daysDiff === 0
                    ? 'Hôm nay'
                    : 'Đã diễn ra';

                return (
                  <div
                    key={evt.id}
                    className="rounded-2xl border border-gray-200/80 bg-gray-50/50 p-4 transition-all hover:border-[#0056A3]/40 hover:bg-white hover:shadow-xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h4 className="text-sm font-bold text-gray-900 flex-1 min-w-[200px]">
                        {evt.title}
                      </h4>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            daysDiff > 0
                              ? 'bg-rose-50 text-rose-700'
                              : daysDiff === 0
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-gray-100 text-gray-500'
                          }`}
                        >
                          {countdownText}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            evt.is_public
                              ? 'bg-sky-100 text-[#0056A3]'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {!evt.is_public && <Lock className="h-3 w-3" />}
                          {evt.is_public ? 'Công khai' : 'Nội bộ'}
                        </span>
                      </div>
                    </div>

                    <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-gray-600">
                      <span className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 shrink-0 text-[#0056A3]" />
                        {new Date(evt.start_at).toLocaleString('vi-VN', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0056A3]" />
                        {evt.location}
                      </span>
                    </div>

                    {evt.expected_attendees && (
                      <p className="mt-1.5 text-[11px] font-medium text-[#0056A3]">
                        Quy mô dự kiến: {evt.expected_attendees} đại biểu
                      </p>
                    )}

                    {hasDetails && (
                      <>
                        <div className="mt-3 pt-2.5 border-t border-gray-200/70">
                          {evt.activities && evt.activities.length > 0 && (
                            <ul className="space-y-1 text-xs text-gray-600">
                              {(isOpen ? evt.activities : evt.activities.slice(0, 2)).map(
                                (act, idx) => (
                                  <li key={idx} className="flex items-start gap-2">
                                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0070D2]" />
                                    <span>{act}</span>
                                  </li>
                                )
                              )}
                            </ul>
                          )}

                          {evt.agenda && evt.agenda.length > 0 && (
                            <ul className="space-y-1 text-xs text-gray-600">
                              {(isOpen ? evt.agenda : evt.agenda.slice(0, 2)).map(
                                (item, idx) => (
                                  <li key={idx} className="flex items-start gap-2">
                                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0056A3]" />
                                    <span>{item}</span>
                                  </li>
                                )
                              )}
                            </ul>
                          )}

                          {evt.assigned_units && evt.assigned_units.length > 0 && (
                            <div className="space-y-1.5 text-xs text-gray-600">
                              {(isOpen
                                ? evt.assigned_units
                                : evt.assigned_units.slice(0, 1)
                              ).map((u, idx) => (
                                <div
                                  key={idx}
                                  className="rounded-lg bg-white p-2 border border-gray-100"
                                >
                                  <p className="font-semibold text-[#0056A3]">{u.unit}</p>
                                  <p className="text-[11px] text-gray-600 mt-0.5">
                                    {u.topic}
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleEvent(evt.id)}
                          className="mt-2.5 inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-[#0056A3] hover:bg-sky-50"
                        >
                          {isOpen ? (
                            <>
                              <ChevronUp className="h-3.5 w-3.5" />
                              <span>Thu gọn</span>
                            </>
                          ) : (
                            <>
                              <ChevronDown className="h-3.5 w-3.5" />
                              <span>Xem đầy đủ nội dung</span>
                            </>
                          )}
                        </button>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Map Locations Preview */}
          <div
            id="map"
            className="lg:col-span-5 rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-6 shadow-xs flex flex-col"
          >
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-[#0056A3]" />
                <h3 className="text-sm sm:text-base font-bold text-gray-900">
                  Bản đồ Điểm nóng & Địa chỉ Đỏ
                </h3>
              </div>
              <span className="text-xs font-semibold text-[#0056A3]">
                {filteredLocations.length} điểm
              </span>
            </div>

            <div className="mb-3 flex flex-nowrap sm:flex-wrap gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {mapCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedMapCategory(cat)}
                  className={`shrink-0 min-h-[36px] rounded-full px-3 py-1 text-[11px] font-medium transition-colors ${
                    selectedMapCategory === cat
                      ? 'bg-[#0056A3] text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto max-h-80 pr-1">
              {filteredLocations.map((loc) => (
                <div
                  key={loc.id}
                  className="rounded-xl border border-gray-100 bg-gray-50 p-3 transition-colors hover:border-[#0056A3]/30 hover:bg-sky-50/40"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-bold text-gray-900">{loc.name}</p>
                    <span className="shrink-0 rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-semibold text-[#0056A3]">
                      {loc.category}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-gray-600">{loc.address}</p>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="text-[10px] text-gray-400">
                      {loc.lat}, {loc.lng}
                    </span>
                    <a
                      href={`https://www.google.com/maps?q=${loc.lat},${loc.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-white border border-gray-200 px-2.5 py-1 text-[11px] font-semibold text-[#0056A3] hover:bg-sky-50"
                    >
                      <span>Chỉ đường</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Initiatives & Models (with Real WebP Photos) */}
        <section className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-6 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Share2 className="h-5 w-5 text-[#0056A3]" />
              <h3 className="text-sm sm:text-base font-bold text-gray-900">
                Đề án, Mô hình & Sáng kiến Tiêu biểu
              </h3>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {db.initiatives_and_models.map((item, idx) => {
              const photoSrc = INITIATIVE_IMAGES[idx];
              return (
                <div
                  key={idx}
                  className="overflow-hidden rounded-2xl border border-gray-200/80 bg-gradient-to-br from-white to-sky-50/40 transition-all hover:border-[#0056A3]/40 hover:shadow-sm flex flex-col"
                >
                  {photoSrc && (
                    <div className="relative h-40 sm:h-44 w-full overflow-hidden bg-slate-100">
                      <img
                        src={photoSrc}
                        alt={item.name}
                        className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                      />
                      <span className="absolute left-3 top-3 rounded-full bg-[#0056A3]/90 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-xs">
                        {item.field ?? 'Mô hình trọng điểm'}
                      </span>
                    </div>
                  )}
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      {!photoSrc && (
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                          <span className="rounded-full bg-[#0056A3]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#0056A3]">
                            {item.field ?? 'Mô hình trọng điểm'}
                          </span>
                        </div>
                      )}
                      {item.period && (
                        <p className="text-[11px] text-gray-400 mb-1">{item.period}</p>
                      )}
                      <h4 className="text-sm font-bold text-gray-900">{item.name}</h4>
                      <p className="mt-1.5 text-xs leading-relaxed text-gray-600">
                        {item.metrics}
                      </p>
                    </div>
                    {item.authors && item.authors.length > 0 && (
                      <p className="mt-2.5 pt-2 border-t border-gray-100 text-[11px] font-medium text-gray-500">
                        Tác giả: {item.authors.join(' • ')}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Congress Milestone Infographic & Real Activity Gallery */}
        <section className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-6 shadow-xs">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Images className="h-5 w-5 text-[#0056A3]" />
              <div>
                <h3 className="text-sm sm:text-base font-bold text-gray-900">
                  Dấu ấn Đại hội 2026–2027 & Thư viện Ảnh Hoạt động
                </h3>
                <p className="text-xs text-gray-500">
                  Bấm vào từng ảnh để xem kích thước lớn (tối ưu chuẩn .webp từ Google Drive)
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Infographic card */}
            <button
              type="button"
              onClick={() =>
                setLightboxPhoto({
                  src: '/images/info-daihoi.webp',
                  title: 'Hoàn thành 100% Đại hội Nhiệm kỳ 2026–2027',
                  caption:
                    '7/7 Liên đội • 26/26 Chi đoàn Khu phố • 02/02 Đoàn trường THPT • 11/11 Chi đoàn Mầm non, Tiểu học, THCS',
                })
              }
              className="group lg:col-span-5 relative overflow-hidden rounded-2xl border border-gray-200 bg-sky-50 text-left transition-all hover:border-[#0056A3]/50 hover:shadow-md"
            >
              <img
                src="/images/info-daihoi.webp"
                alt="Infographic hoàn tất Đại hội 2026-2027"
                className="h-64 sm:h-72 lg:h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/40 to-transparent p-4 text-white">
                <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-semibold backdrop-blur-xs">
                  <ZoomIn className="h-3 w-3" />
                  <span>Phóng to Infographic</span>
                </span>
                <p className="mt-1 text-xs sm:text-sm font-bold">
                  100% Đơn vị hoàn tất Đại hội 2026–2027
                </p>
              </div>
            </button>

            {/* 6 Real Event Photos */}
            <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-3">
              {GALLERY_PHOTOS.map((photo, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setLightboxPhoto(photo)}
                  className="group relative overflow-hidden rounded-xl border border-gray-200 bg-slate-100 text-left transition-all hover:border-[#0056A3]/50 hover:shadow-md"
                >
                  <img
                    src={photo.src}
                    alt={photo.title}
                    className="h-32 sm:h-36 w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent p-2.5 text-white">
                    <p className="text-[11px] font-bold leading-tight line-clamp-2">
                      {photo.title}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Documents Preview (Mobile Card View + Desktop Table + Search) */}
        <section
          id="documents"
          className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-6 shadow-xs"
        >
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-[#0056A3]" />
              <div>
                <h3 className="text-sm sm:text-base font-bold text-gray-900">
                  Kho Văn bản & Tài liệu Điều hành
                </h3>
                <p className="text-xs text-gray-500">
                  Hiển thị {displayedDocuments.length}/{filteredDocuments.length} văn bản
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              {user.role !== 'GUEST' && (
                <div className="flex items-center gap-1">
                  {(['Tất cả', 'Công khai', 'Nội bộ'] as const).map((scope) => (
                    <button
                      key={scope}
                      type="button"
                      onClick={() => setDocScopeFilter(scope)}
                      className={`min-h-[36px] rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        docScopeFilter === scope
                          ? 'bg-[#0056A3] text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {scope}
                    </button>
                  ))}
                </div>
              )}
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={docSearch}
                  onChange={(e) => setDocSearch(e.target.value)}
                  placeholder="Tìm số hiệu hoặc trích yếu..."
                  className="min-h-[40px] w-full sm:w-64 rounded-xl border border-gray-200 bg-gray-50 pl-9 pr-3 text-xs text-gray-800 placeholder:text-gray-400 focus:border-[#0056A3] focus:bg-white focus:outline-none"
                />
              </div>
              {filteredDocuments.length > 6 && (
                <button
                  type="button"
                  onClick={() => setShowAllDocs((prev) => !prev)}
                  className="min-h-[40px] rounded-xl border border-[#0056A3]/30 bg-sky-50 px-3 py-2 text-xs font-semibold text-[#0056A3] hover:bg-sky-100"
                >
                  {showAllDocs
                    ? 'Thu gọn'
                    : `Xem tất cả (${filteredDocuments.length})`}
                </button>
              )}
            </div>
          </div>

          {displayedDocuments.length === 0 ? (
            <div className="rounded-xl bg-gray-50 p-6 text-center text-xs text-gray-500">
              Không tìm thấy văn bản nào khớp với từ khóa &ldquo;{docSearch}&rdquo;.
            </div>
          ) : (
            <>
              {/* Mobile Card View */}
              <div className="space-y-2.5 sm:hidden">
                {displayedDocuments.map((doc, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-gray-100 bg-gray-50 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#0056A3]">
                        {doc.doc_number}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          doc.scope === 'Công khai'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {doc.scope}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs font-medium text-gray-800 leading-relaxed">
                      {doc.title}
                    </p>
                    <p className="mt-1 text-[11px] text-gray-500">
                      {doc.type} • {doc.date}
                    </p>
                  </div>
                ))}
              </div>

              {/* Desktop Table View */}
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 text-gray-500">
                      <th className="py-2.5 pr-4 font-semibold">Số hiệu</th>
                      <th className="py-2.5 pr-4 font-semibold">Ngày ban hành</th>
                      <th className="py-2.5 pr-4 font-semibold">Loại</th>
                      <th className="py-2.5 pr-4 font-semibold">Trích yếu nội dung</th>
                      <th className="py-2.5 font-semibold">Phạm vi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {displayedDocuments.map((doc, idx) => (
                      <tr key={idx} className="hover:bg-gray-50">
                        <td className="py-3 pr-4 font-semibold text-[#0056A3] whitespace-nowrap">
                          {doc.doc_number}
                        </td>
                        <td className="py-3 pr-4 text-gray-500 whitespace-nowrap">
                          {doc.date}
                        </td>
                        <td className="py-3 pr-4 text-gray-600 whitespace-nowrap">
                          {doc.type}
                        </td>
                        <td className="py-3 pr-4 font-medium text-gray-800">
                          {doc.title}
                        </td>
                        <td className="py-3 whitespace-nowrap">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              doc.scope === 'Công khai'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {doc.scope}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      </div>

      {/* Lightbox Modal for Gallery & Infographic */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
          onClick={() => setLightboxPhoto(null)}
        >
          <div
            className="relative w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxPhoto(null)}
              className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-slate-900/70 text-white hover:bg-slate-900"
              aria-label="Đóng ảnh"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={lightboxPhoto.src}
              alt={lightboxPhoto.title}
              className="max-h-[72vh] w-full bg-slate-900 object-contain"
            />
            <div className="p-4">
              <p className="text-sm font-bold text-gray-900">{lightboxPhoto.title}</p>
              <p className="mt-1 text-xs text-gray-600">{lightboxPhoto.caption}</p>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
