'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  CheckCircle2,
  ClipboardCheck,
  Search,
  AlertCircle,
  FileSpreadsheet,
  ArrowRight,
  CalendarDays,
  Users,
  Eye,
} from 'lucide-react';
import attendance2026 from '@/data/attendance_2026.json';
import { abbreviateUnitName, normalizeVi } from '@/lib/textUtils';
import { useM4Store } from '@/store/m4Store';
import { useM5Store } from '@/store/m5Store';

interface AttendanceTrackerProps {
  currentUnitCode?: string;
  isLeaderView?: boolean;
  isDirectOps?: boolean;
}

type BlockFilter = 'ALL' | 'Khu phố' | 'Trường học' | 'HCSN - LLVT - DN' | 'Liên đội';
type ViewTab = 'units55' | 'early2026';

export default function AttendanceTracker2026({
  currentUnitCode,
  isLeaderView,
  isDirectOps,
}: AttendanceTrackerProps) {
  const submissions = useM4Store((s) => s.submissions);
  const events = useM5Store((s) => s.events);

  const [viewTab, setViewTab] = useState<ViewTab>('units55');
  const [blockFilter, setBlockFilter] = useState<BlockFilter>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'MISSING'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Merge Drive 2026 attendance with live Nhost submissions & QR check-ins
  const enrichedUnits = useMemo(() => {
    const liveSubCounts: Record<string, number> = {};
    for (const s of submissions) {
      if (s.status === 'Hoàn thành' || s.status === 'Chờ duyệt' || s.acknowledged) {
        liveSubCounts[s.unit_code] = (liveSubCounts[s.unit_code] || 0) + 1;
      }
    }

    const liveQrCounts: Record<string, number> = {};
    for (const ev of events) {
      for (const log of ev.attendance_logs || []) {
        if (log.unitCode) {
          liveQrCounts[log.unitCode] = (liveQrCounts[log.unitCode] || 0) + 1;
        }
      }
    }

    return attendance2026.unit_summaries.map((u) => {
      const hasGb09 = u.sessionsAttended.includes('gb-2026-09-07');
      const hasGb10 = u.sessionsAttended.includes('gb-2026-10-05');
      const hasGb11 = u.sessionsAttended.includes('gb-2026-11-03');
      const liveSubs = liveSubCounts[u.code] || 0;
      const liveQrs = liveQrCounts[u.code] || 0;
      const totalScore = u.totalAttended + liveSubs + liveQrs;
      const postMergeEngaged =
        u.postMergeCount > 0 || u.monthlyReportNov || liveSubs > 0 || liveQrs > 0;

      return {
        ...u,
        hasGb09,
        hasGb10,
        hasGb11,
        liveSubs,
        liveQrs,
        totalScore,
        postMergeEngaged,
      };
    });
  }, [submissions, events]);

  const myUnit = useMemo(
    () => (currentUnitCode ? enrichedUnits.find((u) => u.code === currentUnitCode) : undefined),
    [enrichedUnits, currentUnitCode]
  );

  const filteredUnits = useMemo(() => {
    const q = normalizeVi(searchQuery);
    return enrichedUnits
      .filter((u) => {
        if (blockFilter !== 'ALL' && u.block !== blockFilter) return false;
        if (statusFilter === 'ACTIVE' && !u.postMergeEngaged) return false;
        if (statusFilter === 'MISSING' && u.postMergeEngaged) return false;
        if (q) {
          const hay = normalizeVi(`${u.code} ${u.name} ${u.leader} ${u.block}`);
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (currentUnitCode && a.code === currentUnitCode) return -1;
        if (currentUnitCode && b.code === currentUnitCode) return 1;
        return b.totalScore - a.totalScore;
      });
  }, [enrichedUnits, blockFilter, statusFilter, searchQuery, currentUnitCode]);

  const sessionChartData = useMemo(() => {
    const rows = attendance2026.sessions.map((s) => ({
      name: s.date.slice(5).replace('-', '/'),
      fullName: s.title,
      donVi: s.matched_current_units,
      luotCheckin: s.total_responses,
    }));

    const liveTotalCheckins = events.reduce(
      (sum, ev) => sum + (ev.attendance_logs?.length || 0),
      0
    );
    const liveTaskUnits = new Set(
      submissions.filter((s) => s.status !== 'Chưa làm').map((s) => s.unit_code)
    ).size;

    rows.push({
      name: '12/2026*',
      fullName: 'Điểm danh Ảnh/QR & Nhiệm vụ Trực tuyến T12/2026',
      donVi: liveTaskUnits,
      luotCheckin: liveTaskUnits + liveTotalCheckins,
    });

    return rows;
  }, [events, submissions]);

  const summaryStats = useMemo(() => {
    const engaged55 = enrichedUnits.filter((u) => u.postMergeEngaged).length;
    const novReports = enrichedUnits.filter((u) => u.monthlyReportNov).length;
    const totalCheckins =
      attendance2026.sessions.reduce((sum, s) => sum + s.total_responses, 0) +
      submissions.filter((s) => s.status !== 'Chưa làm').length;
    const missingUnits = enrichedUnits.length - engaged55;
    return {
      engaged55,
      totalUnits: enrichedUnits.length,
      engagedPct: Math.round((engaged55 / enrichedUnits.length) * 100),
      novReports,
      totalCheckins,
      missingUnits,
    };
  }, [enrichedUnits, submissions]);

  return (
    <section
      id="attendance-2026"
      className="rounded-2xl border border-gray-200/90 bg-white p-4 sm:p-6 shadow-xs"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-gray-100">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Đồng bộ Google Drive 2026 + Nhost Live
            </span>
            {isLeaderView && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                <Eye className="h-3 w-3" /> Chế độ Giám sát Lãnh đạo
              </span>
            )}
          </div>
          <h2 className="mt-1.5 text-lg sm:text-xl font-bold text-gray-900 flex items-center gap-2">
            <ClipboardCheck className="h-5 w-5 text-[#0056A3]" />
            Dashboard Track Điểm danh Hoạt động năm 2026
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Theo dõi tham gia Giao ban, Báo cáo tháng 11 & Điểm danh QR/GPS trực tuyến của 55 cơ sở Đoàn – Đội.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setViewTab('units55')}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-colors ${
              viewTab === 'units55'
                ? 'bg-[#0056A3] text-white shadow-xs'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            55 Đơn vị hiện hành
          </button>
          <button
            type="button"
            onClick={() => setViewTab('early2026')}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-colors ${
              viewTab === 'early2026'
                ? 'bg-[#0056A3] text-white shadow-xs'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Đầu năm 01–02/2026 (75 KP cũ)
          </button>
          <Link
            href="/tasks?tab=tracking"
            className="inline-flex items-center gap-1 rounded-xl border border-[#0056A3]/30 bg-sky-50 px-3 py-1.5 text-xs font-bold text-[#0056A3] hover:bg-sky-100"
          >
            {isDirectOps ? 'Điều phối & Duyệt' : 'Xem chi tiết'}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Chi Doan Unit Highlight Card (shown only when logged in as CD / LD) */}
      {myUnit && (
        <div className="mt-4 rounded-xl border border-sky-200 bg-sky-50/70 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-[#0056A3] uppercase tracking-wider">
              Thẻ theo dõi đơn vị bạn • {myUnit.code}
            </p>
            <p className="text-sm font-bold text-gray-900 mt-0.5">{myUnit.name}</p>
            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-700">
              <span>
                Đã tham gia: <strong>{myUnit.totalScore} lượt</strong> (Drive + App)
              </span>
              <span>
                Báo cáo Tháng 11:{' '}
                <strong className={myUnit.monthlyReportNov ? 'text-emerald-700' : 'text-amber-700'}>
                  {myUnit.monthlyReportNov ? '✓ Đã nộp' : 'Chưa ghi nhận'}
                </strong>
              </span>
            </div>
          </div>
          <Link
            href="/tasks?tab=tasks"
            className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-[#0056A3] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#004480]"
          >
            Điểm danh & Gửi minh chứng
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* 4 Compact Metrics */}
      <div className="mt-4 grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-gray-100 bg-gray-50/80 p-3">
          <p className="text-[11px] font-semibold text-gray-500">Đơn vị tham gia (sau T7)</p>
          <p className="mt-1 text-xl font-extrabold text-[#0056A3] tabular-nums">
            {summaryStats.engaged55}/{summaryStats.totalUnits}{' '}
            <span className="text-xs font-bold text-emerald-600">({summaryStats.engagedPct}%)</span>
          </p>
        </div>
        <div className="rounded-xl border border-gray-100 bg-gray-50/80 p-3">
          <p className="text-[11px] font-semibold text-gray-500">Báo cáo Tháng 11/2026</p>
          <p className="mt-1 text-xl font-extrabold text-emerald-700 tabular-nums">
            {summaryStats.novReports} <span className="text-xs font-medium text-gray-500">đơn vị đã nộp</span>
          </p>
        </div>
        <div className="rounded-xl border border-gray-100 bg-gray-50/80 p-3">
          <p className="text-[11px] font-semibold text-gray-500">Tổng lượt điểm danh 2026</p>
          <p className="mt-1 text-xl font-extrabold text-gray-900 tabular-nums">
            {summaryStats.totalCheckins}+{' '}
            <span className="text-xs font-medium text-gray-500">lượt xác thực</span>
          </p>
        </div>
        <div className="rounded-xl border border-gray-100 bg-gray-50/80 p-3">
          <p className="text-[11px] font-semibold text-gray-500">Cần nhắc nhở điểm danh</p>
          <p className="mt-1 text-xl font-extrabold text-amber-600 tabular-nums">
            {summaryStats.missingUnits} <span className="text-xs font-medium text-gray-500">đơn vị chưa đồng bộ</span>
          </p>
        </div>
      </div>

      {viewTab === 'units55' ? (
        <div className="mt-5 grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Left 5 cols: Turnout Chart across 2026 Sessions */}
          <div className="xl:col-span-5 rounded-xl border border-gray-200/80 bg-gray-50/40 p-4 flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                <CalendarDays className="h-4 w-4 text-[#0056A3]" />
                Biểu đồ tham gia các kỳ Hoạt động 2026
              </h3>
              <p className="text-[11px] text-gray-500 mt-0.5">
                Số đơn vị / lượt phản hồi qua các kỳ Giao ban, Báo cáo tháng & App 12/2026
              </p>
            </div>
            <div className="mt-3 h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sessionChartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#4B5563' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#4B5563' }} />
                  <Tooltip
                    formatter={(val, name) => [
                      val,
                      name === 'donVi' ? 'Đơn vị khớp hệ thống' : 'Lượt điểm danh',
                    ]}
                    labelFormatter={(_, payload) =>
                      payload?.[0]?.payload?.fullName || ''
                    }
                    contentStyle={{ borderRadius: 12, fontSize: 12 }}
                  />
                  <Bar dataKey="luotCheckin" name="Lượt điểm danh" fill="#0056A3" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="donVi" name="Đơn vị khớp" fill="#10B981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-2 text-[11px] text-gray-500">
              * Kỳ 03–06/2026 phản ánh số liệu trước sắp xếp hành chính (75 KP); từ 07/2026 chuẩn hóa theo 55 cơ sở Đoàn – Đội.
            </p>
          </div>

          {/* Right 7 cols: Compact 55-Unit Filterable Attendance Matrix */}
          <div className="xl:col-span-7 flex flex-col">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['ALL', 'Khu phố', 'Trường học', 'HCSN - LLVT - DN', 'Liên đội'] as BlockFilter[]).map(
                  (blk) => (
                    <button
                      key={blk}
                      type="button"
                      onClick={() => setBlockFilter(blk)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        blockFilter === blk
                          ? 'bg-[#0056A3] text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {blk === 'ALL' ? 'Tất cả (55)' : blk === 'HCSN - LLVT - DN' ? 'HCSN/LLVT' : blk}
                    </button>
                  )
                )}
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'MISSING')}
                  aria-label="Lọc trạng thái điểm danh"
                  className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700"
                >
                  <option value="ALL">Mọi trạng thái</option>
                  <option value="ACTIVE">Đã tham gia</option>
                  <option value="MISSING">Cần nhắc nhở ({summaryStats.missingUnits})</option>
                </select>
                <div className="relative">
                  <Search className="h-3.5 w-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm đơn vị / KP..."
                    className="w-36 sm:w-44 rounded-lg border border-gray-200 pl-8 pr-2.5 py-1 text-xs focus:border-[#0056A3] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="max-h-[360px] overflow-x-auto overflow-y-auto rounded-xl border border-gray-200">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 z-10 bg-gray-50 text-[11px] font-bold text-gray-600 border-b border-gray-200">
                  <tr>
                    <th className="py-2.5 px-2.5 sm:px-3 min-w-[140px]">Đơn vị / Phụ trách</th>
                    <th className="py-2.5 px-1.5 text-center whitespace-nowrap">GB 07/09</th>
                    <th className="py-2.5 px-1.5 text-center whitespace-nowrap">GB 05/10</th>
                    <th className="py-2.5 px-1.5 text-center whitespace-nowrap">BC T11</th>
                    <th className="py-2.5 px-1.5 text-center whitespace-nowrap">App T12</th>
                    <th className="py-2.5 px-2.5 text-right whitespace-nowrap">Tổng</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredUnits.map((u) => {
                    const isMine = currentUnitCode && u.code === currentUnitCode;
                    const displayUnitName = abbreviateUnitName(u.name);
                    return (
                      <tr
                        key={u.code}
                        className={
                          isMine
                            ? 'bg-sky-50/80 font-medium'
                            : 'hover:bg-gray-50/80 transition-colors'
                        }
                      >
                        <td className="py-2 px-2.5 sm:px-3 min-w-[140px]">
                          <div className="flex flex-wrap items-center gap-1">
                            <Link
                              href={`/unit-card?code=${encodeURIComponent(u.code)}`}
                              title={`Xem trang cá nhân ${u.name}`}
                              className="font-semibold text-gray-900 hover:text-[#0056A3] hover:underline leading-snug"
                            >
                              {displayUnitName}
                            </Link>
                            {isMine && (
                              <span className="shrink-0 rounded bg-[#0056A3] px-1.5 py-0.5 text-[9px] font-bold text-white whitespace-nowrap">
                                ĐƠN VỊ BẠN
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-gray-500 leading-tight mt-0.5">
                            {u.block}
                            {u.leader ? ` • ${u.leader}` : ''}
                          </p>
                        </td>
                        <td className="py-2 px-1.5 text-center">
                          {u.hasGb09 ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-600 mx-auto" />
                          ) : (
                            <span className="text-gray-300">—</span>
                          )}
                        </td>
                        <td className="py-2 px-1.5 text-center">
                          {u.hasGb10 ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-600 mx-auto" />
                          ) : (
                            <span className="text-gray-300">—</span>
                          )}
                        </td>
                        <td className="py-2 px-1.5 text-center">
                          {u.monthlyReportNov ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-600 mx-auto" />
                          ) : (
                            <span className="text-gray-300">—</span>
                          )}
                        </td>
                        <td className="py-2 px-1.5 text-center tabular-nums whitespace-nowrap">
                          {u.liveSubs + u.liveQrs > 0 ? (
                            <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-[#0056A3] whitespace-nowrap">
                              +{u.liveSubs + u.liveQrs}
                            </span>
                          ) : (
                            <span className="text-gray-300">—</span>
                          )}
                        </td>
                        <td className="py-2 px-2.5 text-right whitespace-nowrap">
                          {u.totalScore > 0 ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-bold text-emerald-700 tabular-nums whitespace-nowrap">
                              {u.totalScore} kỳ
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-semibold text-amber-700 whitespace-nowrap">
                              <AlertCircle className="h-3 w-3 shrink-0" /> Chưa có
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {filteredUnits.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-gray-500">
                        Không tìm thấy đơn vị phù hợp với bộ lọc.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* Early 2026 (Jan - Feb) 12 Activities Matrix from master_75_cd_2026.xlsx */
        <div className="mt-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="text-xs text-gray-600">
              Dữ liệu điểm danh từ sổ tổng hợp <strong>DANH SÁCH ĐIỂM DANH TÌNH HÌNH THAM GIA HOẠT ĐỘNG 75 CHI ĐOÀN KHU PHỐ NĂM 2026.xlsx</strong> (Giai đoạn Tháng 01 – 02/2026 trước sắp xếp hành chính).
            </p>
            <span className="shrink-0 rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-bold text-[#0056A3]">
              {attendance2026.early_2026_activities.length} hoạt động
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {attendance2026.early_2026_activities.map((act, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-gray-200 bg-gray-50/60 p-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-gray-900 line-clamp-2">{act.title}</p>
                  <p className="mt-1 text-[11px] text-gray-500 flex items-center gap-1">
                    <Users className="h-3 w-3 text-[#0056A3]" />
                    Phân công: {act.assigned} Chi đoàn KP
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-extrabold text-emerald-700 tabular-nums">
                    {act.present} có mặt
                  </p>
                  {act.absent > 0 && (
                    <p className="text-[10px] font-semibold text-rose-600">
                      {act.absent} vắng
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
