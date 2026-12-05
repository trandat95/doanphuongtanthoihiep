'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { X, Trophy, Award, Phone, Search, ExternalLink } from 'lucide-react';
import AvatarBadge from '@/components/common/AvatarBadge';
import {
  getNgttbAvatar,
  getPersonAvatar,
  NGTTB_DRIVE_HOA_MAI_2,
} from '@/lib/avatars';
import { db } from '@/lib/database';
import { NGTTB_REGULATION_DRIVE_URL } from '@/lib/driveExtras';

interface AwardsModalProps {
  isOpen: boolean;
  initialTab?: 'thanh_doan' | 'ngttb';
  onClose: () => void;
}

export default function AwardsModal({
  isOpen,
  initialTab = 'thanh_doan',
  onClose,
}: AwardsModalProps) {
  const [tab, setTab] = useState<'thanh_doan' | 'ngttb'>(initialTab);
  const [search, setSearch] = useState('');
  const [rankFilter, setRankFilter] = useState<'Tất cả' | 'A' | 'C'>('Tất cả');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const filteredNgttb = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.award_nominations_2026.nha_giao_tre_tieu_bieu_2026_candidates.filter(
      (c) => {
        if (rankFilter !== 'Tất cả' && c.rank !== rankFilter) return false;
        if (!q) return true;
        return (
          c.name.toLowerCase().includes(q) ||
          c.code.toLowerCase().includes(q) ||
          c.school.toLowerCase().includes(q)
        );
      }
    );
  }, [search, rankFilter]);

  if (!isOpen) return null;

  const collectives = db.award_nominations_2026.thanh_doan_commendation_collectives;
  const individuals = db.award_nominations_2026.thanh_doan_commendation_individuals;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between bg-[#0056A3] px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <Trophy className="h-5 w-5 text-amber-300" />
            <div>
              <h3 className="text-sm sm:text-base font-bold">
                Chi tiết Đề xuất Khen thưởng &amp; Danh hiệu năm 2026
              </h3>
              <p className="text-[11px] text-sky-100">
                Dữ liệu tổng hợp trình Thành Đoàn TP. Hồ Chí Minh
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-white/80 hover:bg-white/15"
            aria-label="Đóng"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 bg-gray-50 px-5 py-3">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTab('thanh_doan')}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                tab === 'thanh_doan'
                  ? 'bg-[#0056A3] text-white'
                  : 'bg-white border border-gray-200 text-gray-700 hover:bg-sky-50'
              }`}
            >
              Bằng khen Thành Đoàn ({collectives.length} TT • {individuals.length} CN)
            </button>
            <button
              type="button"
              onClick={() => setTab('ngttb')}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                tab === 'ngttb'
                  ? 'bg-[#0056A3] text-white'
                  : 'bg-white border border-gray-200 text-gray-700 hover:bg-sky-50'
              }`}
            >
              Nhà giáo trẻ tiêu biểu ({db.award_nominations_2026.nha_giao_tre_tieu_bieu_2026_candidates.length})
            </button>
          </div>
          <a
            href={NGTTB_REGULATION_DRIVE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0056A3] hover:underline"
          >
            <span>Quy chế NGTTB (Drive)</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 text-xs space-y-4">
          {tab === 'thanh_doan' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl border border-sky-100 bg-sky-50/50 p-4 space-y-2.5">
                <h4 className="font-bold text-[#0056A3] text-sm flex items-center gap-1.5">
                  <Award className="h-4 w-4" />
                  <span>12 Tập thể đề xuất Bằng khen</span>
                </h4>
                <ol className="space-y-1.5">
                  {collectives.map((name, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2 rounded-lg bg-white px-3 py-2 border border-sky-100"
                    >
                      <span className="font-bold text-[#0056A3]">{i + 1}.</span>
                      <span className="font-medium text-gray-800">{name}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="rounded-xl border border-amber-100 bg-amber-50/50 p-4 space-y-2.5">
                <h4 className="font-bold text-amber-800 text-sm flex items-center gap-1.5">
                  <Trophy className="h-4 w-4" />
                  <span>8 Cá nhân đề xuất Bằng khen</span>
                </h4>
                <div className="space-y-2">
                  {individuals.map((person, i) => (
                    <div
                      key={i}
                      className="rounded-lg bg-white px-3 py-2 border border-amber-100 flex items-center gap-2.5"
                    >
                      <AvatarBadge
                        name={person.name}
                        src={getPersonAvatar(person.name)}
                        size="sm"
                        bgClass="bg-amber-100 text-amber-800"
                      />
                      <div className="min-w-0">
                        <p className="font-bold text-gray-900">
                          {i + 1}. {person.name}
                        </p>
                        <p className="text-[11px] text-gray-600 mt-0.5">{person.role}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-2 justify-between">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Tìm tên giáo viên, mã NGT2026, tên trường..."
                    className="min-h-[38px] w-full rounded-xl border border-gray-200 bg-gray-50 pl-9 pr-3 text-xs focus:border-[#0056A3] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="flex gap-1.5">
                  {(['Tất cả', 'A', 'C'] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRankFilter(r)}
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                        rankFilter === r
                          ? 'bg-[#0056A3] text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {r === 'Tất cả' ? 'Tất cả' : `Rank ${r}`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-gray-200">
                <table className="w-full text-left">
                  <thead className="bg-gray-50 text-gray-500 border-b border-gray-200">
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">Mã hồ sơ</th>
                      <th className="py-2.5 px-3 font-semibold">Họ và tên</th>
                      <th className="py-2.5 px-3 font-semibold">Đơn vị công tác</th>
                      <th className="py-2.5 px-3 font-semibold">Xếp loại</th>
                      <th className="py-2.5 px-3 font-semibold">Liên hệ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredNgttb.map((c) => (
                      <tr key={c.code} className="hover:bg-sky-50/40">
                        <td className="py-2.5 px-3 font-bold text-[#0056A3] whitespace-nowrap">
                          {c.code}
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-gray-900">
                          <div className="flex items-center gap-2.5">
                            <AvatarBadge
                              name={c.name}
                              src={getNgttbAvatar(c.code, c.name)}
                              size="sm"
                            />
                            <div>
                              <span>{c.name}</span>
                              {c.dob && (
                                <span className="block text-[10px] font-normal text-gray-400">
                                  NS: {c.dob}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-gray-700">{c.school}</td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              c.rank === 'A'
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            Rank {c.rank}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {c.phone && (
                            <a
                              href={`tel:${c.phone}`}
                              className="inline-flex items-center gap-1 font-semibold text-[#0056A3] hover:underline"
                            >
                              <Phone className="h-3 w-3" />
                              <span>{c.phone}</span>
                            </a>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="rounded-xl border border-sky-100 bg-sky-50/50 p-3.5 space-y-2.5">
                <p className="text-[11px] font-bold text-[#0056A3]">
                  Hồ sơ ảnh chân dung bổ sung từ Google Drive (Trường Mầm non Hoa Mai 2)
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {NGTTB_DRIVE_HOA_MAI_2.map((item) => (
                    <div
                      key={item.code}
                      className="flex items-center gap-2 rounded-lg bg-white p-2 border border-sky-100"
                    >
                      <AvatarBadge name={item.name} src={item.src} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-[11px] font-bold text-gray-900">
                          {item.name}
                        </p>
                        <p className="text-[10px] text-gray-500">Hồ sơ #{item.code} • MN Hoa Mai 2</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
