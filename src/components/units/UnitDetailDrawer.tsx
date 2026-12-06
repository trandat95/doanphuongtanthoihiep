'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  X,
  Phone,
  Copy,
  Check,
  Building2,
  Users,
  Wallet,
  Calendar,
  MapPin,
  Shield,
  CreditCard,
  GraduationCap,
  Pencil,
  Save,
  QrCode,
  ChevronLeft,
  ChevronRight,
  Upload,
  MessageCircleHeart,
  ExternalLink,
} from 'lucide-react';
import UnitQrModal from '@/components/units/UnitQrModal';
import UnitProfileFeed from '@/components/units/UnitProfileFeed';
import AvatarBadge from '@/components/common/AvatarBadge';
import { getUnitAvatar } from '@/lib/avatars';
import { useM4Store } from '@/store/m4Store';
import { useToastStore } from '@/store/toastStore';
import { useUnitsStore } from '@/store/unitsStore';
import type {
  HcsnUnit,
  KhuPhoBranch,
  RoleCode,
  SchoolYouthUnion,
} from '@/types/database';
import type { UnitOverride } from '@/store/unitsStore';

export type UnifiedBranch =
  | { kind: 'KP'; data: KhuPhoBranch }
  | { kind: 'SCHOOL'; data: SchoolYouthUnion }
  | { kind: 'HCSN'; data: HcsnUnit };

interface UnitDetailDrawerProps {
  unit: UnifiedBranch | null;
  onClose: () => void;
  viewerRole: RoleCode;
  viewerCode: string;
  isDuesPaid: boolean;
  onToggleDuesPaid: (code: string) => void;
  override?: UnitOverride;
  onSaveOverride: (code: string, patch: UnitOverride) => void;
  onPrev?: () => void;
  onNext?: () => void;
  positionLabel?: string;
}

export default function UnitDetailDrawer({
  unit,
  onClose,
  viewerRole,
  viewerCode,
  isDuesPaid,
  onToggleDuesPaid,
  override,
  onSaveOverride,
  onPrev,
  onNext,
  positionLabel,
}: UnitDetailDrawerProps) {
  const { showToast } = useToastStore();
  const socialPosts = useM4Store((s) => s.socialPosts);
  const members = useUnitsStore((s) => s.members);
  const loans = useUnitsStore((s) => s.loans);
  const [drawerTab, setDrawerTab] = useState<'info' | 'deep' | 'feed'>('info');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);

  const [editSecretary, setEditSecretary] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editMemberCount, setEditMemberCount] = useState(0);
  const [editCongressTime, setEditCongressTime] = useState('');
  const [editCongressLocation, setEditCongressLocation] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editAvatar, setEditAvatar] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!unit || qrOpen) return;
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (isEditing) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowLeft' && onPrev) {
        e.preventDefault();
        onPrev();
      } else if (e.key === 'ArrowRight' && onNext) {
        e.preventDefault();
        onNext();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [unit, qrOpen, isEditing, onClose, onPrev, onNext]);

  useEffect(() => {
    if (!unit) {
      setIsEditing(false);
      setQrOpen(false);
      setDrawerTab('info');
      return;
    }
    const baseSec =
      unit.kind === 'KP'
        ? unit.data.secretary?.name || ''
        : unit.kind === 'SCHOOL'
        ? (unit.data.secretary ?? '').split('(')[0].trim()
        : unit.data.secretary ?? '';
    const basePhone =
      unit.kind === 'KP'
        ? unit.data.secretary?.phone ?? ''
        : unit.kind === 'SCHOOL'
        ? ((unit.data.secretary ?? '').match(/\((\d+)\)/)?.[1] ?? '')
        : '';

    setEditSecretary(override?.secretaryName ?? baseSec);
    setEditPhone(override?.secretaryPhone ?? basePhone);
    setEditMemberCount(override?.memberCount ?? unit.data.member_count);
    setEditCongressTime(
      override?.congressTime ??
        (unit.kind === 'KP' ? unit.data.congress_2026_2027?.time ?? '' : '')
    );
    setEditCongressLocation(
      override?.congressLocation ??
        (unit.kind === 'KP' ? unit.data.congress_2026_2027?.location ?? '' : '')
    );
    setEditAddress(
      override?.address ??
        (unit.kind === 'KP'
          ? unit.data.secretary?.address ?? ''
          : unit.kind === 'HCSN'
          ? unit.data.address ?? ''
          : '')
    );
    setEditAvatar(override?.avatarDataUrl ?? '');
    setIsEditing(false);
    setSavedNotice(false);
  }, [unit, override]);

  if (!unit) return null;

  const isExecutive = viewerRole === 'TT' || viewerRole === 'BTV';
  const unitCode = unit.data.code;
  const isOwnUnit = viewerCode.toUpperCase() === unitCode.toUpperCase();
  const canViewSensitive = isExecutive || isOwnUnit;
  const drawerMembers = members.filter((m) => (m.unit_code || '').toUpperCase() === unitCode.toUpperCase());
  const drawerLoans = loans.filter((l) => (l.unit_code || '').toUpperCase() === unitCode.toUpperCase());
  const canEditUnit = isExecutive || (viewerRole === 'CD' && isOwnUnit);
  const canToggleDues = isExecutive;

  const isDoanCoSo = unitCode.startsWith('TTH.DT.');
  const memberCount = override?.memberCount ?? unit.data.member_count;
  const bchRule =
    memberCount < 3
      ? 'Dưới 3 ĐV: Cần ghép sinh hoạt theo Điều lệ'
      : memberCount < 9
      ? '3–8 ĐV: Bầu Bí thư (hoặc Bí thư & Phó Bí thư)'
      : 'Từ 9 ĐV trở lên: Bầu BCH Chi đoàn 3–5 ủy viên';

  const duesAmount =
    unit.kind === 'KP'
      ? unit.data.dues_6m_vnd
      : unit.kind === 'SCHOOL'
      ? unit.data.dues_6m_vnd
      : unit.data.dues_6m_vnd ?? 0;

  const copyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      showToast(
        key === 'bank' ? `Đã sao chép STK ${value}` : `Đã sao chép SĐT ${value}`,
        'info'
      );
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const baseSecretaryName =
    unit.kind === 'KP'
      ? unit.data.secretary?.name || 'Đang cập nhật'
      : unit.kind === 'SCHOOL'
      ? (unit.data.secretary ?? '').split('(')[0].trim() || 'Đang cập nhật'
      : unit.data.secretary ?? 'Đang cập nhật';

  const baseSecretaryPhone =
    unit.kind === 'KP'
      ? unit.data.secretary?.phone ?? ''
      : unit.kind === 'SCHOOL'
      ? ((unit.data.secretary ?? '').match(/\((\d+)\)/)?.[1] ?? '')
      : '';

  const secretaryName = override?.secretaryName || baseSecretaryName;
  const secretaryPhone = override?.secretaryPhone ?? baseSecretaryPhone;
  const congressTime =
    override?.congressTime ??
    (unit.kind === 'KP' ? unit.data.congress_2026_2027?.time ?? '' : '');
  const congressLocation =
    override?.congressLocation ??
    (unit.kind === 'KP' ? unit.data.congress_2026_2027?.location ?? '' : '');
  const addressText =
    override?.address ??
    (unit.kind === 'KP'
      ? unit.data.secretary?.address ?? ''
      : unit.kind === 'HCSN'
      ? unit.data.address ?? ''
      : '');

  const handleAvatarFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 192;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = Math.max(0, (img.height - minSide) * 0.2);
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        setEditAvatar(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveOverride(unitCode, {
      secretaryName: editSecretary.trim(),
      secretaryPhone: editPhone.trim(),
      memberCount: Number.isFinite(editMemberCount) ? Math.max(0, editMemberCount) : memberCount,
      congressTime: editCongressTime.trim(),
      congressLocation: editCongressLocation.trim(),
      address: editAddress.trim(),
      avatarDataUrl: editAvatar || undefined,
    });
    setIsEditing(false);
    setSavedNotice(true);
    showToast(`Đã lưu cập nhật hồ sơ ${unitCode}`);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs"
        onClick={onClose}
      >
      <div
        className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="flex items-start justify-between gap-3 border-b border-gray-200 bg-[#0056A3] p-5 text-white">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-bold">
                {unitCode}
              </span>
              <span className="rounded-full bg-amber-400/25 px-2.5 py-0.5 text-[10px] font-semibold text-amber-100">
                {isDoanCoSo ? 'Đoàn cơ sở (Có con dấu)' : 'Chi đoàn trực thuộc'}
              </span>
            </div>
            <h3 className="mt-2 text-lg font-bold leading-snug">{unit.data.name}</h3>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {(onPrev || onNext) && (
              <div className="mr-1 flex items-center gap-1 rounded-xl bg-white/10 p-1">
                <button
                  type="button"
                  onClick={onPrev}
                  disabled={!onPrev}
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-white hover:bg-white/20 disabled:opacity-35"
                  title="Đơn vị trước (←)"
                  aria-label="Đơn vị trước"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                {positionLabel && (
                  <span className="px-1 text-[10px] font-bold text-sky-100">
                    {positionLabel}
                  </span>
                )}
                <button
                  type="button"
                  onClick={onNext}
                  disabled={!onNext}
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-white hover:bg-white/20 disabled:opacity-35"
                  title="Đơn vị tiếp theo (→)"
                  aria-label="Đơn vị tiếp theo"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20"
              aria-label="Đóng chi tiết"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 bg-sky-50/70 px-5 py-2.5 text-xs">
          <span className="font-medium text-sky-900">
            {savedNotice
              ? '✓ Đã lưu cập nhật hồ sơ đơn vị!'
              : canEditUnit
              ? isOwnUnit
                ? 'Đơn vị của bạn — được phép tự cập nhật'
                : 'Quyền BTV/TT — được phép chỉnh sửa'
              : 'Hồ sơ Chi đoàn • Thẻ QR điện tử'}
          </span>
          {!isEditing && (
            <div className="flex flex-wrap items-center gap-1.5">
              <Link
                href={`/unit-card?code=${encodeURIComponent(unitCode)}`}
                className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-white px-2.5 py-1.5 font-semibold text-[#0056A3] hover:bg-sky-50"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Trang cá nhân</span>
              </Link>
              <Link
                href={`/map?unit=${encodeURIComponent(unitCode)}`}
                className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1.5 font-semibold text-[#0056A3] hover:bg-sky-100"
              >
                <MapPin className="h-3.5 w-3.5" />
                <span>Bản đồ số</span>
              </Link>
              <button
                type="button"
                onClick={() => setQrOpen(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#0056A3]/30 bg-white px-2.5 py-1.5 font-semibold text-[#0056A3] hover:bg-sky-50"
              >
                <QrCode className="h-3.5 w-3.5" />
                <span>Mã QR</span>
              </button>
              {canEditUnit && (
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#0056A3] px-3 py-1.5 font-semibold text-white hover:bg-[#0070D2]"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>Cập nhật</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Drawer Profile Section Tabs */}
        {!isEditing && (
          <div className="grid grid-cols-3 border-b border-gray-200 bg-white text-[11px] sm:text-xs font-bold">
            <button
              type="button"
              onClick={() => setDrawerTab('info')}
              className={`py-2.5 border-b-2 transition-colors ${
                drawerTab === 'info'
                  ? 'border-[#0056A3] text-[#0056A3]'
                  : 'border-transparent text-gray-500 hover:text-gray-800'
              }`}
            >
              Hồ sơ
            </button>
            <button
              type="button"
              onClick={() => setDrawerTab('deep')}
              className={`py-2.5 border-b-2 transition-colors ${
                drawerTab === 'deep'
                  ? 'border-[#0056A3] text-[#0056A3]'
                  : 'border-transparent text-gray-500 hover:text-gray-800'
              }`}
            >
              Làm được &amp; Tồn tại
            </button>
            <button
              type="button"
              onClick={() => setDrawerTab('feed')}
              className={`py-2.5 border-b-2 inline-flex items-center justify-center gap-1 transition-colors ${
                drawerTab === 'feed'
                  ? 'border-[#0056A3] text-[#0056A3]'
                  : 'border-transparent text-gray-500 hover:text-gray-800'
              }`}
            >
              <MessageCircleHeart className="h-3.5 w-3.5 text-rose-500" />
              <span>
                Bài viết (
                {
                  socialPosts.filter(
                    (p) => (p.author_code || '').toUpperCase() === unitCode.toUpperCase()
                  ).length
                }
                )
              </span>
            </button>
          </div>
        )}

        {/* Drawer Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5 text-xs">
          {!isEditing && drawerTab === 'deep' ? (
            <div className="space-y-4">
              {unit.data.deep_profile_2026 ? (
                <>
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 space-y-2">
                    <p className="font-extrabold text-emerald-800 uppercase text-[11px]">
                      ✓ Đã làm được ({unit.data.deep_profile_2026.achievements.length} nội dung)
                    </p>
                    <ul className="space-y-1.5 text-gray-800">
                      {unit.data.deep_profile_2026.achievements.map((a, i) => (
                        <li key={i} className="flex items-start gap-2 leading-relaxed">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600" />
                          <span>{a}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 space-y-2">
                    <p className="font-extrabold text-amber-900 uppercase text-[11px]">
                      ⚠ Chưa làm được / Tồn tại &amp; Khó khăn ({unit.data.deep_profile_2026.gaps.length})
                    </p>
                    <ul className="space-y-1.5 text-gray-800">
                      {unit.data.deep_profile_2026.gaps.map((g, i) => (
                        <li key={i} className="flex items-start gap-2 leading-relaxed">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600" />
                          <span>{g}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3.5 space-y-1.5">
                    <p className="font-bold text-[#0056A3]">Kế hoạch Tháng 12/2026 &amp; Đầu 2027</p>
                    <p className="text-gray-700 leading-relaxed whitespace-pre-line">
                      {unit.data.deep_profile_2026.next_month_plan}
                    </p>
                  </div>

                  {unit.data.deep_profile_2026.proof_links.length > 0 && (
                    <div className="rounded-xl border border-gray-200 bg-gray-50 p-3.5 space-y-1.5">
                      <p className="font-bold text-gray-800">Link minh chứng thực tế</p>
                      <div className="flex flex-col gap-1">
                        {unit.data.deep_profile_2026.proof_links.map((url, idx) => (
                          <a
                            key={idx}
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0056A3] hover:underline truncate"
                          >
                            <ExternalLink className="h-3 w-3 shrink-0" />
                            <span className="truncate">{url}</span>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {unit.data.deep_profile_2026.suggestions && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3.5 space-y-1">
                      <p className="font-bold text-rose-800">Kiến nghị từ Chi đoàn cơ sở</p>
                      <p className="text-gray-800 whitespace-pre-line leading-relaxed">
                        {unit.data.deep_profile_2026.suggestions}
                      </p>
                    </div>
                  )}

                  {(drawerMembers.length > 0 || drawerLoans.length > 0) && (
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-3">
                        <p className="text-[11px] font-bold text-[#0056A3]">
                          ĐV số hóa: {drawerMembers.length}
                        </p>
                        <p className="text-[10px] text-gray-600 mt-0.5 truncate">
                          {drawerMembers[0]?.full_name || 'Chưa đồng bộ'}
                        </p>
                      </div>
                      <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3">
                        <p className="text-[11px] font-bold text-indigo-800">
                          Vốn NHCSXH: {drawerLoans.length} hộ
                        </p>
                        <p className="text-[10px] text-gray-600 mt-0.5">
                          {drawerLoans.reduce((s, l) => s + l.amount_vnd, 0) > 0
                            ? `${(
                                drawerLoans.reduce((s, l) => s + l.amount_vnd, 0) / 1_000_000
                              ).toLocaleString('vi-VN')} triệu ₫`
                            : 'Chưa phát sinh'}
                        </p>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <p className="text-gray-500">Chưa có hồ sơ đánh giá chuyên sâu cho đơn vị này.</p>
              )}
            </div>
          ) : !isEditing && drawerTab === 'feed' ? (
            <UnitProfileFeed
              unitCode={unitCode}
              unitName={unit.data.name}
              unitAvatar={getUnitAvatar(unitCode, override?.avatarDataUrl)}
              compact
            />
          ) : isEditing ? (
            <form onSubmit={handleSave} className="space-y-3.5">
              <div className="flex items-center gap-3 rounded-xl border border-sky-100 bg-sky-50/60 p-3">
                <AvatarBadge
                  name={editSecretary || secretaryName}
                  src={getUnitAvatar(unitCode, editAvatar || undefined)}
                  size="lg"
                />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <p className="font-semibold text-gray-800">Ảnh đại diện Bí thư (Avatar)</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#0056A3]/30 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0056A3] hover:bg-sky-50">
                      <Upload className="h-3 w-3" />
                      <span>Tải ảnh mới</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarFile}
                        className="hidden"
                      />
                    </label>
                    {editAvatar && (
                      <button
                        type="button"
                        onClick={() => setEditAvatar('')}
                        className="rounded-lg border border-gray-200 bg-white px-2 py-1 text-[11px] font-medium text-gray-600 hover:bg-gray-50"
                      >
                        Dùng mặc định
                      </button>
                    )}
                  </div>
                </div>
              </div>
              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  Bí thư / Phụ trách đơn vị
                </label>
                <input
                  type="text"
                  required
                  value={editSecretary}
                  onChange={(e) => setEditSecretary(e.target.value)}
                  className="w-full rounded-xl border border-gray-300 px-3 py-2.5 focus:border-[#0056A3] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">
                    Số điện thoại
                  </label>
                  <input
                    type="tel"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 px-3 py-2.5 focus:border-[#0056A3] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">
                    Quân số Đoàn viên
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editMemberCount}
                    onChange={(e) => setEditMemberCount(Number(e.target.value))}
                    className="w-full rounded-xl border border-gray-300 px-3 py-2.5 focus:border-[#0056A3] focus:outline-none"
                  />
                </div>
              </div>
              {unit.kind === 'KP' && (
                <>
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">
                      Thời gian Đại hội 2026–2027
                    </label>
                    <input
                      type="text"
                      value={editCongressTime}
                      onChange={(e) => setEditCongressTime(e.target.value)}
                      className="w-full rounded-xl border border-gray-300 px-3 py-2.5 focus:border-[#0056A3] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">
                      Địa điểm Đại hội
                    </label>
                    <input
                      type="text"
                      value={editCongressLocation}
                      onChange={(e) => setEditCongressLocation(e.target.value)}
                      className="w-full rounded-xl border border-gray-300 px-3 py-2.5 focus:border-[#0056A3] focus:outline-none"
                    />
                  </div>
                </>
              )}
              {(unit.kind === 'KP' || unit.kind === 'HCSN') && (
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">
                    Địa chỉ liên hệ / Trụ sở
                  </label>
                  <input
                    type="text"
                    value={editAddress}
                    onChange={(e) => setEditAddress(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 px-3 py-2.5 focus:border-[#0056A3] focus:outline-none"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="rounded-xl border border-gray-200 px-4 py-2 font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0056A3] px-4 py-2 font-semibold text-white hover:bg-[#0070D2]"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Lưu thay đổi</span>
                </button>
              </div>
            </form>
          ) : (
            <>
              {/* Metrics Row */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-sky-100 bg-sky-50/70 p-3.5">
                  <p className="text-[11px] text-gray-500 flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-[#0056A3]" />
                    <span>Quân số Đoàn viên</span>
                  </p>
                  <p className="mt-1 text-xl font-extrabold text-gray-900">
                    {memberCount} ĐV
                  </p>
                  {unit.kind === 'KP' && (
                    <p className="mt-0.5 text-[11px] text-gray-500">
                      Dự Đại hội: {unit.data.congress_member_count} ĐV
                    </p>
                  )}
                  {unit.kind === 'HCSN' && unit.data.total_workers && (
                    <p className="mt-0.5 text-[11px] text-gray-500">
                      Tổng CNLĐ: {unit.data.total_workers.toLocaleString('vi-VN')}
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-3.5">
                  <p className="text-[11px] text-gray-500 flex items-center gap-1.5">
                    <Wallet className="h-3.5 w-3.5 text-emerald-700" />
                    <span>Đoàn phí 6 tháng</span>
                  </p>
                  <p className="mt-1 text-xl font-extrabold text-[#0056A3]">
                    {duesAmount > 0 ? `${duesAmount.toLocaleString('vi-VN')} đ` : 'Theo quy định'}
                  </p>
                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        isDuesPaid
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {isDuesPaid ? 'Đã đối soát nộp' : 'Chưa đối soát'}
                    </span>
                    {canToggleDues && (
                      <button
                        type="button"
                        onClick={() => {
                          onToggleDuesPaid(unitCode);
                          showToast(
                            isDuesPaid
                              ? `Đã chuyển ${unitCode} sang "Chưa đối soát"`
                              : `Đã xác nhận thu đoàn phí 6 tháng cho ${unitCode}`,
                            isDuesPaid ? 'warning' : 'success'
                          );
                        }}
                        className="text-[11px] font-semibold text-[#0056A3] hover:underline"
                      >
                        Đổi
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Điều lệ Rule */}
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-3.5">
                <p className="font-bold text-gray-800 flex items-center gap-1.5">
                  <Building2 className="h-4 w-4 text-[#0056A3]" />
                  <span>Quy chuẩn Bộ máy (Điều lệ Đoàn)</span>
                </p>
                <p className="mt-1 text-gray-600">{bchRule}</p>
              </div>

              {/* Secretary / Contact */}
              <div className="rounded-xl border border-gray-200 p-4 space-y-3">
                <p className="font-bold text-gray-900 text-sm">Thông tin Bí thư / Phụ trách</p>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <AvatarBadge
                      name={secretaryName}
                      src={getUnitAvatar(unitCode, override?.avatarDataUrl)}
                      size="md"
                    />
                    <div className="min-w-0">
                      <p className="font-semibold text-gray-900 text-sm truncate">
                        {secretaryName}
                      </p>
                      {unit.kind === 'SCHOOL' && (
                        <p className="text-[11px] text-gray-500 mt-0.5">
                          Khối: {unit.data.level}
                        </p>
                      )}
                    </div>
                  </div>
                  {secretaryPhone && (
                    <div className="flex items-center gap-1.5">
                      <a
                        href={`tel:${secretaryPhone}`}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-[#0056A3] px-3 py-1.5 font-semibold text-white hover:bg-[#0070D2]"
                      >
                        <Phone className="h-3.5 w-3.5" />
                        <span>Gọi</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => copyText('phone', secretaryPhone)}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1.5 font-semibold text-gray-700 hover:bg-gray-100"
                      >
                        {copiedKey === 'phone' ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        <span>{secretaryPhone}</span>
                      </button>
                    </div>
                  )}
                </div>

                {unit.kind === 'KP' && (
                  <>
                    {canViewSensitive ? (
                      <div className="space-y-2 border-t border-gray-100 pt-3 text-gray-600">
                        <div className="grid grid-cols-2 gap-2">
                          <p>
                            <span className="text-gray-400">Ngày sinh:</span>{' '}
                            <span className="font-medium text-gray-800">
                              {unit.data.secretary.dob || '—'}
                            </span>
                          </p>
                          <p>
                            <span className="text-gray-400">Giới tính:</span>{' '}
                            <span className="font-medium text-gray-800">
                              {unit.data.secretary.gender || '—'}
                            </span>
                          </p>
                        </div>
                        <p className="flex items-start gap-1.5">
                          <GraduationCap className="h-3.5 w-3.5 shrink-0 text-[#0056A3] mt-0.5" />
                          <span>
                            {unit.data.secretary.education} • {unit.data.secretary.degree} • Chính trị:{' '}
                            {unit.data.secretary.political_level}
                          </span>
                        </p>
                        <p className="flex items-start gap-1.5">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0056A3] mt-0.5" />
                          <span>{addressText || 'Đang cập nhật'}</span>
                        </p>
                        {unit.data.secretary.bank_account && (
                          <div className="flex items-center justify-between rounded-lg bg-sky-50 p-2.5 border border-sky-100">
                            <div className="flex items-center gap-2 min-w-0">
                              <CreditCard className="h-4 w-4 shrink-0 text-[#0056A3]" />
                              <div className="min-w-0">
                                <p className="font-bold text-gray-900 truncate">
                                  {unit.data.secretary.bank_account}
                                </p>
                                <p className="text-[11px] text-gray-500">
                                  {unit.data.secretary.bank}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                copyText('bank', unit.data.secretary.bank_account)
                              }
                              className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0056A3] border border-sky-200 hover:bg-sky-100"
                            >
                              {copiedKey === 'bank' ? 'Đã chép' : 'Copy STK'}
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 rounded-lg bg-amber-50 p-2.5 text-[11px] text-amber-800 border border-amber-100">
                        <Shield className="h-4 w-4 shrink-0 text-amber-600" />
                        <span>
                          Thông tin cá nhân nhạy cảm (ngày sinh, địa chỉ, STK ngân hàng) chỉ hiển thị cho Thường trực / BTV hoặc chính đơn vị đó.
                        </span>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Congress / Decision details */}
              {unit.kind === 'KP' && (congressTime || congressLocation) && (
                <div className="rounded-xl border border-gray-200 p-4 space-y-2">
                  <p className="font-bold text-gray-900 flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 text-[#0056A3]" />
                    <span>Đại hội Chi đoàn Nhiệm kỳ 2026–2027</span>
                  </p>
                  <p className="text-gray-600">
                    <span className="font-semibold text-gray-800">Thời gian:</span>{' '}
                    {congressTime}
                  </p>
                  <p className="text-gray-600">
                    <span className="font-semibold text-gray-800">Địa điểm:</span>{' '}
                    {congressLocation}
                  </p>
                </div>
              )}

              {unit.kind === 'HCSN' && (
                <div className="rounded-xl border border-gray-200 p-4 space-y-1.5">
                  <p className="font-bold text-gray-900">Thông tin Tổ chức</p>
                  {addressText && <p className="text-gray-600">Địa chỉ: {addressText}</p>}
                  {typeof unit.data.party_members === 'number' && (
                    <p className="text-gray-600">
                      Đảng viên sinh hoạt: {unit.data.party_members} đ/c
                    </p>
                  )}
                  {unit.data.established_decision && (
                    <p className="text-gray-600">
                      Quyết định: {unit.data.established_decision}
                    </p>
                  )}
                </div>
              )}

              {/* 2026 Youth Project, Rating & Awards */}
              {(unit.data.rating_2026 || unit.data.youth_project_2026 || unit.data.tntt_2026_nominees) && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-2">
                  {unit.data.rating_2026 && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-gray-800">Xếp loại năm 2026:</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          unit.data.rating_2026.includes('Xuất sắc') || unit.data.rating_2026.includes('Bằng khen')
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        ★ {unit.data.rating_2026}
                      </span>
                    </div>
                  )}
                  {unit.data.youth_project_2026 && (
                    <div>
                      <p className="font-bold text-emerald-800">
                        Công trình Thanh niên 2026: {unit.data.youth_project_2026.name}
                      </p>
                      <p className="text-[11px] text-emerald-900/90 mt-0.5">
                        {unit.data.youth_project_2026.description}
                      </p>
                    </div>
                  )}
                  {unit.data.tntt_2026_nominees && unit.data.tntt_2026_nominees.length > 0 && (
                    <div className="pt-1 border-t border-emerald-200/60">
                      <p className="font-bold text-amber-800 text-[11px]">
                        Thanh niên tiên tiến 2026: {unit.data.tntt_2026_nominees.join(' • ')}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
    <UnitQrModal
      isOpen={qrOpen}
      onClose={() => setQrOpen(false)}
      unitCode={unitCode}
      unitName={unit.data.name}
      secretaryName={secretaryName}
      secretaryPhone={secretaryPhone}
      secretaryAvatar={override?.avatarDataUrl}
    />
  </>
  );
}
