'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import * as XLSX from 'xlsx';
import {
  ClipboardCheck,
  Users,
  HeartHandshake,
  FileText,
  Images,
  Plus,
  CheckCircle2,
  Clock,
  AlertCircle,
  Send,
  Upload,
  Search,
  X,
  FileSpreadsheet,
  MessageSquare,
  RotateCcw,
  Sparkles,
  Calendar,
  MapPin,
  Eye,
  Trash2,
  Building2,
  Camera,
  Crosshair,
  Trophy,
  Navigation,
  Lock,
  Globe,
  Check,
  Minus,
} from 'lucide-react';
import AppLayout from '@/components/layout/AppLayout';
import { db } from '@/lib/database';
import {
  TTH_EVENT_ZONES,
  evaluateGeofence,
  isDirectOperator,
  isGeoAuditorRole,
  isHighLevelLeader,
} from '@/lib/geofence';
import { compressImageFileToWebp } from '@/lib/imageWebp';
import { normalizeVi } from '@/lib/textUtils';
import { useAuthStore } from '@/store/authStore';
import { useM4Store } from '@/store/m4Store';
import { useToastStore } from '@/store/toastStore';
import type {
  CharityGalleryItemM4,
  SubmissionStatus,
  TaskCategory,
  TaskItemM4,
  TaskSourceLevel,
  TaskSubmissionM4,
} from '@/types/m4';

type TasksTab = 'tasks' | 'tracking' | 'thanhdoan' | 'gallery';

interface UnitRosterEntry {
  code: string;
  name: string;
  block: 'Khu phố' | 'Trường học' | 'HCSN - LLVT - DN' | 'Liên đội';
  leader: string;
}

const STATUS_BADGES: Record<SubmissionStatus, string> = {
  'Hoàn thành': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Chờ duyệt': 'bg-amber-50 text-amber-800 border-amber-200',
  'Đang làm': 'bg-sky-50 text-[#0056A3] border-sky-200',
  'Trả lại': 'bg-rose-50 text-rose-700 border-rose-200',
  'Chưa làm': 'bg-gray-100 text-gray-600 border-gray-200',
};

function TasksPageInner() {
  const searchParams = useSearchParams();
  const initialTabParam = searchParams.get('tab') as TasksTab | null;

  const { user } = useAuthStore();
  const {
    tasks,
    submissions,
    gallery,
    hydrateFromNhost,
    upsertTask,
    upsertSubmission,
    upsertGalleryItem,
    deleteGalleryItem,
  } = useM4Store();
  const { showToast } = useToastStore();

  const currentRole = user?.role ?? 'GUEST';
  const isLeaderView = isHighLevelLeader(user);
  const isManager = isDirectOperator(user);
  const isGeoAuditor = isGeoAuditorRole(currentRole);
  const isUnitUser = currentRole === 'CD' || currentRole === 'LD';
  const canPostGallery = currentRole !== 'GUEST' && !isLeaderView;

  const [activeTab, setActiveTab] = useState<TasksTab>(
    initialTabParam && ['tasks', 'tracking', 'thanhdoan', 'gallery'].includes(initialTabParam)
      ? initialTabParam
      : 'tasks'
  );
  const [statusFilter, setStatusFilter] = useState<'Tất cả' | SubmissionStatus>('Tất cả');
  const [selectedTaskId, setSelectedTaskId] = useState<string>('');
  const [blockFilter, setBlockFilter] = useState<string>('Tất cả');
  const [trackingSearch, setTrackingSearch] = useState('');
  const [galleryFilter, setGalleryFilter] = useState<string>('Tất cả');

  // Modals & Drawers
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [submitModalTask, setSubmitModalTask] = useState<TaskItemM4 | null>(null);
  const [reviewSubmission, setReviewSubmission] = useState<TaskSubmissionM4 | null>(null);
  const [galleryModalOpen, setGalleryModalOpen] = useState(false);
  const [lightboxItem, setLightboxItem] = useState<CharityGalleryItemM4 | null>(null);

  // Create Task Form
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newSource, setNewSource] = useState<TaskSourceLevel>('Đoàn phường');
  const [newDocNumber, setNewDocNumber] = useState('');
  const [newCategory, setNewCategory] = useState<TaskCategory>('Hoạt động Phong trào');
  const [newScope, setNewScope] = useState('Tất cả 55 đơn vị');
  const [newDeadline, setNewDeadline] = useState('2026-12-25');
  const [newZoneId, setNewZoneId] = useState('truso');
  const [newEventLocation, setNewEventLocation] = useState(TTH_EVENT_ZONES[0].label);
  const [newEventLat, setNewEventLat] = useState(String(TTH_EVENT_ZONES[0].lat));
  const [newEventLng, setNewEventLng] = useState(String(TTH_EVENT_ZONES[0].lng));
  const [newEventRadius, setNewEventRadius] = useState(String(TTH_EVENT_ZONES[0].radiusM));
  const [newStrictGeofence, setNewStrictGeofence] = useState(false);

  // Unit Evidence Submission Form (+ Photo & GPS Check-in)
  const [subAttendees, setSubAttendees] = useState('10');
  const [subBeneficiaries, setSubBeneficiaries] = useState('0');
  const [subFunding, setSubFunding] = useState('0');
  const [subNote, setSubNote] = useState('');
  const [subPhoto, setSubPhoto] = useState<string | undefined>(undefined);
  const [subLat, setSubLat] = useState<number | undefined>(undefined);
  const [subLng, setSubLng] = useState<number | undefined>(undefined);
  const [subAccuracy, setSubAccuracy] = useState<number | undefined>(undefined);
  const [subCheckinAt, setSubCheckinAt] = useState<string | undefined>(undefined);
  const [subLocating, setSubLocating] = useState(false);
  const [subGpsError, setSubGpsError] = useState<string | null>(null);

  // Review Drawer Form
  const [reviewerNote, setReviewerNote] = useState('');
  const [publishToGallery, setPublishToGallery] = useState(true);

  // Add Gallery Photo Form
  const [galTitle, setGalTitle] = useState('');
  const [galCategory, setGalCategory] =
    useState<CharityGalleryItemM4['category']>('Thiện nguyện - An sinh');
  const [galLocation, setGalLocation] = useState('');
  const [galImpact, setGalImpact] = useState('');
  const [galImage, setGalImage] = useState('');

  useEffect(() => {
    void hydrateFromNhost();
  }, [hydrateFromNhost]);

  useEffect(() => {
    if (
      initialTabParam &&
      ['tasks', 'tracking', 'thanhdoan', 'gallery'].includes(initialTabParam)
    ) {
      setActiveTab(initialTabParam);
    }
  }, [initialTabParam]);

  useEffect(() => {
    if (!selectedTaskId && tasks.length > 0) {
      setSelectedTaskId(tasks[0].id);
    }
  }, [tasks, selectedTaskId]);

  // Build full 55-unit roster
  const unitRoster = useMemo<UnitRosterEntry[]>(() => {
    const kps: UnitRosterEntry[] = db.units.khu_pho_branches.map((u) => ({
      code: u.code,
      name: u.name,
      block: 'Khu phố',
      leader: u.secretary.name,
    }));
    const schools: UnitRosterEntry[] = db.units.school_youth_unions.map((u) => ({
      code: u.code,
      name: u.name,
      block: 'Trường học',
      leader: u.secretary || 'Đang cập nhật',
    }));
    const hcsn: UnitRosterEntry[] = db.units.hcsn_llvt_dn_units.map((u) => ({
      code: u.code,
      name: u.name,
      block: 'HCSN - LLVT - DN',
      leader: u.secretary || 'Đang cập nhật',
    }));
    const lds: UnitRosterEntry[] = db.units.lien_doi_units.map((u) => ({
      code: u.code,
      name: u.name,
      block: 'Liên đội',
      leader: u.tpt_name || 'GV Tổng phụ trách',
    }));
    return [...kps, ...schools, ...hcsn, ...lds];
  }, []);

  const currentTask = useMemo(
    () => tasks.find((t) => t.id === selectedTaskId) ?? tasks[0] ?? null,
    [tasks, selectedTaskId]
  );

  // Aggregate metrics
  const metrics = useMemo(() => {
    const pendingCount = submissions.filter((s) => s.status === 'Chờ duyệt').length;
    const completedCount = submissions.filter((s) => s.status === 'Hoàn thành').length;
    const totalAttendees = submissions.reduce((sum, s) => sum + (s.attendees_count || 0), 0);
    const totalBeneficiaries = submissions.reduce(
      (sum, s) => sum + (s.beneficiaries_count || 0),
      0
    );
    const totalFunding = submissions.reduce((sum, s) => sum + (s.funding_vnd || 0), 0);
    const thanhDoanDocs = tasks.filter((t) => t.source_level === 'Thành Đoàn TP.HCM').length;
    return {
      pendingCount,
      completedCount,
      totalAttendees,
      totalBeneficiaries,
      totalFunding,
      thanhDoanDocs,
    };
  }, [submissions, tasks]);

  // Filter submissions list for Task Board
  const visibleSubmissions = useMemo(() => {
    return submissions.filter((s) => {
      if (isUnitUser && user?.code && s.unit_code !== user.code) return false;
      if (statusFilter !== 'Tất cả' && s.status !== statusFilter) return false;
      return true;
    });
  }, [submissions, isUnitUser, user?.code, statusFilter]);

  // Matrix rows for 55 units against currentTask
  const trackingRows = useMemo(() => {
    if (!currentTask) return [];
    const subByUnit = new Map<string, TaskSubmissionM4>();
    submissions
      .filter((s) => s.task_id === currentTask.id)
      .forEach((s) => subByUnit.set(s.unit_code, s));

    const q = normalizeVi(trackingSearch);
    return unitRoster
      .filter((u) => {
        if (currentTask.target_scope === '26 Khu phố' && u.block !== 'Khu phố') return false;
        if (
          currentTask.target_scope === 'Trường học & 7 Liên đội' &&
          u.block !== 'Trường học' &&
          u.block !== 'Liên đội'
        )
          return false;
        if (blockFilter !== 'Tất cả' && u.block !== blockFilter) return false;
        if (q) {
          const hay = normalizeVi(`${u.code} ${u.name} ${u.leader} ${u.block}`);
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .map((u) => {
        const sub = subByUnit.get(u.code);
        return {
          unit: u,
          submission: sub ?? null,
          status: (sub?.status ?? 'Chưa làm') as SubmissionStatus,
        };
      });
  }, [currentTask, submissions, unitRoster, blockFilter, trackingSearch]);

  const trackingSummary = useMemo(() => {
    const done = trackingRows.filter((r) => r.status === 'Hoàn thành').length;
    const pending = trackingRows.filter((r) => r.status === 'Chờ duyệt').length;
    const doing = trackingRows.filter((r) => r.status === 'Đang làm').length;
    const ack = trackingRows.filter((r) => r.submission?.acknowledged).length;
    const attendees = trackingRows.reduce(
      (sum, r) => sum + (r.submission?.attendees_count || 0),
      0
    );
    const outsideGeoCount = trackingRows.filter(
      (r) => r.submission?.geofence_status === 'outside_zone'
    ).length;
    return { total: trackingRows.length, done, pending, doing, ack, attendees, outsideGeoCount };
  }, [trackingRows]);

  // Chi đoàn Emulation Ranking + Full Unit × Activity Matrix across ALL 55 units & ALL tasks
  const emulationData = useMemo(() => {
    const subMap = new Map<string, TaskSubmissionM4>();
    submissions.forEach((s) => {
      subMap.set(`${s.task_id}__${s.unit_code}`, s);
    });

    const totalTasks = Math.max(1, tasks.length);
    const rankedUnits = unitRoster
      .map((u) => {
        let doneCount = 0;
        let pendingCount = 0;
        let doingCount = 0;
        let insideZoneCount = 0;
        let outsideZoneCount = 0;
        let attendeesTotal = 0;

        const perTaskStatus = tasks.map((t) => {
          const sub = subMap.get(`${t.id}__${u.code}`);
          const st: SubmissionStatus = sub?.status ?? 'Chưa làm';
          if (st === 'Hoàn thành') doneCount += 1;
          else if (st === 'Chờ duyệt') pendingCount += 1;
          else if (st === 'Đang làm') doingCount += 1;
          if (sub?.geofence_status === 'inside_zone') insideZoneCount += 1;
          if (sub?.geofence_status === 'outside_zone') outsideZoneCount += 1;
          attendeesTotal += sub?.attendees_count || 0;
          return { taskId: t.id, status: st, sub: sub ?? null };
        });

        const participatedCount = doneCount + pendingCount;
        const participationPct = Math.round((participatedCount / totalTasks) * 100);
        const emulationScore =
          doneCount * 25 +
          pendingCount * 10 +
          doingCount * 4 +
          insideZoneCount * 5 +
          Math.min(20, Math.floor(attendeesTotal / 2));

        return {
          unit: u,
          perTaskStatus,
          doneCount,
          pendingCount,
          participatedCount,
          participationPct,
          attendeesTotal,
          insideZoneCount,
          outsideZoneCount,
          emulationScore,
        };
      })
      .sort(
        (a, b) =>
          b.emulationScore - a.emulationScore ||
          b.participatedCount - a.participatedCount ||
          b.attendeesTotal - a.attendeesTotal
      );

    const topBangA = rankedUnits.filter((r) => r.unit.block === 'Khu phố').slice(0, 3);
    const topBangB = rankedUnits.filter((r) => r.unit.block !== 'Khu phố').slice(0, 3);

    const perActivityStats = tasks.map((t) => {
      const done = submissions.filter((s) => s.task_id === t.id && s.status === 'Hoàn thành').length;
      const pending = submissions.filter((s) => s.task_id === t.id && s.status === 'Chờ duyệt').length;
      const pct = Math.round(((done + pending) / 55) * 100);
      return { task: t, done, pending, pct };
    });

    return { rankedUnits, topBangA, topBangB, perActivityStats };
  }, [unitRoster, tasks, submissions]);

  const handleOpenCreateTask = (defaultSource: TaskSourceLevel) => {
    setNewTitle('');
    setNewDesc('');
    setNewSource(defaultSource);
    setNewDocNumber('');
    setNewCategory(
      defaultSource === 'Thành Đoàn TP.HCM'
        ? 'Triển khai CV Thành Đoàn'
        : 'Hoạt động Phong trào'
    );
    setNewScope('Tất cả 55 đơn vị');
    setNewDeadline('2026-12-25');
    setNewZoneId('truso');
    setNewEventLocation(TTH_EVENT_ZONES[0].label);
    setNewEventLat(String(TTH_EVENT_ZONES[0].lat));
    setNewEventLng(String(TTH_EVENT_ZONES[0].lng));
    setNewEventRadius(String(TTH_EVENT_ZONES[0].radiusM));
    setNewStrictGeofence(false);
    setTaskModalOpen(true);
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      showToast('Vui lòng nhập Tên đợt hoạt động / Văn bản triển khai.', 'warning');
      return;
    }
    const created: TaskItemM4 = {
      id: `task_${Date.now()}`,
      title: newTitle.trim(),
      description: newDesc.trim() || 'Triển khai thực hiện nghiêm túc, đúng hạn và đính kèm ảnh + tọa độ GPS.',
      source_level: newSource,
      doc_number: newDocNumber.trim() || undefined,
      category: newCategory,
      target_scope: newScope,
      target_units: [],
      deadline: newDeadline,
      require_photo: true,
      require_attendance: true,
      event_lat: Number(newEventLat) || 10.8698,
      event_lng: Number(newEventLng) || 106.6472,
      event_radius_m: Math.max(50, Number(newEventRadius) || 250),
      event_location_name: newEventLocation.trim() || 'Địa bàn Phường Tân Thới Hiệp',
      strict_geofence: newStrictGeofence,
      created_by: user?.name || 'Quản lý Vận hành',
      updated_at: new Date().toISOString(),
    };
    upsertTask(created);
    setSelectedTaskId(created.id);
    setTaskModalOpen(false);
    showToast(`Đã phát hành "${created.title}" lên Nhost Postgres`, 'success');
  };

  const captureCurrentGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setSubGpsError('Trình duyệt không hỗ trợ định vị GPS.');
      return;
    }
    setSubLocating(true);
    setSubGpsError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setSubLat(Number(pos.coords.latitude.toFixed(6)));
        setSubLng(Number(pos.coords.longitude.toFixed(6)));
        setSubAccuracy(Math.round(pos.coords.accuracy || 20));
        setSubCheckinAt(new Date().toISOString());
        setSubLocating(false);
        showToast('Đã bắt tọa độ GPS check-in thành công!', 'success');
      },
      (err) => {
        setSubLocating(false);
        setSubGpsError(
          err.code === 1
            ? 'Bạn chưa cấp quyền Vị trí (GPS). Vui lòng bật quyền vị trí trên trình duyệt.'
            : 'Không lấy được tín hiệu GPS ổn định, vui lòng thử lại ngoài trời.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const openSubmitModal = (task: TaskItemM4) => {
    const unitCode = user?.code || 'TTH.CD.KP01';
    const existing = submissions.find(
      (s) => s.task_id === task.id && s.unit_code === unitCode
    );
    setSubAttendees(String(existing?.attendees_count ?? 10));
    setSubBeneficiaries(String(existing?.beneficiaries_count ?? 0));
    setSubFunding(String(existing?.funding_vnd ?? 0));
    setSubNote(existing?.note ?? '');
    setSubPhoto(existing?.photo_data_url);
    setSubLat(existing?.checkin_lat);
    setSubLng(existing?.checkin_lng);
    setSubAccuracy(existing?.checkin_accuracy_m);
    setSubCheckinAt(existing?.checkin_at);
    setSubGpsError(null);
    setSubmitModalTask(task);
  };

  const handleEvidencePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const webp = await compressImageFileToWebp(file, 960, 0.8);
      setSubPhoto(webp);
      showToast('Đã tự động nén ảnh điểm danh sang .webp', 'success');
      if (subLat === undefined) {
        captureCurrentGps();
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi nén ảnh', 'warning');
    }
  };

  const handleGalleryPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const webp = await compressImageFileToWebp(file, 1080, 0.82);
      setGalImage(webp);
      showToast('Đã nén ảnh hoạt động sang .webp', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi nén ảnh', 'warning');
    }
  };

  const handleUnitSubmitEvidence = (e: React.FormEvent) => {
    e.preventDefault();
    if (!submitModalTask) return;

    if (submitModalTask.require_photo && !subPhoto) {
      showToast('Điểm danh bắt buộc phải chụp hoặc tải lên 01 ảnh hoạt động (.webp)!', 'warning');
      return;
    }

    const geo = evaluateGeofence(
      subLat,
      subLng,
      submitModalTask.event_lat,
      submitModalTask.event_lng,
      submitModalTask.event_radius_m ?? 250
    );

    if (submitModalTask.strict_geofence && geo.status !== 'inside_zone') {
      showToast(
        geo.status === 'no_gps'
          ? 'Hoạt động đang khóa vùng GPS: vui lòng bấm "Bắt tọa độ GPS hiện tại" để điểm danh.'
          : `Tọa độ hiện tại nằm ngoài vùng sự kiện (${geo.distanceMeters}m > ${submitModalTask.event_radius_m ?? 250}m). Chỉ chấp nhận điểm danh trong vùng tổ chức!`,
        'warning'
      );
      return;
    }

    const unitCode = user?.code || 'TTH.CD.KP01';
    const unitName = user?.unitName || user?.name || unitCode;
    const id = `${submitModalTask.id}__${unitCode}`;
    const prev = submissions.find((s) => s.id === id);
    const nowIso = new Date().toISOString();

    const nextSub: TaskSubmissionM4 = {
      id,
      task_id: submitModalTask.id,
      unit_code: unitCode,
      unit_name: unitName,
      status: 'Chờ duyệt',
      acknowledged: true,
      attendees_count: Math.max(0, Number(subAttendees) || 0),
      beneficiaries_count: Math.max(0, Number(subBeneficiaries) || 0),
      funding_vnd: Math.max(0, Number(subFunding) || 0),
      note: subNote.trim(),
      photo_data_url: subPhoto,
      reviewer_note: '',
      checkin_lat: subLat,
      checkin_lng: subLng,
      checkin_accuracy_m: subAccuracy,
      checkin_at: subCheckinAt || (subLat !== undefined ? nowIso : undefined),
      geofence_status: geo.status,
      distance_meters: geo.distanceMeters ?? undefined,
      is_public_verified: false,
      activity_log: [
        ...(prev?.activity_log ?? []),
        {
          at: nowIso,
          actor: `${user?.name || unitName} (${currentRole})`,
          action:
            subLat !== undefined
              ? 'Điểm danh kèm ảnh .webp & tọa độ GPS chờ xác thực'
              : 'Nộp minh chứng .webp chờ Quản lý Vận hành xác thực',
          note: subNote.trim().slice(0, 120),
        },
      ],
      submitted_by: user?.name || unitName,
      updated_at: nowIso,
    };

    upsertSubmission(nextSub);
    setSubmitModalTask(null);
    showToast(
      submitModalTask.strict_geofence
        ? 'Check-in trong vùng hợp lệ! Đã lưu lên Nhost Postgres.'
        : 'Đã ghi nhận ảnh chụp & tọa độ check-in! Chờ Ban Quản lý Vận hành xác thực vị trí.',
      'success'
    );
  };

  const handleAcknowledgeThanhDoan = (task: TaskItemM4) => {
    const unitCode = user?.code || 'TTH.CD.KP01';
    const unitName = user?.unitName || user?.name || unitCode;
    const id = `${task.id}__${unitCode}`;
    const prev = submissions.find((s) => s.id === id);
    if (prev?.acknowledged) {
      openSubmitModal(task);
      return;
    }

    const nextSub: TaskSubmissionM4 = {
      id,
      task_id: task.id,
      unit_code: unitCode,
      unit_name: unitName,
      status: prev?.status === 'Hoàn thành' ? 'Hoàn thành' : 'Đang làm',
      acknowledged: true,
      attendees_count: prev?.attendees_count ?? 0,
      beneficiaries_count: prev?.beneficiaries_count ?? 0,
      funding_vnd: prev?.funding_vnd ?? 0,
      note: prev?.note ?? `Đã tiếp nhận văn bản ${task.doc_number || ''} từ Thành Đoàn`,
      photo_data_url: prev?.photo_data_url,
      activity_log: [
        ...(prev?.activity_log ?? []),
        {
          at: new Date().toISOString(),
          actor: `${user?.name || unitName}`,
          action: `Xác nhận đã tiếp nhận văn bản ${task.doc_number || ''}`,
        },
      ],
      submitted_by: user?.name || unitName,
      updated_at: new Date().toISOString(),
    };
    upsertSubmission(nextSub);
    showToast(`Đã xác nhận tiếp nhận văn bản ${task.doc_number || ''}`, 'success');
  };

  const handleQuickMarkUnitAttendance = (row: (typeof trackingRows)[number]) => {
    if (!currentTask || !isManager) return;
    const id = `${currentTask.id}__${row.unit.code}`;
    const prev = row.submission;
    const nextStatus: SubmissionStatus =
      prev?.status === 'Hoàn thành' ? 'Đang làm' : 'Hoàn thành';

    const nextSub: TaskSubmissionM4 = {
      id,
      task_id: currentTask.id,
      unit_code: row.unit.code,
      unit_name: row.unit.name,
      status: nextStatus,
      acknowledged: true,
      attendees_count:
        nextStatus === 'Hoàn thành' ? Math.max(5, prev?.attendees_count || 5) : prev?.attendees_count || 0,
      beneficiaries_count: prev?.beneficiaries_count ?? 0,
      funding_vnd: prev?.funding_vnd ?? 0,
      note: prev?.note || 'Xác nhận điểm danh tham gia bởi Thường trực Đoàn phường',
      photo_data_url: prev?.photo_data_url,
      reviewer_note:
        nextStatus === 'Hoàn thành' ? 'Điểm danh trực tiếp tại hoạt động' : '',
      activity_log: [
        ...(prev?.activity_log ?? []),
        {
          at: new Date().toISOString(),
          actor: `${user?.name || 'Thường trực'} (${currentRole})`,
          action:
            nextStatus === 'Hoàn thành'
              ? 'Điểm danh xác nhận Hoàn thành'
              : 'Mở lại trạng thái Đang làm',
        },
      ],
      submitted_by: prev?.submitted_by || row.unit.leader,
      reviewed_by: user?.name || 'Thường trực',
      updated_at: new Date().toISOString(),
    };

    upsertSubmission(nextSub);
    showToast(
      `${row.unit.name}: ${nextStatus === 'Hoàn thành' ? 'Đã điểm danh Hoàn thành' : 'Chuyển về Đang làm'}`,
      'success'
    );
  };

  const handleApproveOrReturn = (decision: 'Hoàn thành' | 'Trả lại') => {
    if (!reviewSubmission) return;
    const isVerifiedPublic =
      decision === 'Hoàn thành' && publishToGallery && Boolean(reviewSubmission.photo_data_url);
    const nextSub: TaskSubmissionM4 = {
      ...reviewSubmission,
      status: decision,
      is_public_verified: isVerifiedPublic,
      reviewer_note: reviewerNote.trim(),
      reviewed_by: user?.name || 'Quản lý Vận hành',
      activity_log: [
        ...(reviewSubmission.activity_log ?? []),
        {
          at: new Date().toISOString(),
          actor: `${user?.name || 'Quản lý Vận hành'} (${currentRole})`,
          action:
            decision === 'Hoàn thành'
              ? isVerifiedPublic
                ? 'Phê duyệt hoàn thành & Public lên Cổng hoạt động'
                : 'Phê duyệt hoàn thành (nội bộ)'
              : 'Trả lại yêu cầu bổ sung',
          note: reviewerNote.trim() || undefined,
        },
      ],
      updated_at: new Date().toISOString(),
    };

    upsertSubmission(nextSub);

    if (isVerifiedPublic && reviewSubmission.photo_data_url) {
      const relatedTask = tasks.find((t) => t.id === reviewSubmission.task_id);
      const galItem: CharityGalleryItemM4 = {
        id: `gal_sub_${reviewSubmission.id}`,
        title: `${relatedTask?.title || 'Hoạt động cơ sở'} — ${reviewSubmission.unit_name}`,
        category:
          relatedTask?.category === 'Thiện nguyện - An sinh'
            ? 'Thiện nguyện - An sinh'
            : 'Chuyển đổi số',
        unit_code: reviewSubmission.unit_code,
        unit_name: reviewSubmission.unit_name,
        activity_date: new Date().toISOString().slice(0, 10),
        location: 'Phường Tân Thới Hiệp',
        impact_summary: `${reviewSubmission.attendees_count} ĐVTN tham gia${
          reviewSubmission.beneficiaries_count > 0
            ? ` • Hỗ trợ ${reviewSubmission.beneficiaries_count} lượt người dân/thiếu nhi`
            : ''
        }`,
        image_url: reviewSubmission.photo_data_url,
        is_featured: true,
        source_submission_id: reviewSubmission.id,
        updated_at: new Date().toISOString(),
      };
      upsertGalleryItem(galItem);
    }

    setReviewSubmission(null);
    setReviewerNote('');
    showToast(
      decision === 'Hoàn thành'
        ? 'Đã phê duyệt minh chứng & cập nhật Thư viện hoạt động!'
        : 'Đã trả lại minh chứng để đơn vị bổ sung.',
      decision === 'Hoàn thành' ? 'success' : 'info'
    );
  };

  const handleSaveGalleryItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!galTitle.trim() || !galImage) {
      showToast('Vui lòng nhập Tiêu đề và chọn Ảnh hoạt động/thiện nguyện.', 'warning');
      return;
    }
    const newItem: CharityGalleryItemM4 = {
      id: `gal_${Date.now()}`,
      title: galTitle.trim(),
      category: galCategory,
      unit_code: user?.code,
      unit_name: user?.unitName || user?.name || 'Đoàn phường Tân Thới Hiệp',
      activity_date: new Date().toISOString().slice(0, 10),
      location: galLocation.trim() || 'Phường Tân Thới Hiệp',
      impact_summary: galImpact.trim() || 'Hoạt động thanh niên tình nguyện vì cộng đồng',
      image_url: galImage,
      is_featured: true,
      updated_at: new Date().toISOString(),
    };
    upsertGalleryItem(newItem);
    setGalleryModalOpen(false);
    setGalTitle('');
    setGalLocation('');
    setGalImpact('');
    setGalImage('');
    showToast('Đã đăng ảnh lên Thư viện Hoạt động & Thiện nguyện Nhost!', 'success');
  };

  const handleExportTrackingExcel = () => {
    if (!currentTask) return;
    const rows = trackingRows.map((r, i) => ({
      STT: i + 1,
      'Mã đơn vị': r.unit.code,
      'Tên đơn vị': r.unit.name,
      Khối: r.unit.block,
      'Bí thư / TPT': r.unit.leader,
      'Tiếp nhận': r.submission?.acknowledged ? 'Đã tiếp nhận' : 'Chưa tiếp nhận',
      'Trạng thái': r.status,
      'Quân số điểm danh': r.submission?.attendees_count ?? 0,
      'Lượt thiện nguyện': r.submission?.beneficiaries_count ?? 0,
      'Ghi chú báo cáo': r.submission?.note || '',
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Diem_Danh_Don_Vi');
    XLSX.writeFile(wb, `Diem-Danh-Hoat-Dong-${currentTask.id}.xlsx`);
    showToast(`Đã xuất Excel bảng điểm danh (${rows.length} đơn vị)`, 'success');
  };

  const handleCopyZaloReminder = async () => {
    if (!currentTask) return;
    const missing = trackingRows
      .filter((r) => r.status === 'Chưa làm' || r.status === 'Trả lại')
      .map((r) => r.unit.name.replace('Chi đoàn ', 'CĐ ').replace('Liên đội Trường ', 'LĐ '));
    const msg = `[ĐOÀN PHƯỜNG TÂN THỚI HIỆP] ĐÔN ĐỐC ĐIỂM DANH & NỘP MINH CHỨNG
• Nội dung: ${currentTask.title}${currentTask.doc_number ? ` (${currentTask.doc_number})` : ''}
• Hạn chót: ${currentTask.deadline}
• Tiến độ hiện tại: ${trackingSummary.done + trackingSummary.pending}/${trackingSummary.total} đơn vị đã gửi báo cáo.
• Các đơn vị chưa nộp (${missing.length}): ${missing.slice(0, 15).join(', ')}${missing.length > 15 ? '...' : ''}`;
    try {
      await navigator.clipboard.writeText(msg);
      showToast('Đã chép tin nhắn Zalo đôn đốc gửi các Chi đoàn', 'success');
    } catch {
      showToast('Không thể sao chép vào clipboard', 'warning');
    }
  };

  const filteredGallery = useMemo(() => {
    if (galleryFilter === 'Tất cả') return gallery;
    return gallery.filter((g) => g.category === galleryFilter);
  }, [gallery, galleryFilter]);

  return (
    <AppLayout pageTitle="Hoạt động Đơn vị, Điểm danh & Thiện nguyện">
      <div className="space-y-5">
        {/* Hero Header */}
        <section className="rounded-2xl border border-[#0056A3]/15 bg-gradient-to-br from-[#004482] via-[#0056A3] to-[#0070D2] p-5 text-white shadow-sm sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-emerald-400/20 border border-emerald-300/30 px-2.5 py-1 text-[11px] font-semibold text-emerald-100">
                  Đồng bộ thời gian thực Nhost Postgres • Nén ảnh .webp
                </span>
                <span className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-medium text-sky-100">
                  55 đơn vị trực thuộc & Thành Đoàn TP.HCM
                </span>
              </div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-tight">
                Điều hành Hoạt động, Điểm danh Đơn vị & Thư viện Thiện nguyện
              </h2>
              <p className="max-w-2xl text-xs sm:text-sm text-sky-100/90">
                Tiếp nhận & triển khai văn bản chỉ đạo từ Thành Đoàn, điểm danh quân số 55 đơn vị, duyệt minh chứng ảnh `.webp` và lan tỏa hình ảnh hoạt động – thiện nguyện phường Tân Thới Hiệp.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {canPostGallery && (
                <button
                  type="button"
                  onClick={() => setGalleryModalOpen(true)}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3.5 text-xs font-semibold text-white hover:bg-white/20"
                >
                  <Images className="h-4 w-4" />
                  Đăng ảnh Hoạt động
                </button>
              )}
              {isManager && (
                <button
                  type="button"
                  onClick={() => handleOpenCreateTask('Đoàn phường')}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-white px-4 text-xs sm:text-sm font-bold text-[#0056A3] shadow-md hover:bg-sky-50"
                >
                  <Plus className="h-4 w-4" />
                  Giao việc / Triển khai CV
                </button>
              )}
            </div>
          </div>

          {/* Metrics Row */}
          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
            <div className="rounded-xl bg-white/10 p-3 ring-1 ring-white/15">
              <p className="text-[11px] text-sky-100">Đợt hoạt động / CV</p>
              <p className="mt-0.5 text-xl font-bold">{tasks.length}</p>
            </div>
            <div className="rounded-xl bg-white/10 p-3 ring-1 ring-white/15">
              <p className="text-[11px] text-sky-100">Văn bản Thành Đoàn</p>
              <p className="mt-0.5 text-xl font-bold">{metrics.thanhDoanDocs}</p>
            </div>
            <div className="rounded-xl bg-white/10 p-3 ring-1 ring-white/15">
              <p className="text-[11px] text-sky-100">Minh chứng Chờ duyệt</p>
              <p className="mt-0.5 text-xl font-bold text-amber-200">
                {metrics.pendingCount}
              </p>
            </div>
            <div className="rounded-xl bg-white/10 p-3 ring-1 ring-white/15">
              <p className="text-[11px] text-sky-100">ĐVTN đã điểm danh</p>
              <p className="mt-0.5 text-xl font-bold text-emerald-200">
                {metrics.totalAttendees}
              </p>
            </div>
            <div className="col-span-2 sm:col-span-1 rounded-xl bg-white/10 p-3 ring-1 ring-white/15">
              <p className="text-[11px] text-sky-100">An sinh / Thiện nguyện</p>
              <p className="mt-0.5 text-base font-bold text-rose-100">
                {metrics.totalBeneficiaries} lượt •{' '}
                {Math.round(metrics.totalFunding / 1000000)}tr đ
              </p>
            </div>
          </div>
        </section>

        {/* Sub-navigation Tabs */}
        <div className="flex flex-nowrap sm:flex-wrap items-center gap-2 overflow-x-auto no-scrollbar rounded-2xl border border-gray-200/80 bg-white p-2 shadow-xs">
          {[
            { id: 'tasks' as const, label: 'Giao việc & Duyệt minh chứng', icon: ClipboardCheck },
            { id: 'tracking' as const, label: 'Thi đua & Ma trận 55 Chi đoàn', icon: Trophy },
            { id: 'thanhdoan' as const, label: 'Triển khai CV Thành Đoàn', icon: FileText },
            { id: 'gallery' as const, label: 'Hình ảnh Hoạt động & Thiện nguyện', icon: HeartHandshake },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`shrink-0 inline-flex min-h-[40px] items-center gap-2 rounded-xl px-3.5 text-xs font-bold transition-colors ${
                  active
                    ? 'bg-[#0056A3] text-white shadow-xs'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: TASKS & EVIDENCE APPROVAL */}
        {activeTab === 'tasks' && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Left: Active Tasks / Campaigns */}
            <div className="space-y-3 lg:col-span-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-gray-900">
                  Các Đợt hoạt động & Nhiệm vụ ({tasks.length})
                </h3>
                {isManager && (
                  <button
                    type="button"
                    onClick={() => handleOpenCreateTask('Đoàn phường')}
                    className="text-xs font-semibold text-[#0056A3] hover:underline"
                  >
                    + Thêm mới
                  </button>
                )}
              </div>

              {tasks.map((task) => {
                const taskSubs = submissions.filter((s) => s.task_id === task.id);
                const mySub =
                  isUnitUser && user?.code
                    ? taskSubs.find((s) => s.unit_code === user.code)
                    : undefined;
                const doneCount = taskSubs.filter((s) => s.status === 'Hoàn thành').length;
                const pendingCount = taskSubs.filter((s) => s.status === 'Chờ duyệt').length;
                const totalAtt = taskSubs.reduce((acc, s) => acc + s.attendees_count, 0);

                return (
                  <div
                    key={task.id}
                    className="rounded-2xl border border-gray-200/80 bg-white p-4 shadow-xs space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                          task.source_level === 'Thành Đoàn TP.HCM'
                            ? 'border-rose-200 bg-rose-50 text-rose-700'
                            : task.category === 'Thiện nguyện - An sinh'
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              : 'border-sky-200 bg-sky-50 text-[#0056A3]'
                        }`}
                      >
                        {task.source_level}
                        {task.doc_number ? ` • ${task.doc_number}` : ''}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono text-gray-500">
                        <Calendar className="h-3 w-3" />
                        Hạn: {task.deadline}
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-gray-900 leading-snug">
                      {task.title}
                    </h4>
                    <p className="text-xs text-gray-600 line-clamp-2 leading-relaxed">
                      {task.description}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-2.5 text-[11px]">
                      <div className="flex flex-wrap items-center gap-2 text-gray-600">
                        <span className="font-semibold text-emerald-700">
                          {doneCount} xong
                        </span>
                        <span>•</span>
                        <span className="font-semibold text-amber-700">
                          {pendingCount} chờ duyệt
                        </span>
                        <span>•</span>
                        <span>{totalAtt} ĐVTN điểm danh</span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedTaskId(task.id);
                            setActiveTab('tracking');
                          }}
                          className="rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1 text-[11px] font-semibold text-gray-700 hover:bg-gray-100"
                        >
                          Track 55 ĐV
                        </button>
                        {currentRole !== 'GUEST' && (
                          <button
                            type="button"
                            onClick={() => openSubmitModal(task)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#0056A3] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#004482]"
                          >
                            <Send className="h-3 w-3" />
                            {mySub ? 'Cập nhật minh chứng' : 'Nộp minh chứng'}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Right: Submissions & Approval Queue */}
            <div className="space-y-3 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-gray-900">
                  Hồ sơ Minh chứng & Điểm danh ({visibleSubmissions.length})
                </h3>
                <div className="flex flex-wrap items-center gap-1">
                  {(['Tất cả', 'Chờ duyệt', 'Hoàn thành', 'Đang làm', 'Chưa làm'] as const).map(
                    (st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStatusFilter(st)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                          statusFilter === st
                            ? 'bg-[#0056A3] text-white'
                            : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-100'
                        }`}
                      >
                        {st}
                      </button>
                    )
                  )}
                </div>
              </div>

              {visibleSubmissions.length === 0 ? (
                <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center text-xs text-gray-500">
                  Chưa có báo cáo minh chứng nào khớp bộ lọc &ldquo;{statusFilter}&rdquo;.
                </div>
              ) : (
                <div className="space-y-3">
                  {visibleSubmissions.map((sub) => {
                    const t = tasks.find((x) => x.id === sub.task_id);
                    return (
                      <div
                        key={sub.id}
                        onClick={() => {
                          setReviewSubmission(sub);
                          setReviewerNote(sub.reviewer_note || '');
                        }}
                        className="cursor-pointer rounded-2xl border border-gray-200/80 bg-white p-4 shadow-xs transition-all hover:border-[#0056A3]/40 hover:shadow-sm flex flex-col sm:flex-row gap-3.5"
                      >
                        {sub.photo_data_url && (
                          <img
                            src={sub.photo_data_url}
                            alt={sub.unit_name}
                            className="h-28 w-full sm:w-36 shrink-0 rounded-xl object-cover border border-gray-200"
                          />
                        )}
                        <div className="flex-1 min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#0056A3]">
                              {sub.unit_name}
                            </span>
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                                STATUS_BADGES[sub.status]
                              }`}
                            >
                              {sub.status}
                            </span>
                          </div>
                          <p className="text-xs font-semibold text-gray-800 line-clamp-1">
                            {t?.title || sub.task_id}
                          </p>
                          <p className="text-xs text-gray-600 line-clamp-2 leading-relaxed">
                            {sub.note || 'Chưa có ghi chú.'}
                          </p>
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-gray-500">
                            <div className="flex items-center gap-3">
                              <span className="font-semibold text-gray-700">
                                👥 {sub.attendees_count} ĐVTN
                              </span>
                              {sub.beneficiaries_count > 0 && (
                                <span className="font-semibold text-rose-700">
                                  ♥ {sub.beneficiaries_count} lượt hỗ trợ
                                </span>
                              )}
                            </div>
                            <span className="font-semibold text-[#0056A3]">
                              {isManager ? 'Chi tiết & Duyệt →' : 'Xem chi tiết →'}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: CHI ĐOÀN EMULATION LEADERBOARD, ACTIVITY MATRIX & 55-UNIT TRACKING */}
        {activeTab === 'tracking' && (
          <div className="space-y-5">
            {/* Emulation Visual Dashboard */}
            <section className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-5 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-gray-900 flex items-center gap-2">
                    <Trophy className="h-4 w-4 text-amber-500" />
                    Bảng Thi đua Các Chi đoàn & Tiến độ Từng Hoạt động Đoàn phường
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Trực quan hóa mức độ tham gia từng hoạt động Đoàn phường của mỗi Chi đoàn (+25đ Hoàn thành, +10đ Chờ duyệt, +5đ Check-in đúng vùng GPS).
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Podium Bang A */}
                <div className="rounded-xl border border-sky-100 bg-sky-50/40 p-3.5 space-y-2.5">
                  <p className="text-xs font-bold text-[#0056A3] uppercase tracking-wider">
                    Top Thi đua Bảng A (26 Khu phố)
                  </p>
                  <div className="space-y-2">
                    {emulationData.topBangA.map((entry, idx) => (
                      <div
                        key={entry.unit.code}
                        className="flex items-center justify-between gap-2 rounded-lg bg-white border border-sky-100 p-2 text-xs"
                      >
                        <div className="min-w-0 flex items-center gap-2">
                          <span
                            className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                              idx === 0
                                ? 'bg-amber-400 text-amber-950'
                                : idx === 1
                                  ? 'bg-slate-200 text-slate-800'
                                  : 'bg-orange-200 text-orange-900'
                            }`}
                          >
                            #{idx + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="font-bold text-gray-900 truncate">{entry.unit.name}</p>
                            <p className="text-[10px] text-gray-500">
                              {entry.participatedCount}/{tasks.length} hoạt động ({entry.participationPct}%) •{' '}
                              {entry.attendeesTotal} ĐVTN
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-md bg-sky-50 px-2 py-0.5 font-bold text-[#0056A3]">
                          {entry.emulationScore}đ
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Podium Bang B */}
                <div className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-3.5 space-y-2.5">
                  <p className="text-xs font-bold text-emerald-800 uppercase tracking-wider">
                    Top Bảng B (Trường / HCSN / LĐ)
                  </p>
                  <div className="space-y-2">
                    {emulationData.topBangB.map((entry, idx) => (
                      <div
                        key={entry.unit.code}
                        className="flex items-center justify-between gap-2 rounded-lg bg-white border border-emerald-100 p-2 text-xs"
                      >
                        <div className="min-w-0 flex items-center gap-2">
                          <span
                            className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                              idx === 0
                                ? 'bg-amber-400 text-amber-950'
                                : idx === 1
                                  ? 'bg-slate-200 text-slate-800'
                                  : 'bg-orange-200 text-orange-900'
                            }`}
                          >
                            #{idx + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="font-bold text-gray-900 truncate">{entry.unit.name}</p>
                            <p className="text-[10px] text-gray-500">
                              {entry.participatedCount}/{tasks.length} hoạt động ({entry.participationPct}%)
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-md bg-emerald-50 px-2 py-0.5 font-bold text-emerald-700">
                          {entry.emulationScore}đ
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Activity Participation Bars */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-2.5">
                  <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Tỷ lệ hưởng ứng theo Hoạt động
                  </p>
                  <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                    {emulationData.perActivityStats.map((st) => (
                      <div key={st.task.id} className="space-y-1 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-semibold text-gray-800">{st.task.title}</span>
                          <span className="shrink-0 font-bold text-[#0056A3]">
                            {st.done + st.pending}/55 ({st.pct}%)
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#0056A3] to-emerald-500 transition-all"
                            style={{ width: `${Math.min(100, Math.max(4, st.pct))}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Cross-Matrix: 55 Units × Every Ward Activity */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-gray-800">
                    Ma trận Theo dõi Từng Hoạt động Đoàn phường theo Chi đoàn
                  </p>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-gray-600">
                    <span className="inline-flex items-center gap-1">
                      <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-emerald-100 text-emerald-700">
                        <Check className="h-3 w-3" />
                      </span>
                      Hoàn thành
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-amber-100 text-amber-800">
                        <Clock className="h-3 w-3" />
                      </span>
                      Chờ duyệt
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-gray-100 text-gray-400">
                        <Minus className="h-3 w-3" />
                      </span>
                      Chưa tham gia
                    </span>
                  </div>
                </div>

                <div className="max-h-[340px] overflow-auto rounded-xl border border-gray-200">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 z-10 bg-slate-100 text-[11px] font-bold text-slate-700 border-b border-gray-200">
                      <tr>
                        <th className="px-3 py-2.5 min-w-[180px]">Chi đoàn / Đơn vị</th>
                        <th className="px-2.5 py-2.5 text-center whitespace-nowrap">Điểm / Tỷ lệ</th>
                        {tasks.map((t, idx) => (
                          <th
                            key={t.id}
                            className="px-2.5 py-2.5 text-center min-w-[115px] max-w-[150px]"
                            title={t.title}
                          >
                            <div className="truncate font-bold text-[#0056A3]">
                              HĐ {idx + 1}
                            </div>
                            <div className="truncate font-normal text-[10px] text-gray-500">
                              {t.title}
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {emulationData.rankedUnits
                        .filter((r) => {
                          if (blockFilter !== 'Tất cả' && r.unit.block !== blockFilter) return false;
                          const q = normalizeVi(trackingSearch);
                          if (q) {
                            const hay = normalizeVi(`${r.unit.code} ${r.unit.name} ${r.unit.leader}`);
                            if (!hay.includes(q)) return false;
                          }
                          return true;
                        })
                        .map((row, idx) => (
                          <tr key={row.unit.code} className="hover:bg-sky-50/40">
                            <td className="px-3 py-2">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[10px] font-mono text-gray-400 w-5">
                                  #{idx + 1}
                                </span>
                                <div className="min-w-0">
                                  <p className="font-semibold text-gray-900 truncate max-w-[180px]">
                                    {row.unit.name}
                                  </p>
                                  <p className="text-[10px] text-gray-400">{row.unit.block}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-2.5 py-2 text-center whitespace-nowrap">
                              <span className="font-bold text-[#0056A3]">{row.emulationScore}đ</span>
                              <span className="block text-[10px] text-gray-500">
                                {row.participatedCount}/{tasks.length} HĐ ({row.participationPct}%)
                              </span>
                            </td>
                            {row.perTaskStatus.map((cell) => (
                              <td key={cell.taskId} className="px-2 py-2 text-center">
                                {cell.status === 'Hoàn thành' ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (cell.sub) {
                                        setReviewSubmission(cell.sub);
                                        setReviewerNote(cell.sub.reviewer_note || '');
                                      }
                                    }}
                                    className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700 hover:bg-emerald-100"
                                  >
                                    <Check className="h-3 w-3" />
                                    {cell.sub?.attendees_count || 0} ĐV
                                    {isGeoAuditor && cell.sub?.geofence_status === 'inside_zone' && ' 📍'}
                                  </button>
                                ) : cell.status === 'Chờ duyệt' ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (cell.sub) {
                                        setReviewSubmission(cell.sub);
                                        setReviewerNote(cell.sub.reviewer_note || '');
                                      }
                                    }}
                                    className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-800 hover:bg-amber-100"
                                  >
                                    <Clock className="h-3 w-3" />
                                    Chờ
                                    {isGeoAuditor && cell.sub?.geofence_status === 'outside_zone' && ' ⚠'}
                                  </button>
                                ) : (
                                  <span className="inline-flex items-center justify-center rounded-full bg-gray-100 px-2 py-0.5 text-[10px] text-gray-400">
                                    Chưa
                                  </span>
                                )}
                              </td>
                            ))}
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>

            {/* Existing Per-Activity Roster Attendance Table */}
            <section className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
              <div className="flex-1 space-y-1">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500">
                  Chọn Đợt hoạt động / Văn bản cần theo dõi tiến độ & điểm danh
                </label>
                <select
                  value={currentTask?.id || ''}
                  onChange={(e) => setSelectedTaskId(e.target.value)}
                  className="min-h-[42px] w-full rounded-xl border border-gray-200 bg-gray-50 px-3 text-xs sm:text-sm font-semibold text-gray-900 focus:border-[#0056A3] focus:bg-white focus:outline-none"
                >
                  {tasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      [{t.source_level}] {t.title} (Hạn: {t.deadline})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyZaloReminder}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#0056A3]/30 bg-sky-50 px-3 text-xs font-semibold text-[#0056A3] hover:bg-sky-100"
                >
                  <MessageSquare className="h-4 w-4" />
                  Copy Zalo nhắc đơn vị chưa nộp
                </button>
                <button
                  type="button"
                  onClick={handleExportTrackingExcel}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <FileSpreadsheet className="h-4 w-4" />
                  Xuất Excel Điểm danh
                </button>
              </div>
            </div>

            {/* Progress Bar & Filters */}
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-sky-100 bg-sky-50/50 p-3 sm:grid-cols-5 text-xs">
              <div>
                <p className="text-[11px] text-gray-500">Tổng đơn vị thuộc diện</p>
                <p className="text-base font-bold text-gray-900">{trackingSummary.total}</p>
              </div>
              <div>
                <p className="text-[11px] text-gray-500">Đã tiếp nhận</p>
                <p className="text-base font-bold text-[#0056A3]">{trackingSummary.ack}</p>
              </div>
              <div>
                <p className="text-[11px] text-gray-500">Hoàn thành</p>
                <p className="text-base font-bold text-emerald-700">{trackingSummary.done}</p>
              </div>
              <div>
                <p className="text-[11px] text-gray-500">Chờ duyệt / Đang làm</p>
                <p className="text-base font-bold text-amber-700">
                  {trackingSummary.pending + trackingSummary.doing}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-gray-500">Tổng quân số ĐVTN</p>
                <p className="text-base font-bold text-gray-900">
                  {trackingSummary.attendees} lượt
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-1.5">
                {['Tất cả', 'Khu phố', 'Trường học', 'HCSN - LLVT - DN', 'Liên đội'].map(
                  (blk) => (
                    <button
                      key={blk}
                      type="button"
                      onClick={() => setBlockFilter(blk)}
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                        blockFilter === blk
                          ? 'bg-[#0056A3] text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {blk}
                    </button>
                  )
                )}
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={trackingSearch}
                  onChange={(e) => setTrackingSearch(e.target.value)}
                  placeholder="Tìm đơn vị, Bí thư..."
                  className="min-h-[38px] w-full rounded-xl border border-gray-200 bg-gray-50 pl-9 pr-3 text-xs text-gray-800 focus:border-[#0056A3] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {/* Mobile Card List (375px-640px) */}
            <div className="space-y-2.5 sm:hidden">
              {trackingRows.map((row) => (
                <div
                  key={row.unit.code}
                  className="rounded-xl border border-gray-200 bg-white p-3.5 shadow-2xs space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-gray-900 truncate">
                        {row.unit.name}
                      </p>
                      <p className="text-[11px] text-gray-500">
                        {row.unit.code} • {row.unit.block}
                      </p>
                      <p className="text-xs text-gray-700 mt-0.5">
                        Phụ trách: <strong>{row.unit.leader}</strong>
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                        STATUS_BADGES[row.status]
                      }`}
                    >
                      {row.status}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                      Quân số:{' '}
                      {row.submission?.attendees_count
                        ? `${row.submission.attendees_count} ĐVTN`
                        : '—'}
                    </span>
                    {isGeoAuditor && row.submission && (
                      <span
                        className={`rounded-md px-2 py-0.5 font-bold ${
                          row.submission.geofence_status === 'inside_zone'
                            ? 'bg-emerald-50 text-emerald-700'
                            : row.submission.geofence_status === 'outside_zone'
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {row.submission.geofence_status === 'inside_zone'
                          ? `📍 Trong vùng (${row.submission.distance_meters ?? 0}m)`
                          : row.submission.geofence_status === 'outside_zone'
                            ? `⚠ Ngoài vùng (${row.submission.distance_meters ?? '?'}m)`
                            : '📍 Thiếu GPS'}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1 border-t border-gray-100">
                    {row.submission && (
                      <button
                        type="button"
                        onClick={() => {
                          setReviewSubmission(row.submission);
                          setReviewerNote(row.submission?.reviewer_note || '');
                        }}
                        className="flex-1 min-h-[40px] rounded-xl border border-gray-200 bg-gray-50 px-3 text-xs font-semibold text-gray-700"
                      >
                        Xem báo cáo
                      </button>
                    )}
                    {isManager && (
                      <button
                        type="button"
                        onClick={() => handleQuickMarkUnitAttendance(row)}
                        className={`flex-1 min-h-[40px] rounded-xl px-3 text-xs font-bold ${
                          row.status === 'Hoàn thành'
                            ? 'border border-emerald-200 bg-emerald-50 text-emerald-700'
                            : 'bg-[#0056A3] text-white'
                        }`}
                      >
                        {row.status === 'Hoàn thành' ? '✓ Đã điểm danh' : 'Điểm danh nhanh'}
                      </button>
                    )}
                    {isUnitUser && user?.code === row.unit.code && currentTask && (
                      <button
                        type="button"
                        onClick={() => openSubmitModal(currentTask)}
                        className="flex-1 min-h-[40px] rounded-xl bg-[#0056A3] px-3 text-xs font-bold text-white"
                      >
                        📸 Điểm danh ảnh & GPS
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden sm:block overflow-x-auto rounded-xl border border-gray-200">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-gray-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                  <tr>
                    <th className="px-3.5 py-2.5">Đơn vị / Khối</th>
                    <th className="px-3.5 py-2.5">Bí thư / Phụ trách</th>
                    <th className="px-3.5 py-2.5">Tiếp nhận</th>
                    <th className="px-3.5 py-2.5">Trạng thái</th>
                    <th className="px-3.5 py-2.5">Quân số ĐVTN</th>
                    {isGeoAuditor && <th className="px-3.5 py-2.5">Xác thực Vị trí (Admin)</th>}
                    <th className="px-3.5 py-2.5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {trackingRows.map((row) => (
                    <tr key={row.unit.code} className="hover:bg-sky-50/30">
                      <td className="px-3.5 py-2.5">
                        <p className="font-bold text-gray-900">{row.unit.name}</p>
                        <p className="text-[10px] text-gray-500">
                          {row.unit.code} • {row.unit.block}
                        </p>
                      </td>
                      <td className="px-3.5 py-2.5 text-gray-700">{row.unit.leader}</td>
                      <td className="px-3.5 py-2.5">
                        {row.submission?.acknowledged ? (
                          <span className="text-[11px] font-semibold text-emerald-700">
                            ✓ Đã tiếp nhận
                          </span>
                        ) : (
                          <span className="text-[11px] text-gray-400">Chưa xác nhận</span>
                        )}
                      </td>
                      <td className="px-3.5 py-2.5">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                            STATUS_BADGES[row.status]
                          }`}
                        >
                          {row.status}
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5 font-semibold text-gray-800">
                        {row.submission?.attendees_count
                          ? `${row.submission.attendees_count} ĐVTN`
                          : '—'}
                      </td>
                      {isGeoAuditor && (
                        <td className="px-3.5 py-2.5">
                          {!row.submission ? (
                            <span className="text-[11px] text-gray-400">—</span>
                          ) : row.submission.geofence_status === 'inside_zone' ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                              <MapPin className="h-3 w-3" />
                              Trong vùng ({row.submission.distance_meters ?? 0}m)
                            </span>
                          ) : row.submission.geofence_status === 'outside_zone' ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 border border-rose-200 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                              <AlertCircle className="h-3 w-3" />
                              Ngoài vùng ({row.submission.distance_meters ?? '?'}m)
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                              Thiếu GPS
                            </span>
                          )}
                        </td>
                      )}
                      <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {row.submission && (
                            <button
                              type="button"
                              onClick={() => {
                                setReviewSubmission(row.submission);
                                setReviewerNote(row.submission?.reviewer_note || '');
                              }}
                              className="rounded-lg border border-gray-200 bg-white px-2 py-1 text-[11px] font-semibold text-gray-700 hover:bg-gray-100"
                            >
                              Xem báo cáo
                            </button>
                          )}
                          {isManager && (
                            <button
                              type="button"
                              onClick={() => handleQuickMarkUnitAttendance(row)}
                              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                                row.status === 'Hoàn thành'
                                  ? 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                  : 'bg-[#0056A3] text-white hover:bg-[#004482]'
                              }`}
                            >
                              {row.status === 'Hoàn thành'
                                ? '✓ Đã điểm danh'
                                : 'Điểm danh nhanh'}
                            </button>
                          )}
                          {isUnitUser && user?.code === row.unit.code && currentTask && (
                            <button
                              type="button"
                              onClick={() => openSubmitModal(currentTask)}
                              className="rounded-lg bg-[#0056A3] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#004482]"
                            >
                              Nộp ngay
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* TAB 3: THANH ĐOÀN CASCADED DOCUMENTS */}
        {activeTab === 'thanhdoan' && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-rose-200 bg-rose-50/70 p-4">
              <div>
                <h3 className="text-sm font-bold text-rose-900">
                  Luồng Tiếp nhận & Triển khai Văn bản chỉ đạo từ Thành Đoàn TP.HCM
                </h3>
                <p className="text-xs text-rose-800/90 mt-0.5">
                  Theo dõi tỷ lệ cơ sở Đoàn xác nhận đã tiếp nhận, lập kế hoạch và nộp minh chứng thực hiện theo từng công văn/hướng dẫn của Thành Đoàn.
                </p>
              </div>
              {isManager && (
                <button
                  type="button"
                  onClick={() => handleOpenCreateTask('Thành Đoàn TP.HCM')}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 text-xs font-bold text-white hover:bg-rose-700"
                >
                  <Plus className="h-4 w-4" />
                  Triển khai CV Thành Đoàn mới
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {tasks
                .filter((t) => t.source_level === 'Thành Đoàn TP.HCM')
                .map((task) => {
                  const taskSubs = submissions.filter((s) => s.task_id === task.id);
                  const ackCount = taskSubs.filter((s) => s.acknowledged).length;
                  const doneCount = taskSubs.filter((s) => s.status === 'Hoàn thành').length;
                  const targetCount =
                    task.target_scope === '26 Khu phố'
                      ? 26
                      : task.target_scope === 'Trường học & 7 Liên đội'
                        ? 17
                        : 55;
                  const mySub =
                    isUnitUser && user?.code
                      ? taskSubs.find((s) => s.unit_code === user.code)
                      : undefined;

                  return (
                    <div
                      key={task.id}
                      className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-xs space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-lg bg-rose-100 px-2.5 py-1 text-xs font-bold text-rose-800">
                          {task.doc_number || 'CV Thành Đoàn'}
                        </span>
                        <span className="text-xs font-mono text-gray-500">
                          Hạn: {task.deadline}
                        </span>
                      </div>
                      <h4 className="text-sm sm:text-base font-bold text-gray-900">
                        {task.title}
                      </h4>
                      <p className="text-xs text-gray-600 leading-relaxed">
                        {task.description}
                      </p>
                      <div className="space-y-1.5 pt-1">
                        <div className="flex justify-between text-[11px] font-semibold text-gray-600">
                          <span>Phạm vi: {task.target_scope}</span>
                          <span>
                            {ackCount}/{targetCount} đã tiếp nhận • {doneCount} hoàn thành
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100">
                          <div
                            className="h-full rounded-full bg-[#0056A3]"
                            style={{
                              width: `${Math.min(100, Math.round((ackCount / targetCount) * 100))}%`,
                            }}
                          />
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3">
                        <Link
                          href={
                            task.doc_number
                              ? `/documents?doc=${encodeURIComponent(task.doc_number)}`
                              : '/documents'
                          }
                          className="text-xs font-semibold text-[#0056A3] hover:underline"
                        >
                          Xem ở Kho Văn bản →
                        </Link>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedTaskId(task.id);
                              setActiveTab('tracking');
                            }}
                            className="rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-100"
                          >
                            Danh sách đơn vị
                          </button>
                          {currentRole !== 'GUEST' && (
                            <button
                              type="button"
                              onClick={() => handleAcknowledgeThanhDoan(task)}
                              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                                mySub?.acknowledged
                                  ? 'bg-emerald-50 border border-emerald-200 text-emerald-700'
                                  : 'bg-[#0056A3] text-white hover:bg-[#004482]'
                              }`}
                            >
                              {mySub?.acknowledged
                                ? '✓ Đã tiếp nhận (Nộp BC)'
                                : 'Xác nhận tiếp nhận'}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          </section>
        )}

        {/* TAB 4: CHARITY & ACTIVITY PHOTO GALLERY */}
        {activeTab === 'gallery' && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-sky-50 p-4">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-gray-900">
                  Không gian Hình ảnh Hoạt động Đoàn & Thiện nguyện An sinh xã hội
                </h3>
                <p className="text-xs text-gray-600 mt-0.5">
                  Tổng hợp hình ảnh thực tế tại Phường Tân Thới Hiệp (Suất ăn 0 đồng, Công viên Cây Xoài, Bình dân học vụ số) và minh chứng `.webp` xuất sắc được phê duyệt.
                </p>
              </div>
              {canPostGallery && (
                <button
                  type="button"
                  onClick={() => setGalleryModalOpen(true)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  <Plus className="h-4 w-4" />
                  Đăng ảnh hoạt động
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                'Tất cả',
                'Thiện nguyện - An sinh',
                'Công trình Thanh niên',
                'Chuyển đổi số',
                'Truyền thống & Văn hóa',
              ].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setGalleryFilter(cat)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                    galleryFilter === cat
                      ? 'bg-[#0056A3] text-white'
                      : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredGallery.map((item) => (
                <div
                  key={item.id}
                  onClick={() => setLightboxItem(item)}
                  className="group cursor-pointer overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-xs transition-all hover:border-[#0056A3]/40 hover:shadow-md flex flex-col"
                >
                  <div className="relative h-48 w-full overflow-hidden bg-slate-100">
                    <img
                      src={item.image_url}
                      alt={item.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <span className="absolute left-3 top-3 rounded-full bg-slate-900/75 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-xs">
                      {item.category}
                    </span>
                  </div>
                  <div className="flex-1 p-4 space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-gray-500">
                      <span className="font-semibold text-[#0056A3] truncate">
                        {item.unit_name}
                      </span>
                      <span className="font-mono shrink-0">{item.activity_date}</span>
                    </div>
                    <h4 className="text-sm font-bold text-gray-900 leading-snug line-clamp-2">
                      {item.title}
                    </h4>
                    <p className="flex items-center gap-1 text-[11px] text-gray-500">
                      <MapPin className="h-3 w-3 shrink-0" />
                      <span className="truncate">{item.location}</span>
                    </p>
                    {item.impact_summary && (
                      <p className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-800">
                        {item.impact_summary}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Modal: Create Task / Cascade Thành Đoàn Document */}
      {taskModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleCreateTask}
            className="w-full max-w-xl rounded-2xl border border-gray-200 bg-white shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-gray-200 bg-[#0056A3] px-5 py-3.5 text-white">
              <h3 className="text-sm font-bold">
                Giao nhiệm vụ mới / Triển khai Công văn Thành Đoàn
              </h3>
              <button type="button" onClick={() => setTaskModalOpen(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3 p-5 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-gray-700">
                  Tên nhiệm vụ / Văn bản triển khai *
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="VD: Triển khai Tháng Thanh niên / Ngày Chủ nhật xanh lần 1..."
                  className="min-h-[40px] w-full rounded-xl border border-gray-200 bg-gray-50 px-3"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-gray-700">
                    Cấp chỉ đạo
                  </label>
                  <select
                    value={newSource}
                    onChange={(e) => setNewSource(e.target.value as TaskSourceLevel)}
                    className="min-h-[40px] w-full rounded-xl border border-gray-200 bg-gray-50 px-3"
                  >
                    <option value="Đoàn phường">Đoàn phường</option>
                    <option value="Thành Đoàn TP.HCM">Thành Đoàn TP.HCM</option>
                    <option value="Hội đồng Đội">Hội đồng Đội</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-gray-700">
                    Số văn bản (nếu có)
                  </label>
                  <input
                    type="text"
                    value={newDocNumber}
                    onChange={(e) => setNewDocNumber(e.target.value)}
                    placeholder="VD: 156-CV/TĐTN"
                    className="min-h-[40px] w-full rounded-xl border border-gray-200 bg-gray-50 px-3"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-gray-700">Phân loại</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as TaskCategory)}
                    className="min-h-[40px] w-full rounded-xl border border-gray-200 bg-gray-50 px-2"
                  >
                    <option value="Hoạt động Phong trào">Hoạt động Phong trào</option>
                    <option value="Triển khai CV Thành Đoàn">Triển khai CV Thành Đoàn</option>
                    <option value="Thiện nguyện - An sinh">Thiện nguyện - An sinh</option>
                    <option value="Báo cáo & Đại hội">Báo cáo & Đại hội</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-gray-700">
                    Đối tượng áp dụng
                  </label>
                  <select
                    value={newScope}
                    onChange={(e) => setNewScope(e.target.value)}
                    className="min-h-[40px] w-full rounded-xl border border-gray-200 bg-gray-50 px-2"
                  >
                    <option value="Tất cả 55 đơn vị">Tất cả 55 đơn vị</option>
                    <option value="26 Khu phố">26 Khu phố</option>
                    <option value="Trường học & 7 Liên đội">Trường học & 7 Liên đội</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-gray-700">Hạn chót</label>
                  <input
                    type="date"
                    value={newDeadline}
                    onChange={(e) => setNewDeadline(e.target.value)}
                    className="min-h-[40px] w-full rounded-xl border border-gray-200 bg-gray-50 px-2"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-gray-700">
                  Vùng địa điểm tổ chức sự kiện (Bắt buộc check-in GPS)
                </label>
                <select
                  value={newZoneId}
                  onChange={(e) => {
                    const zone = TTH_EVENT_ZONES.find((z) => z.id === e.target.value);
                    setNewZoneId(e.target.value);
                    if (zone) {
                      setNewEventLocation(zone.label);
                      setNewEventLat(String(zone.lat));
                      setNewEventLng(String(zone.lng));
                      setNewEventRadius(String(zone.radiusM));
                    }
                  }}
                  className="min-h-[40px] w-full rounded-xl border border-gray-200 bg-gray-50 px-3"
                >
                  {TTH_EVENT_ZONES.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.label} (Bán kính {z.radiusM}m)
                    </option>
                  ))}
                </select>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={newEventLat}
                    onChange={(e) => setNewEventLat(e.target.value)}
                    placeholder="Lat"
                    className="min-h-[36px] rounded-lg border border-gray-200 bg-gray-50 px-2.5 text-[11px] font-mono"
                  />
                  <input
                    type="text"
                    value={newEventLng}
                    onChange={(e) => setNewEventLng(e.target.value)}
                    placeholder="Lng"
                    className="min-h-[36px] rounded-lg border border-gray-200 bg-gray-50 px-2.5 text-[11px] font-mono"
                  />
                  <input
                    type="number"
                    min={50}
                    step={50}
                    value={newEventRadius}
                    onChange={(e) => setNewEventRadius(e.target.value)}
                    placeholder="Bán kính (m)"
                    className="min-h-[36px] rounded-lg border border-gray-200 bg-gray-50 px-2.5 text-[11px]"
                  />
                </div>
                <label className="mt-2 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-2.5 text-[11px] text-amber-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newStrictGeofence}
                    onChange={(e) => setNewStrictGeofence(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#0056A3]"
                  />
                  <span>
                    <strong>Khóa vùng nghiêm ngặt (Giai đoạn 2):</strong> Chỉ cho phép điểm danh khi tọa độ GPS nằm trong bán kính {newEventRadius}m. Nếu bỏ tick (Giai đoạn 1), vẫn cho phép gửi ảnh + GPS và chỉ Admin thấy vị trí thực tế.
                  </span>
                </label>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-gray-700">
                  Yêu cầu chi tiết
                </label>
                <textarea
                  rows={3}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Hướng dẫn đơn vị thực hiện, yêu cầu quân số và minh chứng ảnh..."
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 p-3"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-gray-200 bg-gray-50 px-5 py-3">
              <button
                type="button"
                onClick={() => setTaskModalOpen(false)}
                className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-700"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#0056A3] px-4 py-2 text-xs font-bold text-white hover:bg-[#004482]"
              >
                Phát hành & Lưu Nhost
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Unit Submit Evidence + Attendance (.webp client compression) */}
      {submitModalTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleUnitSubmitEvidence}
            className="w-full max-w-lg rounded-2xl border border-gray-200 bg-white shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-gray-200 bg-[#0056A3] px-5 py-3.5 text-white">
              <div>
                <h3 className="text-sm font-bold">Nộp minh chứng & Điểm danh đơn vị</h3>
                <p className="text-[11px] text-sky-100 truncate max-w-sm">
                  {submitModalTask.title}
                </p>
              </div>
              <button type="button" onClick={() => setSubmitModalTask(null)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3 p-5 text-xs">
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="mb-1 block font-semibold text-gray-700">
                    Số ĐVTN tham gia *
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={subAttendees}
                    onChange={(e) => setSubAttendees(e.target.value)}
                    className="min-h-[38px] w-full rounded-xl border border-gray-200 bg-gray-50 px-3 font-bold"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-gray-700">
                    Lượt hỗ trợ (nếu có)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={subBeneficiaries}
                    onChange={(e) => setSubBeneficiaries(e.target.value)}
                    className="min-h-[38px] w-full rounded-xl border border-gray-200 bg-gray-50 px-3"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-gray-700">
                    Nguồn lực (VNĐ)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={50000}
                    value={subFunding}
                    onChange={(e) => setSubFunding(e.target.value)}
                    className="min-h-[38px] w-full rounded-xl border border-gray-200 bg-gray-50 px-3"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-gray-700">
                  Ảnh chụp điểm danh tại hiện trường * (tự động nén .webp)
                </label>
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-sky-300 bg-sky-50/50 px-4 py-3 text-xs font-semibold text-[#0056A3] hover:bg-sky-50">
                  <Camera className="h-4 w-4" />
                  <span>{subPhoto ? 'Chụp lại / Đổi ảnh (.webp)' : 'Chụp ảnh trực tiếp hoặc chọn ảnh (.webp)'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleEvidencePhotoUpload}
                    className="hidden"
                  />
                </label>
                {subPhoto && (
                  <img
                    src={subPhoto}
                    alt="Minh chứng đã nén webp"
                    className="mt-2 h-36 w-full rounded-xl object-cover border border-gray-200"
                  />
                )}
              </div>

              {/* Mandatory GPS Capture */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-slate-800 flex items-center gap-1.5">
                    <Crosshair className="h-4 w-4 text-[#0056A3]" />
                    Bắt tọa độ GPS Điểm danh ({submitModalTask.strict_geofence ? 'Khóa vùng nghiêm ngặt' : 'Ghi nhận gửi Admin xác thực'})
                  </span>
                  <button
                    type="button"
                    onClick={captureCurrentGps}
                    disabled={subLocating}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0056A3] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#004482] disabled:opacity-60"
                  >
                    <Navigation className="h-3.5 w-3.5" />
                    {subLocating ? 'Đang định vị GPS...' : subLat !== undefined ? 'Cập nhật GPS' : 'Bắt tọa độ GPS hiện tại'}
                  </button>
                </div>
                {subLat !== undefined && subLng !== undefined ? (
                  <p className="text-[11px] font-medium text-emerald-700">
                    ✓ Đã ghi nhận tọa độ check-in: <span className="font-mono">{subLat}, {subLng}</span>
                    {subAccuracy ? ` (±${subAccuracy}m)` : ''} — hệ thống sẽ đính kèm cùng ảnh báo cáo.
                  </p>
                ) : (
                  <p className="text-[11px] text-slate-500">
                    Bấm nút “Bắt tọa độ GPS hiện tại” (hoặc chụp ảnh) để ghi nhận vị trí thực tế của bạn.
                  </p>
                )}
                {subGpsError && <p className="text-[11px] font-medium text-rose-600">{subGpsError}</p>}
              </div>

              <div>
                <label className="mb-1 block font-semibold text-gray-700">
                  Báo cáo kết quả ngắn gọn *
                </label>
                <textarea
                  rows={3}
                  required
                  value={subNote}
                  onChange={(e) => setSubNote(e.target.value)}
                  placeholder="Mô tả địa điểm, số lượng người dân/thiếu nhi được hỗ trợ, kết quả đạt được..."
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 p-3"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-gray-200 bg-gray-50 px-5 py-3">
              <button
                type="button"
                onClick={() => setSubmitModalTask(null)}
                className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-700"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0056A3] px-4 py-2 text-xs font-bold text-white hover:bg-[#004482]"
              >
                <Send className="h-3.5 w-3.5" />
                Gửi chờ duyệt
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Drawer: Submission Detail, Activity Log & Approval */}
      {reviewSubmission && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs"
          onClick={() => setReviewSubmission(null)}
        >
          <div
            className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-gray-200 bg-slate-50 px-5 py-4">
              <div>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                    STATUS_BADGES[reviewSubmission.status]
                  }`}
                >
                  {reviewSubmission.status}
                </span>
                <h3 className="mt-1.5 text-base font-bold text-gray-900">
                  {reviewSubmission.unit_name}
                </h3>
                <p className="text-xs text-gray-500">{reviewSubmission.unit_code}</p>
              </div>
              <button
                type="button"
                onClick={() => setReviewSubmission(null)}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
              {reviewSubmission.photo_data_url && (
                <img
                  src={reviewSubmission.photo_data_url}
                  alt={reviewSubmission.unit_name}
                  className="w-full max-h-64 rounded-2xl object-cover border border-gray-200"
                />
              )}

              <div className="grid grid-cols-3 gap-2 rounded-xl border border-gray-200 bg-gray-50 p-3 text-center">
                <div>
                  <p className="text-[11px] text-gray-500">Điểm danh</p>
                  <p className="text-sm font-bold text-[#0056A3]">
                    {reviewSubmission.attendees_count} ĐVTN
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-gray-500">Lượt hỗ trợ</p>
                  <p className="text-sm font-bold text-rose-700">
                    {reviewSubmission.beneficiaries_count}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-gray-500">Kinh phí XHH</p>
                  <p className="text-sm font-bold text-emerald-700">
                    {(reviewSubmission.funding_vnd / 1000000).toFixed(1)} tr
                  </p>
                </div>
              </div>

              <div className="space-y-1">
                <p className="font-bold text-gray-700">Nội dung báo cáo:</p>
                <p className="rounded-xl border border-gray-200 bg-white p-3 leading-relaxed text-gray-800">
                  {reviewSubmission.note || 'Không có ghi chú.'}
                </p>
              </div>

              {/* Admin-Only Geofence Verification Box */}
              {isGeoAuditor ? (
                <div
                  className={`rounded-xl border p-3.5 space-y-2 ${
                    reviewSubmission.geofence_status === 'inside_zone'
                      ? 'border-emerald-200 bg-emerald-50/70'
                      : reviewSubmission.geofence_status === 'outside_zone'
                        ? 'border-rose-200 bg-rose-50/70'
                        : 'border-amber-200 bg-amber-50/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 flex items-center gap-1.5">
                      <Lock className="h-3.5 w-3.5 text-[#0056A3]" />
                      Thẩm định Vị trí GPS (Chỉ Quản trị viên thấy)
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        reviewSubmission.geofence_status === 'inside_zone'
                          ? 'bg-emerald-600 text-white'
                          : reviewSubmission.geofence_status === 'outside_zone'
                            ? 'bg-rose-600 text-white'
                            : 'bg-amber-600 text-white'
                      }`}
                    >
                      {reviewSubmission.geofence_status === 'inside_zone'
                        ? `Đúng vùng (${reviewSubmission.distance_meters ?? 0}m)`
                        : reviewSubmission.geofence_status === 'outside_zone'
                          ? `Ngoài vùng (${reviewSubmission.distance_meters ?? '?'}m)`
                          : 'Chưa có GPS'}
                    </span>
                  </div>
                  {reviewSubmission.checkin_lat !== undefined &&
                  reviewSubmission.checkin_lng !== undefined ? (
                    <div className="text-[11px] text-slate-700 space-y-1">
                      <p>
                        Tọa độ Check-in:{' '}
                        <span className="font-mono font-semibold">
                          {reviewSubmission.checkin_lat}, {reviewSubmission.checkin_lng}
                        </span>
                        {reviewSubmission.checkin_accuracy_m
                          ? ` (±${reviewSubmission.checkin_accuracy_m}m)`
                          : ''}
                      </p>
                      <a
                        href={`https://www.google.com/maps?q=${reviewSubmission.checkin_lat},${reviewSubmission.checkin_lng}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#0056A3] underline"
                      >
                        <Globe className="h-3 w-3" />
                        Kiểm tra vị trí trên Google Maps
                      </a>
                    </div>
                  ) : (
                    <p className="text-[11px] text-amber-900">
                      Đơn vị chưa đính kèm tọa độ GPS cho lần điểm danh này.
                    </p>
                  )}
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-600">
                  {reviewSubmission.checkin_lat !== undefined
                    ? `Đã ghi nhận ảnh & tọa độ check-in lúc ${
                        reviewSubmission.checkin_at
                          ? new Date(reviewSubmission.checkin_at).toLocaleString('vi-VN')
                          : '—'
                      }. Trạng thái vị trí do Ban Quản lý Vận hành xác thực.`
                    : 'Chưa ghi nhận tọa độ GPS check-in.'}
                </div>
              )}

              {/* Activity Log */}
              <div className="space-y-2">
                <p className="font-bold text-gray-700">Nhật ký xử lý (activity_log):</p>
                <div className="space-y-2 border-l-2 border-sky-200 pl-3">
                  {(reviewSubmission.activity_log || []).map((log, i) => (
                    <div key={i} className="text-[11px]">
                      <p className="font-bold text-gray-900">
                        {log.action} — <span className="text-[#0056A3]">{log.actor}</span>
                      </p>
                      {log.note && <p className="text-gray-600">{log.note}</p>}
                      <p className="text-[10px] text-gray-400">
                        {new Date(log.at).toLocaleString('vi-VN')}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {isManager && (
                <div className="space-y-2 border-t border-gray-200 pt-3">
                  <label className="block font-bold text-gray-700">
                    Ý kiến thẩm định của Thường trực / BTV:
                  </label>
                  <textarea
                    rows={2}
                    value={reviewerNote}
                    onChange={(e) => setReviewerNote(e.target.value)}
                    placeholder="Ghi chú phê duyệt hoặc lý do trả lại bổ sung..."
                    className="w-full rounded-xl border border-gray-200 bg-gray-50 p-2.5"
                  />
                  {reviewSubmission.photo_data_url && (
                    <label className="flex items-center gap-2 text-xs font-medium text-emerald-800">
                      <input
                        type="checkbox"
                        checked={publishToGallery}
                        onChange={(e) => setPublishToGallery(e.target.checked)}
                        className="h-4 w-4 rounded text-emerald-600"
                      />
                      Đăng kèm ảnh này lên Thư viện Hoạt động & Thiện nguyện
                    </label>
                  )}
                </div>
              )}
            </div>

            {isManager && (
              <div className="flex gap-2 border-t border-gray-200 bg-gray-50 p-4">
                <button
                  type="button"
                  onClick={() => handleApproveOrReturn('Trả lại')}
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 text-xs font-bold text-rose-700 hover:bg-rose-100"
                >
                  <RotateCcw className="h-4 w-4" />
                  Trả lại sửa
                </button>
                <button
                  type="button"
                  onClick={() => handleApproveOrReturn('Hoàn thành')}
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Phê duyệt hoàn thành
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal: Upload Photo to Charity / Activity Gallery */}
      {galleryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSaveGalleryItem}
            className="w-full max-w-md rounded-2xl border border-gray-200 bg-white shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between bg-emerald-600 px-5 py-3.5 text-white">
              <h3 className="text-sm font-bold">
                Đăng hình Hoạt động & Thiện nguyện (.webp)
              </h3>
              <button type="button" onClick={() => setGalleryModalOpen(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3 p-5 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-gray-700">
                  Tiêu đề hoạt động *
                </label>
                <input
                  type="text"
                  required
                  value={galTitle}
                  onChange={(e) => setGalTitle(e.target.value)}
                  placeholder="VD: Trao 50 phần quà Trung thu cho thiếu nhi KP 6..."
                  className="min-h-[38px] w-full rounded-xl border border-gray-200 bg-gray-50 px-3"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block font-semibold text-gray-700">Chuyên mục</label>
                  <select
                    value={galCategory}
                    onChange={(e) =>
                      setGalCategory(e.target.value as CharityGalleryItemM4['category'])
                    }
                    className="min-h-[38px] w-full rounded-xl border border-gray-200 bg-gray-50 px-2"
                  >
                    <option value="Thiện nguyện - An sinh">Thiện nguyện - An sinh</option>
                    <option value="Công trình Thanh niên">Công trình Thanh niên</option>
                    <option value="Chuyển đổi số">Chuyển đổi số</option>
                    <option value="Truyền thống & Văn hóa">Truyền thống & Văn hóa</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-gray-700">Địa điểm</label>
                  <input
                    type="text"
                    value={galLocation}
                    onChange={(e) => setGalLocation(e.target.value)}
                    placeholder="Khu phố / Đường..."
                    className="min-h-[38px] w-full rounded-xl border border-gray-200 bg-gray-50 px-3"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-gray-700">
                  Kết quả nổi bật / Số suất quà
                </label>
                <input
                  type="text"
                  value={galImpact}
                  onChange={(e) => setGalImpact(e.target.value)}
                  placeholder="VD: 150 suất ăn 0đ • 18 ĐVTN tham gia"
                  className="min-h-[38px] w-full rounded-xl border border-gray-200 bg-gray-50 px-3"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-gray-700">
                  Chọn ảnh (tự nén .webp) *
                </label>
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-emerald-300 bg-emerald-50/50 px-4 py-3 font-semibold text-emerald-700">
                  <Upload className="h-4 w-4" />
                  <span>{galImage ? 'Đổi ảnh khác' : 'Chọn ảnh hoạt động / thiện nguyện'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleGalleryPhotoUpload}
                    className="hidden"
                  />
                </label>
                {galImage && (
                  <img
                    src={galImage}
                    alt="Preview"
                    className="mt-2 h-32 w-full rounded-xl object-cover border border-emerald-200"
                  />
                )}
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-gray-200 bg-gray-50 px-5 py-3">
              <button
                type="button"
                onClick={() => setGalleryModalOpen(false)}
                className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-700"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                Đăng lên Thư viện
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Lightbox Modal for Gallery */}
      {lightboxItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 p-4 backdrop-blur-xs"
          onClick={() => setLightboxItem(null)}
        >
          <div
            className="w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative bg-slate-900">
              <img
                src={lightboxItem.image_url}
                alt={lightboxItem.title}
                className="mx-auto max-h-[62vh] w-full object-contain"
              />
              <button
                type="button"
                onClick={() => setLightboxItem(null)}
                className="absolute right-3 top-3 rounded-full bg-black/60 p-2 text-white hover:bg-black"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-bold text-emerald-700">
                  {lightboxItem.category}
                </span>
                <span className="font-mono text-gray-500">
                  {lightboxItem.activity_date} • {lightboxItem.unit_name}
                </span>
              </div>
              <h4 className="text-base font-bold text-gray-900">{lightboxItem.title}</h4>
              <p className="text-xs text-gray-600">{lightboxItem.location}</p>
              {lightboxItem.impact_summary && (
                <p className="rounded-xl bg-sky-50 px-3 py-2 text-xs font-semibold text-[#0056A3]">
                  {lightboxItem.impact_summary}
                </p>
              )}
              {isManager && !lightboxItem.id.startsWith('gal_0') && (
                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      deleteGalleryItem(lightboxItem.id);
                      setLightboxItem(null);
                      showToast('Đã xóa ảnh khỏi Thư viện Nhost', 'info');
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Xóa ảnh này
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}

export default function TasksPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-xs text-gray-500">
          Đang tải Bàn làm việc Hoạt động & Điểm danh...
        </div>
      }
    >
      <TasksPageInner />
    </Suspense>
  );
}
