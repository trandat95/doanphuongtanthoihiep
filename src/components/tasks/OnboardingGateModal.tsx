'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { usePathname } from 'next/navigation';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  MapPin,
  Phone,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { db } from '@/lib/database';
import { useAuthStore } from '@/store/authStore';
import { useM4Store } from '@/store/m4Store';
import { useUnitsStore } from '@/store/unitsStore';
import { useToastStore } from '@/store/toastStore';
import type { BchDeclarantEntry, SubBranchDeclarantEntry } from '@/types/m4';

interface OnboardingGateModalProps {
  manualOpen?: boolean;
  onCloseManual?: () => void;
}

interface DefaultUnitProfile {
  code: string;
  name: string;
  secretaryName: string;
  secretaryPhone: string;
  officeAddress: string;
  memberCount: number;
}

function resolveUnitProfile(code: string): DefaultUnitProfile | null {
  const kp = db.units.khu_pho_branches.find((item) => item.code === code);
  if (kp) {
    return {
      code: kp.code,
      name: kp.name,
      secretaryName: kp.secretary.name || '',
      secretaryPhone: kp.secretary.phone || '',
      officeAddress: kp.congress_2026_2027?.location || kp.secretary.address || '',
      memberCount: kp.member_count || 0,
    };
  }
  const school = db.units.school_youth_unions.find((item) => item.code === code);
  if (school) {
    const cleanSec = (school.secretary || '').split('(')[0].trim();
    return {
      code: school.code,
      name: school.name,
      secretaryName: cleanSec,
      secretaryPhone: '',
      officeAddress: school.name,
      memberCount: school.member_count || 0,
    };
  }
  const publicEnt = db.units.hcsn_llvt_dn_units.find((item) => item.code === code);
  if (publicEnt) {
    const cleanSec = (publicEnt.secretary || '').split('(')[0].trim();
    return {
      code: publicEnt.code,
      name: publicEnt.name,
      secretaryName: cleanSec,
      secretaryPhone: '',
      officeAddress: publicEnt.address || publicEnt.name,
      memberCount: publicEnt.member_count || 0,
    };
  }
  const lienDoi = db.units.lien_doi_units.find((item) => item.code === code);
  if (lienDoi) {
    return {
      code: lienDoi.code,
      name: lienDoi.name,
      secretaryName: lienDoi.tpt_name || '',
      secretaryPhone: '',
      officeAddress: lienDoi.name,
      memberCount: lienDoi.pioneers_count || 0,
    };
  }
  return null;
}

const DEFAULT_BCH_ROWS: BchDeclarantEntry[] = [
  { name: '', role: 'Bí thư Chi đoàn', phone: '' },
  { name: '', role: 'Phó Bí thư Chi đoàn', phone: '' },
  { name: '', role: 'Ủy viên BCH', phone: '' },
];

export default function OnboardingGateModal({
  manualOpen = false,
  onCloseManual,
}: OnboardingGateModalProps) {
  const pathname = usePathname();
  const { user } = useAuthStore();
  const { onboardingMap, m4Hydrated, upsertOnboarding } = useM4Store();
  const { unitOverrides, updateUnitInfo } = useUnitsStore();
  const { showToast } = useToastStore();

  const currentRole = user?.role ?? 'GUEST';
  const isGatedRole = currentRole === 'CD' || currentRole === 'LD';
  const unitCode = user?.code || '';

  const baseProfile = useMemo(
    () => (unitCode ? resolveUnitProfile(unitCode) : null),
    [unitCode]
  );

  const existingOnboarding = unitCode ? onboardingMap[unitCode] : undefined;
  const existingOverride = unitCode ? unitOverrides[unitCode] : undefined;
  const isAlreadyOnboarded = Boolean(existingOnboarding?.is_onboarded);

  const shouldShowGate =
    isGatedRole &&
    Boolean(unitCode) &&
    m4Hydrated &&
    pathname !== '/login' &&
    pathname !== '/unit-card' &&
    manualOpen;

  const [secretaryName, setSecretaryName] = useState('');
  const [secretaryPhone, setSecretaryPhone] = useState('');
  const [officeAddress, setOfficeAddress] = useState('');
  const [memberCount, setMemberCount] = useState<number>(12);
  const [bchMembers, setBchMembers] = useState<BchDeclarantEntry[]>(DEFAULT_BCH_ROWS);
  const [subBranches, setSubBranches] = useState<SubBranchDeclarantEntry[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!shouldShowGate || !unitCode) return;
    const initSecName =
      existingOnboarding?.secretary_name ||
      existingOverride?.secretaryName ||
      baseProfile?.secretaryName ||
      user?.name ||
      '';
    const initSecPhone =
      existingOnboarding?.secretary_phone ||
      existingOverride?.secretaryPhone ||
      baseProfile?.secretaryPhone ||
      '';
    const initAddress =
      existingOnboarding?.office_address ||
      existingOverride?.address ||
      baseProfile?.officeAddress ||
      '';
    const initCount =
      existingOnboarding?.member_count_declared ??
      existingOverride?.memberCount ??
      baseProfile?.memberCount ??
      12;

    setSecretaryName(initSecName);
    setSecretaryPhone(initSecPhone);
    setOfficeAddress(initAddress);
    setMemberCount(initCount);

    if (existingOnboarding?.bch_members && existingOnboarding.bch_members.length >= 3) {
      setBchMembers(existingOnboarding.bch_members);
    } else {
      setBchMembers([
        { name: initSecName, role: 'Bí thư Chi đoàn', phone: initSecPhone },
        { name: '', role: 'Phó Bí thư Chi đoàn', phone: '' },
        { name: '', role: 'Ủy viên BCH', phone: '' },
      ]);
    }

    setSubBranches(
      existingOnboarding?.sub_branches && existingOnboarding.sub_branches.length > 0
        ? existingOnboarding.sub_branches
        : [{ name: 'Phân chi đoàn 1', memberCount: Math.max(initCount, 0) }]
    );
  }, [shouldShowGate, unitCode, existingOnboarding, existingOverride, baseProfile, user?.name]);

  if (!shouldShowGate) return null;

  const unitName =
    existingOnboarding?.unit_name || baseProfile?.name || user?.unitName || unitCode;

  const isUnderThree = memberCount < 3;
  const isSmallBranch = memberCount >= 3 && memberCount <= 8;
  const isFullBchRequired = memberCount >= 9;

  const handleSyncSubBranches = () => {
    const total = subBranches.reduce((sum, sb) => sum + (Number(sb.memberCount) || 0), 0);
    setMemberCount(total);
    showToast(`Đã đồng bộ tổng số ĐV từ ${subBranches.length} phân chi đoàn: ${total} ĐV`, 'info');
  };

  const handleAddBchRow = () => {
    if (bchMembers.length >= 5) {
      showToast('Điều lệ XIII quy định BCH Chi đoàn tối đa 5 đồng chí', 'warning');
      return;
    }
    setBchMembers((prev) => [...prev, { name: '', role: 'Ủy viên BCH', phone: '' }]);
  };

  const handleRemoveBchRow = (idx: number) => {
    if (bchMembers.length <= 3) {
      showToast('BCH Chi đoàn ≥ 9 ĐV phải có tối thiểu 3 đồng chí', 'warning');
      return;
    }
    setBchMembers((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!secretaryName.trim() || !secretaryPhone.trim() || !officeAddress.trim()) {
      showToast('Vui lòng nhập đầy đủ Họ tên Bí thư/TPT, SĐT và Địa chỉ sinh hoạt', 'warning');
      return;
    }
    if (isFullBchRequired) {
      const filledBch = bchMembers.filter((m) => m.name.trim().length > 0);
      if (filledBch.length < 3) {
        showToast(
          'Chi đoàn ≥ 9 ĐV theo Điều lệ XIII cần khai báo tối thiểu 3 đồng chí BCH',
          'warning'
        );
        return;
      }
    }

    setSaving(true);
    try {
      const cleanSubBranches = subBranches.filter((sb) => sb.name.trim().length > 0);
      const cleanBch = isFullBchRequired
        ? bchMembers.filter((m) => m.name.trim().length > 0)
        : [{ name: secretaryName.trim(), role: currentRole === 'LD' ? 'Tổng phụ trách Đội' : 'Bí thư Chi đoàn', phone: secretaryPhone.trim() }];

      await upsertOnboarding({
        unit_code: unitCode,
        unit_name: unitName,
        is_onboarded: true,
        secretary_name: secretaryName.trim(),
        secretary_phone: secretaryPhone.trim(),
        office_address: officeAddress.trim(),
        member_count_declared: Math.max(0, Number(memberCount) || 0),
        bch_members: cleanBch,
        sub_branches: cleanSubBranches,
        onboarded_by: user?.name || unitCode,
        updated_at: new Date().toISOString(),
      });

      updateUnitInfo(unitCode, {
        secretaryName: secretaryName.trim(),
        secretaryPhone: secretaryPhone.trim(),
        memberCount: Math.max(0, Number(memberCount) || 0),
        address: officeAddress.trim(),
      });

      showToast(
        `Đã hoàn tất Onboarding đơn vị ${unitName} theo Điều lệ XIII & đồng bộ lên Nhost Postgres`,
        'success'
      );
      onCloseManual?.();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-gate-title"
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl my-auto overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#0056A3] to-[#0077CC] px-6 py-4 text-white flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 bg-white/15 rounded-xl shrink-0">
              <ShieldCheck className="w-6 h-6 text-white" />
            </div>
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider bg-white/20 px-2.5 py-0.5 rounded-full mb-1">
                {isAlreadyOnboarded
                  ? 'Cập nhật / Bổ sung hồ sơ đơn vị'
                  : 'Hồ sơ Onboarding đơn vị (Có thể bổ sung sau)'}
              </span>
              <h2 id="onboarding-gate-title" className="text-lg font-bold leading-snug">
                Khai báo Tổ chức & Nhân sự — {unitName}
              </h2>
              <p className="text-xs text-sky-100 mt-0.5">
                Mã đơn vị: <span className="font-mono font-semibold">{unitCode}</span> • Dữ liệu lưu trực tiếp về Ban Thường vụ Đoàn phường Tân Thới Hiệp
              </p>
            </div>
          </div>

          {onCloseManual && (
            <button
              type="button"
              onClick={onCloseManual}
              className="p-1.5 rounded-lg hover:bg-white/20 text-white transition-colors"
              aria-label="Đóng"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5 max-h-[78vh] overflow-y-auto">
          {/* Core Secretary & Member Count */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {currentRole === 'LD' ? 'Họ tên Tổng phụ trách Đội *' : 'Họ tên Bí thư Chi đoàn *'}
              </label>
              <div className="relative">
                <UserCheck className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  required
                  value={secretaryName}
                  onChange={(e) => setSecretaryName(e.target.value)}
                  placeholder="Nhập họ tên đầy đủ"
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#0056A3] focus:border-[#0056A3] outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Số điện thoại / Zalo liên hệ *
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="tel"
                  required
                  value={secretaryPhone}
                  onChange={(e) => setSecretaryPhone(e.target.value)}
                  placeholder="VD: 090xxxxxxx"
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#0056A3] focus:border-[#0056A3] outline-none"
                />
              </div>
            </div>

            <div className="sm:col-span-1">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Địa điểm sinh hoạt / Văn phòng Khu phố *
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  required
                  value={officeAddress}
                  onChange={(e) => setOfficeAddress(e.target.value)}
                  placeholder="Số nhà, đường, tổ dân phố..."
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#0056A3] focus:border-[#0056A3] outline-none"
                />
              </div>
            </div>

            <div className="sm:col-span-1">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tổng số {currentRole === 'LD' ? 'Đội viên / Chi đội' : 'Đoàn viên hiện hữu'} *
              </label>
              <div className="relative">
                <Users className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="number"
                  min={0}
                  max={5000}
                  required
                  value={memberCount}
                  onChange={(e) => setMemberCount(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full pl-9 pr-3 py-2 text-sm font-semibold border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#0056A3] focus:border-[#0056A3] outline-none"
                />
              </div>
            </div>
          </div>

          {/* Charter XIII Dynamic Alert Banner */}
          {isUnderThree && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="text-xs text-rose-800 space-y-1">
                <p className="font-bold text-sm text-rose-900">
                  Cảnh báo Điều lệ Đoàn XIII (&lt; 3 đoàn viên)
                </p>
                <p>
                  Dưới 3 đoàn viên: theo Điều lệ Đoàn XIII không đủ điều kiện thành lập Chi đoàn độc lập, đề nghị sinh hoạt ghép với Chi đoàn liền kề hoặc báo cáo BTV Đoàn phường phân công ghép sinh hoạt.
                </p>
              </div>
            </div>
          )}

          {isSmallBranch && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 flex items-start gap-3">
              <Building2 className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-xs text-amber-900">
                <p className="font-bold">Quy mô 3–8 đoàn viên (Điều lệ XIII)</p>
                <p>
                  Đơn vị có từ 3 đến 8 đoàn viên chỉ bầu trực tiếp <strong>Bí thư Chi đoàn</strong> (hoặc Bí thư & Phó Bí thư nếu cần), chưa lập Ban Chấp hành.
                </p>
              </div>
            </div>
          )}

          {isFullBchRequired && (
            <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#0056A3] flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    Cơ cấu Ban Chấp hành Chi đoàn (Điều lệ XIII: 3–5 đồng chí)
                  </h3>
                  <p className="text-xs text-slate-600">
                    Đơn vị có ≥ 9 đoàn viên bắt buộc khai báo danh sách BCH gồm Bí thư, Phó Bí thư và Ủy viên BCH.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddBchRow}
                  disabled={bchMembers.length >= 5}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#0056A3] text-white hover:bg-[#004482] disabled:opacity-40"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Thêm UV BCH ({bchMembers.length}/5)
                </button>
              </div>

              <div className="space-y-2">
                {bchMembers.map((row, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-white p-2 rounded-lg border border-slate-200"
                  >
                    <input
                      type="text"
                      value={row.name}
                      onChange={(e) =>
                        setBchMembers((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, name: e.target.value } : item))
                        )
                      }
                      placeholder={`Họ tên đ/c #${idx + 1}`}
                      className="sm:col-span-5 px-2.5 py-1.5 text-xs border border-slate-200 rounded-md focus:border-[#0056A3] outline-none"
                    />
                    <select
                      value={row.role}
                      onChange={(e) =>
                        setBchMembers((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, role: e.target.value } : item))
                        )
                      }
                      className="sm:col-span-4 px-2 py-1.5 text-xs border border-slate-200 rounded-md bg-white focus:border-[#0056A3] outline-none"
                    >
                      <option value="Bí thư Chi đoàn">Bí thư Chi đoàn</option>
                      <option value="Phó Bí thư Chi đoàn">Phó Bí thư Chi đoàn</option>
                      <option value="Ủy viên BCH">Ủy viên BCH</option>
                    </select>
                    <div className="sm:col-span-3 flex items-center gap-1.5">
                      <input
                        type="tel"
                        value={row.phone}
                        onChange={(e) =>
                          setBchMembers((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, phone: e.target.value } : item))
                          )
                        }
                        placeholder="SĐT"
                        className="w-full px-2 py-1.5 text-xs border border-slate-200 rounded-md focus:border-[#0056A3] outline-none"
                      />
                      {bchMembers.length > 3 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveBchRow(idx)}
                          className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-md shrink-0"
                          title="Xóa dòng"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Sub-branches & Sync button */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-800">
                  Phân chi đoàn / Tổ đoàn trực thuộc
                </h3>
                <p className="text-xs text-slate-500">
                  Khai báo quân số từng phân chi đoàn hoặc tổ dân phố rồi bấm đồng bộ.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSyncSubBranches}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Đồng bộ tổng ĐV
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSubBranches((prev) => [
                      ...prev,
                      { name: `Phân chi đoàn ${prev.length + 1}`, memberCount: 0 },
                    ])
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-100"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Thêm tổ/phân chi đoàn
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {subBranches.map((sb, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 bg-white p-2 rounded-lg border border-slate-200"
                >
                  <input
                    type="text"
                    value={sb.name}
                    onChange={(e) =>
                      setSubBranches((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, name: e.target.value } : item))
                      )
                    }
                    placeholder="Tên phân chi đoàn..."
                    className="flex-1 min-w-0 px-2.5 py-1.5 text-xs border border-slate-200 rounded-md focus:border-[#0056A3] outline-none"
                  />
                  <input
                    type="number"
                    min={0}
                    value={sb.memberCount}
                    onChange={(e) =>
                      setSubBranches((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, memberCount: Math.max(0, Number(e.target.value) || 0) } : item
                        )
                      )
                    }
                    className="w-16 px-2 py-1.5 text-xs font-semibold text-center border border-slate-200 rounded-md focus:border-[#0056A3] outline-none"
                  />
                  {subBranches.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setSubBranches((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="p-1 text-slate-400 hover:text-rose-600"
                      title="Xóa"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Footer Submit */}
          <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200">
            <p className="text-xs text-slate-500">
              {isAlreadyOnboarded
                ? `Đã cập nhật lần cuối: ${existingOnboarding?.updated_at?.slice(0, 10) || 'Hôm nay'} (Có thể chỉnh sửa bổ sung bất kỳ lúc nào)`
                : 'Không bắt buộc hoàn tất ngay — bạn có thể lưu tạm hoặc bấm "Bổ sung sau".'}
            </p>
            <div className="flex items-center gap-2">
              {onCloseManual && (
                <button
                  type="button"
                  onClick={onCloseManual}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Bổ sung sau
                </button>
              )}
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0056A3] text-white text-sm font-semibold hover:bg-[#004482] disabled:opacity-60 shadow-sm"
              >
                <CheckCircle2 className="w-4 h-4" />
                {saving
                  ? 'Đang đồng bộ Nhost...'
                  : isAlreadyOnboarded
                    ? 'Lưu cập nhật hồ sơ'
                    : 'Lưu hồ sơ Onboarding'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
