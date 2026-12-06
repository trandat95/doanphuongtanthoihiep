'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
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
  X,
  Send,
  Camera,
  HandCoins,
  ShieldCheck,
  CheckSquare,
} from 'lucide-react';
import { db } from '@/lib/database';
import { getUnitAvatar } from '@/lib/avatars';
import { compressImageFileToWebp } from '@/lib/imageWebp';
import { isOpsManagerRole } from '@/lib/geofence';
import AvatarBadge from '@/components/common/AvatarBadge';
import UnitProfileFeed from '@/components/units/UnitProfileFeed';
import { useAuthStore } from '@/store/authStore';
import { useM4Store } from '@/store/m4Store';
import { useToastStore } from '@/store/toastStore';
import { useUnitsStore } from '@/store/unitsStore';

function UnitCardInner() {
  const searchParams = useSearchParams();
  const code = (searchParams.get('code') ?? 'TTH.CD.KP01').toUpperCase();
  const { user } = useAuthStore();
  const { showToast } = useToastStore();
  const { unitOverrides, members, loans, updateUnitInfo, hydrateFromNhost } = useUnitsStore();
  const { socialPosts, upsertSocialPost, hydrateFromNhost: hydrateM4 } = useM4Store();
  const [avatarLightboxOpen, setAvatarLightboxOpen] = useState(false);

  // Quick self-report state from the Chi doan side
  const [reportOpen, setReportOpen] = useState(false);
  const [cttnProgress, setCttnProgress] = useState<'Đang triển khai' | 'Hoàn thành 100%' | 'Cần hỗ trợ'>('Đang triển khai');
  const [reportDetail, setReportDetail] = useState('');
  const [reportMemberCount, setReportMemberCount] = useState<string>('');
  const [reportPhone, setReportPhone] = useState<string>('');
  const [reportImage, setReportImage] = useState<string | undefined>(undefined);
  const [submittingReport, setSubmittingReport] = useState(false);

  useEffect(() => {
    void hydrateFromNhost();
    void hydrateM4();
  }, [hydrateFromNhost, hydrateM4]);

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
        youthProject: kp.youth_project_2026,
        rating2026: kp.rating_2026,
        deputySecretary: undefined as string | undefined,
        tnttNominees: kp.tntt_2026_nominees,
        nhcsxhGroup: kp.nhcsxh_group,
        attendanceSummary: kp.attendance_summary_2026,
        deepProfile: kp.deep_profile_2026,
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
        youthProject: sch.youth_project_2026,
        rating2026: sch.rating_2026,
        deputySecretary: sch.deputy_secretary,
        tnttNominees: sch.tntt_2026_nominees,
        nhcsxhGroup: undefined as string | undefined,
        attendanceSummary: sch.attendance_summary_2026,
        deepProfile: sch.deep_profile_2026,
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
          : hcsn.sector === 'Ngoài nhà nước'
          ? 'Chi đoàn Ngoài nhà nước / DN'
          : 'Chi đoàn HCSN / LLVT',
        members: ov?.memberCount ?? hcsn.member_count,
        secretary: ov?.secretaryName || hcsn.secretary || 'Đang cập nhật',
        phone: ov?.secretaryPhone ?? '',
        meetingTime: 'Sinh hoạt định kỳ hàng tháng',
        meetingLocation: ov?.address || hcsn.address || db.metadata.address,
        youthProject: hcsn.youth_project_2026,
        rating2026: hcsn.rating_2026,
        deputySecretary: hcsn.deputy_secretary,
        tnttNominees: hcsn.tntt_2026_nominees,
        nhcsxhGroup: undefined as string | undefined,
        attendanceSummary: hcsn.attendance_summary_2026,
        deepProfile: hcsn.deep_profile_2026,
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
        youthProject: undefined,
        rating2026: 'Liên đội Hoàn thành Xuất sắc',
        deputySecretary: undefined as string | undefined,
        tnttNominees: undefined as string[] | undefined,
        nhcsxhGroup: undefined as string | undefined,
        attendanceSummary: undefined,
        deepProfile: undefined,
        avatarOverride: ov?.avatarDataUrl,
      };
    }
    if (code === 'TTH.BTV' || code.startsWith('BTV') || code === 'TTH.PBT.DU') {
      return {
        kind: 'HCSN' as const,
        code,
        name: 'Ban Chấp hành / Ban Thường vụ Đoàn phường Tân Thới Hiệp',
        orgLabel: 'Cơ quan Thường trực Điều hành Đoàn phường',
        members: db.metadata.administrative_context.total_union_members,
        secretary: 'Phạm Hữu Lộc (Bí thư Đoàn phường)',
        phone: '0938603982',
        meetingTime: 'Điều hành thường xuyên các cơ sở Đoàn – Đội',
        meetingLocation: db.metadata.address,
        youthProject: undefined,
        rating2026: 'Bằng khen Thành Đoàn TP.HCM 2026',
        deputySecretary: 'Võ Thị Thùy Dương & Huỳnh Công Luận',
        tnttNominees: undefined as string[] | undefined,
        nhcsxhGroup: undefined as string | undefined,
        attendanceSummary: undefined,
        deepProfile: undefined,
        avatarOverride: undefined,
      };
    }
    return null;
  }, [code, unitOverrides]);

  const unitPostCount = useMemo(
    () =>
      socialPosts.filter((p) => (p.author_code || '').toUpperCase() === code).length,
    [socialPosts, code]
  );

  const unitMembers = useMemo(
    () => members.filter((m) => (m.unit_code || '').toUpperCase() === code),
    [members, code]
  );

  const unitLoans = useMemo(
    () => loans.filter((l) => (l.unit_code || '').toUpperCase() === code),
    [loans, code]
  );

  const canSelfReport = Boolean(
    user &&
      (((user.role === 'CD' || user.role === 'LD') && user.code.toUpperCase() === code) ||
        isOpsManagerRole(user.role) ||
        user.role === 'BCH')
  );

  const handleSubmitQuickReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unitInfo || !user) return;
    const trimmed = reportDetail.trim();
    if (!trimmed) {
      showToast('Vui lòng nhập nội dung tiến độ hoặc kiến nghị của Chi đoàn', 'warning');
      return;
    }
    setSubmittingReport(true);
    try {
      const nextCount = Number(reportMemberCount);
      const nextPhone = reportPhone.trim();
      if ((Number.isFinite(nextCount) && nextCount > 0) || nextPhone) {
        updateUnitInfo(unitInfo.code, {
          ...(Number.isFinite(nextCount) && nextCount > 0 ? { memberCount: nextCount } : {}),
          ...(nextPhone ? { secretaryPhone: nextPhone } : {}),
        });
      }

      const cttnName = unitInfo.youthProject?.name
        ? ` (${unitInfo.youthProject.name})`
        : '';
      await upsertSocialPost({
        id: `post-report-${unitInfo.code.toLowerCase()}-${Date.now()}`,
        author_code: unitInfo.code,
        author_name: user.name || unitInfo.secretary,
        author_unit: unitInfo.name,
        author_role: user.role,
        category: 'Công trình Thanh niên',
        title: `Cập nhật từ cơ sở [${cttnProgress}]${cttnName}`,
        content: trimmed,
        image_url: reportImage,
        location: unitInfo.meetingLocation,
        likes: [],
        comments: [],
        created_at: new Date().toISOString(),
      });

      setReportDetail('');
      setReportImage(undefined);
      setReportOpen(false);
      showToast('Đã cập nhật báo cáo Chi đoàn và đồng bộ lên Tường hoạt động!', 'success');
    } finally {
      setSubmittingReport(false);
    }
  };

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
    <div className="min-h-screen bg-slate-100 pb-10">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-gray-200 bg-white/95 backdrop-blur px-4 py-2.5">
        <div className="mx-auto max-w-5xl flex items-center justify-between gap-2 text-xs">
          <Link
            href="/feed"
            className="inline-flex items-center gap-1.5 font-bold text-[#0056A3] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Mạng xã hội Chi đoàn</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/units"
              className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 font-semibold text-gray-700 hover:bg-gray-100"
            >
              Danh sách 55 Đơn vị
            </Link>
            <Link
              href="/dashboard"
              className="rounded-lg bg-[#0056A3] px-3 py-1.5 font-bold text-white hover:bg-[#004480]"
            >
              Trang chủ
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-3 sm:px-6 pt-4 space-y-5">
        {/* Facebook-Style Cover & Profile Header */}
        <section className="overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-sm">
          <div className="relative h-36 sm:h-48 bg-gradient-to-r from-[#004480] via-[#0056A3] to-[#0284C7] p-4 sm:p-6 flex items-start justify-between">
            <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-sky-100 backdrop-blur-xs">
              {db.metadata.organization}
            </span>
            <div className="flex items-center gap-2">
              <img
                src="/images/logo-tth.webp"
                alt="Phường Tân Thới Hiệp"
                className="h-10 w-10 rounded-full bg-white p-0.5 object-contain shadow"
              />
              <img
                src={unitInfo.kind === 'LD' ? '/images/logo-doi.webp' : '/images/logo-doan.webp'}
                alt="Huy hiệu tổ chức"
                className="h-10 w-10 rounded-full bg-white p-0.5 object-contain shadow"
              />
            </div>
          </div>

          <div className="px-4 sm:px-6 pb-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-2 sm:pt-3">
              <div className="flex flex-col sm:flex-row sm:items-end gap-3 sm:gap-4 min-w-0">
                <button
                  type="button"
                  onClick={() => setAvatarLightboxOpen(true)}
                  title="Bấm để phóng to ảnh đại diện"
                  className="-mt-14 sm:-mt-16 shrink-0 rounded-full ring-4 ring-white bg-white shadow-lg w-fit hover:scale-105 transition-transform focus:outline-none"
                >
                  <AvatarBadge
                    name={unitInfo.secretary}
                    src={getUnitAvatar(unitInfo.code, unitInfo.avatarOverride)}
                    size="xl"
                  />
                </button>
                <div className="min-w-0 pt-1">
                  <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900 leading-tight">
                    {unitInfo.name}
                  </h1>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-600">
                    <span className="rounded-full bg-sky-50 border border-sky-200 px-2.5 py-0.5 font-bold text-[#0056A3]">
                      {unitInfo.code}
                    </span>
                    {unitInfo.rating2026 && (
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold border ${
                          unitInfo.rating2026.includes('Xuất sắc') || unitInfo.rating2026.includes('Bằng khen')
                            ? 'bg-amber-50 border-amber-200 text-amber-800'
                            : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                        }`}
                      >
                        ★ {unitInfo.rating2026}
                      </span>
                    )}
                    <span>•</span>
                    <span className="font-medium">{unitInfo.orgLabel}</span>
                    <span>•</span>
                    <span className="font-bold text-gray-800">
                      {unitPostCount} bài viết đã đăng
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {unitInfo.phone && (
                  <a
                    href={`tel:${unitInfo.phone}`}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#0056A3] px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#004480]"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    <span>Gọi: {unitInfo.phone}</span>
                  </a>
                )}
                <Link
                  href={`/map?unit=${encodeURIComponent(unitInfo.code)}`}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-100"
                >
                  <MapPin className="h-3.5 w-3.5 text-[#0056A3]" />
                  <span>Xem Bản đồ</span>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Two-column Profile Layout: Left Intro / Right Timeline Feed */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Intro Column */}
          <aside className="lg:col-span-5 space-y-4 text-xs lg:sticky lg:top-16">
            <div className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5 shadow-2xs space-y-4">
              <h2 className="text-sm font-extrabold text-gray-900 uppercase tracking-wider">
                Giới thiệu Đơn vị
              </h2>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-sky-100 bg-sky-50 p-3">
                  <p className="text-[11px] text-gray-500 flex items-center gap-1">
                    <Users className="h-3.5 w-3.5 text-[#0056A3]" />
                    <span>{unitInfo.kind === 'LD' ? 'Đội viên' : 'Quân số ĐV'}</span>
                  </p>
                  <p className="mt-1 text-lg font-extrabold text-gray-900">
                    {unitInfo.members.toLocaleString('vi-VN')}
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-3">
                  <p className="text-[11px] text-gray-500 flex items-center gap-1">
                    <Building2 className="h-3.5 w-3.5 text-emerald-700" />
                    <span>Trạng thái</span>
                  </p>
                  <p className="mt-1 text-xs sm:text-sm font-bold text-emerald-700 flex items-center gap-1">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>Đang hoạt động</span>
                  </p>
                </div>
              </div>

              <div className="space-y-2 border-t border-gray-100 pt-3 text-gray-600">
                <p>
                  <strong className="text-gray-800">Phụ trách / Bí thư:</strong>{' '}
                  {unitInfo.secretary}
                </p>
                {unitInfo.deputySecretary && (
                  <p>
                    <strong className="text-gray-800">Phó Bí thư / Phụ trách thêm:</strong>{' '}
                    {unitInfo.deputySecretary}
                  </p>
                )}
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
                {unitInfo.attendanceSummary && (
                  <p className="text-gray-600">
                    <strong className="text-gray-800">Tham gia &amp; Điểm danh 2026:</strong>{' '}
                    {unitInfo.attendanceSummary.total_attended} kỳ
                    {unitInfo.attendanceSummary.monthly_report_nov ? ' • Đã nộp BC tháng 11' : ''}
                  </p>
                )}
              </div>

              {unitInfo.tnttNominees && unitInfo.tnttNominees.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 space-y-1 text-gray-700">
                  <p className="font-bold text-amber-800">
                    Gương Thanh niên tiên tiến làm theo lời Bác 2026
                  </p>
                  <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-amber-900">
                    {unitInfo.tnttNominees.map((nom, i) => (
                      <li key={i}>{nom}</li>
                    ))}
                  </ul>
                </div>
              )}

              {unitInfo.nhcsxhGroup && (
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3.5 text-[11px] text-indigo-900">
                  <strong className="block font-bold text-indigo-800 mb-0.5">
                    Ủy thác Vay vốn NHCSXH:
                  </strong>
                  <span>{unitInfo.nhcsxhGroup}</span>
                </div>
              )}

              {unitLoans.length > 0 && (
                <div className="rounded-xl border border-indigo-200 bg-white p-3.5 space-y-2 text-[11px]">
                  <p className="font-bold text-indigo-800 flex items-center gap-1.5">
                    <HandCoins className="h-3.5 w-3.5" />
                    <span>Hồ sơ Vay vốn NHCSXH tại đơn vị ({unitLoans.length} hộ)</span>
                  </p>
                  <div className="space-y-1.5">
                    {unitLoans.map((loan) => (
                      <div
                        key={loan.id}
                        className="rounded-lg bg-indigo-50/60 border border-indigo-100 px-2.5 py-1.5 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-gray-800 truncate">{loan.borrower_name}</p>
                          <p className="text-[10px] text-gray-500 truncate">{loan.purpose}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-bold text-indigo-700">
                            {(loan.amount_vnd / 1_000_000).toLocaleString('vi-VN')} tr₫
                          </p>
                          <p className="text-[10px] text-emerald-700">{loan.status}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {unitMembers.length > 0 && (
                <div className="rounded-xl border border-sky-200 bg-white p-3.5 space-y-2 text-[11px]">
                  <p className="font-bold text-[#0056A3] flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>Đoàn viên / Nòng cốt đã số hóa ({unitMembers.length})</span>
                  </p>
                  <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                    {unitMembers.slice(0, 10).map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 border border-slate-100 px-2.5 py-1.5"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-gray-800 truncate">{m.full_name}</p>
                          <p className="text-[10px] text-gray-500">
                            {m.status}
                            {m.is_party_member ? ' • Đảng viên' : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {m.is_outstanding && (
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                              Tiêu biểu
                            </span>
                          )}
                          {m.paper_book_synced && (
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                              Đã đồng bộ sổ
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {unitInfo.youthProject && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 space-y-1 text-gray-700">
                  <p className="font-bold text-emerald-800">
                    Công trình Thanh niên 2026: {unitInfo.youthProject.name}
                  </p>
                  <p className="text-[11px] leading-relaxed text-emerald-900/90">
                    {unitInfo.youthProject.description}
                  </p>
                </div>
              )}

              <div className="rounded-xl border border-sky-100 bg-sky-50/70 p-3.5 space-y-1 text-gray-700">
                <p className="font-bold text-[#0056A3]">
                  Hướng dẫn chuyển sinh hoạt về đơn vị:
                </p>
                <p>
                  1. Mở app <strong>Thanh niên Việt Nam</strong> → chọn chuyển về <strong>{unitInfo.name}</strong>.
                </p>
                <p>2. Liên hệ Bí thư qua SĐT để ký xác nhận Sổ Đoàn giấy.</p>
              </div>

              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                  unitInfo.meetingLocation + ' Tân Thới Hiệp TP.HCM'
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-gray-50 py-2 font-semibold text-gray-700 hover:bg-gray-100"
              >
                <span>Mở chỉ đường Google Maps</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </aside>

          {/* Right Facebook-style Timeline Column + Deep Evaluation */}
          <main className="lg:col-span-7 space-y-5">
            {unitInfo.deepProfile && (
              <section className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5 shadow-2xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
                  <div>
                    <h2 className="text-sm sm:text-base font-extrabold text-gray-900">
                      Hồ sơ Chuyên sâu Năm 2026: Làm được &amp; Tồn tại
                    </h2>
                    <p className="text-[11px] text-gray-500">
                      Tổng hợp từ Báo cáo cơ sở, Điểm danh giao ban, Khảo sát CĐS &amp; Hồ sơ Thi đua 2026
                    </p>
                  </div>
                  <span className="rounded-full bg-sky-50 border border-sky-200 px-2.5 py-0.5 text-[10px] font-bold text-[#0056A3]">
                    {unitInfo.deepProfile.achievements.length} đạt • {unitInfo.deepProfile.gaps.length} lưu ý
                  </span>
                </div>

                {/* Đã làm được */}
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 space-y-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-800">
                    ✓ Những nội dung đã làm được
                  </h3>
                  <ul className="space-y-1.5 text-xs text-gray-800">
                    {unitInfo.deepProfile.achievements.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2 leading-relaxed">
                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Chưa làm được / Tồn tại / Khó khăn */}
                <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5 space-y-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-900">
                    ⚠ Những mặt chưa làm được, tồn tại &amp; khó khăn thực tế
                  </h3>
                  <ul className="space-y-1.5 text-xs text-gray-800">
                    {unitInfo.deepProfile.gaps.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2 leading-relaxed">
                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Phương hướng & Link minh chứng gốc */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl border border-sky-100 bg-sky-50/60 p-3 space-y-1">
                    <p className="font-bold text-[#0056A3]">Phương hướng Tháng 12/2026 &amp; Đầu 2027</p>
                    <p className="text-gray-700 leading-relaxed whitespace-pre-line">
                      {unitInfo.deepProfile.next_month_plan}
                    </p>
                  </div>
                  <div className="rounded-xl border border-gray-200 bg-gray-50 p-3 space-y-1.5">
                    <p className="font-bold text-gray-800">
                      Link minh chứng gốc ({unitInfo.deepProfile.proof_links.length})
                    </p>
                    {unitInfo.deepProfile.proof_links.length > 0 ? (
                      <div className="flex flex-col gap-1">
                        {unitInfo.deepProfile.proof_links.slice(0, 5).map((url, idx) => {
                          let host = 'facebook.com';
                          try {
                            host = new URL(url).hostname;
                          } catch {}
                          return (
                            <a
                              key={idx}
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0056A3] hover:underline truncate"
                            >
                              <ExternalLink className="h-3 w-3 shrink-0" />
                              <span className="truncate">Minh chứng #{idx + 1} ({host})</span>
                            </a>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-[11px] text-gray-500">
                        Chưa đính kèm link Facebook/Drive trong báo cáo tháng 11.
                      </p>
                    )}
                    {unitInfo.deepProfile.suggestions && (
                      <p className="pt-1 border-t border-gray-200 text-[11px] text-rose-700">
                        <strong>Kiến nghị cơ sở:</strong> {unitInfo.deepProfile.suggestions}
                      </p>
                    )}
                  </div>
                </div>
              </section>
            )}

            <UnitProfileFeed
              unitCode={unitInfo.code}
              unitName={unitInfo.name}
              unitAvatar={getUnitAvatar(unitInfo.code, unitInfo.avatarOverride)}
            />

            {canSelfReport && (
              <section className="rounded-2xl border border-sky-200 bg-white p-4 sm:p-5 shadow-2xs space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#0056A3] flex items-center gap-1.5">
                      <CheckSquare className="h-4 w-4" />
                      <span>Cập nhật nhanh từ phía Chi đoàn</span>
                    </h3>
                    <p className="text-[11px] text-gray-500">
                      Cập nhật tiến độ Công trình Thanh niên, khó khăn – kiến nghị &amp; quân số thực tế gửi Đoàn phường
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setReportMemberCount(String(unitInfo.members || ''));
                      setReportPhone(unitInfo.phone || '');
                      setReportOpen((v) => !v);
                    }}
                    className="shrink-0 rounded-xl bg-[#0056A3] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#004480]"
                  >
                    {reportOpen ? 'Đóng biểu mẫu' : 'Cập nhật ngay'}
                  </button>
                </div>

                {reportOpen && (
                  <form onSubmit={handleSubmitQuickReport} className="space-y-3 border-t border-gray-100 pt-3 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block font-semibold text-gray-700 mb-1">
                          Tiến độ Công trình TN
                        </label>
                        <select
                          value={cttnProgress}
                          onChange={(e) =>
                            setCttnProgress(
                              e.target.value as 'Đang triển khai' | 'Hoàn thành 100%' | 'Cần hỗ trợ'
                            )
                          }
                          className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 font-semibold outline-none focus:border-[#0056A3]"
                        >
                          <option value="Đang triển khai">Đang triển khai</option>
                          <option value="Hoàn thành 100%">Hoàn thành 100%</option>
                          <option value="Cần hỗ trợ">Gặp khó khăn / Cần hỗ trợ</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold text-gray-700 mb-1">
                          Quân số ĐV hiện tại
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={reportMemberCount}
                          onChange={(e) => setReportMemberCount(e.target.value)}
                          className="w-full rounded-xl border border-gray-200 px-3 py-2 outline-none focus:border-[#0056A3]"
                          placeholder="Ví dụ: 12"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-gray-700 mb-1">
                          SĐT Bí thư liên hệ
                        </label>
                        <input
                          type="tel"
                          value={reportPhone}
                          onChange={(e) => setReportPhone(e.target.value)}
                          className="w-full rounded-xl border border-gray-200 px-3 py-2 outline-none focus:border-[#0056A3]"
                          placeholder="09xx..."
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">
                        Nội dung thực hiện, số liệu hoặc Kiến nghị cụ thể *
                      </label>
                      <textarea
                        rows={3}
                        required
                        value={reportDetail}
                        onChange={(e) => setReportDetail(e.target.value)}
                        placeholder="Ví dụ: Chi đoàn đã hoàn thành gắn 20 bảng tuyên truyền PCCC tại hẻm 142; kiến nghị Đoàn phường hỗ trợ thêm phôi sổ Đoàn..."
                        className="w-full rounded-xl border border-gray-200 px-3 py-2 outline-none focus:border-[#0056A3]"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 font-semibold text-gray-700 hover:bg-gray-100">
                        <Camera className="h-4 w-4 text-[#0056A3]" />
                        <span>{reportImage ? 'Đã đính kèm ảnh WebP' : 'Đính kèm ảnh minh chứng'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (ev) => {
                            const f = ev.target.files?.[0];
                            if (!f) return;
                            try {
                              const dataUrl = await compressImageFileToWebp(f, 900, 0.8);
                              setReportImage(dataUrl);
                              showToast('Đã nén ảnh minh chứng sang WebP', 'success');
                            } catch {
                              showToast('Không thể đọc file ảnh', 'warning');
                            }
                          }}
                        />
                      </label>
                      <button
                        type="submit"
                        disabled={submittingReport}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#0056A3] px-4 py-2 font-bold text-white hover:bg-[#004480] disabled:opacity-50"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>{submittingReport ? 'Đang gửi...' : 'Gửi Báo cáo & Đăng tường'}</span>
                      </button>
                    </div>
                  </form>
                )}
              </section>
            )}
          </main>
        </div>
      </div>

      {/* Enlarged Profile Avatar Modal */}
      {avatarLightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/90 flex items-center justify-center p-4"
          onClick={() => setAvatarLightboxOpen(false)}
        >
          <div
            className="max-w-md w-full rounded-2xl bg-slate-900/80 p-4 text-center space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between text-white">
              <p className="text-sm font-bold truncate">
                {unitInfo.name} • {unitInfo.secretary}
              </p>
              <button
                type="button"
                onClick={() => setAvatarLightboxOpen(false)}
                className="rounded-lg bg-white/10 p-1.5 hover:bg-white/20"
                aria-label="Đóng"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {getUnitAvatar(unitInfo.code, unitInfo.avatarOverride) ? (
              <img
                src={getUnitAvatar(unitInfo.code, unitInfo.avatarOverride)}
                alt={unitInfo.secretary}
                className="mx-auto max-h-[70vh] w-full rounded-2xl object-contain bg-black"
              />
            ) : (
              <div className="flex justify-center py-8">
                <AvatarBadge name={unitInfo.secretary} size="2xl" />
              </div>
            )}
          </div>
        </div>
      )}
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
