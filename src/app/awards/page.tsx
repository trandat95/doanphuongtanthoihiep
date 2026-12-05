'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Document, Packer, Paragraph, TextRun } from 'docx';
import {
  Award,
  CheckCircle2,
  Clock,
  FileDown,
  Plus,
  Search,
  Shield,
  Star,
  X,
} from 'lucide-react';
import AppLayout from '@/components/layout/AppLayout';
import { isDirectOperator, isHighLevelLeader } from '@/lib/geofence';
import { normalizeVi } from '@/lib/textUtils';
import { useAuthStore } from '@/store/authStore';
import { useM5Store } from '@/store/m5Store';
import { useToastStore } from '@/store/toastStore';
import type { AwardGroupM5, AwardNominationM5 } from '@/types/m5';

export default function AwardsPage() {
  const { user } = useAuthStore();
  const { awards, hydrateFromNhost, upsertAward, logAudit } = useM5Store();
  const { showToast } = useToastStore();

  const currentRole = user?.role ?? 'GUEST';
  const isLeaderView = isHighLevelLeader(user);
  const isDirectOps = isDirectOperator(user);
  const canNominate = currentRole !== 'GUEST' && !isLeaderView;

  const [groupFilter, setGroupFilter] = useState<'Tất cả' | AwardGroupM5>('Tất cả');
  const [rankFilter, setRankFilter] = useState('Tất cả');
  const [searchQuery, setSearchQuery] = useState('');
  const [daysLeft, setDaysLeft] = useState(22);

  // Add Nomination Modal
  const [nomOpen, setNomOpen] = useState(false);
  const [nomGroup, setNomGroup] = useState<AwardGroupM5>('Thanh niên tiên tiến');
  const [nomName, setNomName] = useState('');
  const [nomUnit, setNomUnit] = useState('');
  const [nomRank, setNomRank] = useState('Cá nhân');
  const [nomSummary, setNomSummary] = useState('');

  useEffect(() => {
    void hydrateFromNhost();
    const target = new Date('2026-12-27T17:00:00+07:00').getTime();
    const diff = Math.max(0, Math.ceil((target - Date.now()) / (1000 * 60 * 60 * 24)));
    setDaysLeft(diff);
  }, [hydrateFromNhost]);

  const filteredAwards = useMemo(() => {
    const q = normalizeVi(searchQuery);
    return awards.filter((a) => {
      if (groupFilter !== 'Tất cả' && a.award_group !== groupFilter) return false;
      if (rankFilter !== 'Tất cả' && a.rank_tier !== rankFilter) return false;
      if (q && !normalizeVi(`${a.nominee_name} ${a.unit_name} ${a.achievement_summary}`).includes(q)) {
        return false;
      }
      return true;
    });
  }, [awards, groupFilter, rankFilter, searchQuery]);

  const handleDownloadFormDocx = async () => {
    const doc = new Document({
      sections: [
        {
          children: [
            new Paragraph({
              children: [
                new TextRun({
                  text: 'ĐOÀN TNCS HỒ CHÍ MINH PHƯỜNG TÂN THỚI HIỆP',
                  bold: true,
                  size: 26,
                }),
              ],
            }),
            new Paragraph({
              children: [
                new TextRun({
                  text: 'MẪU BIỂU ĐỀ NGHỊ KHEN THƯỞNG NĂM 2026 (MẪU 01–03)',
                  bold: true,
                  size: 28,
                }),
              ],
            }),
            new Paragraph({ text: '' }),
            new Paragraph({
              text: `1. Đơn vị đề xuất: ${user?.unitName || user?.name || 'Chi đoàn trực thuộc'}`,
            }),
            new Paragraph({
              text: '2. Danh hiệu đề nghị: Bằng khen Thành Đoàn / Nhà giáo trẻ tiêu biểu / 51 Gương Thanh niên tiên tiến làm theo lời Bác (30-QĐ/ĐTN)',
            }),
            new Paragraph({
              text: '3. Tóm tắt thành tích nổi bật năm 2026: ........................................................................',
            }),
          ],
        },
      ],
    });
    const blob = await Packer.toBlob(doc);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Mau_De_Nghi_Khen_Thuong_2026_TTH.docx';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã tải Mẫu biểu Đề nghị Khen thưởng (.docx)!', 'success');
  };

  const handleCreateNomination = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nomName.trim()) return;
    const item: AwardNominationM5 = {
      id: `awd_${Date.now()}`,
      award_group: nomGroup,
      nominee_name: nomName.trim(),
      unit_code: user?.code || 'TTH',
      unit_name: nomUnit.trim() || user?.unitName || user?.name || 'Cơ sở Đoàn',
      school_or_block: nomUnit.trim(),
      rank_tier: nomRank,
      achievement_summary: nomSummary.trim() || 'Thành tích tiêu biểu năm 2026',
      status: 'Đề xuất',
      updated_at: new Date().toISOString(),
    };
    upsertAward(item);
    setNomOpen(false);
    setNomName('');
    setNomSummary('');
    showToast('Đã nộp hồ sơ đề xuất khen thưởng lên Nhost Postgres!', 'success');
  };

  const handleReviewAward = (award: AwardNominationM5, status: AwardNominationM5['status']) => {
    if (!isDirectOps) return;
    upsertAward({
      ...award,
      status,
      reviewed_by: user?.name || 'BTV Đoàn phường',
      updated_at: new Date().toISOString(),
    });
    logAudit(user?.name || 'BTV', `Xét duyệt khen thưởng ${award.nominee_name}`, status);
    showToast(`Đã cập nhật trạng thái hồ sơ: ${status}`, 'success');
  };

  return (
    <AppLayout pageTitle="Cổng Khen thưởng & Tuyên dương 2026">
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Hero */}
        <section className="rounded-2xl bg-gradient-to-r from-[#0056A3] to-[#0077CC] p-5 text-white shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-0.5 text-[11px] font-semibold mb-1.5">
                <Award className="h-3.5 w-3.5" />
                Milestone 5.3 • 12 Tập thể & 8 Cá nhân Bằng khen Thành Đoàn • NGTTB & 51 Gương 30-QĐ/ĐTN
              </span>
              <h1 className="text-lg sm:text-2xl font-bold">
                Cổng Khen thưởng, Nhà giáo trẻ & Thanh niên Tiên tiến 2026
              </h1>
              <p className="text-xs sm:text-sm text-sky-100 mt-1">
                Còn <strong className="text-amber-200">{daysLeft} ngày</strong> tới hạn chót nộp hồ sơ Hội nghị Tổng kết (27/12/2026).
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void handleDownloadFormDocx()}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-white/15 px-3.5 text-xs font-bold text-white hover:bg-white/25"
              >
                <FileDown className="h-4 w-4" />
                Tải Mẫu 01–03 (.docx)
              </button>
              {canNominate && (
                <button
                  type="button"
                  onClick={() => {
                    setNomUnit(user?.unitName || '');
                    setNomOpen(true);
                  }}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-white px-4 text-xs font-bold text-[#0056A3] hover:bg-sky-50"
                >
                  <Plus className="h-4 w-4" />
                  Nộp Hồ sơ Đề xuất
                </button>
              )}
            </div>
          </div>
          {isLeaderView && (
            <div className="mt-3 rounded-xl bg-white/15 px-3.5 py-2 text-xs text-sky-50 flex items-center gap-2">
              <Shield className="h-4 w-4 text-amber-200 shrink-0" />
              <span>
                <strong>Chế độ Xem Lãnh đạo (High-level):</strong> Phó Bí thư Thường trực Đảng ủy xem tổng hợp đề cử & kết quả khen thưởng toàn phường.
              </span>
            </div>
          )}
        </section>

        {/* Filter & List */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  'Tất cả',
                  'Bằng khen Thành Đoàn',
                  'Nhà giáo trẻ tiêu biểu',
                  'Thanh niên tiên tiến',
                ] as const
              ).map((grp) => (
                <button
                  key={grp}
                  type="button"
                  onClick={() => setGroupFilter(grp)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                    groupFilter === grp
                      ? 'bg-[#0056A3] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {grp}
                </button>
              ))}
              {['Tất cả', 'Rank A', 'Rank B', 'Tập thể', 'Cá nhân'].map((rk) => (
                <button
                  key={rk}
                  type="button"
                  onClick={() => setRankFilter(rk)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold border ${
                    rankFilter === rk
                      ? 'border-[#0056A3] bg-sky-50 text-[#0056A3]'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  {rk}
                </button>
              ))}
            </div>
            <div className="relative w-full lg:w-64">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm ứng viên, trường, đơn vị..."
                className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredAwards.map((aw) => (
              <div
                key={aw.id}
                className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 flex flex-col justify-between gap-3 text-xs"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-sky-50 border border-sky-200 px-2 py-0.5 text-[10px] font-bold text-[#0056A3]">
                      {aw.award_group}
                    </span>
                    {aw.rank_tier && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                        {aw.rank_tier}
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">{aw.nominee_name}</h3>
                  <p className="font-semibold text-slate-700">{aw.unit_name}</p>
                  <p className="text-slate-600 leading-relaxed">{aw.achievement_summary}</p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      aw.status === 'Đã duyệt khen thưởng'
                        ? 'bg-emerald-100 text-emerald-700'
                        : aw.status === 'Chưa đạt'
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {aw.status}
                  </span>
                  {isDirectOps && (
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => handleReviewAward(aw, 'Đã duyệt khen thưởng')}
                        className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[10px] font-bold text-white"
                      >
                        Duyệt
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReviewAward(aw, 'Chưa đạt')}
                        className="rounded-lg bg-rose-100 px-2 py-1 text-[10px] font-bold text-rose-700"
                      >
                        Trả
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Modal: Nominate */}
      {nomOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateNomination}
            className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Nộp Hồ sơ Đề xuất Khen thưởng</h3>
              <button type="button" onClick={() => setNomOpen(false)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <select
                value={nomGroup}
                onChange={(e) => setNomGroup(e.target.value as AwardGroupM5)}
                className="min-h-[40px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm"
              >
                <option value="Thanh niên tiên tiến">51 Gương Thanh niên tiên tiến (30-QĐ/ĐTN)</option>
                <option value="Nhà giáo trẻ tiêu biểu">Nhà giáo trẻ tiêu biểu 2026</option>
                <option value="Bằng khen Thành Đoàn">Bằng khen Thành Đoàn</option>
              </select>
              <input
                type="text"
                required
                value={nomName}
                onChange={(e) => setNomName(e.target.value)}
                placeholder="Họ và tên Cá nhân hoặc Tên Tập thể..."
                className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={nomUnit}
                  onChange={(e) => setNomUnit(e.target.value)}
                  placeholder="Đơn vị trực thuộc"
                  className="min-h-[40px] rounded-xl border border-slate-300 px-3 text-sm"
                />
                <input
                  type="text"
                  value={nomRank}
                  onChange={(e) => setNomRank(e.target.value)}
                  placeholder="VD: Cá nhân / Rank A"
                  className="min-h-[40px] rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
              <textarea
                rows={3}
                value={nomSummary}
                onChange={(e) => setNomSummary(e.target.value)}
                placeholder="Tóm tắt thành tích tiêu biểu..."
                className="w-full rounded-xl border border-slate-300 p-3 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNomOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-bold bg-[#0056A3] text-white rounded-lg"
              >
                Gửi hồ sơ
              </button>
            </div>
          </form>
        </div>
      )}
    </AppLayout>
  );
}
