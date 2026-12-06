'use client';

import React, { useMemo, useState } from 'react';
import {
  CalendarClock,
  Crosshair,
  MapPin,
  QrCode,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { db } from '@/lib/database';
import { TTH_EVENT_ZONES } from '@/lib/geofence';
import { abbreviateUnitName } from '@/lib/textUtils';
import { useAuthStore } from '@/store/authStore';
import { useM4Store } from '@/store/m4Store';
import { useM5Store } from '@/store/m5Store';
import { useToastStore } from '@/store/toastStore';
import type { TaskCategory, TaskItemM4, TaskSourceLevel } from '@/types/m4';
import type { EventItemM5 } from '@/types/m5';

interface AdminActivityCreatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated?: (result: { taskId?: string; eventId?: string }) => void;
}

type AttendanceMode =
  | 'QR + Check-in GPS + Ảnh minh chứng'
  | 'Quét QR tại điểm & Khóa bán kính GPS'
  | 'Check-in GPS & Nộp ảnh minh chứng theo đơn vị'
  | 'Điểm danh quân số trực tuyến';

export default function AdminActivityCreatorModal({
  isOpen,
  onClose,
  onCreated,
}: AdminActivityCreatorModalProps) {
  const { user } = useAuthStore();
  const upsertTask = useM4Store((s) => s.upsertTask);
  const upsertEvent = useM5Store((s) => s.upsertEvent);
  const logAudit = useM5Store((s) => s.logAudit);
  const { showToast } = useToastStore();

  const [title, setTitle] = useState('');
  const [sourceLevel, setSourceLevel] = useState<TaskSourceLevel>('Đoàn phường');
  const [docNumber, setDocNumber] = useState('');
  const [category, setCategory] = useState<TaskCategory>('Hoạt động Phong trào');
  const [scope, setScope] = useState('Tất cả 55 đơn vị');
  const [eventScope, setEventScope] = useState<'Công khai' | 'Nội bộ'>('Nội bộ');

  // Mobilization details
  const [mobilizationQuota, setMobilizationQuota] = useState('3 ĐVTN / Chi đoàn (Trang phục Áo Thanh niên Việt Nam)');
  const [selectedUnitCodes, setSelectedUnitCodes] = useState<string[]>([]);

  // Attendance method
  const [attendanceMode, setAttendanceMode] = useState<AttendanceMode>(
    'QR + Check-in GPS + Ảnh minh chứng'
  );

  // Exact Date + Time (drives Countdown & GPS Attendance window)
  const [startDateTime, setStartDateTime] = useState('2026-12-20T07:30');
  const [deadlineDate, setDeadlineDate] = useState('2026-12-20');

  // Location + GPS Coordinates
  const locationPresets = useMemo(() => {
    const mapPts = db.map_locations.map((m) => ({
      id: `map_${m.id}`,
      label: `${m.name} (${m.address})`,
      lat: m.lat,
      lng: m.lng,
      radiusM: 250,
    }));
    const zones = TTH_EVENT_ZONES.map((z) => ({
      id: z.id,
      label: z.label,
      lat: z.lat,
      lng: z.lng,
      radiusM: z.radiusM,
    }));
    return [...zones, ...mapPts];
  }, []);

  const [presetId, setPresetId] = useState(TTH_EVENT_ZONES[0].id);
  const [locationName, setLocationName] = useState(TTH_EVENT_ZONES[0].label);
  const [latStr, setLatStr] = useState(String(TTH_EVENT_ZONES[0].lat));
  const [lngStr, setLngStr] = useState(String(TTH_EVENT_ZONES[0].lng));
  const [radiusStr, setRadiusStr] = useState(String(TTH_EVENT_ZONES[0].radiusM));
  const [strictGeofence, setStrictGeofence] = useState(true);
  const [locatingGps, setLocatingGps] = useState(false);

  const [notes, setNotes] = useState('');
  const [syncToTasks, setSyncToTasks] = useState(true);
  const [syncToEventsCountdown, setSyncToEventsCountdown] = useState(true);

  const unitChoices = useMemo(() => {
    const list: Array<{ code: string; name: string; block: string }> = [];
    for (const kp of db.units.khu_pho_branches) {
      list.push({ code: kp.code, name: abbreviateUnitName(kp.name), block: 'Khu phố' });
    }
    for (const sc of db.units.school_youth_unions) {
      list.push({ code: sc.code, name: abbreviateUnitName(sc.name), block: 'Trường học' });
    }
    for (const h of db.units.hcsn_llvt_dn_units) {
      list.push({ code: h.code, name: abbreviateUnitName(h.name), block: 'HCSN/LLVT' });
    }
    for (const ld of db.units.lien_doi_units) {
      list.push({ code: ld.code, name: abbreviateUnitName(ld.name), block: 'Liên đội' });
    }
    return list;
  }, []);

  if (!isOpen) return null;

  const handleCaptureAdminGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      showToast('Trình duyệt không hỗ trợ lấy tọa độ GPS.', 'warning');
      return;
    }
    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatStr(pos.coords.latitude.toFixed(6));
        setLngStr(pos.coords.longitude.toFixed(6));
        setPresetId('custom');
        setLocatingGps(false);
        showToast('Đã lấy tọa độ GPS vị trí hiện tại làm tâm điểm danh!', 'success');
      },
      () => {
        setLocatingGps(false);
        showToast('Không lấy được vị trí GPS hiện tại, hãy kiểm tra quyền vị trí.', 'warning');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const toggleUnitSelection = (code: string) => {
    setSelectedUnitCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      showToast('Vui lòng nhập tên hoạt động / chương trình.', 'warning');
      return;
    }
    if (!syncToTasks && !syncToEventsCountdown) {
      showToast('Vui lòng chọn ít nhất 1 kênh phát hành (Nhiệm vụ GPS hoặc Sự kiện QR Đếm ngược).', 'warning');
      return;
    }

    const parsedLat = Number(latStr) || 10.8698;
    const parsedLng = Number(lngStr) || 106.6472;
    const parsedRadius = Math.max(50, Number(radiusStr) || 250);
    const isoStart = startDateTime.includes('T')
      ? `${startDateTime}:00+07:00`
      : `${startDateTime}T08:00:00+07:00`;
    const timeFormatted = new Date(isoStart).toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });

    const scopeSummary =
      scope === 'Chọn đơn vị cụ thể'
        ? `${selectedUnitCodes.length} đơn vị chỉ định`
        : scope;

    const fullDescription = [
      `• Thời gian tập trung: ${timeFormatted} (Hạn báo cáo: ${deadlineDate})`,
      `• Huy động lực lượng: ${scopeSummary} — ${mobilizationQuota.trim()}`,
      `• Cơ chế điểm danh: ${attendanceMode}${strictGeofence ? ` (Khóa GPS bán kính ${parsedRadius}m)` : ` (Bán kính GPS ${parsedRadius}m)`}`,
      `• Địa điểm: ${locationName.trim()} (${parsedLat}, ${parsedLng})`,
      notes.trim() ? `• Lưu ý thêm: ${notes.trim()}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    let createdTaskId: string | undefined;
    let createdEventId: string | undefined;

    if (syncToTasks) {
      createdTaskId = `task_${Date.now()}`;
      const newTask: TaskItemM4 = {
        id: createdTaskId,
        title: title.trim(),
        description: fullDescription,
        source_level: sourceLevel,
        doc_number: docNumber.trim() || undefined,
        category,
        target_scope: scopeSummary,
        target_units: scope === 'Chọn đơn vị cụ thể' ? selectedUnitCodes : [],
        deadline: deadlineDate || startDateTime.slice(0, 10),
        require_photo: attendanceMode.includes('Ảnh') || attendanceMode.includes('GPS'),
        require_attendance: true,
        event_lat: parsedLat,
        event_lng: parsedLng,
        event_radius_m: parsedRadius,
        event_location_name: locationName.trim() || 'Phường Tân Thới Hiệp',
        strict_geofence: strictGeofence,
        created_by: user?.name || 'Admin / BTV Đoàn phường',
        updated_at: new Date().toISOString(),
      };
      upsertTask(newTask);
    }

    if (syncToEventsCountdown) {
      createdEventId = `evt_${Date.now()}`;
      const token = `TTH-${Math.random().toString(36).slice(2, 6).toUpperCase()}-26`;
      const newEvent: EventItemM5 = {
        id: createdEventId,
        title: title.trim(),
        event_date: isoStart,
        location: `${locationName.trim()} [GPS:${parsedLat},${parsedLng},${parsedRadius}]`,
        scope: eventScope,
        max_teams:
          scope === 'Chọn đơn vị cụ thể'
            ? Math.max(1, selectedUnitCodes.length)
            : scope === '26 Khu phố'
            ? 26
            : scope === 'Trường học & 7 Liên đội'
            ? 23
            : 55,
        qr_token: token,
        qr_expires_at: `${deadlineDate || startDateTime.slice(0, 10)}T23:59:59+07:00`,
        allow_guest_reg: eventScope === 'Công khai',
        allow_unit_reg: true,
        registrations: [],
        attendance_logs: [],
        created_by: `${user?.name || 'Admin'} • ${attendanceMode}`,
        updated_at: new Date().toISOString(),
      };
      upsertEvent(newEvent);
      logAudit(
        user?.name || 'Admin',
        `Tạo hoạt động & QR + GPS: ${newEvent.title}`,
        `Thời gian: ${timeFormatted} | Huy động: ${scopeSummary} | GPS: ${parsedLat},${parsedLng} (R=${parsedRadius}m) | QR: ${token}`
      );
    }

    showToast(
      `Đã tạo hoạt động "${title.trim()}" với cấu hình GPS & Điểm danh!`,
      'success'
    );
    onCreated?.({ taskId: createdTaskId, eventId: createdEventId });
    setTitle('');
    setNotes('');
    setSelectedUnitCodes([]);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-3 sm:p-4 backdrop-blur-xs overflow-y-auto">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-2xl rounded-2xl border border-gray-200 bg-white shadow-2xl overflow-hidden my-auto"
      >
        <div className="flex items-center justify-between border-b border-gray-200 bg-gradient-to-r from-[#004480] to-[#0056A3] px-5 py-3.5 text-white">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-amber-300" />
            <div>
              <h3 className="text-sm sm:text-base font-bold">
                Tạo Hoạt động Mới & Cấu hình Huy động / GPS / QR (Admin)
              </h3>
              <p className="text-[11px] text-sky-100">
                Set ngày giờ đếm ngược, lực lượng huy động, cơ chế điểm danh và tọa độ GPS track thực tế
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-white/80 hover:bg-white/15 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[78vh] overflow-y-auto p-4 sm:p-5 space-y-4 text-xs">
          {/* 1. Core Info */}
          <div className="space-y-3">
            <div>
              <label className="mb-1 block font-bold text-gray-800">
                Tên Hoạt động / Chương trình / Đợt ra quân *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="VD: Ra quân Ngày Chủ nhật xanh lần 167 / Lễ hội Mùa đông 2026..."
                className="min-h-[40px] w-full rounded-xl border border-gray-300 px-3 text-sm focus:border-[#0056A3] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="mb-1 block font-semibold text-gray-700">Cấp chỉ đạo</label>
                <select
                  value={sourceLevel}
                  onChange={(e) => setSourceLevel(e.target.value as TaskSourceLevel)}
                  className="min-h-[38px] w-full rounded-xl border border-gray-200 bg-gray-50 px-2.5"
                >
                  <option value="Đoàn phường">Đoàn phường</option>
                  <option value="Thành Đoàn TP.HCM">Thành Đoàn TP.HCM</option>
                  <option value="Hội đồng Đội">Hội đồng Đội</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-gray-700">Phân loại</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as TaskCategory)}
                  className="min-h-[38px] w-full rounded-xl border border-gray-200 bg-gray-50 px-2.5"
                >
                  <option value="Hoạt động Phong trào">Hoạt động Phong trào</option>
                  <option value="Thiện nguyện - An sinh">Thiện nguyện - An sinh</option>
                  <option value="Triển khai CV Thành Đoàn">Triển khai CV Thành Đoàn</option>
                  <option value="Báo cáo & Đại hội">Báo cáo & Đại hội</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-gray-700">Số công văn / KH</label>
                <input
                  type="text"
                  value={docNumber}
                  onChange={(e) => setDocNumber(e.target.value)}
                  placeholder="VD: 88-KH/ĐTN"
                  className="min-h-[38px] w-full rounded-xl border border-gray-200 bg-gray-50 px-2.5"
                />
              </div>
            </div>
          </div>

          {/* 2. Exact Time & Countdown Window */}
          <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-3.5 space-y-2.5">
            <p className="font-bold text-[#0056A3] flex items-center gap-1.5">
              <CalendarClock className="h-4 w-4" />
              1. Thời gian tổ chức cụ thể (Đồng bộ Đếm ngược & Cửa sổ Điểm danh)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="mb-1 block font-semibold text-gray-700">
                  Ngày &amp; Giờ bắt đầu *
                </label>
                <input
                  type="datetime-local"
                  required
                  value={startDateTime}
                  onChange={(e) => {
                    setStartDateTime(e.target.value);
                    if (e.target.value) setDeadlineDate(e.target.value.slice(0, 10));
                  }}
                  className="min-h-[38px] w-full rounded-xl border border-gray-300 bg-white px-2.5 font-medium"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-gray-700">
                  Hạn chót báo cáo
                </label>
                <input
                  type="date"
                  value={deadlineDate}
                  onChange={(e) => setDeadlineDate(e.target.value)}
                  className="min-h-[38px] w-full rounded-xl border border-gray-300 bg-white px-2.5"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-gray-700">Phạm vi công khai</label>
                <select
                  value={eventScope}
                  onChange={(e) => setEventScope(e.target.value as 'Công khai' | 'Nội bộ')}
                  className="min-h-[38px] w-full rounded-xl border border-gray-300 bg-white px-2.5"
                >
                  <option value="Nội bộ">Nội bộ 55 Chi đoàn - LĐ</option>
                  <option value="Công khai">Công khai (mở ĐVTN / GUEST)</option>
                </select>
              </div>
            </div>
          </div>

          {/* 3. Force Mobilization */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5 space-y-2.5">
            <p className="font-bold text-emerald-800 flex items-center gap-1.5">
              <Users className="h-4 w-4" />
              2. Huy động lực lượng như thế nào?
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block font-semibold text-gray-700">Đối tượng huy động</label>
                <select
                  value={scope}
                  onChange={(e) => setScope(e.target.value)}
                  className="min-h-[38px] w-full rounded-xl border border-gray-300 bg-white px-2.5 font-medium"
                >
                  <option value="Tất cả 55 đơn vị">Tất cả 55 đơn vị</option>
                  <option value="26 Khu phố">26 Chi đoàn Khu phố</option>
                  <option value="Trường học & 7 Liên đội">Khối Trường học &amp; 7 Liên đội</option>
                  <option value="HCSN - LLVT - DN">Khối HCSN - LLVT - Doanh nghiệp</option>
                  <option value="Chọn đơn vị cụ thể">Chỉ định từng Chi đoàn cụ thể...</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-gray-700">
                  Chỉ tiêu quân số &amp; Trang phục / Chuẩn bị
                </label>
                <input
                  type="text"
                  value={mobilizationQuota}
                  onChange={(e) => setMobilizationQuota(e.target.value)}
                  placeholder="VD: 5 ĐVTN/CĐ, áo Thanh niên, mang chổi/bao rác..."
                  className="min-h-[38px] w-full rounded-xl border border-gray-300 bg-white px-2.5"
                />
              </div>
            </div>

            {scope === 'Chọn đơn vị cụ thể' && (
              <div className="rounded-xl border border-emerald-200 bg-white p-2.5 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-semibold text-gray-600">
                  <span>Chọn các Chi đoàn cần huy động ({selectedUnitCodes.length} đã chọn):</span>
                  {selectedUnitCodes.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedUnitCodes([])}
                      className="text-rose-600 hover:underline"
                    >
                      Bỏ chọn tất cả
                    </button>
                  )}
                </div>
                <div className="max-h-32 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-1.5 pr-1">
                  {unitChoices.map((u) => {
                    const checked = selectedUnitCodes.includes(u.code);
                    return (
                      <label
                        key={u.code}
                        className={`flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] cursor-pointer ${
                          checked
                            ? 'border-emerald-400 bg-emerald-50 font-semibold text-emerald-900'
                            : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleUnitSelection(u.code)}
                          className="accent-emerald-600"
                        />
                        <span className="truncate">{u.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* 4. Attendance Method + GPS Location */}
          <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-3.5 space-y-3">
            <p className="font-bold text-amber-900 flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-rose-600" />
              3. Cơ chế Điểm danh &amp; Tọa độ GPS Track tại Địa điểm
            </p>

            <div>
              <label className="mb-1 block font-semibold text-gray-700">
                Hình thức điểm danh áp dụng *
              </label>
              <select
                value={attendanceMode}
                onChange={(e) => setAttendanceMode(e.target.value as AttendanceMode)}
                className="min-h-[38px] w-full rounded-xl border border-gray-300 bg-white px-2.5 font-semibold text-gray-900"
              >
                <option value="QR + Check-in GPS + Ảnh minh chứng">
                  QR tại điểm + Check-in GPS + Ảnh minh chứng (Khuyến nghị)
                </option>
                <option value="Quét QR tại điểm & Khóa bán kính GPS">
                  Quét QR tại điểm &amp; Xác thực bán kính GPS
                </option>
                <option value="Check-in GPS & Nộp ảnh minh chứng theo đơn vị">
                  Check-in GPS &amp; Nộp ảnh minh chứng theo từng Chi đoàn
                </option>
                <option value="Điểm danh quân số trực tuyến">
                  Điểm danh quân số trực tuyến theo danh sách
                </option>
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label className="font-semibold text-gray-700">
                  Chọn địa điểm chuẩn hoặc lấy GPS tại chỗ *
                </label>
                <button
                  type="button"
                  disabled={locatingGps}
                  onClick={handleCaptureAdminGps}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#0056A3] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#004480] disabled:opacity-60"
                >
                  <Crosshair className="h-3.5 w-3.5" />
                  {locatingGps ? 'Đang lấy GPS...' : 'Lấy GPS hiện tại'}
                </button>
              </div>
              <select
                value={presetId}
                onChange={(e) => {
                  const found = locationPresets.find((p) => p.id === e.target.value);
                  setPresetId(e.target.value);
                  if (found) {
                    setLocationName(found.label);
                    setLatStr(String(found.lat));
                    setLngStr(String(found.lng));
                    setRadiusStr(String(found.radiusM));
                  }
                }}
                className="min-h-[38px] w-full rounded-xl border border-gray-300 bg-white px-2.5"
              >
                {locationPresets.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
                <option value="custom">Tọa độ tùy chỉnh / GPS hiện tại</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block font-semibold text-gray-700">
                Tên địa điểm hiển thị cụ thể *
              </label>
              <input
                type="text"
                required
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                className="min-h-[38px] w-full rounded-xl border border-gray-300 bg-white px-2.5"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="mb-0.5 block text-[10px] font-semibold text-gray-600">
                  Vĩ độ (Lat)
                </label>
                <input
                  type="text"
                  value={latStr}
                  onChange={(e) => {
                    setLatStr(e.target.value);
                    setPresetId('custom');
                  }}
                  className="min-h-[36px] w-full rounded-lg border border-gray-300 bg-white px-2 font-mono text-[11px]"
                />
              </div>
              <div>
                <label className="mb-0.5 block text-[10px] font-semibold text-gray-600">
                  Kinh độ (Lng)
                </label>
                <input
                  type="text"
                  value={lngStr}
                  onChange={(e) => {
                    setLngStr(e.target.value);
                    setPresetId('custom');
                  }}
                  className="min-h-[36px] w-full rounded-lg border border-gray-300 bg-white px-2 font-mono text-[11px]"
                />
              </div>
              <div>
                <label className="mb-0.5 block text-[10px] font-semibold text-gray-600">
                  Bán kính GPS (mét)
                </label>
                <input
                  type="number"
                  min={50}
                  step={50}
                  value={radiusStr}
                  onChange={(e) => setRadiusStr(e.target.value)}
                  className="min-h-[36px] w-full rounded-lg border border-gray-300 bg-white px-2 text-[11px]"
                />
              </div>
            </div>

            <label className="flex items-start gap-2 rounded-lg border border-amber-300 bg-white p-2.5 text-[11px] text-amber-950 cursor-pointer">
              <input
                type="checkbox"
                checked={strictGeofence}
                onChange={(e) => setStrictGeofence(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#0056A3]"
              />
              <span>
                <strong>Khóa GPS chặt (Chống điểm danh hộ):</strong> ĐVTN/Chi đoàn phải có mặt trong bán kính{' '}
                <strong>{radiusStr || 250}m</strong> tại địa điểm mới được phép xác nhận điểm danh.
              </span>
            </label>
          </div>

          {/* 5. Notes & Publish Channels */}
          <div className="space-y-2.5">
            <div>
              <label className="mb-1 block font-semibold text-gray-700">
                Yêu cầu thêm / Lưu ý triển khai
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="VD: Các đơn vị có mặt trước 15 phút để ổn định đội hình..."
                className="w-full rounded-xl border border-gray-200 bg-gray-50 p-2.5"
              />
            </div>

            <div className="flex flex-wrap gap-4 rounded-xl border border-gray-200 bg-gray-50 p-3 text-[11px] font-semibold text-gray-700">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={syncToEventsCountdown}
                  onChange={(e) => setSyncToEventsCountdown(e.target.checked)}
                  className="h-4 w-4 accent-[#0056A3]"
                />
                <span className="inline-flex items-center gap-1">
                  <QrCode className="h-3.5 w-3.5 text-[#0056A3]" />
                  Hiện Đếm ngược Dashboard &amp; Sinh mã QR Sự kiện
                </span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={syncToTasks}
                  onChange={(e) => setSyncToTasks(e.target.checked)}
                  className="h-4 w-4 accent-emerald-600"
                />
                <span>Giao nhiệm vụ Điểm danh Ảnh &amp; GPS (/tasks)</span>
              </label>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-gray-200 bg-gray-50 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-100"
          >
            Hủy
          </button>
          <button
            type="submit"
            className="rounded-xl bg-[#0056A3] px-5 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#004480]"
          >
            Phát hành Hoạt động &amp; Kích hoạt GPS / QR
          </button>
        </div>
      </form>
    </div>
  );
}
