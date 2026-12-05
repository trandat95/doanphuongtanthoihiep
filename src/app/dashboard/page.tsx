'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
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
  AlertTriangle,
  ArrowRight,
  Landmark,
  QrCode,
  Copy,
  Check,
  GitFork,
} from 'lucide-react';
import AppLayout from '@/components/layout/AppLayout';
import KpiChart from '@/components/dashboard/KpiChart';
import AwardsModal from '@/components/dashboard/AwardsModal';
import { useAuthStore } from '@/store/authStore';
import { useUnitsStore } from '@/store/unitsStore';
import { useM4Store } from '@/store/m4Store';
import { useToastStore } from '@/store/toastStore';
import { db } from '@/lib/database';
import {
  DRIVE_WEEKLY_SCHEDULE,
  DOCUMENT_DRIVE_LINKS,
  LICH_TUAN_SHEET_URL,
  WINTER_FESTIVAL_PLAN_DRIVE_URL,
} from '@/lib/driveExtras';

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
    title: 'Công trình Công viên Cây Xoài (>500m²)',
    caption: 'Cải tạo sân chơi công cộng >500m², 150m² tranh tường & lắp đặt thiết bị cộng đồng tại KDC Chợ Cây Xoài',
  },
  {
    src: '/images/activities-2026/thap-nen-tri-an-27-7.webp',
    title: 'Lễ Thắp nến Tri ân Liệt sĩ 27/7/2026',
    caption: 'Đông đảo ĐVTN thắp nến tri ân các Anh hùng Liệt sĩ tại Đài Tưởng niệm Phường Tân Thới Hiệp',
  },
  {
    src: '/images/activities-2026/trao-sua-dong-hanh-kham-suc-khoe.webp',
    title: 'Trao sữa & Đồng hành Khám sức khỏe',
    caption: 'Chi đoàn và nhóm Thiện nguyện phát sữa dinh dưỡng, hỗ trợ người dân thăm khám sức khỏe cộng đồng',
  },
];

export default function DashboardPage() {
  const router = useRouter();
  const { user, isAuthenticated, hasHydrated } = useAuthStore();
  const { paidUnitDues, unitOverrides } = useUnitsStore();
  const { tasks, submissions, gallery, socialPosts } = useM4Store();
  const { showToast } = useToastStore();
  const [selectedMapCategory, setSelectedMapCategory] = useState<string>('Tất cả');
  const [expandedEvents, setExpandedEvents] = useState<Record<string, boolean>>({});
  const [docSearch, setDocSearch] = useState('');
  const [docScopeFilter, setDocScopeFilter] = useState<'Tất cả' | 'Công khai' | 'Nội bộ'>('Tất cả');
  const [eventScopeFilter, setEventScopeFilter] = useState<'Tất cả' | 'Công khai' | 'Nội bộ'>('Tất cả');
  const [eventTab, setEventTab] = useState<'events' | 'weekly'>('events');
  const [showAllDocs, setShowAllDocs] = useState(false);
  const [showMissingUnits, setShowMissingUnits] = useState(false);
  const [copiedZalo, setCopiedZalo] = useState(false);
  const [awardsModal, setAwardsModal] = useState<{
    open: boolean;
    tab: 'thanh_doan' | 'ngttb';
  }>({ open: false, tab: 'thanh_doan' });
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

  const followUpMetrics = useMemo(() => {
    const allUnits = [
      ...db.units.khu_pho_branches.map((u) => ({
        code: u.code,
        name: u.name,
        group: 'Khu phố',
        baseSecretary: u.secretary?.name || '',
      })),
      ...db.units.school_youth_unions.map((u) => ({
        code: u.code,
        name: u.name,
        group: 'Trường học',
        baseSecretary: (u.secretary ?? '').split('(')[0].trim(),
      })),
      ...db.units.hcsn_llvt_dn_units.map((u) => ({
        code: u.code,
        name: u.name,
        group: 'HCSN - LLVT',
        baseSecretary: u.secretary ?? '',
      })),
    ];

    const unpaidCount = allUnits.filter((u) => !paidUnitDues[u.code]).length;
    const missingSecUnits = allUnits.filter((u) => {
      const effectiveSec = (unitOverrides[u.code]?.secretaryName ?? u.baseSecretary).trim();
      return !effectiveSec;
    });

    const speechEvent = db.events_schedule.find((e) => e.id === 'evt_02');
    const speechDaysLeft = speechEvent
      ? Math.ceil((new Date(speechEvent.start_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
      : null;

    const speechUnits = [
      { code: 'TTH.CD.KP24', shortName: 'KP24', topic: 'Chuyển đổi số & Dịch vụ công' },
      { code: 'TTH.CD.TTCUDVC', shortName: 'Trung tâm DVC', topic: 'Liên kết CĐ ngoài địa bàn' },
      { code: 'TTH.CD.KP03', shortName: 'KP3', topic: 'Mô hình Đội hình Mùa xuân' },
    ];

    return {
      totalUnits: allUnits.length,
      unpaidCount,
      missingSecUnits,
      speechDaysLeft,
      speechUnits,
    };
  }, [paidUnitDues, unitOverrides]);

  const m4Overview = useMemo(() => {
    const approvedSubs = submissions.filter((s) => s.status === 'Hoàn thành');
    const pendingSubs = submissions.filter((s) => s.status === 'Chờ duyệt');
    const totalAttendees = submissions.reduce((sum, s) => sum + (s.attendees_count || 0), 0);

    const allUnits = [
      ...db.units.khu_pho_branches.map((u) => ({ code: u.code, name: u.name, block: 'Khu phố' })),
      ...db.units.school_youth_unions.map((u) => ({ code: u.code, name: u.name, block: 'Trường học' })),
      ...db.units.hcsn_llvt_dn_units.map((u) => ({ code: u.code, name: u.name, block: 'HCSN - LLVT - DN' })),
      ...db.units.lien_doi_units.map((u) => ({ code: u.code, name: u.name, block: 'Liên đội' })),
    ];

    const subMap = new Map<string, (typeof submissions)[number]>();
    submissions.forEach((s) => subMap.set(`${s.task_id}__${s.unit_code}`, s));

    const unitScores = allUnits
      .map((u) => {
        let done = 0;
        let pending = 0;
        let score = 0;
        let attendees = 0;
        tasks.forEach((t) => {
          const s = subMap.get(`${t.id}__${u.code}`);
          if (s?.status === 'Hoàn thành') {
            done += 1;
            score += 25 + (s.geofence_status === 'inside_zone' ? 5 : 0);
          } else if (s?.status === 'Chờ duyệt') {
            pending += 1;
            score += 10;
          }
          attendees += s?.attendees_count || 0;
        });
        score += Math.min(20, Math.floor(attendees / 2));
        return {
          ...u,
          done,
          pending,
          participated: done + pending,
          score,
          attendees,
          pct: tasks.length > 0 ? Math.round(((done + pending) / tasks.length) * 100) : 0,
        };
      })
      .sort((a, b) => b.score - a.score || b.participated - a.participated || b.attendees - a.attendees);

    const myCode = user?.code?.toUpperCase() || '';
    const myParticipated = tasks.filter((t) => {
      const s = subMap.get(`${t.id}__${myCode}`);
      return s && (s.status === 'Hoàn thành' || s.status === 'Chờ duyệt');
    }).length;

    const activityBars = tasks.map((t) => {
      const activeUnits = submissions.filter(
        (s) => s.task_id === t.id && (s.status === 'Hoàn thành' || s.status === 'Chờ duyệt')
      ).length;
      return {
        id: t.id,
        title: t.title,
        source: t.source_level,
        activeUnits,
        pct: Math.round((activeUnits / Math.max(1, allUnits.length)) * 100),
      };
    });

    return {
      approvedCount: approvedSubs.length,
      pendingCount: pendingSubs.length,
      totalAttendees,
      topUnits: unitScores.slice(0, 5),
      myParticipated,
      activityBars,
    };
  }, [tasks, submissions, user?.code]);

  const handleCopyZaloReminder = async () => {
    const missingNames = followUpMetrics.missingSecUnits
      .map((u) => `${u.code} (${u.name})`)
      .join(', ');
    const lines = [
      `[ĐOÀN PHƯỜNG TÂN THỚI HIỆP - ĐÔN ĐỐC CÔNG TÁC]`,
      `1. Hoạt động & Minh chứng: Hiện có ${m4Overview.pendingCount} hồ sơ điểm danh đang chờ duyệt & ${tasks.length} đợt hoạt động đang triển khai.`,
      followUpMetrics.missingSecUnits.length > 0
        ? `2. Bổ sung thông tin Bí thư (${followUpMetrics.missingSecUnits.length} đơn vị): ${missingNames}.`
        : `2. Nhân sự Bí thư 48 Chi đoàn: Đã cập nhật đủ.`,
      `3. Bài tham luận Hội nghị Tổng kết (hạn 27/12/2026): Đôn đốc KP24, Trung tâm DVC và KP3 gửi đúng tiến độ.`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedZalo(true);
      showToast('Đã sao chép tin nhắn đôn đốc gửi nhóm Zalo!');
      setTimeout(() => setCopiedZalo(false), 2500);
    } catch {
      showToast('Không thể sao chép tự động trên trình duyệt này', 'warning');
    }
  };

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
        tptTeachers: ld.tpt_teachers ?? ld.tpt_fulltime ?? 0,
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
                    Tổng quan High-level (Lãnh đạo Đảng ủy xem • Bí thư / Phó Bí thư / BTV điều hành)
                  </h3>
                </div>
                <span className="text-[11px] font-medium text-sky-800">
                  Tổng hợp trực tiếp từ 48 Chi đoàn & hồ sơ thi đua 2026
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Link
                  href="/tasks?tab=tracking"
                  className="rounded-xl bg-white/90 backdrop-blur-xs p-3 border border-sky-100 shadow-2xs text-left transition-all hover:border-[#0056A3] hover:shadow-sm"
                >
                  <p className="text-[11px] text-gray-500 flex items-center justify-between gap-1">
                    <span>Thi đua & Điểm danh</span>
                    <span className="font-semibold text-[#0056A3]">Mở →</span>
                  </p>
                  <p className="mt-1 text-base sm:text-lg font-extrabold text-gray-900">
                    {m4Overview.totalAttendees} ĐVTN • {m4Overview.approvedCount} đạt
                  </p>
                </Link>
                <div className="rounded-xl bg-white/90 backdrop-blur-xs p-3 border border-sky-100 shadow-2xs">
                  <p className="text-[11px] text-gray-500">Lịch Đại hội 2026–2027</p>
                  <p className="mt-1 text-base sm:text-lg font-extrabold text-emerald-700">
                    {executiveSummary.kpWithCongress}/{executiveSummary.kpTotal} KP
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAwardsModal({ open: true, tab: 'thanh_doan' })}
                  className="rounded-xl bg-white/90 backdrop-blur-xs p-3 border border-sky-100 shadow-2xs text-left transition-all hover:border-[#0056A3] hover:shadow-sm"
                >
                  <p className="text-[11px] text-gray-500 flex items-center justify-between gap-1">
                    <span>Bằng khen Thành Đoàn</span>
                    <span className="font-semibold text-[#0056A3]">Xem →</span>
                  </p>
                  <p className="mt-1 text-base sm:text-lg font-extrabold text-gray-900">
                    {executiveSummary.collectivesCount} TT • {executiveSummary.individualsCount} CN
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setAwardsModal({ open: true, tab: 'ngttb' })}
                  className="rounded-xl bg-white/90 backdrop-blur-xs p-3 border border-sky-100 shadow-2xs text-left transition-all hover:border-[#0056A3] hover:shadow-sm"
                >
                  <p className="text-[11px] text-gray-500 flex items-center justify-between gap-1">
                    <span>Nhà giáo trẻ tiêu biểu</span>
                    <span className="font-semibold text-[#0056A3]">Xem →</span>
                  </p>
                  <p className="mt-1 text-base sm:text-lg font-extrabold text-[#0056A3]">
                    {executiveSummary.ngttbTotal} hồ sơ ({executiveSummary.ngttbRankA} Rank A)
                  </p>
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Actionable Follow-up Panel: Cần đôn đốc ngay (TT / BTV only) */}
        {isExecutive && (
          <section className="rounded-2xl border border-amber-200/90 bg-gradient-to-br from-amber-50/90 via-white to-rose-50/50 p-4 sm:p-5 shadow-xs">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                  <AlertTriangle className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wide text-amber-900">
                    Bảng &ldquo;Cần đôn đốc ngay&rdquo; (Quản lý Vận hành)
                  </h3>
                  <p className="text-[11px] text-amber-800/80">
                    Tự động tổng hợp tiến độ hoạt động, nhân sự cơ sở & lịch sự kiện sắp tới
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyZaloReminder}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-50"
                >
                  {copiedZalo ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 text-[#0056A3]" />
                  )}
                  <span>{copiedZalo ? 'Đã chép tin Zalo' : 'Copy tin nhắn Zalo đôn đốc'}</span>
                </button>
                <Link
                  href="/units"
                  className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-[#0056A3] border border-amber-200 hover:bg-sky-50"
                >
                  <span>Mở Quản lý Chi đoàn</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {/* Item 1: Pending Activity & Geo Check-in Verification */}
              <div className="flex flex-col justify-between rounded-xl border border-amber-200/80 bg-white p-3.5 shadow-2xs">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                      Hoạt động & GPS
                    </span>
                    <span className="text-xs font-extrabold text-amber-700">
                      {m4Overview.pendingCount} hồ sơ chờ
                    </span>
                  </div>
                  <p className="mt-2 text-xs font-bold text-gray-900">
                    Duyệt minh chứng ảnh & xác thực vị trí GPS
                  </p>
                  <p className="mt-1 text-[11px] text-gray-500">
                    {tasks.length} hoạt động đang mở ({m4Overview.totalAttendees} lượt ĐVTN điểm danh). Kiểm tra tọa độ check-in tại đơn vị.
                  </p>
                </div>
                <Link
                  href="/tasks"
                  className="mt-3 inline-flex items-center justify-between rounded-lg bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-900 hover:bg-amber-100"
                >
                  <span>Duyệt minh chứng & điểm danh</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {/* Item 2: Missing Secretary */}
              <div className="flex flex-col justify-between rounded-xl border border-rose-200/80 bg-white p-3.5 shadow-2xs">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                      Nhân sự cơ sở
                    </span>
                    <span className="text-xs font-extrabold text-rose-700">
                      {followUpMetrics.missingSecUnits.length} đơn vị
                    </span>
                  </div>
                  <p className="mt-2 text-xs font-bold text-gray-900">
                    Còn thiếu thông tin Bí thư Chi đoàn
                  </p>
                  <p className="mt-1 text-[11px] text-gray-500">
                    Chưa có tên Bí thư trong cơ sở dữ liệu (chủ yếu khối Trường học & HCSN/LLVT).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowMissingUnits((prev) => !prev)}
                  className="mt-3 inline-flex w-full items-center justify-between rounded-lg bg-rose-50 px-3 py-2 text-[11px] font-semibold text-rose-800 hover:bg-rose-100"
                >
                  <span>
                    {showMissingUnits
                      ? 'Thu gọn danh sách đơn vị'
                      : `Xem ${followUpMetrics.missingSecUnits.length} đơn vị cần bổ sung`}
                  </span>
                  {showMissingUnits ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>

              {/* Item 3: 3 Speech Papers Deadline */}
              <div className="flex flex-col justify-between rounded-xl border border-sky-200/80 bg-white p-3.5 shadow-2xs">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-[#0056A3]">
                      Hội nghị 27/12/2026
                    </span>
                    <span className="text-xs font-extrabold text-[#0056A3]">
                      {followUpMetrics.speechDaysLeft !== null && followUpMetrics.speechDaysLeft > 0
                        ? `Còn ${followUpMetrics.speechDaysLeft} ngày`
                        : 'Sắp đến hạn'}
                    </span>
                  </div>
                  <p className="mt-2 text-xs font-bold text-gray-900">
                    Đôn đốc 03 bài tham luận Tổng kết
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {followUpMetrics.speechUnits.map((su) => (
                      <Link
                        key={su.code}
                        href={`/units?code=${encodeURIComponent(su.code)}`}
                        title={su.topic}
                        className="rounded-md border border-sky-200 bg-sky-50 px-2 py-1 text-[11px] font-semibold text-[#0056A3] hover:bg-sky-100"
                      >
                        {su.shortName}
                      </Link>
                    ))}
                  </div>
                </div>
                <p className="mt-3 text-[11px] text-gray-500">
                  Bấm vào tên từng đơn vị để mở hồ sơ & gọi nhanh Bí thư.
                </p>
              </div>
            </div>

            {showMissingUnits && followUpMetrics.missingSecUnits.length > 0 && (
              <div className="mt-3 rounded-xl border border-rose-200 bg-white p-3">
                <p className="mb-2 text-[11px] font-bold text-rose-800">
                  Danh sách {followUpMetrics.missingSecUnits.length} đơn vị chưa có tên Bí thư (bấm để cập nhật ngay):
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {followUpMetrics.missingSecUnits.map((u) => (
                    <Link
                      key={u.code}
                      href={`/units?code=${encodeURIComponent(u.code)}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1 text-[11px] font-medium text-gray-800 hover:border-[#0056A3] hover:bg-sky-50 hover:text-[#0056A3]"
                    >
                      <span className="font-bold text-[#0056A3]">{u.code}</span>
                      <span>• {u.name}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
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
                    <p className="text-[11px] text-gray-500">Tham gia Hoạt động Phường</p>
                    <p className="mt-1 text-base sm:text-lg font-extrabold text-[#0056A3]">
                      {m4Overview.myParticipated}/{tasks.length} hoạt động
                    </p>
                    <Link
                      href="/tasks"
                      className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline"
                    >
                      Điểm danh ảnh & GPS ngay →
                    </Link>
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

        {/* Post-Merger Ward Administrative Overview (Public for all roles including GUEST) */}
        <section className="rounded-2xl border border-sky-100 bg-gradient-to-r from-white via-sky-50/50 to-blue-50/70 p-4 sm:p-5 shadow-xs">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0056A3] text-white shadow-xs">
                <Landmark className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-xs sm:text-sm font-bold text-gray-900">
                  Phường Tân Thới Hiệp — Địa bàn hành chính mới (từ 01/07/2026)
                </h3>
                <p className="mt-0.5 text-[11px] sm:text-xs text-gray-600 leading-relaxed">
                  {db.metadata.administrative_context.description}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {user.role !== 'GUEST' && (
                <Link
                  href="/units?tab=leadership"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0056A3] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-[#0070D2]"
                >
                  <GitFork className="h-3.5 w-3.5" />
                  <span>Xem Sơ đồ Bộ máy &amp; Avatar</span>
                </Link>
              )}
              <Link
                href="/unit-card?code=TTH.CD.KP01"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#0056A3]/30 bg-white px-3 py-1.5 text-xs font-semibold text-[#0056A3] hover:bg-sky-50"
              >
                <QrCode className="h-3.5 w-3.5" />
                <span>Xem mẫu Thẻ QR Chi đoàn</span>
              </Link>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl bg-white/90 px-3 py-2 border border-sky-100">
              <p className="text-[10px] font-semibold uppercase text-gray-400">Tổ chức Khu phố</p>
              <p className="mt-0.5 text-xs sm:text-sm font-bold text-gray-900">
                75 KP cũ → {db.units.khu_pho_branches.length} KP mới
              </p>
            </div>
            <div className="rounded-xl bg-white/90 px-3 py-2 border border-sky-100">
              <p className="text-[10px] font-semibold uppercase text-gray-400">Cơ sở trực thuộc</p>
              <p className="mt-0.5 text-xs sm:text-sm font-bold text-[#0056A3]">
                {db.metadata.administrative_context.total_subordinate_units} đơn vị (48 CĐ + 7 LĐ)
              </p>
            </div>
            <div className="rounded-xl bg-white/90 px-3 py-2 border border-sky-100">
              <p className="text-[10px] font-semibold uppercase text-gray-400">Lực lượng Thanh niên</p>
              <p className="mt-0.5 text-xs sm:text-sm font-bold text-gray-900">
                3.205 ĐV • 798 HV LHTN
              </p>
            </div>
            <div className="rounded-xl bg-white/90 px-3 py-2 border border-sky-100">
              <p className="text-[10px] font-semibold uppercase text-gray-400">Thiếu nhi toàn phường</p>
              <p className="mt-0.5 text-xs sm:text-sm font-bold text-amber-700">
                21.158 đội viên, thiếu nhi
              </p>
            </div>
          </div>
        </section>

        {/* Visual Emulation Leaderboard & Per-Activity Tracking Preview */}
        <section className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                <Trophy className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-gray-900">
                  Thi đua Các Chi đoàn & Theo dõi Hoạt động Đoàn phường
                </h3>
                <p className="text-xs text-gray-500">
                  Xếp hạng Chi đoàn năng động và tỷ lệ đơn vị đã tham gia từng hoạt động / công văn Thành Đoàn
                </p>
              </div>
            </div>
            <Link
              href="/tasks?tab=tracking"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0056A3] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#004482] shrink-0"
            >
              <span>Xem Ma trận 55 Chi đoàn × Hoạt động</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Top 5 Chi doan */}
            <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Top 5 Chi đoàn Dẫn đầu Thi đua Hoạt động
              </p>
              <div className="space-y-2">
                {m4Overview.topUnits.map((u, idx) => (
                  <div
                    key={u.code}
                    className="flex items-center justify-between gap-2 rounded-lg bg-white border border-slate-200 px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                          idx === 0
                            ? 'bg-amber-400 text-amber-950'
                            : idx === 1
                              ? 'bg-slate-200 text-slate-800'
                              : idx === 2
                                ? 'bg-orange-200 text-orange-900'
                                : 'bg-sky-100 text-[#0056A3]'
                        }`}
                      >
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="font-bold text-gray-900 truncate">{u.name}</p>
                        <p className="text-[10px] text-gray-500">
                          Tham gia {u.participated}/{tasks.length} hoạt động ({u.pct}%) • {u.attendees} ĐVTN
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-md bg-sky-50 px-2.5 py-1 font-bold text-[#0056A3]">
                      {u.score}đ
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Per-Activity Rollout Progress Bars */}
            <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Tiến độ Hưởng ứng Từng Hoạt động Đoàn phường
              </p>
              <div className="space-y-3">
                {m4Overview.activityBars.map((act) => (
                  <div key={act.id} className="space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-gray-800 truncate">{act.title}</span>
                      <span className="shrink-0 font-bold text-[#0056A3]">
                        {act.activeUnits}/55 ĐV ({act.pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#0056A3] to-emerald-500 transition-all"
                        style={{ width: `${Math.min(100, Math.max(4, act.pct))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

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
              <div className="flex flex-wrap items-center gap-2">
                <Calendar className="h-5 w-5 text-[#0056A3]" />
                <h3 className="text-sm sm:text-base font-bold text-gray-900">
                  Sự kiện & Lịch công tác
                </h3>
                <div className="inline-flex rounded-xl bg-gray-100 p-0.5 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setEventTab('events')}
                    className={`rounded-lg px-2.5 py-1 transition-colors ${
                      eventTab === 'events'
                        ? 'bg-white text-[#0056A3] shadow-2xs'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    Sự kiện ({visibleEvents.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setEventTab('weekly')}
                    className={`rounded-lg px-2.5 py-1 transition-colors ${
                      eventTab === 'weekly'
                        ? 'bg-white text-[#0056A3] shadow-2xs'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    Lịch {DRIVE_WEEKLY_SCHEDULE.weekLabel}
                  </button>
                </div>
              </div>
              {eventTab === 'events' && (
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
                </div>
              )}
            </div>

            {eventTab === 'weekly' ? (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-sky-50 px-3.5 py-2.5 text-xs border border-sky-100">
                  <div>
                    <span className="font-bold text-[#0056A3]">
                      {DRIVE_WEEKLY_SCHEDULE.weekLabel}
                    </span>
                    <span className="ml-2 text-gray-600">
                      ({DRIVE_WEEKLY_SCHEDULE.dateRange}) • Nguồn: Google Drive Đoàn phường
                    </span>
                  </div>
                  <a
                    href={LICH_TUAN_SHEET_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 font-semibold text-[#0056A3] border border-sky-200 hover:bg-sky-100"
                  >
                    <span>Mở Google Sheets</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
                  {DRIVE_WEEKLY_SCHEDULE.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-gray-200/80 bg-gray-50/70 p-3 text-xs hover:border-[#0056A3]/40 hover:bg-white transition-colors"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="rounded-md bg-[#0056A3] px-2 py-0.5 text-[10px] font-bold text-white">
                            {item.time}
                          </span>
                          <span className="font-semibold text-gray-700">{item.day}</span>
                        </div>
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                          Phụ trách: {item.assignee}
                        </span>
                      </div>
                      <p className="mt-1.5 font-semibold text-gray-900 leading-snug">
                        {item.content}
                      </p>
                      <p className="mt-1 flex items-center gap-1 text-[11px] text-gray-500">
                        <MapPin className="h-3 w-3 text-[#0056A3]" />
                        <span>{item.location}</span>
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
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
                        {evt.id === 'evt_01' && (
                          <a
                            href={WINTER_FESTIVAL_PLAN_DRIVE_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ml-2 mt-2.5 inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-semibold text-[#0056A3] hover:bg-sky-100"
                          >
                            <span>Kế hoạch gốc (Drive)</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
            )}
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
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[#0056A3]">
                  {filteredLocations.length} điểm
                </span>
                <Link
                  href="/map"
                  className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-[#0056A3] hover:bg-sky-100"
                >
                  Bản đồ số
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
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

        {/* Chi đoàn Social Feed Preview */}
        <section className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-[#0056A3]" />
              <div>
                <h3 className="text-sm sm:text-base font-bold text-gray-900">
                  Mạng xã hội Chi đoàn — Tin mới & Tương tác ({socialPosts.length} bài)
                </h3>
                <p className="text-xs text-gray-500">
                  Các Chi đoàn đăng ảnh hoạt động, giao lưu thả tim & bình luận trực tiếp
                </p>
              </div>
            </div>
            <Link
              href="/feed"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0056A3] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#004482]"
            >
              <span>Mở Mạng xã hội & Đăng bài</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {socialPosts.slice(0, 3).map((post) => (
              <Link
                key={post.id}
                href="/feed"
                className="group rounded-xl border border-gray-200 bg-slate-50/60 p-3.5 hover:border-[#0056A3]/40 hover:bg-sky-50/40 transition-all flex flex-col justify-between gap-2.5"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold text-[#0056A3] truncate">{post.author_unit}</span>
                    <span className="rounded-full bg-white px-2 py-0.5 border border-gray-200 text-[10px] font-semibold text-gray-600 shrink-0">
                      {post.category}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm font-bold text-gray-900 line-clamp-2 group-hover:text-[#0056A3]">
                    {post.title}
                  </p>
                  <p className="text-xs text-gray-600 line-clamp-2">{post.content}</p>
                </div>
                <div className="flex items-center justify-between border-t border-gray-200/70 pt-2 text-[11px] font-semibold text-gray-600">
                  <span>❤️ {post.likes.length} thích</span>
                  <span>💬 {post.comments.length} bình luận</span>
                </div>
              </Link>
            ))}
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
                  Bấm vào từng ảnh để xem kích thước lớn (tối ưu chuẩn .webp)
                </p>
              </div>
            </div>
            <Link
              href="/tasks?tab=gallery"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#0056A3]/30 bg-sky-50 px-3.5 py-2 text-xs font-semibold text-[#0056A3] hover:bg-sky-100"
            >
              <span>Thư viện Thiện nguyện & Đăng ảnh ({gallery.length})</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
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
              <Link
                href="/documents"
                className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-[#0056A3] px-3 py-2 text-xs font-semibold text-white hover:bg-[#004482]"
              >
                <span>Kho & Soạn NĐ 30</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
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
                {displayedDocuments.map((doc, idx) => {
                  const driveUrl = DOCUMENT_DRIVE_LINKS[doc.doc_number];
                  return (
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
                      <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-gray-500">
                        <span>
                          {doc.type} • {doc.date}
                        </span>
                        {driveUrl && (
                          <a
                            href={driveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-[#0056A3] hover:underline"
                          >
                            <span>Mở Drive</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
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
                      <th className="py-2.5 pr-4 font-semibold">Phạm vi</th>
                      <th className="py-2.5 font-semibold text-right">Hồ sơ gốc</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {displayedDocuments.map((doc, idx) => {
                      const driveUrl = DOCUMENT_DRIVE_LINKS[doc.doc_number];
                      return (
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
                          <td className="py-3 pr-4 whitespace-nowrap">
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
                          <td className="py-3 whitespace-nowrap text-right">
                            {driveUrl ? (
                              <a
                                href={driveUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-[#0056A3] hover:bg-sky-100"
                              >
                                <span>Drive</span>
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            ) : (
                              <span className="text-[11px] text-gray-400">Lưu sổ</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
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

      <AwardsModal
        isOpen={awardsModal.open}
        initialTab={awardsModal.tab}
        onClose={() => setAwardsModal((prev) => ({ ...prev, open: false }))}
      />
    </AppLayout>
  );
}
