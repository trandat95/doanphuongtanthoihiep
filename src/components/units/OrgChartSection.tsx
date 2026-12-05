'use client';

import React, { useState } from 'react';
import { Phone, ChevronDown, ChevronUp, Users, Building2, Award, GitFork } from 'lucide-react';
import AvatarBadge from '@/components/common/AvatarBadge';
import { getPersonAvatar, getUnitAvatar } from '@/lib/avatars';
import { useUnitsStore } from '@/store/unitsStore';
import { db } from '@/lib/database';

interface OrgChartSectionProps {
  onSelectBlock?: (block: 'Khu phố' | 'Trường học' | 'HCSN & LLVT') => void;
  onGoToLienDoi?: () => void;
  onOpenUnit?: (code: string) => void;
}

export default function OrgChartSection({
  onSelectBlock,
  onGoToLienDoi,
  onOpenUnit,
}: OrgChartSectionProps) {
  const [expanded, setExpanded] = useState(true);
  const [showKpGallery, setShowKpGallery] = useState(false);
  const { unitOverrides } = useUnitsStore();

  const btv = db.leadership.ban_thuong_vu;
  const biThu = btv.find((m) => m.id === 'btv_01') ?? btv[0];
  const phoBiThus = btv.filter((m) => m.id === 'btv_02' || m.id === 'btv_03');
  const otherBtv = btv.filter((m) => m.id === 'btv_04' || m.id === 'btv_05');
  const hddViceChairs = db.leadership.hoi_dong_doi_thuong_truc.slice(1);
  const kpPreviewAvatars = db.units.khu_pho_branches.slice(0, 6);

  return (
    <div className="rounded-2xl border border-sky-200/80 bg-gradient-to-b from-sky-50/70 via-white to-slate-50/60 p-4 sm:p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0056A3] text-white shadow-xs">
            <GitFork className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-gray-900">
              Sơ đồ Bộ máy Tổ chức Đoàn – Hội – Đội Phường Tân Thới Hiệp
            </h3>
            <p className="text-[11px] text-gray-500">
              5 Thường trực · BTV • Hội đồng Đội • Ban Chấp hành • 55 Cơ sở trực thuộc
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="inline-flex items-center gap-1 rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
        >
          <span>{expanded ? 'Thu gọn sơ đồ' : 'Mở rộng sơ đồ'}</span>
          {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
      </div>

      {expanded && (
        <div className="mt-5 space-y-5">
          {/* Level 1: Secretary */}
          {biThu && (
            <div className="flex flex-col items-center">
              <div className="w-full max-w-md rounded-2xl border-2 border-[#0056A3] bg-gradient-to-r from-[#004A8F] via-[#0056A3] to-[#0284C7] p-4 text-white shadow-md">
                <div className="flex items-center gap-3.5">
                  <AvatarBadge
                    name={biThu.full_name}
                    src={getPersonAvatar(biThu.id)}
                    size="lg"
                    bgClass="bg-white/20 text-white"
                  />
                  <div className="min-w-0 flex-1">
                    <span className="inline-block rounded-full bg-amber-400/25 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-200">
                      Bí thư Đoàn phường • {biThu.role_code}
                    </span>
                    <h4 className="mt-1 text-base font-extrabold">{biThu.full_name}</h4>
                    <p className="text-[11px] text-sky-100 line-clamp-2">{biThu.position}</p>
                    {biThu.phone && (
                      <a
                        href={`tel:${biThu.phone}`}
                        className="mt-2 inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/25"
                      >
                        <Phone className="h-3 w-3" />
                        <span>{biThu.phone}</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>
              <div className="h-5 w-0.5 bg-sky-300" />
            </div>
          )}

          {/* Level 2: Deputy Secretaries */}
          <div className="relative">
            <div className="hidden md:block mx-auto w-1/2 border-t-2 border-sky-300" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-w-3xl mx-auto md:pt-3">
              {phoBiThus.map((m) => (
                <div
                  key={m.id}
                  className="rounded-2xl border border-sky-200 bg-white p-3.5 shadow-xs hover:border-[#0056A3]/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <AvatarBadge
                      name={m.full_name}
                      src={getPersonAvatar(m.id)}
                      size="lg"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="inline-block rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-[#0056A3]">
                        {m.id === 'btv_02' ? 'Phó Bí thư TT' : 'Phó Bí thư • CT Hội LHTN'}
                      </span>
                      <h4 className="mt-1 text-sm font-bold text-gray-900">{m.full_name}</h4>
                      <p className="text-[11px] text-gray-500 line-clamp-2">{m.position}</p>
                      {m.phone && (
                        <a
                          href={`tel:${m.phone}`}
                          className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#0056A3] hover:underline"
                        >
                          <Phone className="h-3 w-3" />
                          <span>{m.phone}</span>
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="mx-auto h-5 w-0.5 bg-sky-200" />
          </div>

          {/* Level 3: BTV & Hoị đồng Đội */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {otherBtv.map((m) => (
              <div
                key={m.id}
                className="rounded-xl border border-indigo-100 bg-white p-3 text-xs shadow-2xs flex items-center gap-2.5"
              >
                <AvatarBadge
                  name={m.full_name}
                  src={getPersonAvatar(m.id)}
                  size="md"
                  bgClass="bg-indigo-100 text-indigo-700"
                />
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase text-indigo-600">
                    UV BTV Đoàn
                  </span>
                  <p className="font-bold text-gray-900 truncate">{m.full_name}</p>
                  <p className="text-[10px] text-gray-500 line-clamp-1">{m.position}</p>
                </div>
              </div>
            ))}
            {hddViceChairs.map((m, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-amber-200/80 bg-amber-50/40 p-3 text-xs shadow-2xs flex items-center gap-2.5"
              >
                <AvatarBadge
                  name={m.full_name}
                  src={getPersonAvatar(m.full_name)}
                  size="md"
                  bgClass="bg-amber-100 text-amber-800"
                />
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase text-amber-700">
                    Phó CT HĐ Đội
                  </span>
                  <p className="font-bold text-gray-900 truncate">{m.full_name}</p>
                  {m.phone && (
                    <a
                      href={`tel:${m.phone}`}
                      className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#0056A3]"
                    >
                      <Phone className="h-2.5 w-2.5" />
                      <span>{m.phone}</span>
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Level 4: 4 Subordinate Network Branches with Bí thư Avatars */}
          <div className="border-t border-dashed border-sky-200 pt-4">
            <p className="mb-3 text-center text-[11px] font-bold uppercase tracking-wider text-gray-500">
              Hệ thống 48 Chi đoàn &amp; 7 Liên đội trực thuộc
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <button
                type="button"
                onClick={() => onSelectBlock?.('Khu phố')}
                className="rounded-xl border border-sky-200 bg-white p-3.5 text-left hover:border-[#0056A3] hover:shadow-sm transition-all"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#0056A3] flex items-center gap-1.5">
                    <Building2 className="h-4 w-4" />
                    <span>26 Chi đoàn Khu phố</span>
                  </span>
                  <span className="text-[10px] font-bold text-gray-500">228 ĐV</span>
                </div>
                <div className="mt-2.5 flex items-center justify-between">
                  <div className="flex -space-x-2">
                    {kpPreviewAvatars.map((kp) => (
                      <AvatarBadge
                        key={kp.code}
                        name={kp.secretary.name}
                        src={getUnitAvatar(kp.code)}
                        size="sm"
                      />
                    ))}
                  </div>
                  <span className="text-[11px] font-semibold text-[#0056A3]">+20 KP →</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onSelectBlock?.('Trường học')}
                className="rounded-xl border border-indigo-200 bg-white p-3.5 text-left hover:border-indigo-500 hover:shadow-sm transition-all"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-indigo-700 flex items-center gap-1.5">
                    <Users className="h-4 w-4" />
                    <span>16 Chi đoàn Trường học</span>
                  </span>
                  <span className="text-[10px] font-bold text-gray-500">2.320 ĐV</span>
                </div>
                <div className="mt-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AvatarBadge
                      name="Nguyễn Thị Huế"
                      src={getUnitAvatar('TTH.CD.THLVT')}
                      size="sm"
                    />
                    <span className="text-[11px] text-gray-600 truncate">
                      MN • TH • THCS • THPT
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-indigo-700">Xem →</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onSelectBlock?.('HCSN & LLVT')}
                className="rounded-xl border border-emerald-200 bg-white p-3.5 text-left hover:border-emerald-500 hover:shadow-sm transition-all"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-emerald-700 flex items-center gap-1.5">
                    <Building2 className="h-4 w-4" />
                    <span>6 HCSN · LLVT · DN</span>
                  </span>
                  <span className="text-[10px] font-bold text-gray-500">198 ĐV</span>
                </div>
                <p className="mt-2.5 text-[11px] text-gray-600">
                  Công an, Quân sự, TT DVC, ĐCS Thiên Lộc...
                </p>
              </button>

              <button
                type="button"
                onClick={() => onGoToLienDoi?.()}
                className="rounded-xl border border-amber-200 bg-white p-3.5 text-left hover:border-amber-500 hover:shadow-sm transition-all"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-amber-800 flex items-center gap-1.5">
                    <Award className="h-4 w-4" />
                    <span>7 Liên đội &amp; 7 CLB</span>
                  </span>
                  <span className="text-[10px] font-bold text-gray-500">21.158 em</span>
                </div>
                <p className="mt-2.5 text-[11px] text-gray-600">
                  HĐĐ phường &amp; 798 Hội viên Hội LHTN
                </p>
              </button>
            </div>

            <div className="mt-3 flex justify-center">
              <button
                type="button"
                onClick={() => setShowKpGallery((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-white px-4 py-2 text-xs font-semibold text-[#0056A3] shadow-2xs hover:bg-sky-50"
              >
                <Users className="h-3.5 w-3.5" />
                <span>
                  {showKpGallery
                    ? 'Ẩn danh bạ ảnh 26 Bí thư Khu phố'
                    : 'Xem nhanh danh bạ ảnh 26 Bí thư Khu phố (KP01–KP26)'}
                </span>
                {showKpGallery ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>
            </div>

            {showKpGallery && (
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {db.units.khu_pho_branches.map((kp) => {
                  const ov = unitOverrides[kp.code];
                  const secName = ov?.secretaryName || kp.secretary.name;
                  const secPhone = ov?.secretaryPhone ?? kp.secretary.phone;
                  const avatarSrc = getUnitAvatar(kp.code, ov?.avatarDataUrl);
                  return (
                    <div
                      key={kp.code}
                      onClick={() => onOpenUnit?.(kp.code)}
                      className="cursor-pointer rounded-xl border border-sky-100 bg-white p-2.5 text-xs flex items-center gap-2.5 hover:border-[#0056A3]/50 hover:shadow-xs transition-all"
                    >
                      <AvatarBadge name={secName} src={avatarSrc} size="md" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-bold text-[#0056A3]">
                            KP{String(kp.kp_number).padStart(2, '0')}
                          </span>
                          <span className="text-[10px] text-gray-400">
                            {ov?.memberCount ?? kp.member_count} ĐV
                          </span>
                        </div>
                        <p className="mt-0.5 font-bold text-gray-900 truncate">{secName}</p>
                        {secPhone && (
                          <a
                            href={`tel:${secPhone}`}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#0056A3] hover:underline"
                          >
                            <Phone className="h-2.5 w-2.5" />
                            <span>{secPhone}</span>
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
