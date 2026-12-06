'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Building2,
  Users,
  Award,
  Handshake,
  Search,
  Download,
  Phone,
  Shield,
  Lock,
  Sparkles,
  UserCheck,
  Wallet,
  LayoutGrid,
  List,
  ArrowUpDown,
  ArrowUp,
  RotateCcw,
  QrCode,
  Save,
} from 'lucide-react';
import AppLayout from '@/components/layout/AppLayout';
import UnitDetailDrawer, {
  type UnifiedBranch,
} from '@/components/units/UnitDetailDrawer';
import MembersDuesSection from '@/components/units/MembersDuesSection';
import OrgChartSection from '@/components/units/OrgChartSection';
import AvatarBadge from '@/components/common/AvatarBadge';
import { getPersonAvatar, getUnitAvatar } from '@/lib/avatars';
import { useAuthStore } from '@/store/authStore';
import {
  useUnitsStore,
  type SisterProgressStatus,
} from '@/store/unitsStore';
import { useToastStore } from '@/store/toastStore';
import { db } from '@/lib/database';
import { exportRowsToExcel } from '@/lib/excelExport';
import { canExportOrCopyZalo } from '@/lib/geofence';
import { normalizeVi } from '@/lib/textUtils';

type MainTab =
  | 'branches'
  | 'leadership'
  | 'lien_doi'
  | 'clubs'
  | 'sisters'
  | 'members';

type BlockFilter = 'Tất cả' | 'Khu phố' | 'Trường học' | 'HCSN & LLVT' | 'Ngoài nhà nước';
type StatusFilter = 'all' | 'unpaid' | 'missing_sec' | 'doan_co_so' | 'small_unit';
type SortMode = 'default' | 'members_desc' | 'members_asc' | 'dues_desc';

function UnitsPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isAuthenticated, hasHydrated } = useAuthStore();
  const { showToast } = useToastStore();
  const {
    paidUnitDues,
    toggleUnitDuesPaid,
    unitOverrides,
    updateUnitInfo,
    sisterProgress,
    updateSisterProgress,
  } = useUnitsStore();

  const [activeTab, setActiveTab] = useState<MainTab>('branches');
  const canExportData = canExportOrCopyZalo(user?.role);
  const [initialMembersSubTab, setInitialMembersSubTab] = useState<'members' | 'dues' | 'loans'>('members');
  const [blockFilter, setBlockFilter] = useState<BlockFilter>('Tất cả');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortBy, setSortBy] = useState<SortMode>('default');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [search, setSearch] = useState('');
  const [leadershipSearch, setLeadershipSearch] = useState('');
  const [lienDoiSearch, setLienDoiSearch] = useState('');
  const [sisterDraftNotes, setSisterDraftNotes] = useState<Record<string, string>>({});
  const [selectedUnit, setSelectedUnit] = useState<UnifiedBranch | null>(null);
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 360);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (hasHydrated && !isAuthenticated) {
      router.replace('/login');
    }
  }, [hasHydrated, isAuthenticated, router]);

  const allUnifiedBranches = useMemo<UnifiedBranch[]>(() => {
    return [
      ...db.units.khu_pho_branches.map((u) => ({ kind: 'KP' as const, data: u })),
      ...db.units.school_youth_unions.map((u) => ({ kind: 'SCHOOL' as const, data: u })),
      ...db.units.hcsn_llvt_dn_units.map((u) => ({ kind: 'HCSN' as const, data: u })),
    ];
  }, []);

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    const subtabParam = searchParams.get('subtab');
    const codeParam = searchParams.get('code');
    if (
      tabParam === 'leadership' ||
      tabParam === 'lien_doi' ||
      tabParam === 'clubs' ||
      tabParam === 'sisters' ||
      tabParam === 'members'
    ) {
      setActiveTab(tabParam);
    }
    if (subtabParam === 'dues' || subtabParam === 'loans' || subtabParam === 'members') {
      setInitialMembersSubTab(subtabParam);
    }
    if (codeParam) {
      const match = allUnifiedBranches.find(
        (b) => b.data.code.toUpperCase() === codeParam.toUpperCase()
      );
      if (match) {
        setActiveTab('branches');
        setSelectedUnit(match);
      }
    }
  }, [searchParams, allUnifiedBranches]);

  const blockSummaryCards = useMemo(() => {
    const getCount = (item: UnifiedBranch) =>
      unitOverrides[item.data.code]?.memberCount ?? item.data.member_count;
    const kpItems = allUnifiedBranches.filter((i) => i.kind === 'KP');
    const schItems = allUnifiedBranches.filter((i) => i.kind === 'SCHOOL');
    const isPrivateEnt = (i: UnifiedBranch) =>
      i.kind === 'HCSN' && (i.data.sector === 'Ngoài nhà nước' || i.data.code.startsWith('TTH.DT.'));
    const hcsnItems = allUnifiedBranches.filter(
      (i) => i.kind === 'HCSN' && !isPrivateEnt(i)
    );
    const dnItems = allUnifiedBranches.filter((i) => isPrivateEnt(i));
    return [
      {
        block: 'Khu phố' as const,
        label: `${kpItems.length} Chi đoàn Khu phố`,
        units: kpItems.length,
        members: kpItems.reduce((s, i) => s + getCount(i), 0),
        color: 'from-sky-50 to-blue-100/70 border-sky-200 text-[#0056A3]',
      },
      {
        block: 'Trường học' as const,
        label: `${schItems.length} Chi đoàn Trường học`,
        units: schItems.length,
        members: schItems.reduce((s, i) => s + getCount(i), 0),
        color: 'from-indigo-50 to-violet-100/70 border-indigo-200 text-indigo-700',
      },
      {
        block: 'HCSN & LLVT' as const,
        label: `${hcsnItems.length} HCSN & LLVT`,
        units: hcsnItems.length,
        members: hcsnItems.reduce((s, i) => s + getCount(i), 0),
        color: 'from-emerald-50 to-teal-100/70 border-emerald-200 text-emerald-700',
      },
      {
        block: 'Ngoài nhà nước' as const,
        label: `${dnItems.length} Ngoài nhà nước / DN`,
        units: dnItems.length,
        members: dnItems.reduce((s, i) => s + getCount(i), 0),
        color: 'from-amber-50 to-orange-100/70 border-amber-200 text-amber-700',
      },
    ];
  }, [allUnifiedBranches, unitOverrides]);

  const lienDoiTotals = useMemo(() => {
    return db.units.lien_doi_units.reduce(
      (acc, ld) => ({
        pioneers: acc.pioneers + ld.pioneers_count,
        children: acc.children + ld.children_count,
        chiDoi: acc.chiDoi + ld.chi_doi_count,
        tpt: acc.tpt + (ld.tpt_teachers ?? ld.tpt_fulltime ?? 0),
      }),
      { pioneers: 0, children: 0, chiDoi: 0, tpt: 0 }
    );
  }, []);

  const blockFilteredBranches = useMemo(() => {
    const q = normalizeVi(search);
    return allUnifiedBranches.filter((item) => {
      const isPrivateEnterprise =
        item.kind === 'HCSN' &&
        (item.data.sector === 'Ngoài nhà nước' || item.data.code.startsWith('TTH.DT.'));

      if (blockFilter === 'Khu phố' && item.kind !== 'KP') return false;
      if (blockFilter === 'Trường học' && item.kind !== 'SCHOOL') return false;
      if (blockFilter === 'HCSN & LLVT' && (item.kind !== 'HCSN' || isPrivateEnterprise))
        return false;
      if (blockFilter === 'Ngoài nhà nước' && !isPrivateEnterprise) return false;

      if (!q) return true;
      const ov = unitOverrides[item.data.code];
      const baseSec =
        item.kind === 'KP'
          ? item.data.secretary?.name ?? ''
          : item.kind === 'SCHOOL'
          ? item.data.secretary ?? ''
          : item.data.secretary ?? '';
      const secretary = ov?.secretaryName ?? baseSec;
      return normalizeVi(`${item.data.code} ${item.data.name} ${secretary}`).includes(q);
    });
  }, [allUnifiedBranches, blockFilter, search, unitOverrides]);

  const statusCounts = useMemo(() => {
    let unpaid = 0;
    let missingSec = 0;
    let doanCoSo = 0;
    let smallUnit = 0;
    blockFilteredBranches.forEach((item) => {
      const ov = unitOverrides[item.data.code];
      const baseSec =
        item.kind === 'KP'
          ? item.data.secretary?.name ?? ''
          : item.kind === 'SCHOOL'
          ? (item.data.secretary ?? '').split('(')[0].trim()
          : item.data.secretary ?? '';
      const sec = (ov?.secretaryName ?? baseSec).trim();
      const count = ov?.memberCount ?? item.data.member_count;
      if (!paidUnitDues[item.data.code]) unpaid += 1;
      if (!sec) missingSec += 1;
      if (item.data.code.startsWith('TTH.DT.')) doanCoSo += 1;
      if (count < 9) smallUnit += 1;
    });
    return {
      all: blockFilteredBranches.length,
      unpaid,
      missingSec,
      doanCoSo,
      smallUnit,
    };
  }, [blockFilteredBranches, paidUnitDues, unitOverrides]);

  const filteredBranches = useMemo(() => {
    const filtered = blockFilteredBranches.filter((item) => {
      const ov = unitOverrides[item.data.code];
      const baseSec =
        item.kind === 'KP'
          ? item.data.secretary?.name ?? ''
          : item.kind === 'SCHOOL'
          ? (item.data.secretary ?? '').split('(')[0].trim()
          : item.data.secretary ?? '';
      const sec = (ov?.secretaryName ?? baseSec).trim();
      const count = ov?.memberCount ?? item.data.member_count;

      if (statusFilter === 'unpaid') return !paidUnitDues[item.data.code];
      if (statusFilter === 'missing_sec') return !sec;
      if (statusFilter === 'doan_co_so') return item.data.code.startsWith('TTH.DT.');
      if (statusFilter === 'small_unit') return count < 9;
      return true;
    });

    if (sortBy === 'default') return filtered;

    const getCount = (item: UnifiedBranch) =>
      unitOverrides[item.data.code]?.memberCount ?? item.data.member_count;
    const getDues = (item: UnifiedBranch) =>
      item.kind === 'KP'
        ? item.data.dues_6m_vnd
        : item.kind === 'SCHOOL'
        ? item.data.dues_6m_vnd
        : item.data.dues_6m_vnd ?? 0;

    return [...filtered].sort((a, b) => {
      if (sortBy === 'members_desc') return getCount(b) - getCount(a);
      if (sortBy === 'members_asc') return getCount(a) - getCount(b);
      return getDues(b) - getDues(a);
    });
  }, [blockFilteredBranches, statusFilter, sortBy, paidUnitDues, unitOverrides]);

  const filteredBtv = useMemo(() => {
    const q = normalizeVi(leadershipSearch);
    if (!q) return db.leadership.ban_thuong_vu;
    return db.leadership.ban_thuong_vu.filter((m) =>
      normalizeVi(`${m.full_name} ${m.position} ${m.role_code} ${m.phone ?? ''}`).includes(q)
    );
  }, [leadershipSearch]);

  const filteredBch = useMemo(() => {
    const q = normalizeVi(leadershipSearch);
    if (!q) return db.leadership.notable_bch_members;
    return db.leadership.notable_bch_members.filter((m) =>
      normalizeVi(`${m.full_name} ${m.position} ${m.phone ?? ''}`).includes(q)
    );
  }, [leadershipSearch]);

  const filteredHdd = useMemo(() => {
    const q = normalizeVi(leadershipSearch);
    if (!q) return db.leadership.hoi_dong_doi_thuong_truc;
    return db.leadership.hoi_dong_doi_thuong_truc.filter((m) =>
      normalizeVi(`${m.full_name} ${m.position} ${m.phone ?? ''}`).includes(q)
    );
  }, [leadershipSearch]);

  const filteredLienDoi = useMemo(() => {
    const q = normalizeVi(lienDoiSearch);
    if (!q) return db.units.lien_doi_units;
    return db.units.lien_doi_units.filter((ld) =>
      normalizeVi(`${ld.code} ${ld.name}`).includes(q)
    );
  }, [lienDoiSearch]);

  const handleExportSisters = () => {
    exportRowsToExcel(
      'KetNghia2027',
      'theo-doi-7-don-vi-ket-nghia-khlt.xlsx',
      db.units.sister_units_2027.map((s) => {
        const prog = sisterProgress[s.doc_code] ?? {
          status: 'Đang phối hợp' as SisterProgressStatus,
          note: '',
        };
        return {
          'Mã KHLT': s.doc_code,
          'Đơn vị kết nghĩa': s.name,
          'Trọng tâm phối hợp': s.focus,
          'Trạng thái': prog.status,
          'Ghi chú tiến độ': prog.note,
        };
      })
    );
    showToast('Đã xuất Excel 7 Đơn vị Kết nghĩa (KHLT)');
  };

  const selectedUnitIndex = useMemo(() => {
    if (!selectedUnit) return -1;
    return filteredBranches.findIndex((b) => b.data.code === selectedUnit.data.code);
  }, [filteredBranches, selectedUnit]);

  if (!hasHydrated || !isAuthenticated || !user) {
    return (
      <AppLayout pageTitle="Tổ chức & Đơn vị">
        <div className="mx-auto max-w-7xl space-y-4 animate-pulse">
          <div className="h-12 w-72 rounded-xl bg-gray-200" />
          <div className="h-64 rounded-2xl bg-gray-200" />
        </div>
      </AppLayout>
    );
  }

  if (user.role === 'GUEST') {
    return (
      <AppLayout pageTitle="Tổ chức & Đơn vị">
        <div className="mx-auto max-w-xl rounded-2xl border border-amber-200 bg-white p-8 text-center shadow-xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600">
            <Lock className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-gray-900">
            Phân hệ dành riêng cho Cán bộ & Đơn vị Nội bộ
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-gray-600">
            Tài khoản Khách (`GUEST`) chỉ được phép xem Tổng quan, Lịch công khai, Bản đồ số và Văn bản công khai. Vui lòng đăng nhập bằng mã đơn vị hoặc mã cán bộ để truy cập.
          </p>
          <button
            type="button"
            onClick={() => router.push('/login')}
            className="mt-5 rounded-xl bg-[#0056A3] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0070D2]"
          >
            Đăng nhập tài khoản nội bộ
          </button>
        </div>
      </AppLayout>
    );
  }

  const isExecutive = user.role === 'TT' || user.role === 'BTV';

  const handleExportBranches = () => {
    exportRowsToExcel(
      'CoSoDoan',
      'danh-sach-48-co-so-doan-tan-thoi-hiep.xlsx',
      filteredBranches.map((item) => {
        const ov = unitOverrides[item.data.code];
        const baseSec =
          item.kind === 'KP'
            ? item.data.secretary?.name ?? ''
            : item.kind === 'SCHOOL'
            ? (item.data.secretary ?? '').split('(')[0].trim()
            : item.data.secretary ?? '';
        const basePhone =
          item.kind === 'KP'
            ? item.data.secretary?.phone ?? ''
            : item.kind === 'SCHOOL'
            ? ((item.data.secretary ?? '').match(/\((\d+)\)/)?.[1] ?? '')
            : '';
        const secretary = ov?.secretaryName ?? baseSec;
        const phone = ov?.secretaryPhone ?? basePhone;
        const memberCount = ov?.memberCount ?? item.data.member_count;
        return {
          'Mã đơn vị': item.data.code,
          'Tên đơn vị': item.data.name,
          'Khối':
            item.kind === 'KP'
              ? 'Khu phố'
              : item.kind === 'SCHOOL'
              ? item.data.level
              : item.data.code.startsWith('TTH.DT.')
              ? 'Ngoài nhà nước / DN'
              : 'HCSN / LLVT',
          'Bí thư / Phụ trách': secretary,
          'SĐT': phone,
          'Số Đoàn viên': memberCount,
          'Đoàn phí 6T (VNĐ)':
            item.kind === 'KP'
              ? item.data.dues_6m_vnd
              : item.kind === 'SCHOOL'
              ? item.data.dues_6m_vnd
              : item.data.dues_6m_vnd ?? 0,
        };
      })
    );
    showToast(`Đã xuất Excel ${filteredBranches.length} cơ sở Đoàn`);
  };

  const handleExportLienDoi = () => {
    exportRowsToExcel(
      'LienDoi',
      'danh-sach-7-lien-doi-tan-thoi-hiep.xlsx',
      db.units.lien_doi_units.map((ld) => ({
        'Mã Liên đội': ld.code,
        'Tên trường': ld.name,
        'Số Đội viên': ld.pioneers_count,
        'Tổng Thiếu nhi': ld.children_count,
        'Số Chi đội': ld.chi_doi_count,
        'Giáo viên TPT': ld.tpt_teachers ?? ld.tpt_fulltime ?? 0,
      }))
    );
    showToast('Đã xuất Excel 7 Liên đội');
  };

  const handleExportLeadership = () => {
    exportRowsToExcel(
      'BanChapHanh',
      'nhan-su-btv-bch-tan-thoi-hiep.xlsx',
      [
        ...db.leadership.ban_thuong_vu.map((m) => ({
          'Khối': 'Ban Thường vụ',
          'Họ và tên': m.full_name,
          'Vai trò': m.role_code,
          'Chức vụ': m.position,
          'SĐT': m.phone,
          'Email': m.email,
        })),
        ...db.leadership.notable_bch_members.map((m) => ({
          'Khối': 'Ban Chấp hành',
          'Họ và tên': m.full_name,
          'Vai trò': 'BCH',
          'Chức vụ': m.position,
          'SĐT': m.phone,
          'Email': m.email,
        })),
      ]
    );
    showToast('Đã xuất Excel nhân sự BTV & BCH');
  };

  const tabs: Array<{ id: MainTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'branches', label: 'Cơ sở Đoàn (48)', icon: Building2 },
    { id: 'leadership', label: 'Thường trực · BTV · BCH', icon: UserCheck },
    { id: 'lien_doi', label: '7 Liên đội & Đội', icon: Award },
    { id: 'clubs', label: 'Hội LHTN & 7 CLB', icon: Users },
    { id: 'sisters', label: '7 Kết nghĩa (KHLT)', icon: Handshake },
    { id: 'members', label: 'Đoàn viên & Đoàn phí', icon: Wallet },
  ];

  return (
    <AppLayout pageTitle="Tổ chức & Đơn vị">
      <div className="mx-auto max-w-7xl space-y-5">
        {/* Top Banner */}
        <section className="rounded-2xl bg-gradient-to-r from-[#004A8F] via-[#0056A3] to-[#0284C7] p-5 text-white shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-sky-100">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                <span>Mạng lưới 5 Khối Tổ chức Đoàn – Hội – Đội</span>
              </span>
              <h2 className="mt-2 text-lg sm:text-xl font-bold">
                Quản lý 48 Cơ sở Đoàn, 7 Liên đội, Hội LHTN &amp; 7 Đơn vị Kết nghĩa
              </h2>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <div className="rounded-xl bg-white/15 px-3 py-2">
                <p className="text-[10px] uppercase text-sky-100">Đoàn viên</p>
                <p className="font-bold">3.205 ĐV</p>
              </div>
              <div className="rounded-xl bg-white/15 px-3 py-2">
                <p className="text-[10px] uppercase text-sky-100">Hội viên LHTN</p>
                <p className="font-bold">798 HV</p>
              </div>
              <div className="rounded-xl bg-white/15 px-3 py-2">
                <p className="text-[10px] uppercase text-sky-100">Thiếu nhi</p>
                <p className="font-bold">21.158 em</p>
              </div>
            </div>
          </div>
        </section>

        {/* Sticky Scrollable 6 Tabs (wrap neatly on Desktop) */}
        <div className="sticky top-[68px] z-20 -mx-1 rounded-2xl bg-slate-50/95 px-1 py-1.5 backdrop-blur-sm flex flex-nowrap lg:flex-wrap gap-2 overflow-x-auto no-scrollbar">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
                  active
                    ? 'bg-[#0056A3] text-white shadow-sm'
                    : 'border border-gray-200 bg-white text-gray-700 hover:bg-sky-50'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: 48 CƠ SỞ ĐOÀN */}
        {activeTab === 'branches' && (
          <section className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-6 shadow-xs space-y-4">
            {/* 4 Block Summary Cards (1-click block filter) */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
              {blockSummaryCards.map((card) => {
                const isSelected = blockFilter === card.block;
                return (
                  <button
                    key={card.block}
                    type="button"
                    onClick={() =>
                      setBlockFilter((prev) =>
                        prev === card.block ? 'Tất cả' : card.block
                      )
                    }
                    className={`rounded-xl border bg-gradient-to-br p-3 text-left transition-all ${
                      card.color
                    } ${
                      isSelected
                        ? 'ring-2 ring-[#0056A3] shadow-sm'
                        : 'hover:shadow-xs opacity-95'
                    }`}
                  >
                    <p className="text-[11px] font-bold uppercase tracking-wide">
                      {card.label}
                    </p>
                    <p className="mt-1 text-base sm:text-lg font-extrabold text-gray-900">
                      {card.members.toLocaleString('vi-VN')} ĐV
                    </p>
                    <p className="mt-0.5 text-[10px] text-gray-600">
                      {isSelected ? 'Đang lọc (Bấm để bỏ lọc)' : 'Bấm để lọc khối này'}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div className="flex flex-nowrap sm:flex-wrap gap-1.5 overflow-x-auto no-scrollbar">
                {(
                  [
                    'Tất cả',
                    'Khu phố',
                    'Trường học',
                    'HCSN & LLVT',
                    'Ngoài nhà nước',
                  ] as const
                ).map((blk) => (
                  <button
                    key={blk}
                    type="button"
                    onClick={() => setBlockFilter(blk)}
                    className={`shrink-0 min-h-[36px] rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                      blockFilter === blk
                        ? 'bg-[#0056A3] text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {blk}
                  </button>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row flex-wrap gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Tìm mã, tên, Bí thư (không dấu)..."
                    className="min-h-[40px] w-full sm:w-56 rounded-xl border border-gray-200 bg-gray-50 pl-9 pr-3 text-xs focus:border-[#0056A3] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1 sm:flex-none">
                    <ArrowUpDown className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as SortMode)}
                      aria-label="Sắp xếp cơ sở Đoàn"
                      className="min-h-[40px] w-full rounded-xl border border-gray-200 bg-gray-50 pl-8 pr-3 text-xs font-medium text-gray-700 focus:border-[#0056A3] focus:bg-white focus:outline-none"
                    >
                      <option value="default">Mặc định</option>
                      <option value="members_desc">Quân số: Cao → Thấp</option>
                      <option value="members_asc">Quân số: Thấp → Cao</option>
                      <option value="dues_desc">Đoàn phí: Cao → Thấp</option>
                    </select>
                  </div>
                  <div className="hidden md:inline-flex rounded-xl border border-gray-200 bg-gray-100 p-0.5">
                    <button
                      type="button"
                      onClick={() => setViewMode('table')}
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
                        viewMode === 'table'
                          ? 'bg-white text-[#0056A3] shadow-2xs'
                          : 'text-gray-500 hover:text-gray-800'
                      }`}
                      title="Xem dạng bảng"
                      aria-label="Xem dạng bảng"
                    >
                      <List className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('cards')}
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
                        viewMode === 'cards'
                          ? 'bg-white text-[#0056A3] shadow-2xs'
                          : 'text-gray-500 hover:text-gray-800'
                      }`}
                      title="Xem dạng thẻ lưới"
                      aria-label="Xem dạng thẻ lưới"
                    >
                      <LayoutGrid className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                {canExportData && (
                  <button
                    type="button"
                    onClick={handleExportBranches}
                    className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                  >
                    <Download className="h-4 w-4" />
                    <span>Xuất Excel ({filteredBranches.length})</span>
                  </button>
                )}
              </div>
            </div>

            {/* Quick Status Filter Chips */}
            <div className="flex flex-wrap items-center gap-1.5 border-t border-gray-100 pt-3">
              <span className="text-[11px] font-semibold text-gray-400 mr-1">Lọc nhanh:</span>
              {(
                [
                  { id: 'all', label: `Tất cả (${statusCounts.all})` },
                  { id: 'unpaid', label: `Chưa đối soát ĐP (${statusCounts.unpaid})` },
                  { id: 'missing_sec', label: `Thiếu Bí thư (${statusCounts.missingSec})` },
                  { id: 'doan_co_so', label: `Đoàn cơ sở (${statusCounts.doanCoSo})` },
                  { id: 'small_unit', label: `Dưới 9 ĐV (${statusCounts.smallUnit})` },
                ] as const
              ).map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setStatusFilter(chip.id)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    statusFilter === chip.id
                      ? 'bg-[#0056A3]/10 text-[#0056A3] ring-1 ring-[#0056A3]/40'
                      : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </div>

            {filteredBranches.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-8 text-center text-xs text-gray-500">
                <p className="font-semibold text-gray-700">
                  Không tìm thấy Chi đoàn / Đoàn cơ sở nào phù hợp với bộ lọc hiện tại.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setBlockFilter('Tất cả');
                    setStatusFilter('all');
                    setSortBy('default');
                    setSearch('');
                  }}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#0056A3] px-4 py-2 font-semibold text-white hover:bg-[#0070D2]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Đặt lại tất cả bộ lọc</span>
                </button>
              </div>
            ) : (
              <>

            {/* Mobile Card List */}
            <div className="space-y-2.5 md:hidden">
              {filteredBranches.map((item) => {
                const ov = unitOverrides[item.data.code];
                const baseSec =
                  item.kind === 'KP'
                    ? item.data.secretary?.name || 'Đang cập nhật'
                    : item.kind === 'SCHOOL'
                    ? (item.data.secretary ?? '').split('(')[0].trim() || 'Đang cập nhật'
                    : item.data.secretary ?? 'Đang cập nhật';
                const sec = ov?.secretaryName || baseSec;
                const count = ov?.memberCount ?? item.data.member_count;
                return (
                  <button
                    key={item.data.code}
                    type="button"
                    onClick={() => setSelectedUnit(item)}
                    className="w-full rounded-xl border border-gray-200 bg-gray-50/70 p-3.5 text-left transition-colors hover:border-[#0056A3]/40 hover:bg-sky-50/40"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#0056A3]">
                        {item.data.code}
                      </span>
                      <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-[#0056A3]">
                        {count} ĐV
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-bold text-gray-900">{item.data.name}</p>
                    <div className="mt-1.5 flex items-center gap-2 text-xs text-gray-600">
                      <AvatarBadge
                        name={sec}
                        src={getUnitAvatar(item.data.code, ov?.avatarDataUrl)}
                        size="xs"
                      />
                      <span>Bí thư: {sec}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Desktop Card Grid View */}
            {viewMode === 'cards' && (
              <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredBranches.map((item) => {
                  const ov = unitOverrides[item.data.code];
                  const baseSec =
                    item.kind === 'KP'
                      ? item.data.secretary?.name || ''
                      : item.kind === 'SCHOOL'
                      ? (item.data.secretary ?? '').split('(')[0].trim()
                      : item.data.secretary ?? '';
                  const basePhone =
                    item.kind === 'KP'
                      ? item.data.secretary?.phone ?? ''
                      : item.kind === 'SCHOOL'
                      ? ((item.data.secretary ?? '').match(/\((\d+)\)/)?.[1] ?? '')
                      : '';
                  const sec = ov?.secretaryName || baseSec;
                  const phone = ov?.secretaryPhone ?? basePhone;
                  const count = ov?.memberCount ?? item.data.member_count;
                  const paid = Boolean(paidUnitDues[item.data.code]);
                  return (
                    <div
                      key={item.data.code}
                      onClick={() => setSelectedUnit(item)}
                      className="cursor-pointer rounded-2xl border border-gray-200/90 bg-gray-50/40 p-4 transition-all hover:-translate-y-0.5 hover:border-[#0056A3]/50 hover:bg-white hover:shadow-md flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-md bg-sky-100 px-2 py-0.5 text-[11px] font-bold text-[#0056A3]">
                            {item.data.code}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              paid
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {paid ? 'Đã đóng ĐP' : 'Chưa đối soát'}
                          </span>
                        </div>
                        <h4 className="mt-2 text-sm font-bold text-gray-900 line-clamp-1">
                          {item.data.name}
                        </h4>
                        <div className="mt-2 flex items-center gap-2 text-xs text-gray-600">
                          <AvatarBadge
                            name={sec || item.data.name}
                            src={getUnitAvatar(item.data.code, ov?.avatarDataUrl)}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <span className="text-[10px] text-gray-400 block">Bí thư Chi đoàn</span>
                            {sec ? (
                              <span className="font-semibold text-gray-800 truncate block">
                                {sec}
                              </span>
                            ) : (
                              <span className="font-semibold text-rose-600">Chưa cập nhật</span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center justify-between border-t border-gray-100 pt-2.5 text-xs">
                        <span className="font-bold text-gray-900">{count} ĐV</span>
                        <div className="flex items-center gap-1.5">
                          {phone && (
                            <a
                              href={`tel:${phone}`}
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2 py-1 text-[11px] font-semibold text-[#0056A3] hover:bg-sky-100"
                            >
                              <Phone className="h-3 w-3" />
                              <span>{phone}</span>
                            </a>
                          )}
                          <span className="text-[11px] font-semibold text-[#0056A3]">
                            Chi tiết →
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Desktop Data Table */}
            {viewMode === 'table' && (
            <div className="hidden md:block overflow-x-auto rounded-xl border border-gray-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-500 border-b border-gray-200">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Mã đơn vị</th>
                    <th className="py-3 px-4 font-semibold">Tên Chi đoàn / Đoàn cơ sở</th>
                    <th className="py-3 px-4 font-semibold">Bí thư / Phụ trách</th>
                    <th className="py-3 px-4 font-semibold text-right">Quân số</th>
                    <th className="py-3 px-4 font-semibold">Cơ cấu Điều lệ</th>
                    <th className="py-3 px-4 font-semibold text-right">Đoàn phí 6T</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {filteredBranches.map((item) => {
                    const ov = unitOverrides[item.data.code];
                    const baseSec =
                      item.kind === 'KP'
                        ? item.data.secretary?.name || '—'
                        : item.kind === 'SCHOOL'
                        ? (item.data.secretary ?? '').split('(')[0].trim() || '—'
                        : item.data.secretary ?? '—';
                    const sec = ov?.secretaryName || baseSec;
                    const count = ov?.memberCount ?? item.data.member_count;
                    const dues =
                      item.kind === 'KP'
                        ? item.data.dues_6m_vnd
                        : item.kind === 'SCHOOL'
                        ? item.data.dues_6m_vnd
                        : item.data.dues_6m_vnd ?? 0;
                    const isDoanCoSo = item.data.code.startsWith('TTH.DT.');
                    return (
                      <tr
                        key={item.data.code}
                        onClick={() => setSelectedUnit(item)}
                        className="cursor-pointer hover:bg-sky-50/50 transition-colors"
                      >
                        <td className="py-3 px-4 font-bold text-[#0056A3] whitespace-nowrap">
                          {item.data.code}
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-semibold text-gray-900">{item.data.name}</p>
                          <span className="text-[10px] text-gray-500">
                            {isDoanCoSo ? 'Đoàn cơ sở (Có con dấu)' : 'Chi đoàn trực thuộc'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-gray-700">
                          <div className="flex items-center gap-2">
                            <AvatarBadge
                              name={sec}
                              src={getUnitAvatar(item.data.code, ov?.avatarDataUrl)}
                              size="xs"
                            />
                            <span>{sec}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-gray-900">
                          {count}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              count >= 9
                                ? 'bg-indigo-50 text-indigo-700'
                                : 'bg-sky-50 text-[#0056A3]'
                            }`}
                          >
                            {count >= 9 ? 'BCH 3–5 đ/c' : 'Bí thư (<9 ĐV)'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-gray-800 whitespace-nowrap">
                          {dues > 0 ? `${dues.toLocaleString('vi-VN')} đ` : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            )}
              </>
            )}
          </section>
        )}

        {/* TAB 2: THƯỜNG TRỰC · BTV · BCH */}
        {activeTab === 'leadership' && (
          <section className="space-y-5">
            <OrgChartSection
              onSelectBlock={(blk) => {
                setActiveTab('branches');
                setBlockFilter(blk);
              }}
              onGoToLienDoi={() => setActiveTab('lien_doi')}
              onOpenUnit={(code) => {
                const match = allUnifiedBranches.find((b) => b.data.code === code);
                if (match) {
                  setActiveTab('branches');
                  setSelectedUnit(match);
                }
              }}
            />

            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 text-xs text-gray-600">
                <Shield className="h-4 w-4 text-[#0056A3]" />
                <span>
                  {isExecutive
                    ? 'Đang hiển thị đầy đủ thông tin nhân sự cấp Thường trực / BTV.'
                    : 'Một số thông tin cá nhân chi tiết (ngày sinh, quê quán) được ẩn theo phân quyền.'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={leadershipSearch}
                    onChange={(e) => setLeadershipSearch(e.target.value)}
                    placeholder="Tìm họ tên, chức vụ (không dấu)..."
                    className="min-h-[38px] w-60 rounded-xl border border-gray-200 bg-white pl-9 pr-3 text-xs focus:border-[#0056A3] focus:outline-none"
                  />
                </div>
                {canExportData && (
                  <button
                    type="button"
                    onClick={handleExportLeadership}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                  >
                    <Download className="h-4 w-4" />
                    <span>Xuất Excel BTV &amp; BCH</span>
                  </button>
                )}
              </div>
            </div>

            {filteredBtv.length === 0 && filteredBch.length === 0 && filteredHdd.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center text-xs text-gray-500">
                <p>Không tìm thấy nhân sự nào khớp với từ khóa &ldquo;{leadershipSearch}&rdquo;.</p>
                <button
                  type="button"
                  onClick={() => setLeadershipSearch('')}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#0056A3] px-4 py-2 font-semibold text-white hover:bg-[#0070D2]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Xóa tìm kiếm</span>
                </button>
              </div>
            ) : (
              <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredBtv.map((m) => (
                <div
                  key={m.id}
                  className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-[#0056A3] px-2.5 py-0.5 text-[10px] font-bold text-white">
                      {m.role_code} • {m.id.toUpperCase()}
                    </span>
                    {typeof m.kpi_2026 === 'number' && (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                        KPI: {m.kpi_2026}%
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <AvatarBadge
                      name={m.full_name}
                      src={getPersonAvatar(m.id)}
                      size="md"
                    />
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-gray-900">{m.full_name}</h4>
                      <p className="text-xs text-gray-600 leading-relaxed line-clamp-2">
                        {m.position}
                      </p>
                    </div>
                  </div>
                  {isExecutive && m.dob && (
                    <p className="text-[11px] text-gray-500">
                      NS: {m.dob} {m.hometown ? `• ${m.hometown}` : ''}
                    </p>
                  )}
                  {m.phone && (
                    <a
                      href={`tel:${m.phone}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-sky-50 px-3 py-1.5 text-xs font-semibold text-[#0056A3] hover:bg-sky-100"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      <span>{m.phone}</span>
                    </a>
                  )}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs space-y-3">
                <h4 className="text-sm font-bold text-gray-900">
                  Ủy viên Ban Chấp hành tiêu biểu ({filteredBch.length})
                </h4>
                {filteredBch.map((m, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-gray-100 bg-gray-50 p-3 text-xs flex items-start gap-2.5"
                  >
                    <AvatarBadge
                      name={m.full_name}
                      src={getPersonAvatar(m.full_name)}
                      size="md"
                    />
                    <div className="min-w-0 space-y-1">
                      <p className="font-bold text-gray-900">{m.full_name}</p>
                      <p className="text-gray-600">{m.position}</p>
                      {m.phone && (
                        <a
                          href={`tel:${m.phone}`}
                          className="inline-flex items-center gap-1 font-semibold text-[#0056A3]"
                        >
                          <Phone className="h-3 w-3" />
                          <span>{m.phone}</span>
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs space-y-3">
                <h4 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                  <img
                    src="/images/logo-doi.webp"
                    alt="Huy hiệu Đội"
                    className="h-5 w-5 rounded-full object-contain"
                  />
                  <span>Thường trực Hội đồng Đội phường ({filteredHdd.length})</span>
                </h4>
                {filteredHdd.map((m, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-amber-100 bg-amber-50/50 p-3 text-xs flex items-start gap-2.5"
                  >
                    <AvatarBadge
                      name={m.full_name}
                      src={getPersonAvatar(m.full_name)}
                      size="md"
                      bgClass="bg-amber-100 text-amber-800"
                    />
                    <div className="min-w-0 space-y-1">
                      <p className="font-bold text-gray-900">{m.full_name}</p>
                      <p className="text-gray-600">{m.position}</p>
                      {m.phone && (
                        <a
                          href={`tel:${m.phone}`}
                          className="inline-flex items-center gap-1 font-semibold text-[#0056A3]"
                        >
                          <Phone className="h-3 w-3" />
                          <span>{m.phone}</span>
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
              </>
            )}
          </section>
        )}

        {/* TAB 3: 7 LIÊN ĐỘI & CÔNG TÁC ĐỘI */}
        {activeTab === 'lien_doi' && (
          <section className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5">
                <img
                  src="/images/logo-doi.webp"
                  alt="Huy hiệu Đội"
                  className="h-8 w-8 rounded-full border border-amber-200 bg-white p-0.5 object-contain"
                />
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-gray-900">
                    7 Liên đội trực thuộc &amp; Chuyên đề Đội (09-HD/ĐTN-HĐĐ)
                  </h3>
                  <p className="text-xs text-gray-500">
                    Tổng 21.158 đội viên, thiếu nhi • Phong trào Kế hoạch nhỏ &amp; Công trình Măng non 2026–2030
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={lienDoiSearch}
                    onChange={(e) => setLienDoiSearch(e.target.value)}
                    placeholder="Tìm tên trường, mã Liên đội..."
                    className="min-h-[38px] w-56 rounded-xl border border-gray-200 bg-gray-50 pl-9 pr-3 text-xs focus:border-[#0056A3] focus:bg-white focus:outline-none"
                  />
                </div>
                {canExportData && (
                  <button
                    type="button"
                    onClick={handleExportLienDoi}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                  >
                    <Download className="h-4 w-4" />
                    <span>Xuất Excel 7 Liên đội</span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl border border-amber-100 bg-amber-50/70 p-3 text-xs">
                <p className="text-gray-500">Tổng Đội viên</p>
                <p className="mt-1 text-lg font-extrabold text-gray-900">
                  {lienDoiTotals.pioneers.toLocaleString('vi-VN')} em
                </p>
              </div>
              <div className="rounded-xl border border-amber-100 bg-amber-50/70 p-3 text-xs">
                <p className="text-gray-500">Tổng Thiếu nhi / Nhi đồng</p>
                <p className="mt-1 text-lg font-extrabold text-gray-900">
                  {lienDoiTotals.children.toLocaleString('vi-VN')} em
                </p>
              </div>
              <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-3 text-xs">
                <p className="text-gray-500">Tổng Chi đội</p>
                <p className="mt-1 text-lg font-extrabold text-emerald-700">
                  {lienDoiTotals.chiDoi} Chi đội
                </p>
              </div>
              <div className="rounded-xl border border-sky-100 bg-sky-50/70 p-3 text-xs">
                <p className="text-gray-500">Giáo viên TPT Đội</p>
                <p className="mt-1 text-lg font-extrabold text-[#0056A3]">
                  {lienDoiTotals.tpt} thầy cô
                </p>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-gray-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-500 border-b border-gray-200">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Mã Liên đội</th>
                    <th className="py-3 px-4 font-semibold">Tên Trường</th>
                    <th className="py-3 px-4 font-semibold text-right">Đội viên</th>
                    <th className="py-3 px-4 font-semibold text-right">Tổng Thiếu nhi</th>
                    <th className="py-3 px-4 font-semibold text-right">Chi đội</th>
                    <th className="py-3 px-4 font-semibold text-right">GV TPT</th>
                    <th className="py-3 px-4 font-semibold text-right">Thẻ QR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {filteredLienDoi.map((ld) => (
                    <tr key={ld.code} className="hover:bg-amber-50/30">
                      <td className="py-3 px-4 font-bold text-[#0056A3] whitespace-nowrap">
                        {ld.code}
                      </td>
                      <td className="py-3 px-4 font-semibold text-gray-900">{ld.name}</td>
                      <td className="py-3 px-4 text-right font-semibold">
                        {ld.pioneers_count.toLocaleString('vi-VN')}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold">
                        {ld.children_count.toLocaleString('vi-VN')}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-emerald-700">
                        {ld.chi_doi_count}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {ld.tpt_teachers ?? ld.tpt_fulltime ?? 0}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <a
                          href={`/unit-card?code=${encodeURIComponent(ld.code)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-[#0056A3] hover:bg-sky-100"
                        >
                          <QrCode className="h-3 w-3" />
                          <span>Thẻ QR</span>
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {filteredLienDoi.length === 0 && (
              <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-6 text-center text-xs text-gray-500">
                <p>Không tìm thấy Liên đội nào khớp với từ khóa &ldquo;{lienDoiSearch}&rdquo;.</p>
                <button
                  type="button"
                  onClick={() => setLienDoiSearch('')}
                  className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-[#0056A3] px-3 py-1.5 font-semibold text-white hover:bg-[#0070D2]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Xóa tìm kiếm</span>
                </button>
              </div>
            )}
          </section>
        )}

        {/* TAB 4: HỘI LHTN & 7 CLB */}
        {activeTab === 'clubs' && (
          <section className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-3">
              <img
                src="/images/logo-hoi-lhtn.webp"
                alt="Logo Hội LHTN"
                className="h-9 w-9 rounded-full border border-sky-200 bg-white p-0.5 object-contain"
              />
              <div>
                <h3 className="text-sm sm:text-base font-bold text-gray-900">
                  Hội LHTN Việt Nam phường &amp; 7 Câu lạc bộ / Đội hình chuyên đề
                </h3>
                <p className="text-xs text-gray-500">
                  798 Hội viên LHTN • Chủ tịch Hội: đ/c Huỳnh Công Luận
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {db.units.clubs_and_teams.map((club, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-sky-100 bg-gradient-to-br from-white to-sky-50/50 p-4 text-xs space-y-1.5"
                >
                  <span className="inline-block rounded-full bg-sky-100 px-2.5 py-0.5 text-[10px] font-bold text-[#0056A3]">
                    {club.type}
                  </span>
                  <h4 className="text-sm font-bold text-gray-900">{club.name}</h4>
                  {club.name.includes('Sức sống mới') && (
                    <p className="text-[11px] text-emerald-700 font-medium">
                      Gắn Chỉ tiêu #8: Cảm hóa, giáo dục 04/04 thanh niên hoàn lương
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* TAB 5: 7 ĐƠN VỊ KẾT NGHĨA (KHLT) */}
        {activeTab === 'sisters' && (
          <section className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-gray-900">
                  7 Đơn vị Kết nghĩa &amp; Chương trình Phối hợp Liên tịch 2027
                </h3>
                <p className="text-xs text-gray-500">
                  Theo dõi &amp; cập nhật ghi chú ký kết liên tịch tại Hội nghị Tổng kết 30/12/2026
                </p>
              </div>
              {canExportData && (
                <button
                  type="button"
                  onClick={handleExportSisters}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                >
                  <Download className="h-4 w-4" />
                  <span>Xuất Excel KHLT</span>
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {db.units.sister_units_2027.map((s, idx) => {
                const prog = sisterProgress[s.doc_code] ?? {
                  status: 'Đang phối hợp' as SisterProgressStatus,
                  note: '',
                };
                const draftNote =
                  sisterDraftNotes[s.doc_code] !== undefined
                    ? sisterDraftNotes[s.doc_code]
                    : prog.note;
                const isDirty = draftNote !== prog.note;
                return (
                  <div
                    key={idx}
                    className="rounded-xl border border-gray-200 bg-gray-50/60 p-4 text-xs space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full bg-[#0056A3] px-2.5 py-0.5 text-[10px] font-bold text-white">
                        {s.doc_code}
                      </span>
                      {isExecutive ? (
                        <select
                          value={prog.status}
                          onChange={(e) => {
                            const nextStatus = e.target.value as SisterProgressStatus;
                            updateSisterProgress(s.doc_code, {
                              ...prog,
                              status: nextStatus,
                            });
                            showToast(`Đã cập nhật tiến độ ${s.doc_code}: ${nextStatus}`);
                          }}
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${
                            prog.status === 'Hoàn thành'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : prog.status === 'Đang phối hợp'
                              ? 'bg-sky-50 text-[#0056A3] border-sky-200'
                              : 'bg-gray-100 text-gray-600 border-gray-200'
                          }`}
                        >
                          <option value="Chưa triển khai">Chưa triển khai</option>
                          <option value="Đang phối hợp">Đang phối hợp</option>
                          <option value="Hoàn thành">Hoàn thành</option>
                        </select>
                      ) : (
                        <span className="text-[10px] font-semibold text-emerald-700">
                          {prog.status}
                        </span>
                      )}
                    </div>
                    <h4 className="text-sm font-bold text-gray-900">{s.name}</h4>
                    <p className="text-gray-600 leading-relaxed">{s.focus}</p>
                    {isExecutive ? (
                      <div className="flex items-center gap-1.5 pt-1">
                        <input
                          type="text"
                          value={draftNote}
                          onChange={(e) =>
                            setSisterDraftNotes((prev) => ({
                              ...prev,
                              [s.doc_code]: e.target.value,
                            }))
                          }
                          placeholder="Nhập ghi chú tiến độ phối hợp..."
                          className="flex-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-[11px] text-gray-800 focus:border-[#0056A3] focus:outline-none"
                        />
                        {isDirty && (
                          <button
                            type="button"
                            onClick={() => {
                              updateSisterProgress(s.doc_code, {
                                ...prog,
                                note: draftNote.trim(),
                              });
                              setSisterDraftNotes((prev) => {
                                const next = { ...prev };
                                delete next[s.doc_code];
                                return next;
                              });
                              showToast(`Đã lưu ghi chú ${s.doc_code}`);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#0056A3] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#0070D2]"
                          >
                            <Save className="h-3 w-3" />
                            <span>Lưu</span>
                          </button>
                        )}
                      </div>
                    ) : (
                      prog.note && (
                        <p className="rounded-lg bg-white px-2.5 py-1.5 text-[11px] text-[#0056A3] border border-gray-100">
                          Tiến độ: {prog.note}
                        </p>
                      )
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* TAB 6: ĐOÀN VIÊN, ĐOÀN PHÍ & NHCSXH */}
        {activeTab === 'members' && (
          <section className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-6 shadow-xs">
            <MembersDuesSection
              role={user.role}
              userCode={user.code}
              initialSubTab={initialMembersSubTab}
            />
          </section>
        )}
      </div>

      {showScrollTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-30 flex h-11 w-11 items-center justify-center rounded-full bg-[#0056A3] text-white shadow-lg transition-transform hover:scale-105 hover:bg-[#0070D2]"
          aria-label="Lên đầu trang"
          title="Lên đầu trang"
        >
          <ArrowUp className="h-5 w-5" />
        </button>
      )}

      <UnitDetailDrawer
        unit={selectedUnit}
        onClose={() => setSelectedUnit(null)}
        viewerRole={user.role}
        viewerCode={user.code}
        isDuesPaid={selectedUnit ? Boolean(paidUnitDues[selectedUnit.data.code]) : false}
        onToggleDuesPaid={toggleUnitDuesPaid}
        override={selectedUnit ? unitOverrides[selectedUnit.data.code] : undefined}
        onSaveOverride={updateUnitInfo}
        onPrev={
          selectedUnitIndex > 0
            ? () => setSelectedUnit(filteredBranches[selectedUnitIndex - 1])
            : undefined
        }
        onNext={
          selectedUnitIndex >= 0 && selectedUnitIndex < filteredBranches.length - 1
            ? () => setSelectedUnit(filteredBranches[selectedUnitIndex + 1])
            : undefined
        }
        positionLabel={
          selectedUnitIndex >= 0
            ? `${selectedUnitIndex + 1}/${filteredBranches.length}`
            : undefined
        }
      />
    </AppLayout>
  );
}

export default function UnitsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 p-6 animate-pulse">
          <div className="mx-auto max-w-7xl h-64 rounded-2xl bg-gray-200" />
        </div>
      }
    >
      <UnitsPageInner />
    </Suspense>
  );
}
