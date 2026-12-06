'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import QRCode from 'qrcode';
import * as XLSX from 'xlsx';
import {
  Calendar,
  Camera,
  CheckCircle2,
  ClipboardList,
  FileSpreadsheet,
  MapPin,
  Plus,
  QrCode,
  ScanLine,
  Shield,
  Sparkles,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import AppLayout from '@/components/layout/AppLayout';
import AdminActivityCreatorModal from '@/components/events/AdminActivityCreatorModal';
import {
  canExportOrCopyZalo,
  evaluateGeofence,
  isDirectOperator,
  isHighLevelLeader,
  parseLocationGpsTag,
  stripLocationGpsTag,
} from '@/lib/geofence';
import { useAuthStore } from '@/store/authStore';
import { useM5Store } from '@/store/m5Store';
import { useToastStore } from '@/store/toastStore';
import type { EventItemM5, EventRegistrationEntry } from '@/types/m5';

export default function EventsPage() {
  const { user } = useAuthStore();
  const { events, hydrateFromNhost, upsertEvent, logAudit } = useM5Store();
  const { showToast } = useToastStore();

  const currentRole = user?.role ?? 'GUEST';
  const isLeaderView = isHighLevelLeader(user);
  const isDirectOps = isDirectOperator(user);
  const isUnitUser = currentRole === 'CD' || currentRole === 'LD';
  const isGuest = currentRole === 'GUEST';
  const canExportData = canExportOrCopyZalo(currentRole);

  const [selectedEvent, setSelectedEvent] = useState<EventItemM5 | null>(null);

  // Create event modal (DirectOps only via AdminActivityCreatorModal)
  const [createOpen, setCreateOpen] = useState(false);

  // Dynamic QR Display Modal
  const [qrModalEvent, setQrModalEvent] = useState<EventItemM5 | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState('');

  // QR Scanner / Check-in Modal (+ optional GPS Verification)
  const [scanOpen, setScanOpen] = useState(false);
  const [manualToken, setManualToken] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [qrLat, setQrLat] = useState<number | undefined>(undefined);
  const [qrLng, setQrLng] = useState<number | undefined>(undefined);
  const [qrLocating, setQrLocating] = useState(false);
  const scannerRef = useRef<{ stop: () => Promise<void> } | null>(null);

  // Registration Form Modal (CD/LD/GUEST)
  const [regModalEvent, setRegModalEvent] = useState<EventItemM5 | null>(null);
  const [regFullName, setRegFullName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regUnitName, setRegUnitName] = useState('');
  const [regTeamName, setRegTeamName] = useState('');
  const [regCount, setRegCount] = useState('1');
  const [regNote, setRegNote] = useState('');

  useEffect(() => {
    void hydrateFromNhost();
  }, [hydrateFromNhost]);

  useEffect(() => {
    if (!qrModalEvent) {
      setQrDataUrl('');
      return;
    }
    void QRCode.toDataURL(qrModalEvent.qr_token, {
      width: 280,
      margin: 2,
      color: { dark: '#0056A3', light: '#FFFFFF' },
    }).then(setQrDataUrl);
  }, [qrModalEvent]);

  // Stop html5-qrcode cleanly on unmount/close
  useEffect(() => {
    if (!scanOpen && scannerRef.current) {
      void scannerRef.current.stop().catch(() => undefined);
      scannerRef.current = null;
      setCameraActive(false);
    }
  }, [scanOpen]);

  const visibleEvents = useMemo(() => {
    if (isGuest) return events.filter((e) => e.scope === 'Công khai');
    return events;
  }, [events, isGuest]);

  const captureQrGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      showToast('Trình duyệt không hỗ trợ GPS.', 'warning');
      return;
    }
    setQrLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setQrLat(Number(pos.coords.latitude.toFixed(6)));
        setQrLng(Number(pos.coords.longitude.toFixed(6)));
        setQrLocating(false);
        showToast('Đã ghi nhận tọa độ GPS check-in!', 'success');
      },
      () => {
        setQrLocating(false);
        showToast('Không thể lấy vị trí GPS, vui lòng bật quyền định vị.', 'warning');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleRotateToken = (ev: EventItemM5) => {
    if (!isDirectOps) return;
    const nextToken = `TTH-${Math.random().toString(36).slice(2, 6).toUpperCase()}-26`;
    const updated = { ...ev, qr_token: nextToken, updated_at: new Date().toISOString() };
    upsertEvent(updated);
    setQrModalEvent(updated);
    showToast(`Đã làm mới mã QR động: ${nextToken}`, 'success');
  };

  const processQrTokenCheckin = (rawToken: string, method: 'qr_scan' | 'manual') => {
    const clean = rawToken.trim().toUpperCase();
    const matched = events.find((e) => e.qr_token.toUpperCase() === clean);
    if (!matched) {
      showToast(`Không tìm thấy sự kiện khớp mã QR "${clean}"`, 'warning');
      return false;
    }

    const actorCode = user?.code || 'GUEST';
    const actorName = user?.name || 'Khách / ĐVTN';
    const actorUnit = user?.unitName || actorName;
    const duplicate = matched.attendance_logs.some(
      (a) => a.unitCode === actorCode && a.fullName === actorName
    );
    if (duplicate) {
      showToast(`${actorUnit} đã điểm danh sự kiện "${matched.title}" rồi!`, 'info');
      return true;
    }

    const gpsTarget = parseLocationGpsTag(matched.location);
    const geo =
      qrLat !== undefined && qrLng !== undefined && gpsTarget
        ? evaluateGeofence(qrLat, qrLng, gpsTarget.lat, gpsTarget.lng, gpsTarget.radiusM)
        : qrLat !== undefined && qrLng !== undefined
        ? evaluateGeofence(qrLat, qrLng, 10.8698, 106.6472, 250)
        : { status: 'no_gps' as const, distanceMeters: null };

    const updated: EventItemM5 = {
      ...matched,
      attendance_logs: [
        {
          id: `att_${Date.now()}`,
          qrToken: clean,
          unitCode: actorCode,
          unitName: actorUnit,
          fullName: actorName,
          checkedInAt: new Date().toISOString(),
          method,
          checkinLat: qrLat,
          checkinLng: qrLng,
          distanceMeters: geo.distanceMeters ?? undefined,
          geofenceStatus: geo.status,
        },
        ...matched.attendance_logs,
      ],
      updated_at: new Date().toISOString(),
    };
    upsertEvent(updated);
    showToast(
      geo.distanceMeters !== null
        ? `Điểm danh QR thành công (cách tâm ${geo.distanceMeters}m)!`
        : `Điểm danh QR thành công tại "${matched.title}"!`,
      'success'
    );
    setScanOpen(false);
    setManualToken('');
    return true;
  };

  const handleStartCameraScanner = async () => {
    setCameraError(null);
    try {
      const { Html5Qrcode } = await import('html5-qrcode');
      const qr = new Html5Qrcode('qr-reader-region');
      scannerRef.current = qr;
      setCameraActive(true);
      await qr.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          void qr.stop().catch(() => undefined);
          scannerRef.current = null;
          setCameraActive(false);
          processQrTokenCheckin(decodedText, 'qr_scan');
        },
        () => undefined
      );
    } catch (err) {
      setCameraActive(false);
      setCameraError(
        err instanceof Error
          ? `Không mở được camera trình duyệt (${err.message}). Bạn có thể nhập mã QR trực tiếp bên dưới.`
          : 'Không mở được camera. Vui lòng nhập mã QR trực tiếp.'
      );
    }
  };

  const handleOpenRegistration = (ev: EventItemM5) => {
    setRegFullName(user?.name || '');
    setRegPhone(user?.phone || '');
    setRegUnitName(isGuest ? 'Thanh niên địa bàn KP' : user?.unitName || user?.name || '');
    setRegTeamName(isGuest ? 'Đăng ký Tự do / Lớp Cảm tình Đoàn' : user?.unitName || '');
    setRegCount(isGuest ? '1' : '10');
    setRegNote('');
    setRegModalEvent(ev);
  };

  const handleSubmitRegistration = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regModalEvent || !regFullName.trim() || !regPhone.trim()) return;
    const entry: EventRegistrationEntry = {
      id: `reg_${Date.now()}`,
      code: user?.code || 'GUEST',
      unitName: regUnitName.trim() || 'Thanh niên tự do',
      fullName: regFullName.trim(),
      phone: regPhone.trim(),
      teamName: regTeamName.trim() || 'Tham dự sự kiện',
      attendeesCount: Math.max(1, Number(regCount) || 1),
      status: 'Chờ duyệt',
      note: regNote.trim(),
      createdAt: new Date().toISOString(),
    };
    const updated: EventItemM5 = {
      ...regModalEvent,
      registrations: [entry, ...regModalEvent.registrations],
      updated_at: new Date().toISOString(),
    };
    upsertEvent(updated);
    if (selectedEvent?.id === updated.id) setSelectedEvent(updated);
    setRegModalEvent(null);
    showToast('Đã gửi đăng ký lên Ban Thường vụ Đoàn phường!', 'success');
  };

  const handleRegistrationStatus = (
    ev: EventItemM5,
    regId: string,
    status: EventRegistrationEntry['status']
  ) => {
    if (!isDirectOps) return;
    const updated: EventItemM5 = {
      ...ev,
      registrations: ev.registrations.map((r) => (r.id === regId ? { ...r, status } : r)),
      updated_at: new Date().toISOString(),
    };
    upsertEvent(updated);
    if (selectedEvent?.id === updated.id) setSelectedEvent(updated);
    showToast(`Đã cập nhật trạng thái đăng ký: ${status}`, 'success');
  };

  const handleExportAttendanceExcel = (ev: EventItemM5) => {
    if (!canExportData) {
      showToast('Tài khoản Chi đoàn / Liên đội chỉ có quyền xem, không được xuất file.', 'warning');
      return;
    }
    const rows = ev.attendance_logs.map((a, idx) => ({
      STT: idx + 1,
      MaDonVi: a.unitCode,
      DonVi: a.unitName,
      HoTen: a.fullName,
      MaQR: a.qrToken,
      HinhThuc: a.method === 'qr_scan' ? 'Quét QR' : 'Nhập mã',
      TrangThaiGPS:
        a.geofenceStatus === 'inside_zone'
          ? `Trong vùng (${a.distanceMeters}m)`
          : a.geofenceStatus === 'outside_zone'
          ? `Ngoài vùng (${a.distanceMeters}m)`
          : 'Không có GPS',
      ThoiGian: new Date(a.checkedInAt).toLocaleString('vi-VN'),
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'DiemDanh_QR');
    XLSX.writeFile(wb, `DiemDanh_${ev.qr_token}.xlsx`);
    showToast(`Đã xuất Excel điểm danh (${rows.length} lượt)!`, 'success');
  };

  return (
    <AppLayout pageTitle="Sự kiện, Đăng ký & Quét QR">
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Hero */}
        <section className="rounded-2xl bg-gradient-to-r from-[#0056A3] to-[#0284C7] p-5 text-white shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-0.5 text-[11px] font-semibold mb-1.5">
                <QrCode className="h-3.5 w-3.5" />
                Milestone 5.1 & 5.4 • Quét QR Hội trường & Cổng Đăng ký Công khai
              </div>
              <h1 className="text-lg sm:text-2xl font-bold">
                Sự kiện Trọng điểm, Đăng ký Đội hình & Điểm danh QR Động
              </h1>
              <p className="text-xs sm:text-sm text-sky-100 mt-1">
                Thay thế Google Forms rời rạc: Chi đoàn & Thanh niên đăng ký tham gia chương trình, Lớp Cảm tình Đoàn và mở camera quét QR hội trường lưu về Nhost Postgres.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {!isGuest && (
                <button
                  type="button"
                  onClick={() => setScanOpen(true)}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-emerald-500 px-4 text-xs sm:text-sm font-bold text-white hover:bg-emerald-600 shadow-sm"
                >
                  <ScanLine className="h-4 w-4" />
                  Quét QR Điểm danh
                </button>
              )}
              {isDirectOps && (
                <button
                  type="button"
                  onClick={() => setCreateOpen(true)}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-white px-4 text-xs sm:text-sm font-bold text-[#0056A3] hover:bg-sky-50 shadow-sm"
                >
                  <Plus className="h-4 w-4" />
                  Tạo Sự kiện QR mới
                </button>
              )}
            </div>
          </div>
          {isLeaderView && (
            <div className="mt-3 rounded-xl bg-white/15 px-3.5 py-2 text-xs text-sky-50 flex items-center gap-2">
              <Shield className="h-4 w-4 text-amber-200 shrink-0" />
              <span>
                <strong>Chế độ Xem Lãnh đạo (High-level):</strong> Phó Bí thư Thường trực Đảng ủy theo dõi số liệu đăng ký & quân số điểm danh QR toàn phường.
              </span>
            </div>
          )}
        </section>

        {/* Events Grid */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {visibleEvents.map((ev) => {
            const approvedRegs = ev.registrations.filter((r) => r.status === 'Đã duyệt').length;
            const pendingRegs = ev.registrations.filter((r) => r.status === 'Chờ duyệt').length;

            return (
              <div
                key={ev.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                        ev.scope === 'Công khai'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-sky-50 text-[#0056A3] border-sky-200'
                      }`}
                    >
                      {ev.scope}
                    </span>
                    <span className="font-mono text-slate-500 flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-[#0056A3]" />
                      {ev.event_date}
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-slate-900">{ev.title}</h2>
                  <p className="text-xs text-slate-600 flex flex-wrap items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-rose-500 shrink-0" />
                    <span>{stripLocationGpsTag(ev.location)}</span>
                    {parseLocationGpsTag(ev.location) && (
                      <span className="rounded-md bg-amber-50 border border-amber-200 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                        GPS R={parseLocationGpsTag(ev.location)?.radiusM}m
                      </span>
                    )}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center text-xs border border-slate-100">
                  <div>
                    <p className="text-[11px] text-slate-500">Đã đăng ký</p>
                    <p className="font-bold text-slate-900">
                      {ev.registrations.length} ({approvedRegs} duyệt)
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500">Chờ duyệt</p>
                    <p className="font-bold text-amber-700">{pendingRegs}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500">Check-in QR</p>
                    <p className="font-bold text-emerald-700">{ev.attendance_logs.length} lượt</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <div className="flex flex-wrap gap-1.5">
                    {(isUnitUser || isGuest || isDirectOps) && (
                      <button
                        type="button"
                        onClick={() => handleOpenRegistration(ev)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#0056A3] px-3 text-xs font-bold text-white hover:bg-[#004482]"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        {isGuest ? 'Đăng ký Tham gia (GUEST)' : 'Đăng ký Lực lượng'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setSelectedEvent(ev)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <ClipboardList className="h-3.5 w-3.5" />
                      Chi tiết ({ev.registrations.length} ĐK / {ev.attendance_logs.length} QR)
                    </button>
                  </div>

                  {isDirectOps && (
                    <button
                      type="button"
                      onClick={() => setQrModalEvent(ev)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                    >
                      <QrCode className="h-3.5 w-3.5" />
                      Chiếu mã QR ({ev.qr_token})
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </section>

        {/* Event Detail Drawer / Panel */}
        {selectedEvent && (
          <section className="rounded-2xl border border-sky-200 bg-white p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">{selectedEvent.title}</h3>
                <p className="text-xs text-slate-500">
                  Mã QR sự kiện: <code className="font-mono font-bold text-[#0056A3]">{selectedEvent.qr_token}</code> • {stripLocationGpsTag(selectedEvent.location)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {canExportData && (
                  <button
                    type="button"
                    onClick={() => handleExportAttendanceExcel(selectedEvent)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    Xuất Excel Điểm danh QR
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedEvent(null)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Registrations */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Danh sách Đăng ký tham gia ({selectedEvent.registrations.length})
                </h4>
                {selectedEvent.registrations.length === 0 ? (
                  <p className="text-xs text-slate-500 italic">Chưa có đơn vị hoặc thanh niên nào đăng ký.</p>
                ) : (
                  <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                    {selectedEvent.registrations.map((reg) => (
                      <div
                        key={reg.id}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-900">
                            {reg.unitName} ({reg.fullName})
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              reg.status === 'Đã duyệt'
                                ? 'bg-emerald-100 text-emerald-700'
                                : reg.status === 'Từ chối'
                                  ? 'bg-rose-100 text-rose-700'
                                  : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {reg.status}
                          </span>
                        </div>
                        <p className="text-slate-600">
                          Đội/Nội dung: <strong>{reg.teamName}</strong> • {reg.attendeesCount} người • SĐT: {reg.phone}
                        </p>
                        {reg.note && <p className="text-slate-500 italic">{reg.note}</p>}
                        {isDirectOps && reg.status === 'Chờ duyệt' && (
                          <div className="flex gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() =>
                                handleRegistrationStatus(selectedEvent, reg.id, 'Đã duyệt')
                              }
                              className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white"
                            >
                              Duyệt đăng ký
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleRegistrationStatus(selectedEvent, reg.id, 'Từ chối')
                              }
                              className="rounded-lg bg-rose-100 px-2.5 py-1 text-[11px] font-bold text-rose-700"
                            >
                              Từ chối
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Attendance Logs */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Nhật ký Điểm danh QR Hội trường ({selectedEvent.attendance_logs.length})
                </h4>
                {selectedEvent.attendance_logs.length === 0 ? (
                  <p className="text-xs text-slate-500 italic">Chưa có lượt quét QR nào.</p>
                ) : (
                  <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                    {selectedEvent.attendance_logs.map((log) => (
                      <div
                        key={log.id}
                        className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 text-xs flex items-center justify-between gap-2"
                      >
                        <div>
                          <p className="font-bold text-slate-900">{log.unitName}</p>
                          <p className="text-[11px] text-slate-600">
                            {log.fullName} ({log.unitCode})
                            {log.distanceMeters !== undefined && (
                              <span className="ml-1.5 font-semibold text-emerald-700">
                                • GPS {log.distanceMeters}m
                              </span>
                            )}
                          </p>
                        </div>
                        <span className="text-[10px] font-mono text-emerald-700">
                          ✓ {new Date(log.checkedInAt).toLocaleTimeString('vi-VN')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        )}
      </div>

      {/* Modal: Display QR Projector */}
      {qrModalEvent && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/70 flex items-center justify-center p-4"
          onClick={() => setQrModalEvent(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 text-center space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-slate-900">{qrModalEvent.title}</h3>
            {qrDataUrl && (
              <img
                src={qrDataUrl}
                alt={`QR ${qrModalEvent.qr_token}`}
                className="mx-auto h-64 w-64 rounded-xl border border-slate-200 p-2"
              />
            )}
            <p className="text-sm font-mono font-bold text-[#0056A3]">
              Mã QR: {qrModalEvent.qr_token}
            </p>
            <div className="flex justify-center gap-2">
              <button
                type="button"
                onClick={() => handleRotateToken(qrModalEvent)}
                className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-900"
              >
                Đổi mã QR mới
              </button>
              <button
                type="button"
                onClick={() => setQrModalEvent(null)}
                className="rounded-xl bg-[#0056A3] px-4 py-2 text-xs font-bold text-white"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: QR Scanner + Manual Check-in */}
      {scanOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <ScanLine className="h-4 w-4 text-emerald-600" />
                Quét QR Điểm danh Sự kiện
              </h3>
              <button type="button" onClick={() => setScanOpen(false)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center space-y-2">
              <div id="qr-reader-region" className="w-full overflow-hidden rounded-lg" />
              {!cameraActive && (
                <button
                  type="button"
                  onClick={() => void handleStartCameraScanner()}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  <Camera className="h-4 w-4" />
                  Bật Camera Quét mã QR
                </button>
              )}
              {cameraError && <p className="text-[11px] text-rose-600">{cameraError}</p>}
            </div>

            <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/60 p-2.5 text-[11px]">
              <div>
                <p className="font-bold text-amber-900">Xác thực vị trí GPS tại điểm</p>
                <p className="text-amber-800">
                  {qrLat !== undefined && qrLng !== undefined
                    ? `Đã định vị: ${qrLat}, ${qrLng}`
                    : 'Bấm để đính kèm tọa độ GPS khi quét QR'}
                </p>
              </div>
              <button
                type="button"
                disabled={qrLocating}
                onClick={captureQrGps}
                className="shrink-0 rounded-lg bg-[#0056A3] px-3 py-1.5 font-bold text-white hover:bg-[#004480] disabled:opacity-60"
              >
                {qrLocating ? 'Đang lấy...' : qrLat ? '✓ Đã lấy GPS' : 'Lấy GPS'}
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                processQrTokenCheckin(manualToken, 'manual');
              }}
              className="space-y-2 border-t border-slate-200 pt-3"
            >
              <label className="block text-xs font-semibold text-slate-700">
                Hoặc nhập Mã QR trên màn hình hội trường:
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={manualToken}
                  onChange={(e) => setManualToken(e.target.value)}
                  placeholder="VD: TTH-LHMD-2026"
                  className="min-h-[40px] flex-1 rounded-xl border border-slate-300 px-3 text-xs font-mono uppercase"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-[#0056A3] px-4 text-xs font-bold text-white"
                >
                  Điểm danh
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Unit / GUEST Registration */}
      {regModalEvent && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitRegistration}
            className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Đăng ký Tham gia: {regModalEvent.title}
              </h3>
              <button type="button" onClick={() => setRegModalEvent(null)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Họ tên người đăng ký *</label>
                <input
                  type="text"
                  required
                  value={regFullName}
                  onChange={(e) => setRegFullName(e.target.value)}
                  className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Số điện thoại / Zalo *</label>
                <input
                  type="tel"
                  required
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Đơn vị / Khu phố sinh sống *</label>
                <input
                  type="text"
                  required
                  value={regUnitName}
                  onChange={(e) => setRegUnitName(e.target.value)}
                  className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Quân số tham dự</label>
                <input
                  type="number"
                  min={1}
                  value={regCount}
                  onChange={(e) => setRegCount(e.target.value)}
                  className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Nội dung / Đội thi / Tiết mục</label>
                <input
                  type="text"
                  value={regTeamName}
                  onChange={(e) => setRegTeamName(e.target.value)}
                  className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Ghi chú thêm</label>
                <textarea
                  rows={2}
                  value={regNote}
                  onChange={(e) => setRegNote(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRegModalEvent(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 rounded-lg"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-bold bg-[#0056A3] text-white rounded-lg"
              >
                Gửi đăng ký
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Unified Admin Activity & GPS / QR Creator */}
      <AdminActivityCreatorModal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
      />
    </AppLayout>
  );
}
