'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  CheckCircle2,
  Copy,
  FileSpreadsheet,
  KeyRound,
  Lock,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Shield,
  Unlock,
  UserCheck,
  UserPlus,
  Users,
  X,
  Newspaper,
  QrCode,
  HardDrive,
  Upload,
  Trash2,
  Eye,
  EyeOff,
} from 'lucide-react';
import AppLayout from '@/components/layout/AppLayout';
import { isDirectOperator, isHighLevelLeader, isOpsManagerRole } from '@/lib/geofence';
import { compressImageFileToWebp } from '@/lib/imageWebp';
import { normalizeVi } from '@/lib/textUtils';
import { useAuthStore } from '@/store/authStore';
import { useM5Store } from '@/store/m5Store';
import { useToastStore } from '@/store/toastStore';

interface AdminUserRow {
  username: string;
  unit_code: string;
  full_name: string;
  role_code: string;
  position: string;
  unit_name: string;
  block: string;
  phone: string | null;
  email: string | null;
  must_change_password: boolean;
  is_active: boolean;
  last_login_at: string | null;
  updated_at: string;
}

const BLOCK_FILTERS = [
  'Tất cả',
  'Lãnh đạo / BTV',
  'Khu phố',
  'Trường học',
  'HCSN - LLVT - DN',
  'Liên đội',
  'UBKT / BCH',
];

const ROLE_BADGE_MAP: Record<string, string> = {
  TT: 'bg-amber-100 text-amber-900 border-amber-200',
  BTV: 'bg-sky-100 text-[#0056A3] border-sky-200',
  CD: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  LD: 'bg-rose-50 text-rose-700 border-rose-200',
  UBKT: 'bg-purple-50 text-purple-700 border-purple-200',
  BCH: 'bg-indigo-50 text-indigo-700 border-indigo-200',
};

export default function AdminUsersPage() {
  const { user } = useAuthStore();
  const { showToast } = useToastStore();

  const currentRole = user?.role ?? 'GUEST';
  const canViewAdmin = isOpsManagerRole(currentRole);
  const isDirectAdmin = isDirectOperator(user);
  const isLeaderReadOnly = isHighLevelLeader(user);
  const actorUsername = user?.username || user?.id || '';

  const { events, cmsItems, hydrateFromNhost: hydrateM5, upsertEvent, upsertCms, deleteCms, logAudit } = useM5Store();
  const [adminTab, setAdminTab] = useState<'users' | 'cms' | 'registrations' | 'drive'>('users');

  // CMS Composer state
  const [cmsTitle, setCmsTitle] = useState('');
  const [cmsCategory, setCmsCategory] = useState('Tin nổi bật');
  const [cmsSummary, setCmsSummary] = useState('');
  const [cmsImage, setCmsImage] = useState('');

  // Drive Sync state
  const [driveSyncing, setDriveSyncing] = useState(false);
  const [driveInfo, setDriveInfo] = useState<{
    curatedWebpCount?: number;
    oauthConfigured?: boolean;
    liveDriveFilesCount?: number | null;
    folders?: Array<{ key: string; name: string; driveUrl: string; syncedWebpCount?: number }>;
    syncedAt?: string;
  } | null>(null);

  const [usersList, setUsersList] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [blockFilter, setBlockFilter] = useState('Tất cả');
  const [searchQuery, setSearchQuery] = useState('');

  // Set custom password modal
  const [setPassTarget, setSetPassTarget] = useState<AdminUserRow | null>(null);
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [savingAction, setSavingAction] = useState(false);

  // Edit user modal
  const [editTarget, setEditTarget] = useState<AdminUserRow | null>(null);
  const [editFullName, setEditFullName] = useState('');
  const [editRoleCode, setEditRoleCode] = useState('CD');
  const [editPosition, setEditPosition] = useState('');
  const [editPhone, setEditPhone] = useState('');

  // Create user modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newUnitCode, setNewUnitCode] = useState('');
  const [newFullName, setNewFullName] = useState('');
  const [newRoleCode, setNewRoleCode] = useState('CD');
  const [newPosition, setNewPosition] = useState('');
  const [newUnitName, setNewUnitName] = useState('');
  const [newBlock, setNewBlock] = useState('Khu phố');
  const [newPhone, setNewPhone] = useState('');
  const [newInitialPass, setNewInitialPass] = useState('123456');

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/auth/users', { cache: 'no-store' });
      const data = (await res.json()) as { ok?: boolean; users?: AdminUserRow[] };
      if (res.ok && data.ok && data.users) {
        setUsersList(data.users);
      }
    } catch {
      showToast('Không tải được danh sách tài khoản từ Nhost Postgres', 'warning');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void fetchUsers();
    void hydrateM5();
    void fetch('/api/drive/sync')
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) setDriveInfo(d);
      })
      .catch(() => undefined);
  }, [fetchUsers, hydrateM5]);

  const filteredUsers = useMemo(() => {
    const q = normalizeVi(searchQuery);
    return usersList.filter((u) => {
      if (blockFilter !== 'Tất cả' && u.block !== blockFilter) return false;
      if (q) {
        const hay = normalizeVi(`${u.username} ${u.unit_code} ${u.full_name} ${u.unit_name} ${u.position}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [usersList, blockFilter, searchQuery]);

  const stats = useMemo(() => {
    const total = usersList.length;
    const active = usersList.filter((u) => u.is_active).length;
    const defaultPassCount = usersList.filter((u) => u.must_change_password).length;
    const opsManagers = usersList.filter((u) => u.role_code === 'TT' || u.role_code === 'BTV').length;
    return { total, active, defaultPassCount, opsManagers };
  }, [usersList]);

  const callAdminAction = async (payload: Record<string, unknown>) => {
    setSavingAction(true);
    try {
      const res = await fetch('/api/auth/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, actorUsername }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; message?: string };
      if (!res.ok || !data.ok) {
        showToast(data.error || 'Thao tác thất bại', 'warning');
        return false;
      }
      await fetchUsers();
      return true;
    } finally {
      setSavingAction(false);
    }
  };

  const handleResetPassword = async (target: AdminUserRow) => {
    const ok = await callAdminAction({
      action: 'reset_password',
      targetUsername: target.username,
    });
    if (ok) {
      showToast(`Đã reset mật khẩu của ${target.username} về mặc định 123456`, 'success');
    }
  };

  const handleSetCustomPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!setPassTarget) return;
    if (newPasswordInput.length < 6) {
      showToast('Mật khẩu mới phải có ít nhất 6 ký tự', 'warning');
      return;
    }
    const ok = await callAdminAction({
      action: 'set_password',
      targetUsername: setPassTarget.username,
      newPassword: newPasswordInput,
    });
    if (ok) {
      showToast(`Đã đặt mật khẩu mới cho tài khoản ${setPassTarget.username}`, 'success');
      setSetPassTarget(null);
      setNewPasswordInput('');
    }
  };

  const handleToggleActive = async (target: AdminUserRow) => {
    const ok = await callAdminAction({
      action: 'toggle_active',
      targetUsername: target.username,
      isActive: !target.is_active,
    });
    if (ok) {
      showToast(
        target.is_active
          ? `Đã tạm khóa tài khoản ${target.username}`
          : `Đã mở khóa tài khoản ${target.username}`,
        'info'
      );
    }
  };

  const handleSaveEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    const ok = await callAdminAction({
      action: 'update_user',
      targetUsername: editTarget.username,
      fullName: editFullName,
      roleCode: editRoleCode,
      position: editPosition,
      phone: editPhone,
    });
    if (ok) {
      showToast(`Đã cập nhật thông tin & phân quyền cho ${editTarget.username}`, 'success');
      setEditTarget(null);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await callAdminAction({
      action: 'create_user',
      username: newUsername,
      unitCode: newUnitCode,
      fullName: newFullName,
      roleCode: newRoleCode,
      position: newPosition,
      unitName: newUnitName,
      block: newBlock,
      phone: newPhone,
      password: newInitialPass,
    });
    if (ok) {
      showToast(`Đã tạo tài khoản "${newUsername.toLowerCase()}" thành công!`, 'success');
      setCreateOpen(false);
      setNewUsername('');
      setNewUnitCode('');
      setNewFullName('');
      setNewPosition('');
      setNewUnitName('');
      setNewPhone('');
      setNewInitialPass('123456');
    }
  };

  const handleExportExcel = () => {
    const rows = filteredUsers.map((u, idx) => ({
      STT: idx + 1,
      Username: u.username,
      MaDonVi: u.unit_code,
      DonVi: u.unit_name,
      Khoi: u.block,
      HoTen: u.full_name,
      ChucDanh: u.position,
      Role: u.role_code,
      TrangThaiMK: u.must_change_password ? 'Mặc định (123456)' : 'Đã đổi MK',
      TrangThaiTK: u.is_active ? 'Hoạt động' : 'Đang khóa',
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'TaiKhoan_DoanPhuong');
    XLSX.writeFile(wb, 'Danh_Sach_Tai_Khoan_Doan_Phuong_TTH.xlsx');
    showToast('Đã xuất file Excel danh sách tài khoản!', 'success');
  };

  const handleCopyUsername = async (username: string) => {
    try {
      await navigator.clipboard.writeText(username);
      showToast(`Đã copy tên đăng nhập "${username}" (MK mặc định: 123456)`, 'info');
    } catch {
      showToast(`Tên đăng nhập: ${username}`, 'info');
    }
  };

  return (
    <AppLayout pageTitle="Quản trị Tài khoản & Mật khẩu">
      <div className="max-w-7xl mx-auto space-y-5">
        {!canViewAdmin ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center space-y-2">
            <Shield className="h-8 w-8 text-rose-600 mx-auto" />
            <h2 className="text-base font-bold text-rose-900">
              Khu vực Quản trị Tài khoản (Cấp Quản lý Vận hành)
            </h2>
            <p className="text-xs sm:text-sm text-rose-800 max-w-xl mx-auto">
              Chỉ tài khoản thuộc Cấp Quản lý Vận hành (<strong>Phó Bí thư Thường trực Đảng ủy</strong>, <strong>Bí thư Đoàn phường</strong> và <strong>Ban Thường vụ</strong>) mới được xem danh sách, tạo tài khoản, đổi role và reset mật khẩu. Để đổi mật khẩu cá nhân, bạn hãy bấm vào biểu tượng hồ sơ góc trên bên phải → <strong>Đổi mật khẩu</strong>.
            </p>
          </div>
        ) : (
          <>
            {/* Header & Quick KPIs */}
            <section className="rounded-2xl bg-gradient-to-r from-[#0056A3] to-[#0077CC] p-5 text-white shadow-sm">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-0.5 text-[11px] font-semibold mb-1.5">
                    <KeyRound className="h-3.5 w-3.5" />
                    Nhost Postgres RBAC • Mật khẩu mặc định 123456
                  </span>
                  <h1 className="text-lg sm:text-2xl font-bold">
                    Quản lý Tài khoản Đăng nhập & Phân quyền ({stats.total} tài khoản)
                  </h1>
                  <p className="text-xs text-sky-100 mt-1">
                    Quản lý username đăng nhập của Lãnh đạo (<code>pbttt</code>, <code>bithudoan</code>), BTV, 26 Chi đoàn Khu phố (<code>cdkp1..cdkp26</code>), 16 Trường học, 6 HCSN-DN và 7 Liên đội.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleExportExcel}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    <FileSpreadsheet className="h-4 w-4" />
                    Xuất Excel User
                  </button>
                  {isDirectAdmin && (
                    <button
                      type="button"
                      onClick={() => setCreateOpen(true)}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-white px-4 text-xs font-bold text-[#0056A3] hover:bg-sky-50"
                    >
                      <UserPlus className="h-4 w-4" />
                      Tạo tài khoản mới
                    </button>
                  )}
                </div>
              </div>

              {isLeaderReadOnly && (
                <div className="mt-3 rounded-xl bg-white/15 px-3.5 py-2 text-xs text-sky-50 flex items-center gap-2">
                  <Shield className="h-4 w-4 shrink-0 text-amber-200" />
                  <span>
                    <strong>Chế độ Xem Lãnh đạo (High-level):</strong> Phó Bí thư Thường trực Đảng ủy xem toàn bộ danh sách 66 tài khoản & trạng thái hoạt động; thao tác tạo mới/reset mật khẩu do Bí thư, Phó Bí thư Đoàn phường & BTV trực tiếp thực hiện.
                  </span>
                </div>
              )}

              <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                <div className="rounded-xl bg-white/12 p-3">
                  <p className="text-[11px] text-sky-100">Tổng tài khoản</p>
                  <p className="text-xl font-extrabold">{stats.total}</p>
                </div>
                <div className="rounded-xl bg-white/12 p-3">
                  <p className="text-[11px] text-sky-100">Đang hoạt động</p>
                  <p className="text-xl font-extrabold text-emerald-200">{stats.active}</p>
                </div>
                <div className="rounded-xl bg-white/12 p-3">
                  <p className="text-[11px] text-sky-100">Cấp Quản lý Vận hành</p>
                  <p className="text-xl font-extrabold text-amber-200">{stats.opsManagers}</p>
                </div>
                <div className="rounded-xl bg-white/12 p-3">
                  <p className="text-[11px] text-sky-100">Đang dùng MK mặc định</p>
                  <p className="text-xl font-extrabold">{stats.defaultPassCount}</p>
                </div>
              </div>
            </section>

            {/* Admin Sub-tabs */}
            <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-xs">
              {[
                { id: 'users' as const, label: `Tài khoản & Mật khẩu (${stats.total})`, icon: Users },
                { id: 'cms' as const, label: `CMS Bài viết & Nhật ký (${cmsItems.length})`, icon: Newspaper },
                {
                  id: 'registrations' as const,
                  label: `Duyệt Đăng ký & GUEST (${events.reduce((s, e) => s + e.registrations.length, 0)})`,
                  icon: QrCode,
                },
                { id: 'drive' as const, label: 'Đồng bộ Google Drive & Import Excel', icon: HardDrive },
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setAdminTab(t.id)}
                    className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold transition-colors ${
                      adminTab === t.id
                        ? 'bg-[#0056A3] text-white'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {adminTab === 'users' && (
            /* Filter & Search */
            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 overflow-x-auto lg:flex-wrap no-scrollbar pb-1 lg:pb-0">
                  {BLOCK_FILTERS.map((blk) => (
                    <button
                      key={blk}
                      type="button"
                      onClick={() => setBlockFilter(blk)}
                      className={`shrink-0 min-h-[38px] rounded-full px-3.5 text-xs font-semibold transition-colors ${
                        blockFilter === blk
                          ? 'bg-[#0056A3] text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {blk}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2 w-full sm:w-72">
                  <div className="relative flex-1">
                    <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Tìm cdkp1, tên đơn vị, cán bộ..."
                      className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs outline-none focus:border-[#0056A3] focus:bg-white"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => void fetchUsers()}
                    className="h-10 w-10 shrink-0 flex items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                    title="Tải lại"
                  >
                    <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              </div>

              {/* Mobile Cards View */}
              <div className="space-y-2.5 md:hidden">
                {filteredUsers.map((u) => (
                  <div
                    key={u.username}
                    className={`rounded-xl border p-3.5 space-y-2.5 ${
                      u.is_active ? 'border-slate-200 bg-white' : 'border-rose-200 bg-rose-50/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleCopyUsername(u.username)}
                            className="inline-flex items-center gap-1 rounded-md bg-sky-50 px-2 py-0.5 font-mono text-xs font-bold text-[#0056A3]"
                          >
                            {u.username}
                            <Copy className="h-3 w-3" />
                          </button>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                              ROLE_BADGE_MAP[u.role_code] || 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {u.role_code}
                          </span>
                        </div>
                        <p className="text-sm font-bold text-slate-900 mt-1">{u.full_name}</p>
                        <p className="text-xs text-slate-600">{u.unit_name}</p>
                      </div>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold shrink-0 ${
                          u.is_active
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {u.is_active ? 'Hoạt động' : 'Đã khóa'}
                      </span>
                    </div>

                    {isDirectAdmin && (
                      <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-slate-100 text-[11px]">
                        <button
                          type="button"
                          disabled={savingAction}
                          onClick={() => void handleResetPassword(u)}
                          className="min-h-[38px] rounded-lg border border-amber-200 bg-amber-50 font-semibold text-amber-800"
                        >
                          Reset 123456
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSetPassTarget(u);
                            setNewPasswordInput('');
                          }}
                          className="min-h-[38px] rounded-lg border border-sky-200 bg-sky-50 font-semibold text-[#0056A3]"
                        >
                          Đổi MK
                        </button>
                        <button
                          type="button"
                          disabled={savingAction}
                          onClick={() => void handleToggleActive(u)}
                          className="min-h-[38px] rounded-lg border border-slate-200 bg-slate-50 font-semibold text-slate-700"
                        >
                          {u.is_active ? 'Khóa TK' : 'Mở TK'}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-600">
                    <tr>
                      <th className="px-3.5 py-3">Username</th>
                      <th className="px-3.5 py-3">Đơn vị / Khối</th>
                      <th className="px-3.5 py-3">Họ tên / Chức danh</th>
                      <th className="px-3.5 py-3">Role</th>
                      <th className="px-3.5 py-3">Mật khẩu & Đăng nhập</th>
                      <th className="px-3.5 py-3 text-right">Thao tác Quản trị</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredUsers.map((u) => (
                      <tr
                        key={u.username}
                        className={u.is_active ? 'hover:bg-sky-50/30' : 'bg-rose-50/40'}
                      >
                        <td className="px-3.5 py-2.5">
                          <button
                            type="button"
                            onClick={() => void handleCopyUsername(u.username)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-50 border border-sky-200 px-2.5 py-1 font-mono font-bold text-[#0056A3] hover:bg-sky-100"
                            title="Bấm để copy username"
                          >
                            {u.username}
                            <Copy className="h-3 w-3" />
                          </button>
                          <p className="text-[10px] text-slate-400 mt-0.5 font-mono">
                            {u.unit_code}
                          </p>
                        </td>
                        <td className="px-3.5 py-2.5">
                          <p className="font-semibold text-slate-900">{u.unit_name}</p>
                          <p className="text-[11px] text-slate-500">{u.block}</p>
                        </td>
                        <td className="px-3.5 py-2.5">
                          <p className="font-semibold text-slate-800">{u.full_name}</p>
                          <p className="text-[11px] text-slate-500 line-clamp-1">{u.position}</p>
                        </td>
                        <td className="px-3.5 py-2.5">
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                              ROLE_BADGE_MAP[u.role_code] || 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {u.role_code}
                          </span>
                        </td>
                        <td className="px-3.5 py-2.5">
                          <div className="space-y-0.5">
                            <span
                              className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-bold ${
                                u.must_change_password
                                  ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              }`}
                            >
                              {u.must_change_password ? 'MK mặc định (123456)' : 'Đã đổi MK riêng'}
                            </span>
                            <p className="text-[10px] text-slate-400">
                              {u.last_login_at
                                ? `Login: ${new Date(u.last_login_at).toLocaleString('vi-VN')}`
                                : 'Chưa đăng nhập'}
                            </p>
                          </div>
                        </td>
                        <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                          {isDirectAdmin ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={savingAction}
                                onClick={() => void handleResetPassword(u)}
                                className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-100"
                                title="Reset mật khẩu về 123456"
                              >
                                <RotateCcw className="h-3 w-3" />
                                Reset 123456
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setSetPassTarget(u);
                                  setNewPasswordInput('');
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-[#0056A3] hover:bg-sky-100"
                              >
                                <KeyRound className="h-3 w-3" />
                                Đặt MK
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditTarget(u);
                                  setEditFullName(u.full_name);
                                  setEditRoleCode(u.role_code);
                                  setEditPosition(u.position);
                                  setEditPhone(u.phone || '');
                                }}
                                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                              >
                                Sửa
                              </button>
                              <button
                                type="button"
                                disabled={savingAction || u.username === actorUsername}
                                onClick={() => void handleToggleActive(u)}
                                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold border ${
                                  u.is_active
                                    ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                                    : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                } disabled:opacity-40`}
                              >
                                {u.is_active ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
                                {u.is_active ? 'Khóa' : 'Mở'}
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400 italic">Chỉ xem</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
            )}

            {/* TAB 2: CMS Articles & Audit Logs */}
            {adminTab === 'cms' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {isDirectAdmin && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!cmsTitle.trim()) return;
                      upsertCms({
                        id: `cms_${Date.now()}`,
                        item_kind: 'article',
                        title: cmsTitle.trim(),
                        summary: cmsSummary.trim(),
                        category: cmsCategory,
                        image_url: cmsImage || undefined,
                        is_published: true,
                        actor_name: user?.name || 'Admin',
                        meta: {},
                        created_at: new Date().toISOString(),
                        updated_at: new Date().toISOString(),
                      });
                      setCmsTitle('');
                      setCmsSummary('');
                      setCmsImage('');
                      showToast('Đã đăng bài viết CMS mới lên Nhost Postgres!', 'success');
                    }}
                    className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 space-y-3 text-xs h-fit"
                  >
                    <h3 className="text-sm font-bold text-slate-900">Đăng Tin / Thông báo CMS mới</h3>
                    <input
                      type="text"
                      required
                      value={cmsTitle}
                      onChange={(e) => setCmsTitle(e.target.value)}
                      placeholder="Tiêu đề bài viết / banner..."
                      className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-sm"
                    />
                    <select
                      value={cmsCategory}
                      onChange={(e) => setCmsCategory(e.target.value)}
                      className="min-h-[40px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm"
                    >
                      <option value="Tin nổi bật">Tin nổi bật</option>
                      <option value="Thông báo sự kiện">Thông báo sự kiện</option>
                      <option value="Văn bản chỉ đạo">Văn bản chỉ đạo</option>
                    </select>
                    <textarea
                      rows={3}
                      value={cmsSummary}
                      onChange={(e) => setCmsSummary(e.target.value)}
                      placeholder="Tóm tắt nội dung..."
                      className="w-full rounded-xl border border-slate-300 p-3 text-sm"
                    />
                    <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-dashed border-sky-300 bg-sky-50 px-3 font-semibold text-[#0056A3]">
                      <Upload className="h-4 w-4" />
                      <span>{cmsImage ? 'Đã chọn ảnh .webp' : 'Chọn ảnh bìa (.webp)'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const webp = await compressImageFileToWebp(file, 960, 0.82);
                          setCmsImage(webp);
                        }}
                      />
                    </label>
                    <button
                      type="submit"
                      className="w-full min-h-[42px] rounded-xl bg-[#0056A3] font-bold text-white hover:bg-[#004482]"
                    >
                      Xuất bản Bài viết CMS
                    </button>
                  </form>
                )}

                <div className={`${isDirectAdmin ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-3`}>
                  {cmsItems.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-[#0056A3]">
                            {item.item_kind === 'audit_log' ? 'Nhật ký hệ thống' : item.category}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {item.actor_name} • {item.created_at?.slice(0, 10) || ''}
                          </span>
                        </div>
                        <h4 className="text-sm font-bold text-slate-900">{item.title}</h4>
                        <p className="text-slate-600">{item.summary}</p>
                      </div>
                      {isDirectAdmin && item.item_kind !== 'audit_log' && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => upsertCms({ ...item, is_published: !item.is_published })}
                            className="rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold text-slate-700"
                          >
                            {item.is_published ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteCms(item.id)}
                            className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 font-semibold text-rose-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 3: Approve Registrations & GUEST */}
            {adminTab === 'registrations' && (
              <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm sm:text-base font-bold text-slate-900">
                    Tổng hợp Đăng ký Hoạt động Chi đoàn & Cổng Thanh niên GUEST
                  </h3>
                </div>
                <div className="space-y-2.5">
                  {events.flatMap((ev) =>
                    ev.registrations.map((reg) => (
                      <div
                        key={reg.id}
                        className="rounded-xl border border-slate-200 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                      >
                        <div className="space-y-0.5">
                          <p className="text-[11px] font-bold text-[#0056A3]">{ev.title}</p>
                          <p className="text-sm font-bold text-slate-900">
                            {reg.fullName} — {reg.unitName} ({reg.attendeesCount} người)
                          </p>
                          <p className="text-slate-600">
                            SĐT: {reg.phone} • {reg.teamName} {reg.note ? `• ${reg.note}` : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              reg.status === 'Đã duyệt'
                                ? 'bg-emerald-100 text-emerald-700'
                                : reg.status === 'Từ chối'
                                  ? 'bg-rose-100 text-rose-700'
                                  : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {reg.status}
                          </span>
                          {isDirectAdmin && reg.status === 'Chờ duyệt' && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  upsertEvent({
                                    ...ev,
                                    registrations: ev.registrations.map((r) =>
                                      r.id === reg.id ? { ...r, status: 'Đã duyệt' } : r
                                    ),
                                  })
                                }
                                className="rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white"
                              >
                                Duyệt
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  upsertEvent({
                                    ...ev,
                                    registrations: ev.registrations.map((r) =>
                                      r.id === reg.id ? { ...r, status: 'Từ chối' } : r
                                    ),
                                  })
                                }
                                className="rounded-lg bg-rose-100 px-3 py-1.5 font-bold text-rose-700"
                              >
                                Từ chối
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>
            )}

            {/* TAB 4: Google Drive / Sheets Sync & Excel Import */}
            {adminTab === 'drive' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm sm:text-base font-bold text-slate-900">
                        Đồng bộ Google Drive & Kho Ảnh 2026 (.webp)
                      </h3>
                      <p className="text-slate-500 mt-0.5">
                        Tài khoản liên kết: <strong>doanphuongtanthoihiep@gmail.com</strong> • Đã chuyển đổi <strong>{driveInfo?.curatedWebpCount || 19}</strong> bộ ảnh 2026 sang `.webp`.
                      </p>
                    </div>
                    {isDirectAdmin && (
                      <button
                        type="button"
                        disabled={driveSyncing}
                        onClick={async () => {
                          setDriveSyncing(true);
                          try {
                            const r = await fetch('/api/drive/sync', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                action: 'sync_now',
                                actorName: user?.name || 'Admin',
                              }),
                            }).then((x) => x.json());
                            if (r.ok) {
                              setDriveInfo(r);
                              void hydrateM5(true);
                              showToast(
                                `Đã đồng bộ ${r.curatedWebpCount} bộ ảnh 2026 & ghi nhật ký lên Nhost!`,
                                'success'
                              );
                            }
                          } finally {
                            setDriveSyncing(false);
                          }
                        }}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0056A3] px-3.5 font-bold text-white hover:bg-[#004482] shrink-0"
                      >
                        <RefreshCw className={`h-4 w-4 ${driveSyncing ? 'animate-spin' : ''}`} />
                        {driveSyncing ? 'Đang đồng bộ...' : 'Đồng bộ ngay'}
                      </button>
                    )}
                  </div>

                  <div className="space-y-2">
                    {(driveInfo?.folders || []).map((f) => (
                      <a
                        key={f.key}
                        href={f.driveUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3 hover:border-[#0056A3]/40 hover:bg-sky-50/40"
                      >
                        <div>
                          <p className="font-bold text-slate-900">{f.name}</p>
                          {f.syncedWebpCount && (
                            <p className="text-[11px] text-emerald-700 font-semibold">
                              ✓ Đã nạp {f.syncedWebpCount} album ảnh .webp vào thư viện hệ thống
                            </p>
                          )}
                        </div>
                        <span className="font-bold text-[#0056A3]">Mở Drive →</span>
                      </a>
                    ))}
                  </div>
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 text-xs">
                  <h3 className="text-sm sm:text-base font-bold text-slate-900">
                    Cầu nối Import Excel / Google Sheets (.xlsx, .csv)
                  </h3>
                  <p className="text-slate-600 leading-relaxed">
                    Nạp nhanh danh sách từ các file xuất Google Sheets (<em>Đăng ký Lớp Cảm tình Đoàn</em>, <em>Lịch tuần</em>, <em>Báo cáo cơ sở</em>) vào sự kiện đầu tiên trên `/events`.
                  </p>
                  {isDirectAdmin && events[0] && (
                    <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-emerald-300 bg-emerald-50/60 p-6 font-bold text-emerald-800 hover:bg-emerald-50">
                      <Upload className="h-5 w-5" />
                      <span>Chọn file .xlsx / .csv để Import danh sách đăng ký</span>
                      <input
                        type="file"
                        accept=".xlsx,.xls,.csv"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file || !events[0]) return;
                          const buf = await file.arrayBuffer();
                          const wb = XLSX.read(buf);
                          const ws = wb.Sheets[wb.SheetNames[0]];
                          const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws);
                          const importedRegs = rows.slice(0, 50).map((row, i) => ({
                            id: `reg_imp_${Date.now()}_${i}`,
                            code: String(row.MaDonVi || row.Code || 'IMPORT'),
                            unitName: String(row.DonVi || row.Unit || 'Từ file Excel'),
                            fullName: String(row.HoTen || row.FullName || row.Name || `Học viên #${i + 1}`),
                            phone: String(row.SDT || row.Phone || '—'),
                            teamName: String(row.NoiDung || 'Import Google Sheets'),
                            attendeesCount: Number(row.SoLuong || 1) || 1,
                            status: 'Chờ duyệt' as const,
                            note: `Import từ ${file.name}`,
                            createdAt: new Date().toISOString(),
                          }));
                          upsertEvent({
                            ...events[0],
                            registrations: [...importedRegs, ...events[0].registrations],
                          });
                          logAudit(user?.name || 'Admin', `Import ${importedRegs.length} dòng từ ${file.name}`, events[0].title);
                          showToast(`Đã import ${importedRegs.length} đăng ký từ ${file.name}!`, 'success');
                        }}
                      />
                    </label>
                  )}
                </section>
              </div>
            )}
          </>
        )}
      </div>

      {/* Modal: Set New Password */}
      {setPassTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleSetCustomPassword}
            className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Đặt Mật khẩu Mới — {setPassTarget.username}
              </h3>
              <button type="button" onClick={() => setSetPassTarget(null)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Đơn vị: <strong>{setPassTarget.unit_name}</strong> ({setPassTarget.full_name})
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mật khẩu mới (tối thiểu 6 ký tự) *
              </label>
              <input
                type="text"
                required
                minLength={6}
                value={newPasswordInput}
                onChange={(e) => setNewPasswordInput(e.target.value)}
                placeholder="Nhập mật khẩu mới..."
                className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#0056A3]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSetPassTarget(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 rounded-lg"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={savingAction}
                className="px-4 py-2 text-xs font-bold bg-[#0056A3] text-white rounded-lg hover:bg-[#004482]"
              >
                Lưu mật khẩu
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Edit User Role / Name */}
      {editTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEditUser}
            className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Sửa Thông tin & Role — {editTarget.username}
              </h3>
              <button type="button" onClick={() => setEditTarget(null)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Họ và tên</label>
                <input
                  type="text"
                  required
                  value={editFullName}
                  onChange={(e) => setEditFullName(e.target.value)}
                  className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Vai trò (Role)</label>
                  <select
                    value={editRoleCode}
                    onChange={(e) => setEditRoleCode(e.target.value)}
                    className="min-h-[40px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm"
                  >
                    <option value="TT">TT (Quản lý Vận hành)</option>
                    <option value="BTV">BTV (Quản lý Vận hành)</option>
                    <option value="CD">CD (Chi đoàn)</option>
                    <option value="LD">LD (Liên đội)</option>
                    <option value="UBKT">UBKT</option>
                    <option value="BCH">BCH</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">SĐT</label>
                  <input
                    type="tel"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Chức danh</label>
                <input
                  type="text"
                  required
                  value={editPosition}
                  onChange={(e) => setEditPosition(e.target.value)}
                  className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 rounded-lg"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={savingAction}
                className="px-4 py-2 text-xs font-bold bg-[#0056A3] text-white rounded-lg"
              >
                Lưu cập nhật
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Create New User */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateUser}
            className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-5 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Tạo Tài khoản Đăng nhập Mới</h3>
              <button type="button" onClick={() => setCreateOpen(false)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Tên đăng nhập (username) *
                </label>
                <input
                  type="text"
                  required
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  placeholder="VD: cdkp27 hoặc cddoanhnghiep"
                  className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Mã đơn vị</label>
                <input
                  type="text"
                  value={newUnitCode}
                  onChange={(e) => setNewUnitCode(e.target.value)}
                  placeholder="VD: TTH.CD.KP27"
                  className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Họ tên cán bộ *</label>
                <input
                  type="text"
                  required
                  value={newFullName}
                  onChange={(e) => setNewFullName(e.target.value)}
                  className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tên đơn vị *</label>
                <input
                  type="text"
                  required
                  value={newUnitName}
                  onChange={(e) => setNewUnitName(e.target.value)}
                  placeholder="VD: Chi đoàn Khu phố 27"
                  className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Khối</label>
                <select
                  value={newBlock}
                  onChange={(e) => setNewBlock(e.target.value)}
                  className="min-h-[40px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm"
                >
                  {BLOCK_FILTERS.filter((b) => b !== 'Tất cả').map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Vai trò (Role)</label>
                <select
                  value={newRoleCode}
                  onChange={(e) => setNewRoleCode(e.target.value)}
                  className="min-h-[40px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm"
                >
                  <option value="CD">CD (Chi đoàn)</option>
                  <option value="LD">LD (Liên đội)</option>
                  <option value="TT">TT (Quản lý Vận hành)</option>
                  <option value="BTV">BTV (Quản lý Vận hành)</option>
                  <option value="UBKT">UBKT</option>
                  <option value="BCH">BCH</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Chức danh</label>
                <input
                  type="text"
                  value={newPosition}
                  onChange={(e) => setNewPosition(e.target.value)}
                  placeholder="VD: Bí thư Chi đoàn"
                  className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Mật khẩu khởi tạo</label>
                <input
                  type="text"
                  value={newInitialPass}
                  onChange={(e) => setNewInitialPass(e.target.value)}
                  className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-sm font-mono"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 rounded-lg"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={savingAction}
                className="px-4 py-2 text-xs font-bold bg-[#0056A3] text-white rounded-lg hover:bg-[#004482]"
              >
                Tạo tài khoản
              </button>
            </div>
          </form>
        </div>
      )}
    </AppLayout>
  );
}
