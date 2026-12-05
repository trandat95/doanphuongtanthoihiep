'use client';

import React, { Suspense, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Phone,
  MapPin,
  Calendar,
  Users,
  Building2,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import { db } from '@/lib/database';
import { getUnitAvatar } from '@/lib/avatars';
import AvatarBadge from '@/components/common/AvatarBadge';
import { useUnitsStore } from '@/store/unitsStore';

function UnitCardInner() {
  const searchParams = useSearchParams();
  const code = (searchParams.get('code') ?? 'TTH.CD.KP01').toUpperCase();
  const { unitOverrides, hydrateFromNhost } = useUnitsStore();

  useEffect(() => {
    void hydrateFromNhost();
  }, [hydrateFromNhost]);

  const unitInfo = useMemo(() => {
    const ov = unitOverrides[code];
    const kp = db.units.khu_pho_branches.find((u) => u.code.toUpperCase() === code);
    if (kp) {
      return {
        kind: 'KP' as const,
        code: kp.code,
        name: kp.name,
        orgLabel: 'Chi đoàn trực thuộc Đoàn phường',
        members: ov?.memberCount ?? kp.member_count,
        secretary: ov?.secretaryName || kp.secretary?.name || 'Đang cập nhật',
        phone: ov?.secretaryPhone ?? kp.secretary?.phone ?? '',
        meetingTime: ov?.congressTime || kp.congress_2026_2027?.time || 'Sinh hoạt định kỳ hàng tháng',
        meetingLocation:
          ov?.congressLocation || kp.congress_2026_2027?.location || `Văn phòng Khu phố ${kp.kp_number}`,
        avatarOverride: ov?.avatarDataUrl,
      };
    }
    const sch = db.units.school_youth_unions.find((u) => u.code.toUpperCase() === code);
    if (sch) {
      const baseSec = (sch.secretary ?? '').split('(')[0].trim();
      const basePhone = (sch.secretary ?? '').match(/\((\d+)\)/)?.[1] ?? '';
      return {
        kind: 'SCHOOL' as const,
        code: sch.code,
        name: sch.name,
        orgLabel: `Khối Trường học (${sch.level})`,
        members: ov?.memberCount ?? sch.member_count,
        secretary: ov?.secretaryName || baseSec || 'Đang cập nhật',
        phone: ov?.secretaryPhone ?? basePhone,
        meetingTime: 'Theo lịch sinh hoạt Chi đoàn trường',
        meetingLocation: sch.name,
        avatarOverride: ov?.avatarDataUrl,
      };
    }
    const hcsn = db.units.hcsn_llvt_dn_units.find((u) => u.code.toUpperCase() === code);
    if (hcsn) {
      return {
        kind: 'HCSN' as const,
        code: hcsn.code,
        name: hcsn.name,
        orgLabel: hcsn.code.startsWith('TTH.DT.')
          ? 'Đoàn cơ sở Doanh nghiệp'
          : 'Chi đoàn HCSN / LLVT',
        members: ov?.memberCount ?? hcsn.member_count,
        secretary: ov?.secretaryName || hcsn.secretary || 'Đang cập nhật',
        phone: ov?.secretaryPhone ?? '',
        meetingTime: 'Sinh hoạt định kỳ hàng tháng',
        meetingLocation: ov?.address || hcsn.address || db.metadata.address,
        avatarOverride: ov?.avatarDataUrl,
      };
    }
    const ld = db.units.lien_doi_units.find((u) => u.code.toUpperCase() === code);
    if (ld) {
      return {
        kind: 'LD' as const,
        code: ld.code,
        name: ld.name,
        orgLabel: 'Liên đội trực thuộc Hội đồng Đội phường',
        members: ld.pioneers_count,
        secretary: ld.tpt_name ? `GV TPT: ${ld.tpt_name}` : 'Tổng phụ trách Đội',
        phone: '',
        meetingTime: `${ld.chi_doi_count} Chi đội đang sinh hoạt`,
        meetingLocation: ld.name,
        avatarOverride: ov?.avatarDataUrl,
      };
    }
    return null;
  }, [code, unitOverrides]);

  if (!unitInfo) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-2xl bg-white p-6 text-center shadow-lg border border-gray-200">
          <h1 className="text-lg font-bold text-gray-900">Không tìm thấy đơn vị {code}</h1>
          <p className="mt-2 text-xs text-gray-600">
            Vui lòng kiểm tra lại mã QR hoặc quay về cổng thông tin Đoàn phường Tân Thới Hiệp.
          </p>
          <Link
            href="/dashboard"
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#0056A3] px-4 py-2.5 text-xs font-semibold text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Về trang chủ</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#004A8F] via-[#0056A3] to-[#0284C7] p-4 sm:p-8 flex items-center justify-center">
      <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">
        {/* Header Card */}
        <div className="bg-gradient-to-r from-[#0056A3] to-[#0070D2] p-6 text-white text-center">
          <div className="flex items-center justify-center gap-3">
            <img
              src="/images/logo-tth.webp"
              alt="Phường Tân Thới Hiệp"
              className="h-12 w-12 rounded-full bg-white p-1 object-contain shadow-md"
            />
            <img
              src={unitInfo.kind === 'LD' ? '/images/logo-doi.webp' : '/images/logo-doan.webp'}
              alt="Huy hiệu tổ chức"
              className="h-12 w-12 rounded-full bg-white p-1 object-contain shadow-md"
            />
          </div>
          <p className="mt-3 text-[11px] font-semibold uppercase tracking-wider text-sky-100">
            {db.metadata.organization}
          </p>
          <h1 className="mt-1 text-xl font-extrabold">{unitInfo.name}</h1>
          <div className="mt-2 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
            <span>{unitInfo.code}</span>
            <span>•</span>
            <span>{unitInfo.orgLabel}</span>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-sky-100 bg-sky-50 p-3.5">
              <p className="text-[11px] text-gray-500 flex items-center gap-1">
                <Users className="h-3.5 w-3.5 text-[#0056A3]" />
                <span>{unitInfo.kind === 'LD' ? 'Đội viên' : 'Quân số Đoàn viên'}</span>
              </p>
              <p className="mt-1 text-lg font-extrabold text-gray-900">
                {unitInfo.members.toLocaleString('vi-VN')}
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-3.5">
              <p className="text-[11px] text-gray-500 flex items-center gap-1">
                <Building2 className="h-3.5 w-3.5 text-emerald-700" />
                <span>Trạng thái</span>
              </p>
              <p className="mt-1 text-sm font-bold text-emerald-700 flex items-center gap-1">
                <CheckCircle2 className="h-4 w-4" />
                <span>Đang hoạt động</span>
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200 p-4 space-y-3">
            <div className="flex items-center gap-3">
              <AvatarBadge
                name={unitInfo.secretary}
                src={getUnitAvatar(unitInfo.code, unitInfo.avatarOverride)}
                size="lg"
              />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase text-gray-400">
                  Bí thư / Người phụ trách liên hệ
                </p>
                <p className="mt-0.5 text-base font-bold text-gray-900 truncate">
                  {unitInfo.secretary}
                </p>
              </div>
            </div>

            {unitInfo.phone && (
              <a
                href={`tel:${unitInfo.phone}`}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#0056A3] px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#0070D2]"
              >
                <Phone className="h-4 w-4" />
                <span>Gọi ngay Bí thư: {unitInfo.phone}</span>
              </a>
            )}

            <div className="space-y-1.5 border-t border-gray-100 pt-3 text-gray-600">
              <p className="flex items-start gap-2">
                <MapPin className="h-4 w-4 shrink-0 text-[#0056A3] mt-0.5" />
                <span>
                  <strong className="text-gray-800">Địa điểm sinh hoạt:</strong>{' '}
                  {unitInfo.meetingLocation}
                </span>
              </p>
              <p className="flex items-start gap-2">
                <Calendar className="h-4 w-4 shrink-0 text-[#0056A3] mt-0.5" />
                <span>
                  <strong className="text-gray-800">Mốc Đại hội / Sinh hoạt:</strong>{' '}
                  {unitInfo.meetingTime}
                </span>
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-sky-100 bg-sky-50/70 p-4 space-y-1.5 text-gray-700">
            <p className="font-bold text-[#0056A3]">
              Hướng dẫn Thanh niên chuyển sinh hoạt về đơn vị:
            </p>
            <p>
              1. Mở ứng dụng <strong>Thanh niên Việt Nam</strong> → chọn <em>Thông tin đoàn viên</em> → chọn chuyển về <strong>{unitInfo.name}</strong>.
            </p>
            <p>
              2. Liên hệ trực tiếp Bí thư qua SĐT ở trên để ký xác nhận <strong>Sổ Đoàn viên giấy</strong>.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 font-semibold text-[#0056A3] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Cổng thông tin Đoàn phường</span>
            </Link>
            <div className="flex items-center gap-3">
              <Link
                href={`/map?unit=${encodeURIComponent(unitInfo.code)}`}
                className="inline-flex items-center gap-1 font-semibold text-[#0056A3] hover:underline"
              >
                <MapPin className="h-3.5 w-3.5" />
                <span>Bản đồ số</span>
              </Link>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                  unitInfo.meetingLocation + ' Tân Thới Hiệp TP.HCM'
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-gray-600 hover:text-[#0056A3]"
              >
                <span>Tìm đường</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function UnitCardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0056A3] flex items-center justify-center text-white text-sm">
          Đang tải thẻ thông tin đơn vị...
        </div>
      }
    >
      <UnitCardInner />
    </Suspense>
  );
}
