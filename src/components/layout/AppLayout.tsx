'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Calendar,
  MapPin,
  FileText,
  Users,
  ClipboardCheck,
  ShieldCheck,
  CheckSquare,
  Settings,
  Menu,
  X,
  Bell,
  LogOut,
  ChevronRight,
  Sparkles,
  BarChart3,
  Clock,
  Maximize2,
  Minimize2,
  Phone,
  Mail,
  RefreshCw,
  Search,
  Wallet,
  CheckCircle2,
  AlertTriangle,
  Info,
  GitFork,
  Trophy,
  Gavel,
  MessageCircleHeart,
  KeyRound,
  QrCode,
  Award,
} from 'lucide-react';
import CommandPalette from '@/components/layout/CommandPalette';
import OnboardingGateModal from '@/components/tasks/OnboardingGateModal';
import { useAuthStore } from '@/store/authStore';
import { useUnitsStore } from '@/store/unitsStore';
import { useM3Store } from '@/store/m3Store';
import { useM4Store } from '@/store/m4Store';
import { useM5Store } from '@/store/m5Store';
import { useToastStore } from '@/store/toastStore';
import { db } from '@/lib/database';
import type { RoleCode } from '@/types/database';

interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: RoleCode[];
  phase?: 'ready' | 'phase2';
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'dashboard',
    label: 'Tổng quan',
    href: '/dashboard',
    icon: LayoutDashboard,
    roles: ['GUEST', 'CD', 'LD', 'UBKT', 'BCH', 'BTV', 'TT'],
    phase: 'ready',
  },
  {
    id: 'events',
    label: 'Lịch công khai & Sự kiện',
    href: '/dashboard#events',
    icon: Calendar,
    roles: ['GUEST', 'CD', 'LD', 'UBKT', 'BCH', 'BTV', 'TT'],
    phase: 'ready',
  },
  {
    id: 'map',
    label: 'Bản đồ số địa bàn',
    href: '/map',
    icon: MapPin,
    roles: ['GUEST', 'CD', 'LD', 'UBKT', 'BCH', 'BTV', 'TT'],
    phase: 'ready',
  },
  {
    id: 'documents',
    label: 'Văn bản & NĐ 30/2020',
    href: '/documents',
    icon: FileText,
    roles: ['GUEST', 'CD', 'LD', 'UBKT', 'BCH', 'BTV', 'TT'],
    phase: 'ready',
  },
  {
    id: 'units',
    label: 'Tổ chức & Đơn vị',
    href: '/units',
    icon: Users,
    roles: ['CD', 'LD', 'UBKT', 'BCH', 'BTV', 'TT'],
    phase: 'ready',
  },
  {
    id: 'orgchart',
    label: 'Sơ đồ Bộ máy & Avatar',
    href: '/units?tab=leadership',
    icon: GitFork,
    roles: ['CD', 'LD', 'UBKT', 'BCH', 'BTV', 'TT'],
    phase: 'ready',
  },
  {
    id: 'tasks',
    label: 'Hoạt động, Thi đua & Thiện nguyện',
    href: '/tasks',
    icon: Trophy,
    roles: ['GUEST', 'CD', 'LD', 'UBKT', 'BCH', 'BTV', 'TT'],
    phase: 'ready',
  },
  {
    id: 'feed',
    label: 'Mạng xã hội Chi đoàn',
    href: '/feed',
    icon: MessageCircleHeart,
    roles: ['GUEST', 'CD', 'LD', 'UBKT', 'BCH', 'BTV', 'TT'],
    phase: 'ready',
  },
  {
    id: 'events',
    label: 'Sự kiện, QR & Đăng ký',
    href: '/events',
    icon: QrCode,
    roles: ['GUEST', 'CD', 'LD', 'UBKT', 'BCH', 'BTV', 'TT'],
    phase: 'ready',
  },
  {
    id: 'emulation',
    label: 'Thi đua & Chuyên đề Đội',
    href: '/emulation',
    icon: ClipboardCheck,
    roles: ['CD', 'LD', 'UBKT', 'BCH', 'BTV', 'TT'],
    phase: 'ready',
  },
  {
    id: 'awards',
    label: 'Khen thưởng & Tuyên dương',
    href: '/awards',
    icon: Award,
    roles: ['CD', 'LD', 'UBKT', 'BCH', 'BTV', 'TT'],
    phase: 'ready',
  },
  {
    id: 'governance',
    label: 'Biểu quyết & Điều lệ XIII',
    href: '/governance',
    icon: Gavel,
    roles: ['CD', 'LD', 'UBKT', 'BCH', 'BTV', 'TT'],
    phase: 'ready',
  },
  {
    id: 'approvals',
    label: 'Phê duyệt minh chứng',
    href: '/tasks?tab=tasks',
    icon: CheckSquare,
    roles: ['BTV', 'TT'],
    phase: 'ready',
  },
  {
    id: 'inspection',
    label: 'Kiểm tra & Giám sát UBKT',
    href: '/governance?tab=ubkt',
    icon: ShieldCheck,
    roles: ['UBKT', 'BTV', 'TT'],
    phase: 'ready',
  },
  {
    id: 'admin',
    label: 'Quản trị Tài khoản & Mật khẩu',
    href: '/admin',
    icon: Settings,
    roles: ['BTV', 'TT'],
    phase: 'ready',
  },
];

const MOBILE_QUICK_TABS = [
  { id: 'top', label: 'Tổng quan', href: '/dashboard#top', icon: LayoutDashboard },
  { id: 'kpi', label: 'Chỉ tiêu', href: '/dashboard#kpi', icon: BarChart3 },
  { id: 'events', label: 'Sự kiện', href: '/dashboard#events', icon: Calendar },
  { id: 'map', label: 'Bản đồ', href: '/map', icon: MapPin },
  { id: 'documents', label: 'Văn bản', href: '/documents', icon: FileText },
];

const ROLE_BADGE_STYLES: Record<RoleCode, string> = {
  TT: 'bg-amber-400/20 text-amber-200 border-amber-300/30',
  BTV: 'bg-sky-400/20 text-sky-100 border-sky-300/30',
  BCH: 'bg-emerald-400/20 text-emerald-100 border-emerald-300/30',
  UBKT: 'bg-purple-400/20 text-purple-100 border-purple-300/30',
  CD: 'bg-white/15 text-white border-white/25',
  LD: 'bg-rose-400/20 text-rose-100 border-rose-300/30',
  GUEST: 'bg-slate-400/20 text-slate-100 border-slate-300/30',
};

interface AppLayoutProps {
  children: React.ReactNode;
  pageTitle?: string;
}

export default function AppLayout({ children, pageTitle = 'Bảng điều khiển' }: AppLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, login, loginAsGuest, logout, clearMustChangePassword } = useAuthStore();
  const { paidUnitDues, dbSource, dbRegion, dbSyncing, hydrateFromNhost } = useUnitsStore();
  const hydrateM3 = useM3Store((s) => s.hydrateFromNhost);
  const hydrateM4 = useM4Store((s) => s.hydrateFromNhost);
  const hydrateM5 = useM5Store((s) => s.hydrateFromNhost);
  const onboardingMap = useM4Store((s) => s.onboardingMap);
  const m4Hydrated = useM4Store((s) => s.m4Hydrated);
  const pendingSubmissionsCount = useM4Store(
    (s) => s.submissions.filter((sub) => sub.status === 'Chờ duyệt').length
  );
  const { toasts, dismissToast } = useToastStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [onboardingManualOpen, setOnboardingManualOpen] = useState(false);
  const [onboardingWarningDismissed, setOnboardingWarningDismissed] = useState(false);
  const [changePassOpen, setChangePassOpen] = useState(false);
  const [cpCurrentPass, setCpCurrentPass] = useState('');
  const [cpNewPass, setCpNewPass] = useState('');
  const [cpConfirmPass, setCpConfirmPass] = useState('');
  const [cpSubmitting, setCpSubmitting] = useState(false);
  const { showToast } = useToastStore();
  const [phase2Toast, setPhase2Toast] = useState<string | null>(null);
  const [nowText, setNowText] = useState<string>('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [activeMobileTab, setActiveMobileTab] = useState('top');

  const currentRole: RoleCode = user?.role ?? 'GUEST';

  const unpaidDuesCount = useMemo(() => {
    const allCodes = [
      ...db.units.khu_pho_branches.map((u) => u.code),
      ...db.units.school_youth_unions.map((u) => u.code),
      ...db.units.hcsn_llvt_dn_units.map((u) => u.code),
    ];
    return allCodes.filter((c) => !paidUnitDues[c]).length;
  }, [paidUnitDues]);

  useEffect(() => {
    void hydrateFromNhost();
    void hydrateM3();
    void hydrateM4();
    void hydrateM5();
  }, [hydrateFromNhost, hydrateM3, hydrateM4, hydrateM5]);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const time = now.toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
      });
      const date = now.toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
      setNowText(`${time} • ${date}`);
    };
    updateClock();
    const timer = setInterval(updateClock, 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setNotifOpen(false);
        setProfileOpen(false);
        setSidebarOpen(false);
        setCmdOpen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore browser fullscreen permission restrictions
    }
  };

  const visibleNavItems = useMemo(
    () => NAV_ITEMS.filter((item) => item.roles.includes(currentRole)),
    [currentRole]
  );

  const initials = useMemo(() => {
    const name = user?.name ?? 'K';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }, [user?.name]);

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  const handleNavClick = (item: NavItem, e: React.MouseEvent) => {
    setSidebarOpen(false);
    if (item.phase === 'phase2') {
      e.preventDefault();
      setPhase2Toast(`Phân hệ "${item.label}" sẽ mở ở Milestone 2–5.`);
      setTimeout(() => setPhase2Toast(null), 3500);
    }
  };

  const SidebarContent = (
    <div className="flex h-full flex-col bg-[#0056A3] text-white">
      {/* Brand */}
      <div className="flex items-center justify-between border-b border-white/15 px-5 py-4">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src="/images/logo-tth.webp"
            alt="Logo Phường Tân Thới Hiệp"
            className="h-10 w-10 shrink-0 rounded-full bg-white p-0.5 object-contain shadow-sm"
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-wide uppercase">
              Tuổi trẻ Tân Thới Hiệp
            </p>
            <p className="truncate text-[11px] text-sky-200/90">
              Điều hành Hoạt động Số
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="flex h-10 w-10 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 lg:hidden"
          aria-label="Đóng menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Role indicator */}
      <div className="mx-4 mt-4 rounded-xl bg-white/10 p-3 ring-1 ring-white/15">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] uppercase tracking-wider text-sky-200">
            Vai trò hiện tại
          </span>
          <span
            className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${ROLE_BADGE_STYLES[currentRole]}`}
          >
            {currentRole}
          </span>
        </div>
        <p className="mt-1 truncate text-xs font-semibold text-white">
          {user?.roleName ?? 'Khách xem công khai'}
        </p>
        {user?.unitName && (
          <p className="mt-0.5 truncate text-[11px] text-sky-100/80">{user.unitName}</p>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {visibleNavItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            (item.href === '/dashboard' && pathname === '/dashboard') ||
            (item.id === 'units' && pathname.startsWith('/units')) ||
            (item.id === 'documents' && pathname.startsWith('/documents')) ||
            (item.id === 'map' && pathname.startsWith('/map')) ||
            (item.id === 'tasks' && pathname.startsWith('/tasks')) ||
            (item.id === 'feed' && pathname.startsWith('/feed')) ||
            (item.id === 'events' && pathname.startsWith('/events')) ||
            (item.id === 'emulation' && pathname.startsWith('/emulation')) ||
            (item.id === 'awards' && pathname.startsWith('/awards')) ||
            (item.id === 'governance' && pathname.startsWith('/governance')) ||
            (item.id === 'admin' && pathname.startsWith('/admin'));
          return (
            <Link
              key={item.id}
              href={item.href}
              onClick={(e) => handleNavClick(item, e)}
              className={`group flex min-h-[44px] items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-150 ${
                isActive
                  ? 'bg-white text-[#0056A3] shadow-sm'
                  : 'text-white/90 hover:bg-[#0070D2] hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-[#0056A3]' : 'text-sky-200 group-hover:text-white'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.phase === 'phase2' ? (
                <span className="ml-2 shrink-0 rounded bg-white/15 px-1.5 py-0.5 text-[10px] text-sky-100">
                  M2+
                </span>
              ) : (
                <ChevronRight
                  className={`h-3.5 w-3.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-70 ${
                    isActive ? 'opacity-100 text-[#0056A3]' : ''
                  }`}
                />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer / Logout */}
      <div className="border-t border-white/15 p-3 space-y-2.5">
        {(currentRole === 'CD' || currentRole === 'LD') && (
          <button
            type="button"
            onClick={() => {
              setSidebarOpen(false);
              setOnboardingManualOpen(true);
            }}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-xs font-semibold text-white hover:bg-white/25 transition-colors"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Hồ sơ Onboarding đơn vị</span>
          </button>
        )}
        <div className="flex items-center justify-center gap-2.5 py-1">
          <img
            src="/images/logo-doan.webp"
            alt="Logo Đoàn TNCS Hồ Chí Minh"
            className="h-7 w-7 rounded-full bg-white/95 p-0.5 object-contain"
          />
          <img
            src="/images/logo-hoi-lhtn.webp"
            alt="Logo Hội LHTN Việt Nam"
            className="h-7 w-7 rounded-full bg-white/95 p-0.5 object-contain"
          />
          <img
            src="/images/logo-doi.webp"
            alt="Huy hiệu Đội TNTP Hồ Chí Minh"
            className="h-7 w-7 rounded-full bg-white/95 p-0.5 object-contain"
          />
          <img
            src="/images/logo-tth.webp"
            alt="Logo Phường Tân Thới Hiệp"
            className="h-7 w-7 rounded-full bg-white/95 p-0.5 object-contain"
          />
        </div>
        <div className="flex items-center justify-between rounded-lg bg-white/10 px-2.5 py-1.5 text-[11px] text-sky-100">
          <span className="flex items-center gap-1.5 font-medium">
            <span
              className={`h-2 w-2 rounded-full ${
                dbSyncing
                  ? 'animate-pulse bg-amber-300'
                  : dbSource === 'nhost'
                    ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.8)]'
                    : 'bg-sky-300'
              }`}
            />
            {dbSyncing
              ? 'Đang đồng bộ DB...'
              : dbSource === 'nhost'
                ? 'Nhost Postgres'
                : 'Bộ nhớ cục bộ'}
          </span>
          <span className="font-mono text-[10px] text-sky-200/80">
            {dbSource === 'nhost' ? dbRegion : 'local'}
          </span>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-white/10 px-3 py-2.5 text-sm font-medium text-white transition-colors hover:bg-red-500/80"
        >
          <LogOut className="h-4 w-4" />
          <span>Đăng xuất</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-gray-800">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col shadow-lg">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Mobile Drawer */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] transform transition-transform duration-200 ease-out lg:hidden ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {SidebarContent}
      </aside>

      {/* Main Column */}
      <div className="flex flex-1 flex-col lg:pl-64 min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-2 border-b border-gray-200 bg-white/95 px-2.5 backdrop-blur sm:px-6">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-gray-600 hover:bg-gray-100 lg:hidden"
              aria-label="Mở menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <img
              src="/images/logo-tth.webp"
              alt="Logo Tân Thới Hiệp"
              className="h-7 w-7 sm:h-8 sm:w-8 shrink-0 rounded-full border border-gray-200 bg-white p-0.5 object-contain lg:hidden"
            />
            <div className="min-w-0">
              <h1 className="truncate text-[13px] font-bold text-gray-900 sm:text-lg">
                {pageTitle}
              </h1>
              <p className="hidden truncate text-xs text-gray-500 sm:block">
                {db.metadata.organization} • {db.metadata.parent_organization}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-3 shrink-0">
            {/* Quick Search (Ctrl+K) */}
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="flex h-9 w-9 md:w-auto md:h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-gray-200 bg-gray-50 md:px-3 text-xs font-medium text-gray-500 transition-colors hover:border-[#0056A3]/40 hover:bg-sky-50/50 hover:text-[#0056A3]"
              aria-label="Tìm kiếm nhanh"
            >
              <Search className="h-4 w-4 shrink-0 text-[#0056A3]" />
              <span className="hidden md:inline whitespace-nowrap">Tìm nhanh...</span>
              <kbd className="hidden lg:inline-block whitespace-nowrap rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold text-gray-400 border border-gray-200">
                Ctrl K
              </kbd>
            </button>

            {/* Live Clock (Desktop) */}
            {nowText && (
              <div className="hidden xl:flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-medium text-gray-600">
                <Clock className="h-3.5 w-3.5 shrink-0 text-[#0056A3]" />
                <span>{nowText}</span>
              </div>
            )}

            {/* Fullscreen Toggle (Desktop/Tablet) */}
            <button
              type="button"
              onClick={toggleFullscreen}
              className="hidden sm:flex h-10 w-10 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100 hover:text-[#0056A3]"
              title={isFullscreen ? 'Thoát toàn màn hình' : 'Chế độ trình chiếu toàn màn hình'}
              aria-label="Chế độ toàn màn hình"
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </button>

            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative flex h-11 w-11 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100 hover:text-[#0056A3]"
                aria-label="Thông báo"
              >
                <Bell className="h-5 w-5" />
                <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white" />
              </button>

              {notifOpen && (
                <div className="fixed inset-x-4 top-16 sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-80 rounded-2xl border border-gray-200 bg-white p-3 shadow-xl z-40">
                  <div className="flex items-center justify-between border-b border-gray-100 pb-2 mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-700">
                      Thông báo & Lịch gần nhất
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="rounded-lg px-2 py-1 text-xs font-medium text-gray-500 hover:bg-gray-100"
                    >
                      Đóng
                    </button>
                  </div>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {(currentRole === 'TT' || currentRole === 'BTV') && unpaidDuesCount > 0 && (
                      <Link
                        href="/units?tab=members&subtab=dues"
                        onClick={() => setNotifOpen(false)}
                        className="block rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-xs hover:bg-amber-100/70 transition-colors"
                      >
                        <p className="font-bold text-amber-900">
                          Cần đôn đốc: {unpaidDuesCount}/48 đơn vị chưa đối soát đoàn phí
                        </p>
                        <p className="mt-0.5 text-[11px] font-semibold text-[#0056A3]">
                          Mở Sổ Đoàn phí để xác nhận →
                        </p>
                      </Link>
                    )}
                    {db.events_schedule.map((evt) => (
                      <div
                        key={evt.id}
                        className="rounded-xl bg-gray-50 p-2.5 text-xs hover:bg-sky-50/70 transition-colors"
                      >
                        <p className="font-semibold text-gray-800 line-clamp-2">
                          {evt.title}
                        </p>
                        <p className="mt-1 text-[11px] text-[#0056A3] font-medium">
                          {new Date(evt.start_at).toLocaleString('vi-VN', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Pill & Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((prev) => !prev);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 rounded-full border border-gray-200 bg-gray-50 py-1 pl-1 pr-2.5 sm:pl-1.5 sm:pr-3 transition-colors hover:border-[#0056A3]/40 hover:bg-sky-50/50"
                aria-label="Hồ sơ tài khoản"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0056A3] text-xs font-bold text-white">
                  {initials}
                </div>
                <div className="hidden text-left sm:block">
                  <p className="max-w-[140px] truncate text-xs font-semibold text-gray-800">
                    {user?.name ?? 'Khách'}
                  </p>
                  <p className="text-[10px] font-medium text-[#0056A3]">
                    {user?.code ?? 'GUEST'}
                  </p>
                </div>
              </button>

              {profileOpen && (
                <div className="fixed inset-x-4 top-16 sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-80 rounded-2xl border border-gray-200 bg-white p-4 shadow-xl z-40">
                  <div className="flex items-start justify-between gap-2 border-b border-gray-100 pb-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-gray-900">
                        {user?.name ?? 'Khách tham quan'}
                      </p>
                      <p className="text-[11px] font-semibold text-[#0056A3]">
                        {user?.username === 'pbttt' || user?.code === 'TTH.PBT.DU'
                          ? `Lãnh đạo (Xem High-level) • ${user?.code}`
                          : currentRole === 'TT' || currentRole === 'BTV'
                            ? `Trực tiếp Điều hành • ${user?.code}`
                            : `${user?.roleName ?? 'Khách xem công khai'} (${user?.code ?? 'GUEST'})`}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setProfileOpen(false)}
                      className="rounded-lg px-2 py-1 text-xs text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                    >
                      Đóng
                    </button>
                  </div>

                  <div className="mt-3 space-y-1.5 text-xs text-gray-600">
                    {user?.position && (
                      <p className="leading-relaxed text-gray-700">{user.position}</p>
                    )}
                    {user?.phone && (
                      <a
                        href={`tel:${user.phone}`}
                        className="flex items-center gap-2 font-medium text-[#0056A3] hover:underline"
                      >
                        <Phone className="h-3.5 w-3.5" />
                        <span>{user.phone}</span>
                      </a>
                    )}
                    {user?.email && (
                      <p className="flex items-center gap-2 truncate">
                        <Mail className="h-3.5 w-3.5 text-gray-400" />
                        <span className="truncate">{user.email}</span>
                      </p>
                    )}
                    {typeof user?.kpi2026 === 'number' && (
                      <p className="inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                        KPI cá nhân 2026: {user.kpi2026}%
                      </p>
                    )}
                  </div>

                  {/* Quick Role Switcher (chỉ dành cho Cấp Quản lý Vận hành xem thử góc nhìn cơ sở) */}
                  {(currentRole === 'TT' || currentRole === 'BTV') && (
                    <div className="mt-3 pt-3 border-t border-gray-100">
                      <p className="text-[11px] font-semibold text-gray-500 flex items-center gap-1.5 mb-2">
                        <RefreshCw className="h-3 w-3 text-[#0056A3]" />
                        <span>Xem nhanh góc nhìn (chỉ Quản lý Vận hành):</span>
                      </p>
                      <div className="grid grid-cols-2 gap-1.5">
                        {[
                          { code: 'pbttt', label: 'PBT TT Đảng ủy' },
                          { code: 'bithudoan', label: 'Bí thư ĐP (Lộc)' },
                          { code: 'btv_04', label: 'Ban Thường vụ' },
                          { code: 'cdkp1', label: 'Chi đoàn KP01' },
                          { code: 'ldthnt', label: 'Liên đội THNT' },
                          { code: 'ubkt1', label: 'Ủy ban Kiểm tra' },
                        ].map((item) => (
                          <button
                            key={item.code}
                            type="button"
                            onClick={() => {
                              login(item.code);
                              setProfileOpen(false);
                            }}
                            className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition-colors ${
                              (user?.username || user?.code || '').toLowerCase() === item.code.toLowerCase()
                                ? 'border-[#0056A3] bg-[#0056A3] text-white'
                                : 'border-gray-200 bg-gray-50 text-gray-700 hover:bg-sky-50'
                            }`}
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          loginAsGuest();
                          setProfileOpen(false);
                        }}
                        className="mt-1.5 w-full rounded-lg border border-gray-200 bg-white py-1.5 text-[11px] font-medium text-gray-600 hover:bg-gray-50"
                      >
                        Xem dưới góc nhìn Khách (GUEST)
                      </button>
                    </div>
                  )}

                  {currentRole !== 'GUEST' && (
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        setCpCurrentPass('');
                        setCpNewPass('');
                        setCpConfirmPass('');
                        setChangePassOpen(true);
                      }}
                      className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-sky-200 bg-sky-50 py-2 text-xs font-semibold text-[#0056A3] hover:bg-sky-100"
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      <span>Đổi mật khẩu cá nhân</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-red-50 py-2 text-xs font-semibold text-red-600 hover:bg-red-100"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Đăng xuất</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Phase 2 Toast */}
        {phase2Toast && (
          <div className="fixed bottom-20 left-4 right-4 sm:left-auto sm:bottom-5 sm:right-5 z-50 flex items-center gap-2 rounded-xl bg-[#0056A3] px-4 py-3 text-sm font-medium text-white shadow-lg">
            <Sparkles className="h-4 w-4 shrink-0 text-amber-300" />
            <span>{phase2Toast}</span>
          </div>
        )}

        {/* Global Action Toasts */}
        {toasts.length > 0 && (
          <div className="fixed bottom-20 right-4 left-4 sm:left-auto lg:bottom-6 lg:right-6 z-[70] flex flex-col gap-2 sm:max-w-sm pointer-events-none">
            {toasts.map((t) => (
              <div
                key={t.id}
                className={`pointer-events-auto flex items-center justify-between gap-2.5 rounded-xl px-4 py-3 text-xs font-semibold text-white shadow-xl backdrop-blur-xs transition-all ${
                  t.type === 'warning'
                    ? 'bg-amber-600'
                    : t.type === 'info'
                    ? 'bg-[#0056A3]'
                    : 'bg-emerald-600'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {t.type === 'warning' ? (
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                  ) : t.type === 'info' ? (
                    <Info className="h-4 w-4 shrink-0" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                  )}
                  <span className="leading-snug">{t.message}</span>
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(t.id)}
                  className="shrink-0 rounded-md p-0.5 text-white/80 hover:bg-white/15 hover:text-white"
                  aria-label="Đóng thông báo"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Main Content (Extra bottom padding on mobile for bottom nav bar) */}
        <main className="flex-1 p-3 pb-24 sm:p-6 lg:p-8 lg:pb-8 flex flex-col">
          {/* Non-blocking Onboarding Warning Banner for CD / LD */}
          {m4Hydrated &&
            (currentRole === 'CD' || currentRole === 'LD') &&
            user?.code &&
            !onboardingMap[user.code]?.is_onboarded &&
            !onboardingWarningDismissed && (
              <div className="mb-4 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 sm:px-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 text-xs text-amber-900">
                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">
                      Lưu ý Điều lệ XIII: Đơn vị chưa hoàn tất hồ sơ Onboarding ({user.code})
                    </p>
                    <p className="text-[11px] text-amber-800/90 mt-0.5">
                      Bạn vẫn sử dụng toàn bộ hệ thống bình thường. Hãy bổ sung/cập nhật thông tin Bí thư, quân số ĐV và BCH Chi đoàn khi thuận tiện.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setOnboardingWarningDismissed(true)}
                    className="rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                  >
                    Để sau
                  </button>
                  <button
                    type="button"
                    onClick={() => setOnboardingManualOpen(true)}
                    className="rounded-xl bg-amber-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-amber-700"
                  >
                    Bổ sung ngay
                  </button>
                </div>
              </div>
            )}

          <div className="flex-1">{children}</div>

          {/* Standard Administrative Footer */}
          <footer className="mt-8 rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-5 text-xs text-gray-500">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-bold text-gray-800">
                  {db.metadata.organization} • {db.metadata.parent_organization}
                </p>
                <p className="mt-0.5">{db.metadata.address}</p>
              </div>
              <div className="sm:text-right">
                <p>
                  Email:{' '}
                  <a
                    href={`mailto:${db.metadata.email}`}
                    className="font-medium text-[#0056A3] hover:underline"
                  >
                    {db.metadata.email}
                  </a>
                </p>
                <p className="mt-0.5 text-[11px] text-gray-400">
                  Cập nhật dữ liệu: {new Date(db.metadata.generated_at).toLocaleDateString('vi-VN')}
                </p>
              </div>
            </div>
          </footer>
        </main>

        {/* Mobile Bottom Navigation Bar */}
        <nav
          aria-label="Điều hướng nhanh trên di động"
          className="fixed inset-x-0 bottom-0 z-30 border-t border-gray-200 bg-white/95 backdrop-blur lg:hidden"
        >
          {currentRole === 'GUEST' ? (
            <div className="grid grid-cols-5">
              {MOBILE_QUICK_TABS.map((tab) => {
                const Icon = tab.icon;
                const active =
                  tab.id === 'map'
                    ? pathname.startsWith('/map')
                    : tab.id === 'documents'
                      ? pathname.startsWith('/documents')
                      : pathname === '/dashboard' && activeMobileTab === tab.id;
                return (
                  <Link
                    key={tab.id}
                    href={tab.href}
                    onClick={() => setActiveMobileTab(tab.id)}
                    className={`flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium transition-colors ${
                      active ? 'text-[#0056A3] font-semibold' : 'text-gray-500'
                    }`}
                  >
                    <Icon
                      className={`h-5 w-5 ${active ? 'text-[#0056A3]' : 'text-gray-400'}`}
                    />
                    <span className="truncate max-w-full">{tab.label}</span>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-5">
              <Link
                href="/dashboard#top"
                onClick={() => setActiveMobileTab('top')}
                className={`flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium ${
                  pathname === '/dashboard' && activeMobileTab !== 'events'
                    ? 'text-[#0056A3] font-semibold'
                    : 'text-gray-500'
                }`}
              >
                <LayoutDashboard className="h-5 w-5" />
                <span>Tổng quan</span>
              </Link>
              <Link
                href="/feed"
                onClick={() => setActiveMobileTab('feed')}
                className={`flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium ${
                  pathname.startsWith('/feed')
                    ? 'text-[#0056A3] font-semibold'
                    : 'text-gray-500'
                }`}
              >
                <MessageCircleHeart className="h-5 w-5" />
                <span>Mạng XH</span>
              </Link>
              <Link
                href="/tasks?tab=tracking"
                onClick={() => setActiveMobileTab('tasks')}
                className={`relative flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium ${
                  pathname.startsWith('/tasks')
                    ? 'text-[#0056A3] font-semibold'
                    : 'text-gray-500'
                }`}
              >
                <div className="relative">
                  <Trophy className="h-5 w-5" />
                  {(currentRole === 'TT' || currentRole === 'BTV') &&
                    pendingSubmissionsCount > 0 && (
                      <span className="absolute -right-2 -top-1 rounded-full bg-amber-500 px-1 text-[9px] font-bold text-white">
                        {pendingSubmissionsCount}
                      </span>
                    )}
                </div>
                <span>Thi đua</span>
              </Link>
              <Link
                href="/units"
                onClick={() => setActiveMobileTab('units')}
                className={`flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium ${
                  pathname.startsWith('/units')
                    ? 'text-[#0056A3] font-semibold'
                    : 'text-gray-500'
                }`}
              >
                <Users className="h-5 w-5" />
                <span>Đơn vị</span>
              </Link>
              <button
                type="button"
                onClick={() => setCmdOpen(true)}
                className="flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium text-gray-500 hover:text-[#0056A3]"
              >
                <Search className="h-5 w-5" />
                <span>Tìm nhanh</span>
              </button>
            </div>
          )}
        </nav>
      </div>

      <CommandPalette
        isOpen={cmdOpen}
        onClose={() => setCmdOpen(false)}
        role={currentRole}
      />

      <OnboardingGateModal
        manualOpen={onboardingManualOpen}
        onCloseManual={() => setOnboardingManualOpen(false)}
      />

      {/* Self-Service Change Password Modal */}
      {changePassOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (cpNewPass.length < 6) {
                showToast('Mật khẩu mới tối thiểu 6 ký tự', 'warning');
                return;
              }
              if (cpNewPass !== cpConfirmPass) {
                showToast('Xác nhận mật khẩu mới không khớp', 'warning');
                return;
              }
              setCpSubmitting(true);
              try {
                const res = await fetch('/api/auth/change-password', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    username: user?.username || user?.id,
                    currentPassword: cpCurrentPass,
                    newPassword: cpNewPass,
                  }),
                });
                const data = (await res.json()) as { ok?: boolean; error?: string };
                if (!res.ok || !data.ok) {
                  showToast(data.error || 'Không thể đổi mật khẩu', 'warning');
                  return;
                }
                clearMustChangePassword();
                setChangePassOpen(false);
                showToast('Đã đổi mật khẩu thành công trên Nhost Postgres!', 'success');
              } finally {
                setCpSubmitting(false);
              }
            }}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-[#0056A3]" />
                Đổi Mật khẩu ({user?.username || user?.code})
              </h3>
              <button type="button" onClick={() => setChangePassOpen(false)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Mật khẩu hiện tại *
                </label>
                <input
                  type="password"
                  required
                  value={cpCurrentPass}
                  onChange={(e) => setCpCurrentPass(e.target.value)}
                  placeholder="Nhập mật khẩu hiện tại (mặc định: 123456)"
                  className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Mật khẩu mới (tối thiểu 6 ký tự) *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={cpNewPass}
                  onChange={(e) => setCpNewPass(e.target.value)}
                  className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Nhập lại mật khẩu mới *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={cpConfirmPass}
                  onChange={(e) => setCpConfirmPass(e.target.value)}
                  className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setChangePassOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 rounded-lg"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={cpSubmitting}
                className="px-4 py-2 text-xs font-bold bg-[#0056A3] text-white rounded-lg hover:bg-[#004482] disabled:opacity-60"
              >
                {cpSubmitting ? 'Đang lưu...' : 'Xác nhận đổi mật khẩu'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
