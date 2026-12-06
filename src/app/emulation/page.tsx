'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import * as XLSX from 'xlsx';
import {
  Award,
  CheckCircle2,
  ClipboardCheck,
  FileSpreadsheet,
  Search,
  Shield,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import AppLayout from '@/components/layout/AppLayout';
import { db } from '@/lib/database';
import {
  canAccessTeamEmulation,
  canExportOrCopyZalo,
  isDirectOperator,
  isHighLevelLeader,
} from '@/lib/geofence';
import { normalizeVi } from '@/lib/textUtils';
import { useAuthStore } from '@/store/authStore';
import { useM5Store } from '@/store/m5Store';
import { useToastStore } from '@/store/toastStore';
import type { EmulationCriteriaBreakdown, EmulationRecordM5 } from '@/types/m5';

type EmuTab = 'ranking' | 'liendoi';

function computeRank(score: number): EmulationRecordM5['rank_label'] {
  if (score >= 90) return 'Xuất sắc';
  if (score >= 75) return 'Tiên tiến';
  if (score >= 60) return 'Khá';
  return 'Trung bình';
}

export default function EmulationPage() {
  const { user } = useAuthStore();
  const { emulationRecords, hydrateFromNhost, upsertEmulation, logAudit } = useM5Store();
  const { showToast } = useToastStore();

  const currentRole = user?.role ?? 'GUEST';
  const isLeaderView = isHighLevelLeader(user);
  const isDirectOps = isDirectOperator(user);
  const isUnitUser = currentRole === 'CD' || currentRole === 'LD';
  const canExportData = canExportOrCopyZalo(currentRole);

  const [activeTab, setActiveTab] = useState<EmuTab>('ranking');
  const [blockFilter, setBlockFilter] = useState('Tất cả');
  const [searchQuery, setSearchQuery] = useState('');

  // Scoring Modal
  const [scoringTarget, setScoringTarget] = useState<EmulationRecordM5 | null>(null);
  const [cPolitical, setCPolitical] = useState(18);
  const [cMovement, setCMovement] = useState(18);
  const [cCharity, setCCharity] = useState(18);
  const [cDigital, setCDigital] = useState(18);
  const [cMemberDev, setCMemberDev] = useState(18);
  const [bonusScore, setBonusScore] = useState(0);
  const [penaltyScore, setPenaltyScore] = useState(0);
  const [reviewerNote, setReviewerNote] = useState('');
  // Lien Doi thematic work
  const [khNho, setKhNho] = useState('');
  const [mangNon, setMangNon] = useState('');
  const [tinHocTre, setTinHocTre] = useState('');

  useEffect(() => {
    void hydrateFromNhost();
  }, [hydrateFromNhost]);

  const all55Merged = useMemo<EmulationRecordM5[]>(() => {
    const byCode = new Map<string, EmulationRecordM5>();
    emulationRecords.forEach((r) => byCode.set(r.unit_code, r));

    const roster = [
      ...db.units.khu_pho_branches.map((u) => ({ code: u.code, name: u.name, block: 'Khu phố' })),
      ...db.units.school_youth_unions.map((u) => ({ code: u.code, name: u.name, block: 'Trường học' })),
      ...db.units.hcsn_llvt_dn_units.map((u) => ({ code: u.code, name: u.name, block: 'HCSN - LLVT - DN' })),
      ...db.units.lien_doi_units.map((u) => ({ code: u.code, name: u.name, block: 'Liên đội' })),
    ];

    return roster
      .map((u) => {
        const existing = byCode.get(u.code);
        if (existing) return existing;
        return {
          id: `emu_2026__${u.code}`,
          unit_code: u.code,
          unit_name: u.name,
          block: u.block,
          self_score: 0,
          approved_score: 0,
          bonus_score: 0,
          penalty_score: 0,
          criteria: {
            politicalEdu: 16,
            movement: 16,
            charity: 16,
            digital: 16,
            memberDev: 16,
          },
          team_work: {},
          rank_label: 'Khá' as const,
          status: 'Chưa tự chấm' as const,
        };
      })
      .sort(
        (a, b) =>
          (b.approved_score || b.self_score) - (a.approved_score || a.self_score) ||
          b.self_score - a.self_score
      );
  }, [emulationRecords]);

  const filteredRecords = useMemo(() => {
    const q = normalizeVi(searchQuery);
    return all55Merged.filter((r) => {
      if (blockFilter !== 'Tất cả' && r.block !== blockFilter) return false;
      if (q && !normalizeVi(`${r.unit_code} ${r.unit_name} ${r.block}`).includes(q)) return false;
      return true;
    });
  }, [all55Merged, blockFilter, searchQuery]);

  const lienDoiRows = useMemo(
    () => all55Merged.filter((r) => r.block === 'Liên đội'),
    [all55Merged]
  );

  const openScoreModal = (rec: EmulationRecordM5) => {
    setScoringTarget(rec);
    setCPolitical(rec.criteria?.politicalEdu ?? 17);
    setCMovement(rec.criteria?.movement ?? 17);
    setCCharity(rec.criteria?.charity ?? 17);
    setCDigital(rec.criteria?.digital ?? 17);
    setCMemberDev(rec.criteria?.memberDev ?? 17);
    setBonusScore(rec.bonus_score || 0);
    setPenaltyScore(rec.penalty_score || 0);
    setReviewerNote(rec.reviewer_note || '');
    setKhNho(rec.team_work?.keHoachNho || '');
    setMangNon(rec.team_work?.congTrinhMangNon || '');
    setTinHocTre(rec.team_work?.tinHocTre || '');
  };

  const handleSaveScore = (mode: 'self' | 'approve') => {
    if (!scoringTarget) return;
    const baseTotal = cPolitical + cMovement + cCharity + cDigital + cMemberDev;
    const finalApproved = Math.max(0, Math.min(115, baseTotal + bonusScore - penaltyScore));
    const criteria: EmulationCriteriaBreakdown = {
      politicalEdu: cPolitical,
      movement: cMovement,
      charity: cCharity,
      digital: cDigital,
      memberDev: cMemberDev,
    };

    const nextRec: EmulationRecordM5 = {
      ...scoringTarget,
      self_score: mode === 'self' ? baseTotal : scoringTarget.self_score || baseTotal,
      approved_score: mode === 'approve' ? finalApproved : scoringTarget.approved_score,
      bonus_score: mode === 'approve' ? bonusScore : scoringTarget.bonus_score,
      penalty_score: mode === 'approve' ? penaltyScore : scoringTarget.penalty_score,
      criteria,
      team_work: {
        keHoachNho: khNho.trim(),
        congTrinhMangNon: mangNon.trim(),
        tinHocTre: tinHocTre.trim(),
      },
      rank_label: computeRank(mode === 'approve' ? finalApproved : baseTotal),
      status: mode === 'approve' ? 'Đã thẩm định' : 'Đã tự chấm',
      reviewer_note: reviewerNote.trim(),
      updated_at: new Date().toISOString(),
    };
    upsertEmulation(nextRec);
    if (mode === 'approve') {
      logAudit(
        user?.name || 'BTV',
        `Thẩm định Thi đua ${scoringTarget.unit_name}`,
        `${finalApproved} điểm (${nextRec.rank_label})`
      );
    }
    setScoringTarget(null);
    showToast(
      mode === 'approve'
        ? `Đã thẩm định & xếp hạng ${nextRec.unit_name}: ${nextRec.rank_label} (${finalApproved}đ)`
        : `Đã lưu bảng tự chấm điểm (${baseTotal}đ) cho ${nextRec.unit_name}!`,
      'success'
    );
  };

  const handleExportExcel = () => {
    if (!canExportData) {
      showToast('Tài khoản Chi đoàn / Liên đội chỉ có quyền xem, không được xuất file.', 'warning');
      return;
    }
    const rows = filteredRecords.map((r, idx) => ({
      Hang: idx + 1,
      MaDonVi: r.unit_code,
      DonVi: r.unit_name,
      Khoi: r.block,
      TuCham: r.self_score,
      DiemThuong: r.bonus_score,
      DiemTru: r.penalty_score,
      DiemThamDinh: r.approved_score || r.self_score,
      XepLoai: r.rank_label,
      TrangThai: r.status,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'ThiDua_71_TB');
    XLSX.writeFile(wb, 'Bang_Xep_Hang_Thi_Dua_2026_TTH.xlsx');
    showToast('Đã xuất Excel Bảng tổng hợp Thi đua!', 'success');
  };

  if (!canAccessTeamEmulation(user)) {
    return (
      <AppLayout pageTitle="Thi đua & Chuyên đề Đội">
        <div className="max-w-xl mx-auto my-12 rounded-2xl border border-amber-200 bg-white p-6 text-center shadow-sm space-y-3">
          <Shield className="h-10 w-10 text-amber-500 mx-auto" />
          <h1 className="text-lg font-bold text-slate-900">
            Phân hệ Thi đua &amp; Chuyên đề Đội dành riêng cho Khối Trường học &amp; Liên đội
          </h1>
          <p className="text-xs text-slate-600 leading-relaxed">
            Mục này chỉ hiển thị cho Chi đoàn Trường Tiểu học, Trung học, 07 Liên đội và Lãnh đạo / Ban Thường vụ Đoàn phường.
          </p>
          <div className="pt-2">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-xl bg-[#0056A3] px-4 py-2 text-xs font-bold text-white hover:bg-[#004480]"
            >
              Quay về Bảng điều khiển
            </Link>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout pageTitle="Thi đua 71-TB/ĐTN & Chuyên đề Đội">
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Hero */}
        <section className="rounded-2xl bg-gradient-to-r from-[#0056A3] to-[#0284C7] p-5 text-white shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-0.5 text-[11px] font-semibold mb-1.5">
                <Trophy className="h-3.5 w-3.5" />
                Thông báo 71-TB/ĐTN &amp; Hướng dẫn 09-HD/ĐTN-HĐĐ
              </span>
              <h1 className="text-lg sm:text-2xl font-bold">
                Tự Chấm điểm Thi đua, Thẩm định &amp; Chuyên đề 07 Liên đội
              </h1>
              <p className="text-xs sm:text-sm text-sky-100 mt-1">
                Chấm điểm theo 5 nhóm tiêu chí (100đ) + điểm thưởng/trừ; 07 Liên đội báo cáo Kế hoạch nhỏ, Công trình măng non &amp; Tin học trẻ.
              </p>
            </div>
            {canExportData && (
              <button
                type="button"
                onClick={handleExportExcel}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white hover:bg-emerald-700 shrink-0"
              >
                <FileSpreadsheet className="h-4 w-4" />
                Xuất Excel Thi đua 71-TB/ĐTN
              </button>
            )}
          </div>
          {isLeaderView && (
            <div className="mt-3 rounded-xl bg-white/15 px-3.5 py-2 text-xs text-sky-50 flex items-center gap-2">
              <Shield className="h-4 w-4 text-amber-200 shrink-0" />
              <span>
                <strong>Chế độ Lãnh đạo:</strong> Phó Bí thư Thường trực Đảng ủy xem bảng xếp hạng thi đua &amp; kết quả khối trường học.
              </span>
            </div>
          )}
        </section>

        {/* Sub-tabs */}
        <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-2">
          <button
            type="button"
            onClick={() => setActiveTab('ranking')}
            className={`min-h-[40px] rounded-xl px-4 text-xs font-bold ${
              activeTab === 'ranking' ? 'bg-[#0056A3] text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Bảng Chấm điểm Thi đua 55 Đơn vị (71-TB/ĐTN)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('liendoi')}
            className={`min-h-[40px] rounded-xl px-4 text-xs font-bold ${
              activeTab === 'liendoi' ? 'bg-[#0056A3] text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Chuyên đề Đội 07 Liên đội (09-HD/ĐTN-HĐĐ)
          </button>
        </div>

        {activeTab === 'ranking' && (
          <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {['Tất cả', 'Khu phố', 'Trường học', 'HCSN - LLVT - DN', 'Liên đội'].map((blk) => (
                  <button
                    key={blk}
                    type="button"
                    onClick={() => setBlockFilter(blk)}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                      blockFilter === blk
                        ? 'bg-[#0056A3] text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {blk}
                  </button>
                ))}
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm đơn vị..."
                  className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs outline-none"
                />
              </div>
            </div>

            {/* Mobile Cards */}
            <div className="space-y-2.5 md:hidden">
              {filteredRecords.map((r, idx) => {
                const canSelfScore = isUnitUser && user?.code === r.unit_code;
                return (
                  <div key={r.id} className="rounded-xl border border-slate-200 p-3.5 space-y-2 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-slate-900 text-sm">
                          #{idx + 1}. {r.unit_name}
                        </p>
                        <p className="text-[11px] text-slate-500">{r.block}</p>
                      </div>
                      <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-bold text-[#0056A3]">
                        {r.approved_score || r.self_score || '—'} đ ({r.rank_label})
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                      <span className="text-[11px] font-semibold text-slate-600">{r.status}</span>
                      {(canSelfScore || isDirectOps) && (
                        <button
                          type="button"
                          onClick={() => openScoreModal(r)}
                          className="rounded-lg bg-[#0056A3] px-3 py-1.5 text-xs font-bold text-white"
                        >
                          {isDirectOps ? 'Thẩm định điểm' : 'Tự chấm điểm'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-600">
                  <tr>
                    <th className="px-3.5 py-2.5">Hạng</th>
                    <th className="px-3.5 py-2.5">Đơn vị / Khối</th>
                    <th className="px-3.5 py-2.5 text-center">Tự chấm</th>
                    <th className="px-3.5 py-2.5 text-center">Thưởng / Trừ</th>
                    <th className="px-3.5 py-2.5 text-center">Thẩm định</th>
                    <th className="px-3.5 py-2.5">Xếp loại</th>
                    <th className="px-3.5 py-2.5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRecords.map((r, idx) => {
                    const canSelfScore = isUnitUser && user?.code === r.unit_code;
                    return (
                      <tr key={r.id} className="hover:bg-sky-50/30">
                        <td className="px-3.5 py-2.5 font-mono font-bold text-slate-500">#{idx + 1}</td>
                        <td className="px-3.5 py-2.5">
                          <p className="font-bold text-slate-900">{r.unit_name}</p>
                          <p className="text-[11px] text-slate-500">{r.unit_code} • {r.block}</p>
                        </td>
                        <td className="px-3.5 py-2.5 text-center font-bold">{r.self_score || '—'}</td>
                        <td className="px-3.5 py-2.5 text-center">
                          <span className="text-emerald-700 font-semibold">+{r.bonus_score}</span> /{' '}
                          <span className="text-rose-600 font-semibold">-{r.penalty_score}</span>
                        </td>
                        <td className="px-3.5 py-2.5 text-center font-extrabold text-[#0056A3]">
                          {r.approved_score || '—'}
                        </td>
                        <td className="px-3.5 py-2.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${
                              r.status === 'Đã thẩm định'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : r.status === 'Đã tự chấm'
                                  ? 'bg-sky-50 text-[#0056A3] border-sky-200'
                                  : 'bg-slate-100 text-slate-500 border-slate-200'
                            }`}
                          >
                            {r.status} • {r.rank_label}
                          </span>
                        </td>
                        <td className="px-3.5 py-2.5 text-right">
                          {(canSelfScore || isDirectOps) && (
                            <button
                              type="button"
                              onClick={() => openScoreModal(r)}
                              className="rounded-lg bg-[#0056A3] px-3 py-1 text-[11px] font-bold text-white hover:bg-[#004482]"
                            >
                              {isDirectOps ? 'Thẩm định' : 'Tự chấm'}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {activeTab === 'liendoi' && (
          <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {lienDoiRows.map((ld) => {
              const canEdit = isDirectOps || (isUnitUser && user?.code === ld.unit_code);
              return (
                <div key={ld.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-2.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">{ld.unit_name}</h3>
                      <p className="text-[11px] text-slate-500">{ld.unit_code} • Điểm: {ld.approved_score || ld.self_score}đ</p>
                    </div>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => openScoreModal(ld)}
                        className="rounded-lg bg-[#0056A3] px-3 py-1 text-[11px] font-bold text-white"
                      >
                        Cập nhật Chuyên đề Đội
                      </button>
                    )}
                  </div>
                  <div className="space-y-1.5 rounded-xl bg-slate-50 p-3 border border-slate-100">
                    <p><strong>Kế hoạch nhỏ:</strong> {ld.team_work?.keHoachNho || 'Chưa cập nhật'}</p>
                    <p><strong>Công trình Măng non:</strong> {ld.team_work?.congTrinhMangNon || 'Chưa cập nhật'}</p>
                    <p><strong>Hội thi Tin học trẻ:</strong> {ld.team_work?.tinHocTre || 'Chưa cập nhật'}</p>
                  </div>
                </div>
              );
            })}
          </section>
        )}
      </div>

      {/* Modal: Self Score / Admin Approval */}
      {scoringTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-5 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Chấm điểm Thi đua — {scoringTarget.unit_name}
              </h3>
              <button type="button" onClick={() => setScoringTarget(null)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <div className="space-y-2.5 text-xs">
              {[
                { label: '1. Giáo dục chính trị tư tưởng (0–20đ)', val: cPolitical, set: setCPolitical },
                { label: '2. Phong trào Tình nguyện / Văn hóa (0–20đ)', val: cMovement, set: setCMovement },
                { label: '3. An sinh xã hội & Thiện nguyện (0–20đ)', val: cCharity, set: setCCharity },
                { label: '4. Chuyển đổi số & Điểm danh GPS (0–20đ)', val: cDigital, set: setCDigital },
                { label: '5. Phát triển ĐV & Sổ sách Điều lệ XIII (0–20đ)', val: cMemberDev, set: setCMemberDev },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between gap-3">
                  <label className="font-semibold text-slate-700">{item.label}</label>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={item.val}
                    onChange={(e) => item.set(Math.max(0, Math.min(20, Number(e.target.value) || 0)))}
                    className="w-20 min-h-[36px] rounded-lg border border-slate-300 px-2 text-center font-bold"
                  />
                </div>
              ))}

              {scoringTarget.block === 'Liên đội' && (
                <div className="space-y-2 border-t border-slate-200 pt-2">
                  <p className="font-bold text-[#0056A3]">Chuyên đề Công tác Đội (09-HD/ĐTN-HĐĐ):</p>
                  <input
                    type="text"
                    value={khNho}
                    onChange={(e) => setKhNho(e.target.value)}
                    placeholder="Kế hoạch nhỏ..."
                    className="w-full min-h-[36px] rounded-lg border border-slate-300 px-3"
                  />
                  <input
                    type="text"
                    value={mangNon}
                    onChange={(e) => setMangNon(e.target.value)}
                    placeholder="Công trình Măng non 2026–2030..."
                    className="w-full min-h-[36px] rounded-lg border border-slate-300 px-3"
                  />
                  <input
                    type="text"
                    value={tinHocTre}
                    onChange={(e) => setTinHocTre(e.target.value)}
                    placeholder="Hội thi Tin học trẻ..."
                    className="w-full min-h-[36px] rounded-lg border border-slate-300 px-3"
                  />
                </div>
              )}

              {isDirectOps && (
                <div className="grid grid-cols-2 gap-2 border-t border-slate-200 pt-2">
                  <div>
                    <label className="block font-semibold text-emerald-700 mb-1">Điểm thưởng (BTV)</label>
                    <input
                      type="number"
                      min={0}
                      max={15}
                      value={bonusScore}
                      onChange={(e) => setBonusScore(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full min-h-[36px] rounded-lg border border-slate-300 px-2 font-bold"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-rose-700 mb-1">Điểm trừ (BTV)</label>
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={penaltyScore}
                      onChange={(e) => setPenaltyScore(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full min-h-[36px] rounded-lg border border-slate-300 px-2 font-bold"
                    />
                  </div>
                </div>
              )}
              <textarea
                rows={2}
                value={reviewerNote}
                onChange={(e) => setReviewerNote(e.target.value)}
                placeholder="Ghi chú tự chấm / nhận xét thẩm định..."
                className="w-full rounded-xl border border-slate-300 p-2.5"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => handleSaveScore('self')}
                className="px-4 py-2 text-xs font-bold rounded-xl border border-[#0056A3] text-[#0056A3]"
              >
                Lưu Tự chấm ({cPolitical + cMovement + cCharity + cDigital + cMemberDev}đ)
              </button>
              {isDirectOps && (
                <button
                  type="button"
                  onClick={() => handleSaveScore('approve')}
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-emerald-600 text-white"
                >
                  Thẩm định ({cPolitical + cMovement + cCharity + cDigital + cMemberDev + bonusScore - penaltyScore}đ)
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
