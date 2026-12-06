'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRightLeft,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileCheck2,
  Gavel,
  Plus,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Users,
  Vote,
  X,
} from 'lucide-react';
import AppLayout from '@/components/layout/AppLayout';
import { db } from '@/lib/database';
import { isDirectOperator, isHighLevelLeader } from '@/lib/geofence';
import { useAuthStore } from '@/store/authStore';
import { useM4Store } from '@/store/m4Store';
import { useToastStore } from '@/store/toastStore';
import type { GovernanceRecordM4 } from '@/types/m4';

type GovTab = 'bch' | 'meetings' | 'transfers' | 'ubkt';

interface PollVoteEntry {
  actor: string;
  option: string;
  comment: string;
  at: string;
}

interface BchMeetingMember {
  id: string;
  name: string;
  role: string;
  present: boolean;
  consecutiveAbsences: number;
}

const PIPELINE_STAGES = [
  'Cảm tình Đoàn',
  'Kết nạp Đoàn',
  'Đoàn viên ưu tú',
  'Phát triển Đảng',
] as const;

function GovernancePageInner() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') as GovTab | null;

  const { user } = useAuthStore();
  const { governanceRecords, hydrateFromNhost, upsertGovernance } = useM4Store();
  const { showToast } = useToastStore();

  const currentRole = user?.role ?? 'GUEST';
  const actorName = user?.name || user?.code || 'Cán bộ Đoàn';
  const isLeaderView = isHighLevelLeader(user);
  const canCreatePoll = isDirectOperator(user);
  const canManageBch = isDirectOperator(user) || currentRole === 'UBKT';
  const canManageUbkt = isDirectOperator(user) || currentRole === 'UBKT';
  const canVote = currentRole !== 'GUEST' && !isLeaderView;

  const [activeTab, setActiveTab] = useState<GovTab>(
    initialTab && ['bch', 'meetings', 'transfers', 'ubkt'].includes(initialTab)
      ? initialTab
      : 'bch'
  );

  // Vote comment draft per poll
  const [pollCommentDrafts, setPollCommentDrafts] = useState<Record<string, string>>({});

  // Create Poll modal
  const [pollModalOpen, setPollModalOpen] = useState(false);
  const [newPollTitle, setNewPollTitle] = useState('');
  const [newPollDesc, setNewPollDesc] = useState('');
  const [newPollScope, setNewPollScope] = useState('BCH Đoàn phường (15 đ/c)');
  const [newPollDeadline, setNewPollDeadline] = useState('2026-12-20');

  // Create Transfer modal
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [tfMemberName, setTfMemberName] = useState('');
  const [tfDirection, setTfDirection] = useState('Chuyển đến');
  const [tfFromUnit, setTfFromUnit] = useState('');
  const [tfToUnit, setTfToUnit] = useState('Chi đoàn Khu phố 01');
  const [tfStage, setTfStage] = useState<(typeof PIPELINE_STAGES)[number]>('Kết nạp Đoàn');

  // Create Unit Meeting log modal
  const [meetingModalOpen, setMeetingModalOpen] = useState(false);
  const [mtTitle, setMtTitle] = useState('Sinh hoạt Chi đoàn định kỳ tháng 12/2026');
  const [mtUnitCode, setMtUnitCode] = useState(user?.code || 'TTH.CD.KP01');
  const [mtDate, setMtDate] = useState('2026-12-15');
  const [mtAttendees, setMtAttendees] = useState(14);
  const [mtSummary, setMtSummary] = useState('');

  // Create UBKT Case modal
  const [ubktModalOpen, setUbktModalOpen] = useState(false);
  const [ubktTitle, setUbktTitle] = useState('');
  const [ubktType, setUbktType] = useState('Kiểm tra chuyên đề 6 tháng');
  const [ubktTargets, setUbktTargets] = useState('Chi đoàn KP 01 - KP 10');
  const [ubktFinding, setUbktFinding] = useState('');

  useEffect(() => {
    void hydrateFromNhost();
  }, [hydrateFromNhost]);

  const polls = useMemo(
    () => governanceRecords.filter((r) => r.record_kind === 'poll'),
    [governanceRecords]
  );

  const bchMeeting = useMemo(
    () => governanceRecords.find((r) => r.record_kind === 'bch_meeting'),
    [governanceRecords]
  );

  const unitMeetings = useMemo(
    () => governanceRecords.filter((r) => r.record_kind === 'unit_meeting'),
    [governanceRecords]
  );

  const transfers = useMemo(
    () => governanceRecords.filter((r) => r.record_kind === 'member_transfer'),
    [governanceRecords]
  );

  const ubktCases = useMemo(
    () => governanceRecords.filter((r) => r.record_kind === 'ubkt_case'),
    [governanceRecords]
  );

  const bchMembers: BchMeetingMember[] = useMemo(() => {
    const raw = bchMeeting?.payload?.members;
    return Array.isArray(raw) ? (raw as BchMeetingMember[]) : [];
  }, [bchMeeting]);

  const bchAlertCount = bchMembers.filter((m) => m.consecutiveAbsences >= 3).length;
  const bchPresentCount = bchMembers.filter((m) => m.present).length;

  const handleCastVote = async (poll: GovernanceRecordM4, option: string) => {
    if (!canVote) {
      showToast('Vui lòng đăng nhập tài khoản cán bộ/chi đoàn để tham gia biểu quyết', 'warning');
      return;
    }
    const existingVotes =
      (poll.payload?.votes as Record<string, PollVoteEntry> | undefined) || {};
    const voterKey = user?.code || user?.email || actorName;
    const comment = (pollCommentDrafts[poll.id] || '').trim();
    const updatedVotes: Record<string, PollVoteEntry> = {
      ...existingVotes,
      [voterKey]: {
        actor: `${actorName} (${currentRole})`,
        option,
        comment,
        at: new Date().toISOString(),
      },
    };
    await upsertGovernance({
      ...poll,
      payload: {
        ...poll.payload,
        votes: updatedVotes,
      },
      updated_at: new Date().toISOString(),
    });
    showToast(`Đã ghi nhận phiếu biểu quyết "${option}" lên Nhost Postgres`, 'success');
  };

  const handleCreatePoll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPollTitle.trim()) return;
    const id = `poll_${Date.now()}`;
    await upsertGovernance({
      id,
      record_kind: 'poll',
      title: newPollTitle.trim(),
      status: 'Đang lấy ý kiến',
      payload: {
        description: newPollDesc.trim() || 'Lấy ý kiến biểu quyết trực tuyến theo Điều lệ Đoàn XIII.',
        scope: newPollScope,
        deadline: newPollDeadline,
        options: ['Đồng ý', 'Cần điều chỉnh dự thảo', 'Không đồng ý'],
        votes: {},
      },
      created_by: actorName,
      updated_at: new Date().toISOString(),
    });
    setPollModalOpen(false);
    setNewPollTitle('');
    setNewPollDesc('');
    showToast('Đã phát hành phiếu biểu quyết mới', 'success');
  };

  const handleToggleBchMember = async (
    memberId: string,
    updates: Partial<BchMeetingMember>
  ) => {
    if (!bchMeeting || !canManageBch) {
      showToast('Chỉ BTV / Thường trực / UBKT mới được cập nhật điểm danh BCH', 'warning');
      return;
    }
    const nextMembers = bchMembers.map((m) =>
      m.id === memberId ? { ...m, ...updates } : m
    );
    await upsertGovernance({
      ...bchMeeting,
      payload: {
        ...bchMeeting.payload,
        members: nextMembers,
      },
      updated_at: new Date().toISOString(),
    });
  };

  const handleUpdateTransfer = async (
    record: GovernanceRecordM4,
    payloadUpdates: Record<string, unknown>,
    statusOverride?: string
  ) => {
    const nextPayload = { ...record.payload, ...payloadUpdates };
    const syncedBoth =
      Boolean(nextPayload.appTnvnSynced) && Boolean(nextPayload.paperBookSynced);
    await upsertGovernance({
      ...record,
      status: statusOverride || (syncedBoth ? 'Hoàn tất 2 chiều' : 'Đang đối soát 2 chiều'),
      payload: nextPayload,
      updated_at: new Date().toISOString(),
    });
    showToast('Đã cập nhật hồ sơ chuyển sinh hoạt & nghiệp vụ ĐV', 'success');
  };

  const handleCreateTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tfMemberName.trim()) return;
    await upsertGovernance({
      id: `transfer_${Date.now()}`,
      record_kind: 'member_transfer',
      title: `Chuyển SH Đoàn 2 chiều: ĐV ${tfMemberName.trim()}`,
      status: 'Đang đối soát 2 chiều',
      unit_code: user?.code || 'TTH.CD.KP01',
      payload: {
        memberName: tfMemberName.trim(),
        direction: tfDirection,
        fromUnit: tfFromUnit.trim() || 'Đơn vị ngoài phường',
        toUnit: tfToUnit.trim() || 'Chi đoàn Khu phố 01',
        appTnvnSynced: false,
        paperBookSynced: false,
        stage: tfStage,
        slaHoursRemaining: 48,
      },
      created_by: actorName,
      updated_at: new Date().toISOString(),
    });
    setTransferModalOpen(false);
    setTfMemberName('');
    setTfFromUnit('');
    showToast('Đã thêm hồ sơ chuyển sinh hoạt 2 chiều (SLA 48h)', 'success');
  };

  const handleCreateUnitMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    await upsertGovernance({
      id: `unit_mt_${Date.now()}`,
      record_kind: 'unit_meeting',
      title: mtTitle.trim(),
      status: 'Đã sinh hoạt',
      unit_code: mtUnitCode.trim(),
      payload: {
        meetingDate: mtDate,
        attendees: Number(mtAttendees) || 0,
        summary: mtSummary.trim() || 'Sinh hoạt chi đoàn định kỳ đúng quy trình Điều lệ XIII.',
      },
      created_by: actorName,
      updated_at: new Date().toISOString(),
    });
    setMeetingModalOpen(false);
    setMtSummary('');
    showToast('Đã lưu biên bản sinh hoạt Chi đoàn tháng', 'success');
  };

  const handleCreateUbktCase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ubktTitle.trim()) return;
    await upsertGovernance({
      id: `ubkt_${Date.now()}`,
      record_kind: 'ubkt_case',
      title: ubktTitle.trim(),
      status: 'Đang thực hiện',
      payload: {
        caseType: ubktType,
        targetUnits: ubktTargets.trim(),
        inspector: actorName,
        finding: ubktFinding.trim() || 'Chưa ghi nhận vi phạm; tiếp tục theo dõi định kỳ.',
      },
      created_by: actorName,
      updated_at: new Date().toISOString(),
    });
    setUbktModalOpen(false);
    setUbktTitle('');
    setUbktFinding('');
    showToast('Đã ghi nhận hồ sơ kiểm tra UBKT', 'success');
  };

  if (currentRole === 'CD' || currentRole === 'LD' || currentRole === 'GUEST') {
    return (
      <AppLayout pageTitle="Không có quyền truy cập">
        <div className="max-w-xl mx-auto my-12 rounded-2xl border border-amber-200 bg-white p-6 text-center shadow-sm space-y-3">
          <ShieldAlert className="w-10 h-10 text-amber-500 mx-auto" />
          <h1 className="text-lg font-bold text-slate-900">
            Phân hệ Biểu quyết &amp; Giám sát UBKT đã được tắt cho Chi đoàn
          </h1>
          <p className="text-xs text-slate-600 leading-relaxed">
            Khu vực này chỉ mở cho Thường trực, Ban Thường vụ, Ban Chấp hành và Ủy ban Kiểm tra Đoàn phường.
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
    <AppLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Header */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-50 text-[#0056A3] text-xs font-semibold mb-2">
              <Gavel className="w-3.5 h-3.5" />
              Điều lệ Đoàn XIII • Điều hành BTV / BCH / UBKT
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
              Biểu quyết Trực tuyến & Nghiệp vụ Điều lệ XIII
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Lấy ý kiến nghị quyết BTV/BCH, điểm danh 15 ủy viên BCH, theo dõi sinh hoạt Chi đoàn, chuyển sinh hoạt 2 chiều và giám sát UBKT.
            </p>
          </div>
          {canCreatePoll && (
            <button
              type="button"
              onClick={() => setPollModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0056A3] text-white text-sm font-semibold hover:bg-[#004482] shadow-sm shrink-0"
            >
              <Plus className="w-4 h-4" />
              Tạo Biểu quyết mới
            </button>
          )}
        </div>

        {/* Polls Section */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Vote className="w-5 h-5 text-[#0056A3]" />
              Biểu quyết trực tuyến BTV / BCH ({polls.length})
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {polls.map((poll) => {
              const options = Array.isArray(poll.payload?.options)
                ? (poll.payload.options as string[])
                : ['Đồng ý', 'Cần điều chỉnh', 'Không đồng ý'];
              const votesMap =
                (poll.payload?.votes as Record<string, PollVoteEntry> | undefined) || {};
              const voteEntries = Object.values(votesMap);
              const totalVotes = voteEntries.length;
              const myKey = user?.code || user?.email || actorName;
              const myVote = votesMap[myKey];

              return (
                <div
                  key={poll.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                        {poll.status}
                      </span>
                      <span className="text-xs text-slate-500">
                        Phạm vi: {String(poll.payload?.scope || 'BTV / BCH')} • Hạn:{' '}
                        {String(poll.payload?.deadline || '—')}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{poll.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {String(poll.payload?.description || '')}
                    </p>
                  </div>

                  {/* Tallies */}
                  <div className="space-y-2">
                    {options.map((opt) => {
                      const count = voteEntries.filter((v) => v.option === opt).length;
                      const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
                      const isSelected = myVote?.option === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => void handleCastVote(poll, opt)}
                          className={`w-full text-left p-2.5 rounded-xl border transition-all ${
                            isSelected
                              ? 'border-[#0056A3] bg-sky-50/70 ring-1 ring-[#0056A3]'
                              : 'border-slate-200 hover:border-sky-300 bg-slate-50/50'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs font-semibold mb-1">
                            <span className="flex items-center gap-1.5 text-slate-800">
                              {isSelected && (
                                <CheckCircle2 className="w-3.5 h-3.5 text-[#0056A3]" />
                              )}
                              {opt}
                            </span>
                            <span className="text-slate-600">
                              {count} phiếu ({pct}%)
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#0056A3] rounded-full transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Proposal / Comment Input & Voters list */}
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <input
                      type="text"
                      value={pollCommentDrafts[poll.id] ?? myVote?.comment ?? ''}
                      onChange={(e) =>
                        setPollCommentDrafts((prev) => ({ ...prev, [poll.id]: e.target.value }))
                      }
                      placeholder="Đề xuất chỉnh sửa dự thảo / ghi chú biểu quyết (tùy chọn)..."
                      className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:border-[#0056A3] outline-none"
                    />
                    {voteEntries.length > 0 && (
                      <div className="max-h-24 overflow-y-auto space-y-1">
                        {voteEntries.map((v, idx) => (
                          <div key={idx} className="text-[11px] text-slate-600 flex flex-wrap gap-1.5">
                            <span className="font-semibold text-slate-800">{v.actor}:</span>
                            <span className="text-[#0056A3] font-medium">{v.option}</span>
                            {v.comment && <span className="italic text-slate-500">— “{v.comment}”</span>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 4 Charter XIII Tabs */}
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="flex flex-wrap border-b border-slate-200 bg-slate-50/70 px-3 pt-3 gap-1.5">
            {[
              {
                id: 'bch' as const,
                label: 'Kỳ họp BCH & Điểm danh 15 đ/c',
                icon: Users,
                badge: bchAlertCount > 0 ? `${bchAlertCount} cảnh báo` : `${bchPresentCount}/15`,
                alert: bchAlertCount > 0,
              },
              {
                id: 'meetings' as const,
                label: 'Sinh hoạt Chi đoàn & Đại hội',
                icon: Calendar,
                badge: `${db.units.khu_pho_branches.length + unitMeetings.length}`,
              },
              {
                id: 'transfers' as const,
                label: 'Nghiệp vụ ĐV & Chuyển SH 2 chiều',
                icon: ArrowRightLeft,
                badge: `${transfers.length}`,
              },
              {
                id: 'ubkt' as const,
                label: 'UBKT, Kiểm tra & Khiếu nại',
                icon: ShieldCheck,
                badge: `${ubktCases.length}`,
              },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-t-xl border-b-2 transition-colors ${
                    isActive
                      ? 'bg-white text-[#0056A3] border-[#0056A3]'
                      : 'text-slate-600 border-transparent hover:text-slate-900 hover:bg-white/60'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                      tab.alert
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-slate-200/80 text-slate-700'
                    }`}
                  >
                    {tab.badge}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="p-5">
            {/* TAB 1: BCH 15-member attendance & 3-consecutive-absences alert */}
            {activeTab === 'bch' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      {bchMeeting?.title || 'Kỳ họp Ban Chấp hành Đoàn phường'}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Ngày họp: {String(bchMeeting?.payload?.meetingDate || '2026-12-08')} • Địa điểm:{' '}
                      {String(bchMeeting?.payload?.location || 'Hội trường 294 Lê Văn Khương')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="px-3 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
                      Có mặt: {bchPresentCount}/{bchMembers.length}
                    </span>
                    <span className="px-3 py-1 rounded-lg bg-rose-50 text-rose-700 font-semibold border border-rose-200">
                      Vắng ≥ 3 kỳ: {bchAlertCount}
                    </span>
                  </div>
                </div>

                {bchAlertCount > 0 && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 flex items-start gap-3">
                    <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                    <div className="text-xs text-rose-900 space-y-1">
                      <p className="font-bold text-sm">
                        Cảnh báo Điều lệ Đoàn XIII: Có {bchAlertCount} Ủy viên BCH vắng ≥ 3 kỳ họp liên tiếp!
                      </p>
                      <p>
                        Theo Điều lệ Đoàn XIII, Ủy viên BCH vắng họp 03 kỳ liên tiếp không có lý do chính đáng sẽ bị xem xét miễn nhiệm / thôi tham gia BCH.
                      </p>
                    </div>
                  </div>
                )}

                {/* Mobile Cards for 15 BCH Members */}
                <div className="space-y-2.5 md:hidden">
                  {bchMembers.map((member, index) => {
                    const isDanger = member.consecutiveAbsences >= 3;
                    return (
                      <div
                        key={member.id}
                        className={`rounded-xl border p-3.5 space-y-2.5 ${
                          isDanger
                            ? 'border-rose-300 bg-rose-50/70'
                            : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold text-slate-900">
                              {index + 1}. {member.name}
                            </p>
                            <p className="text-xs text-slate-600">{member.role}</p>
                          </div>
                          {isDanger && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white shrink-0">
                              <AlertTriangle className="w-3 h-3" />
                              Vắng ≥ 3 kỳ
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70">
                          <button
                            type="button"
                            disabled={!canManageBch}
                            onClick={() =>
                              void handleToggleBchMember(member.id, {
                                present: !member.present,
                                consecutiveAbsences: member.present
                                  ? member.consecutiveAbsences + 1
                                  : 0,
                              })
                            }
                            className={`min-h-[40px] flex-1 rounded-xl text-xs font-bold border ${
                              member.present
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-rose-50 text-rose-700 border-rose-200'
                            } disabled:opacity-60`}
                          >
                            {member.present ? '✓ Có mặt kỳ này' : '✕ Vắng mặt'}
                          </button>
                          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                            <span>{member.consecutiveAbsences} kỳ vắng</span>
                            {canManageBch && (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleToggleBchMember(member.id, {
                                      consecutiveAbsences: Math.max(
                                        0,
                                        member.consecutiveAbsences - 1
                                      ),
                                    })
                                  }
                                  className="h-9 w-9 rounded-lg border border-slate-300 bg-white font-bold"
                                >
                                  -
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleToggleBchMember(member.id, {
                                      present: false,
                                      consecutiveAbsences: member.consecutiveAbsences + 1,
                                    })
                                  }
                                  className="h-9 w-9 rounded-lg border border-slate-300 bg-white font-bold"
                                >
                                  +
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                      <tr>
                        <th className="py-3 px-4">#</th>
                        <th className="py-3 px-4">Họ và tên Ủy viên BCH</th>
                        <th className="py-3 px-4">Chức danh</th>
                        <th className="py-3 px-4">Điểm danh kỳ này</th>
                        <th className="py-3 px-4">Số kỳ vắng liên tiếp</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {bchMembers.map((member, index) => {
                        const isDanger = member.consecutiveAbsences >= 3;
                        return (
                          <tr
                            key={member.id}
                            className={isDanger ? 'bg-rose-50/60' : 'hover:bg-slate-50/70'}
                          >
                            <td className="py-2.5 px-4 text-slate-500 font-mono text-xs">
                              {index + 1}
                            </td>
                            <td className="py-2.5 px-4 font-semibold text-slate-900">
                              <div className="flex items-center gap-2">
                                {member.name}
                                {isDanger && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-600 text-white">
                                    <AlertTriangle className="w-3 h-3" />
                                    Vắng ≥ 3 kỳ
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-2.5 px-4 text-slate-600">{member.role}</td>
                            <td className="py-2.5 px-4">
                              <button
                                type="button"
                                disabled={!canManageBch}
                                onClick={() =>
                                  void handleToggleBchMember(member.id, {
                                    present: !member.present,
                                    consecutiveAbsences: member.present
                                      ? member.consecutiveAbsences + 1
                                      : 0,
                                  })
                                }
                                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                                  member.present
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                    : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                                } disabled:opacity-60`}
                              >
                                {member.present ? 'Có mặt' : 'Vắng mặt'}
                              </button>
                            </td>
                            <td className="py-2.5 px-4">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`font-bold ${
                                    isDanger ? 'text-rose-700' : 'text-slate-700'
                                  }`}
                                >
                                  {member.consecutiveAbsences} kỳ
                                </span>
                                {canManageBch && (
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void handleToggleBchMember(member.id, {
                                          consecutiveAbsences: Math.max(
                                            0,
                                            member.consecutiveAbsences - 1
                                          ),
                                        })
                                      }
                                      className="w-6 h-6 rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 text-xs font-bold"
                                    >
                                      -
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void handleToggleBchMember(member.id, {
                                          present: false,
                                          consecutiveAbsences: member.consecutiveAbsences + 1,
                                        })
                                      }
                                      className="w-6 h-6 rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 text-xs font-bold"
                                    >
                                      +
                                    </button>
                                  </div>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 2: Unit Monthly Meetings & Congress Schedule */}
            {activeTab === 'meetings' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Theo dõi Sinh hoạt Chi đoàn tháng & Đại hội Chi đoàn
                    </h3>
                    <p className="text-xs text-slate-500">
                      Tổng hợp lịch Đại hội đã tổ chức và nhật ký sinh hoạt Chi đoàn tháng của các đơn vị trực thuộc.
                    </p>
                  </div>
                  {canVote && (
                    <button
                      type="button"
                      onClick={() => setMeetingModalOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0056A3] text-white text-xs font-semibold hover:bg-[#004482]"
                    >
                      <Plus className="w-4 h-4" />
                      Ghi nhận Sinh hoạt tháng
                    </button>
                  )}
                </div>

                {unitMeetings.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {unitMeetings.map((mt) => (
                      <div
                        key={mt.id}
                        className="p-4 rounded-xl border border-sky-200 bg-sky-50/50 space-y-1.5"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono font-bold text-[#0056A3]">
                            {mt.unit_code || 'Chi đoàn'}
                          </span>
                          <span className="text-slate-500">
                            Ngày: {String(mt.payload?.meetingDate || '')} •{' '}
                            {String(mt.payload?.attendees || 0)} ĐV dự
                          </span>
                        </div>
                        <p className="text-sm font-bold text-slate-900">{mt.title}</p>
                        <p className="text-xs text-slate-600">
                          {String(mt.payload?.summary || '')}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[420px] overflow-y-auto pr-1">
                  {db.units.khu_pho_branches.map((kp) => (
                    <div
                      key={kp.code}
                      className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs text-slate-900">{kp.name}</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Đã tổ chức ĐH
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">
                        Bí thư: <strong>{kp.secretary.name}</strong> ({kp.member_count} ĐV)
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {kp.congress_2026_2027?.time || 'Đã hoàn tất'} •{' '}
                        {kp.congress_2026_2027?.location || kp.secretary.address}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 3: Member Pipeline & Two-Way Transfers */}
            {activeTab === 'transfers' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Quy trình Nghiệp vụ Đoàn viên & Chuyển Sinh hoạt 2 chiều
                    </h3>
                    <p className="text-xs text-slate-500">
                      Theo dõi tiến trình phát triển Đoàn viên – Đảng viên và kiểm soát đồng bộ song song App TNVN + Sổ Đoàn giấy (SLA 24–48h).
                    </p>
                  </div>
                  {canVote && (
                    <button
                      type="button"
                      onClick={() => setTransferModalOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0056A3] text-white text-xs font-semibold hover:bg-[#004482]"
                    >
                      <Plus className="w-4 h-4" />
                      Thêm hồ sơ Chuyển SH / Phát triển
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {transfers.map((tf) => {
                    const p = tf.payload || {};
                    const appSynced = Boolean(p.appTnvnSynced);
                    const paperSynced = Boolean(p.paperBookSynced);
                    const currentStage = String(p.stage || 'Kết nạp Đoàn');
                    const slaHours = Number(p.slaHoursRemaining ?? 48);

                    return (
                      <div
                        key={tf.id}
                        className="p-4 rounded-xl border border-slate-200 bg-white space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-sky-50 text-[#0056A3] mb-1">
                              {String(p.direction || 'Chuyển đến')}
                            </span>
                            <h4 className="text-sm font-bold text-slate-900">{tf.title}</h4>
                            <p className="text-xs text-slate-500">
                              Từ: {String(p.fromUnit || '—')} → Đến: {String(p.toUnit || '—')}
                            </p>
                          </div>
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${
                              appSynced && paperSynced
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-amber-50 text-amber-800 border border-amber-200'
                            }`}
                          >
                            <Clock className="w-3 h-3" />
                            {appSynced && paperSynced ? 'Hoàn tất 2 chiều' : `SLA ${slaHours}h`}
                          </span>
                        </div>

                        {/* Pipeline Stage Stepper */}
                        <div className="grid grid-cols-4 gap-1.5">
                          {PIPELINE_STAGES.map((st) => {
                            const active = currentStage === st;
                            return (
                              <button
                                key={st}
                                type="button"
                                disabled={!canVote}
                                onClick={() => void handleUpdateTransfer(tf, { stage: st })}
                                className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold border text-center transition-colors ${
                                  active
                                    ? 'bg-[#0056A3] text-white border-[#0056A3]'
                                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                                }`}
                              >
                                {st}
                              </button>
                            );
                          })}
                        </div>

                        {/* 2-way Sync Checklist */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                          <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer text-xs font-medium text-slate-800">
                            <input
                              type="checkbox"
                              checked={appSynced}
                              disabled={!canVote}
                              onChange={(e) =>
                                void handleUpdateTransfer(tf, {
                                  appTnvnSynced: e.target.checked,
                                })
                              }
                              className="w-4 h-4 accent-[#0056A3]"
                            />
                            Đồng bộ App Thanh niên VN
                          </label>
                          <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer text-xs font-medium text-slate-800">
                            <input
                              type="checkbox"
                              checked={paperSynced}
                              disabled={!canVote}
                              onChange={(e) =>
                                void handleUpdateTransfer(tf, {
                                  paperBookSynced: e.target.checked,
                                })
                              }
                              className="w-4 h-4 accent-[#0056A3]"
                            />
                            Tiếp nhận Sổ Đoàn giấy
                          </label>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB 4: UBKT Inspection & Complaints */}
            {activeTab === 'ubkt' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Hồ sơ Kiểm tra, Giám sát UBKT & Giải quyết Khiếu nại
                    </h3>
                    <p className="text-xs text-slate-500">
                      Lưu trữ biên bản kiểm tra chuyên đề Đoàn phí, thực hiện Điều lệ XIII và phản ánh kỷ luật.
                    </p>
                  </div>
                  {canManageUbkt && (
                    <button
                      type="button"
                      onClick={() => setUbktModalOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0056A3] text-white text-xs font-semibold hover:bg-[#004482]"
                    >
                      <Plus className="w-4 h-4" />
                      Ghi nhận Kiểm tra UBKT
                    </button>
                  )}
                </div>

                <div className="space-y-3">
                  {ubktCases.map((uc) => (
                    <div
                      key={uc.id}
                      className="p-4 rounded-xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-sky-50 text-[#0056A3] border border-sky-200">
                            {String(uc.payload?.caseType || 'Kiểm tra UBKT')}
                          </span>
                          <span className="text-xs text-slate-500">
                            Đối tượng: {String(uc.payload?.targetUnits || '—')}
                          </span>
                        </div>
                        <h4 className="text-sm font-bold text-slate-900">{uc.title}</h4>
                        <p className="text-xs text-slate-600">
                          Kết luận / Ghi nhận: {String(uc.payload?.finding || '')}
                        </p>
                      </div>
                      <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0 self-start">
                        {uc.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Modal: Create Poll */}
      {pollModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreatePoll}
            className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Tạo Biểu quyết mới</h3>
              <button
                type="button"
                onClick={() => setPollModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nội dung biểu quyết *
                </label>
                <input
                  type="text"
                  required
                  value={newPollTitle}
                  onChange={(e) => setNewPollTitle(e.target.value)}
                  placeholder="VD: Thông qua kế hoạch Tháng Thanh niên 2027..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Phạm vi</label>
                  <select
                    value={newPollScope}
                    onChange={(e) => setNewPollScope(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="BCH Đoàn phường (15 đ/c)">BCH Đoàn phường (15 đ/c)</option>
                    <option value="BTV Đoàn phường (5 đ/c)">BTV Đoàn phường (5 đ/c)</option>
                    <option value="55 Cơ sở Đoàn trực thuộc">55 Cơ sở Đoàn trực thuộc</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Hạn chót</label>
                  <input
                    type="date"
                    value={newPollDeadline}
                    onChange={(e) => setNewPollDeadline(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tóm tắt dự thảo / căn cứ
                </label>
                <textarea
                  rows={3}
                  value={newPollDesc}
                  onChange={(e) => setNewPollDesc(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPollModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold bg-[#0056A3] text-white rounded-lg hover:bg-[#004482]"
              >
                Phát hành biểu quyết
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Create Transfer */}
      {transferModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateTransfer}
            className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Thêm Hồ sơ Chuyển Sinh hoạt / Nghiệp vụ ĐV
              </h3>
              <button
                type="button"
                onClick={() => setTransferModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Họ và tên Đoàn viên *
                </label>
                <input
                  type="text"
                  required
                  value={tfMemberName}
                  onChange={(e) => setTfMemberName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Chiều chuyển</label>
                  <select
                    value={tfDirection}
                    onChange={(e) => setTfDirection(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Chuyển đến">Chuyển đến phường</option>
                    <option value="Chuyển đi">Chuyển đi nơi khác</option>
                    <option value="Nội bộ">Điều chuyển nội bộ phường</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Giai đoạn</label>
                  <select
                    value={tfStage}
                    onChange={(e) =>
                      setTfStage(e.target.value as (typeof PIPELINE_STAGES)[number])
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {PIPELINE_STAGES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Đơn vị đi</label>
                  <input
                    type="text"
                    value={tfFromUnit}
                    onChange={(e) => setTfFromUnit(e.target.value)}
                    placeholder="VD: Đoàn Trường THPT..."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Đơn vị đến</label>
                  <input
                    type="text"
                    value={tfToUnit}
                    onChange={(e) => setTfToUnit(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setTransferModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold bg-[#0056A3] text-white rounded-lg hover:bg-[#004482]"
              >
                Lưu hồ sơ (SLA 48h)
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Unit Monthly Meeting */}
      {meetingModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateUnitMeeting}
            className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Ghi nhận Sinh hoạt Chi đoàn tháng</h3>
              <button
                type="button"
                onClick={() => setMeetingModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3">
              <input
                type="text"
                required
                value={mtTitle}
                onChange={(e) => setMtTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={mtUnitCode}
                  onChange={(e) => setMtUnitCode(e.target.value)}
                  placeholder="Mã đơn vị"
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <input
                  type="date"
                  value={mtDate}
                  onChange={(e) => setMtDate(e.target.value)}
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <input
                  type="number"
                  min={0}
                  value={mtAttendees}
                  onChange={(e) => setMtAttendees(Number(e.target.value) || 0)}
                  placeholder="Quân số"
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <textarea
                rows={3}
                value={mtSummary}
                onChange={(e) => setMtSummary(e.target.value)}
                placeholder="Nội dung trọng tâm kỳ sinh hoạt Chi đoàn..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setMeetingModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 rounded-lg"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold bg-[#0056A3] text-white rounded-lg"
              >
                Lưu biên bản
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: UBKT Case */}
      {ubktModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateUbktCase}
            className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Ghi nhận Kiểm tra UBKT</h3>
              <button
                type="button"
                onClick={() => setUbktModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3">
              <input
                type="text"
                required
                value={ubktTitle}
                onChange={(e) => setUbktTitle(e.target.value)}
                placeholder="Tiêu đề đợt kiểm tra / phản ánh..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={ubktType}
                  onChange={(e) => setUbktType(e.target.value)}
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  value={ubktTargets}
                  onChange={(e) => setUbktTargets(e.target.value)}
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <textarea
                rows={3}
                value={ubktFinding}
                onChange={(e) => setUbktFinding(e.target.value)}
                placeholder="Kết luận kiểm tra / kiến nghị..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setUbktModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 rounded-lg"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold bg-[#0056A3] text-white rounded-lg"
              >
                Lưu hồ sơ UBKT
              </button>
            </div>
          </form>
        </div>
      )}
    </AppLayout>
  );
}

export default function GovernancePage() {
  return (
    <Suspense
      fallback={
        <AppLayout>
          <div className="p-8 text-center text-sm text-slate-500">
            Đang tải module Biểu quyết & Điều lệ XIII...
          </div>
        </AppLayout>
      }
    >
      <GovernancePageInner />
    </Suspense>
  );
}
