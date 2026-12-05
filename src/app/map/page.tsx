'use client';

import React, { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  MapPin,
  Search,
  ExternalLink,
  Navigation,
  Crosshair,
  Plus,
  Trash2,
  LocateFixed,
  ArrowLeft,
  CheckCircle2,
  Lock,
  Layers,
  X,
} from 'lucide-react';
import AppLayout from '@/components/layout/AppLayout';
import { CATEGORY_HEX, type UnifiedMapPoint } from '@/lib/mapConstants';
import { db } from '@/lib/database';
import { normalizeVi } from '@/lib/textUtils';
import { useAuthStore } from '@/store/authStore';
import { useM3Store } from '@/store/m3Store';
import { useToastStore } from '@/store/toastStore';

const InteractiveLeafletMap = dynamic(
  () => import('@/components/map/InteractiveLeafletMap'),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[480px] w-full items-center justify-center rounded-2xl border border-gray-200 bg-slate-100 text-xs font-medium text-gray-500">
        Đang tải bản đồ số Leaflet phường Tân Thới Hiệp...
      </div>
    ),
  }
);

const GPS_CATEGORIES = [
  'Công trình TN',
  'Chuyển đổi số',
  'An sinh xã hội',
  'Điểm tình nguyện',
  'Cơ sở Đoàn',
  'Liên đội',
  'Trụ sở hành chính',
];

export default function MapPage() {
  const { user } = useAuthStore();
  const { customLocations, hydrateFromNhost, upsertLocation, deleteLocation } = useM3Store();
  const { showToast } = useToastStore();

  const currentRole = user?.role ?? 'GUEST';
  const canPinGps =
    currentRole === 'CD' ||
    currentRole === 'LD' ||
    currentRole === 'UBKT' ||
    currentRole === 'BCH' ||
    currentRole === 'BTV' ||
    currentRole === 'TT';
  const canDeleteAny = currentRole === 'BTV' || currentRole === 'TT';

  const [selectedCategory, setSelectedCategory] = useState('Tất cả');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isPickMode, setIsPickMode] = useState(false);
  const [draftCoords, setDraftCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [centerTrigger, setCenterTrigger] = useState<{
    lat: number;
    lng: number;
    zoom: number;
    nonce: number;
  } | null>(null);

  // Form states for adding a new GPS pin
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState('Công trình TN');
  const [formAddress, setFormAddress] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formUnitCode, setFormUnitCode] = useState('');
  const [formLat, setFormLat] = useState('10.863800');
  const [formLng, setFormLng] = useState('106.642200');

  useEffect(() => {
    void hydrateFromNhost();
  }, [hydrateFromNhost]);

  const unitOptions = useMemo(() => {
    return [
      ...db.units.khu_pho_branches.map((kp) => ({ code: kp.code, name: kp.name })),
      ...db.units.school_youth_unions.map((s) => ({ code: s.code, name: s.name })),
      ...db.units.hcsn_llvt_dn_units.map((h) => ({ code: h.code, name: h.name })),
      ...db.units.lien_doi_units.map((l) => ({ code: l.code, name: l.name })),
    ];
  }, []);

  const allPoints = useMemo<UnifiedMapPoint[]>(() => {
    const basePoints: UnifiedMapPoint[] = db.map_locations.map((loc) => ({
      ...loc,
      isCustom: false,
    }));
    const customPoints: UnifiedMapPoint[] = customLocations.map((loc) => ({
      ...loc,
      isCustom: true,
    }));
    return [...customPoints, ...basePoints];
  }, [customLocations]);

  const categories = useMemo(() => {
    const set = new Set<string>(allPoints.map((p) => p.category));
    return ['Tất cả', ...Array.from(set)];
  }, [allPoints]);

  const filteredPoints = useMemo(() => {
    const q = normalizeVi(searchQuery);
    return allPoints.filter((pt) => {
      if (selectedCategory !== 'Tất cả' && pt.category !== selectedCategory) return false;
      if (q) {
        const hay = normalizeVi(
          `${pt.name} ${pt.category} ${pt.address} ${pt.description ?? ''} ${pt.unit_code ?? ''}`
        );
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allPoints, selectedCategory, searchQuery]);

  const selectedPoint = useMemo(
    () => allPoints.find((p) => p.id === selectedId) ?? null,
    [allPoints, selectedId]
  );

  const handlePickCoords = (lat: number, lng: number) => {
    setDraftCoords({ lat, lng });
    setFormLat(lat.toFixed(6));
    setFormLng(lng.toFixed(6));
    showToast(`Đã chấm tọa độ GPS: ${lat.toFixed(6)}, ${lng.toFixed(6)}`, 'info');
  };

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      showToast('Trình duyệt không hỗ trợ định vị GPS', 'warning');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        };
        setUserCoords(coords);
        setCenterTrigger({ ...coords, zoom: 16, nonce: Date.now() });
        if (isPickMode) {
          setDraftCoords(coords);
          setFormLat(coords.lat.toFixed(6));
          setFormLng(coords.lng.toFixed(6));
        }
        showToast(`Đã xác định vị trí của bạn (${coords.lat}, ${coords.lng})`, 'success');
      },
      () => {
        showToast(
          'Không thể truy cập vị trí. Vui lòng click trực tiếp trên bản đồ.',
          'warning'
        );
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleResetCenter = () => {
    setSelectedId(null);
    setCenterTrigger({ lat: 10.8638, lng: 106.6422, zoom: 15, nonce: Date.now() });
  };

  const handleSaveCustomPin = (e: React.FormEvent) => {
    e.preventDefault();
    const latNum = Number(formLat);
    const lngNum = Number(formLng);
    if (!formName.trim() || !formAddress.trim()) {
      showToast('Vui lòng nhập Tên công trình/địa điểm và Địa chỉ.', 'warning');
      return;
    }
    if (Number.isNaN(latNum) || Number.isNaN(lngNum)) {
      showToast('Tọa độ không hợp lệ. Vui lòng chấm trực tiếp trên bản đồ.', 'warning');
      return;
    }

    const newPin = {
      id: `loc_m3_${Date.now()}`,
      name: formName.trim(),
      category: formCategory,
      address: formAddress.trim(),
      description: formDescription.trim() || undefined,
      lat: latNum,
      lng: lngNum,
      unit_code: formUnitCode || undefined,
      created_by: user?.name || 'Cán bộ Đoàn',
      updated_at: new Date().toISOString(),
    };

    upsertLocation(newPin);
    setSelectedId(newPin.id);
    setIsPickMode(false);
    setDraftCoords(null);
    setFormName('');
    setFormAddress('');
    setFormDescription('');
    showToast(`Đã lưu "${newPin.name}" lên Nhost Postgres`, 'success');
  };

  return (
    <AppLayout pageTitle="Bản đồ số Địa bàn & Chấm tọa độ GPS">
      <div className="space-y-5">
        {/* Top Hero Banner */}
        <section className="rounded-2xl border border-[#0056A3]/15 bg-gradient-to-br from-[#004482] via-[#0056A3] to-[#0070D2] p-5 text-white shadow-sm sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-medium text-sky-100 hover:bg-white/25"
                >
                  <ArrowLeft className="h-3 w-3" />
                  Tổng quan
                </Link>
                <span className="rounded-full bg-emerald-400/20 border border-emerald-300/30 px-2.5 py-1 text-[11px] font-semibold text-emerald-100">
                  OpenStreetMap • Leaflet • Đồng bộ GPS Nhost
                </span>
              </div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-tight">
                Bản đồ số Địa bàn & Công trình Thanh niên phường Tân Thới Hiệp
              </h2>
              <p className="max-w-2xl text-xs sm:text-sm text-sky-100/90">
                Hiển thị trực quan {allPoints.length} điểm trụ sở, Liên đội, Điểm chuyển đổi số, Suất ăn 0 đồng, Di tích - Tôn giáo và Công trình Thanh niên toàn phường; hỗ trợ chỉ đường Google Maps & chấm tọa độ GPS mới.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleLocateMe}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3.5 text-xs font-semibold text-white hover:bg-white/20"
              >
                <LocateFixed className="h-4 w-4" />
                Vị trí của tôi
              </button>
              <button
                type="button"
                onClick={handleResetCenter}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3.5 text-xs font-semibold text-white hover:bg-white/20"
              >
                <Layers className="h-4 w-4" />
                Trung tâm phường
              </button>
              {canPinGps ? (
                <button
                  type="button"
                  onClick={() => {
                    setIsPickMode((prev) => !prev);
                    if (isPickMode) setDraftCoords(null);
                  }}
                  className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-4 text-xs font-bold shadow-md transition-colors ${
                    isPickMode
                      ? 'bg-amber-400 text-slate-900 hover:bg-amber-300'
                      : 'bg-white text-[#0056A3] hover:bg-sky-50'
                  }`}
                >
                  {isPickMode ? (
                    <>
                      <X className="h-4 w-4" />
                      Thoát chấm GPS
                    </>
                  ) : (
                    <>
                      <Crosshair className="h-4 w-4" />
                      Chấm công trình / Điểm GPS
                    </>
                  )}
                </button>
              ) : (
                <div className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs text-sky-100">
                  <Lock className="h-3.5 w-3.5 text-amber-300" />
                  Đăng nhập để chấm điểm GPS
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Main Workspace Grid: Map + Left Filter/List or GPS Form */}
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left Panel: GPS Form (when PickMode) OR Location Directory */}
          <div className="space-y-4 lg:col-span-5 xl:col-span-4">
            {isPickMode && canPinGps && (
              <form
                onSubmit={handleSaveCustomPin}
                className="rounded-2xl border-2 border-amber-300 bg-amber-50/70 p-4 shadow-sm space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-amber-900">
                    <Plus className="h-4 w-4" />
                    <h3 className="text-sm font-bold">
                      Thêm Công trình / Điểm GPS mới
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPickMode(false);
                      setDraftCoords(null);
                    }}
                    className="rounded-lg p-1 text-amber-700 hover:bg-amber-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <p className="text-[11px] text-amber-800 leading-relaxed">
                  Click lên bản đồ bên cạnh để tự điền tọa độ <strong>Lat / Lng</strong>, hoặc điều chỉnh trực tiếp bên dưới rồi bấm Lưu lên Nhost Postgres.
                </p>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-gray-700">
                    Tên công trình / Địa điểm *
                  </label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="VD: Tuyến hẻm Cờ Tổ quốc KP 18"
                    className="min-h-[38px] w-full rounded-xl border border-amber-200 bg-white px-3 text-xs text-gray-800 focus:border-[#0056A3] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-gray-700">
                      Phân loại
                    </label>
                    <select
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value)}
                      className="min-h-[38px] w-full rounded-xl border border-amber-200 bg-white px-2.5 text-xs text-gray-800 focus:border-[#0056A3] focus:outline-none"
                    >
                      {GPS_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-gray-700">
                      Đơn vị phụ trách
                    </label>
                    <select
                      value={formUnitCode}
                      onChange={(e) => setFormUnitCode(e.target.value)}
                      className="min-h-[38px] w-full rounded-xl border border-amber-200 bg-white px-2.5 text-xs text-gray-800 focus:border-[#0056A3] focus:outline-none"
                    >
                      <option value="">Cấp Phường / Chung</option>
                      {unitOptions.map((u) => (
                        <option key={u.code} value={u.code}>
                          {u.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-gray-700">
                    Địa chỉ cụ thể *
                  </label>
                  <input
                    type="text"
                    required
                    value={formAddress}
                    onChange={(e) => setFormAddress(e.target.value)}
                    placeholder="Số nhà / Tên đường / Khu phố..."
                    className="min-h-[38px] w-full rounded-xl border border-amber-200 bg-white px-3 text-xs text-gray-800 focus:border-[#0056A3] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-gray-700">
                      Vĩ độ (Lat)
                    </label>
                    <input
                      type="text"
                      value={formLat}
                      onChange={(e) => setFormLat(e.target.value)}
                      className="min-h-[36px] w-full rounded-xl border border-amber-200 bg-white px-3 font-mono text-[11px] text-gray-800"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-gray-700">
                      Kinh độ (Lng)
                    </label>
                    <input
                      type="text"
                      value={formLng}
                      onChange={(e) => setFormLng(e.target.value)}
                      className="min-h-[36px] w-full rounded-xl border border-amber-200 bg-white px-3 font-mono text-[11px] text-gray-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-gray-700">
                    Mô tả ngắn / Quy mô
                  </label>
                  <textarea
                    rows={2}
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder="VD: Gắn 150 lá cờ, 10 bóng đèn năng lượng mặt trời..."
                    className="w-full rounded-xl border border-amber-200 bg-white p-2.5 text-xs text-gray-800 focus:border-[#0056A3] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#0056A3] px-4 text-xs font-bold text-white shadow-xs hover:bg-[#004482]"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Lưu Điểm GPS lên Nhost Postgres
                </button>
              </form>
            )}

            {/* Search & Location Directory Card */}
            <div className="rounded-2xl border border-gray-200/80 bg-white p-4 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-[#0056A3]" />
                  <h3 className="text-sm font-bold text-gray-900">
                    Danh sách Địa điểm ({filteredPoints.length})
                  </h3>
                </div>
                <span className="text-[11px] text-gray-500">
                  {customLocations.length} điểm GPS mới
                </span>
              </div>

              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm công trình, trường học, KP..."
                  className="min-h-[40px] w-full rounded-xl border border-gray-200 bg-gray-50 pl-9 pr-3 text-xs text-gray-800 placeholder:text-gray-400 focus:border-[#0056A3] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto no-scrollbar">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      selectedCategory === cat
                        ? 'bg-[#0056A3] text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
                {filteredPoints.map((pt) => {
                  const hex = CATEGORY_HEX[pt.category] || '#0056A3';
                  const active = pt.id === selectedId;
                  return (
                    <div
                      key={pt.id}
                      onClick={() => setSelectedId(pt.id)}
                      className={`cursor-pointer rounded-xl border p-3 transition-all ${
                        active
                          ? 'border-[#0056A3] bg-sky-50/80 shadow-xs'
                          : 'border-gray-100 bg-gray-50/70 hover:border-[#0056A3]/30 hover:bg-sky-50/30'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2 min-w-0">
                          <span
                            className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: hex }}
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-gray-900 leading-snug">
                              {pt.name}
                            </p>
                            <p className="mt-0.5 text-[11px] text-gray-600 line-clamp-2">
                              {pt.address}
                            </p>
                          </div>
                        </div>
                        {pt.isCustom && (
                          <span className="shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold text-amber-800">
                            GPS
                          </span>
                        )}
                      </div>

                      <div className="mt-2 flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] text-gray-400">
                          {pt.lat.toFixed(4)}, {pt.lng.toFixed(4)}
                        </span>
                        <div
                          className="flex items-center gap-1.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <a
                            href={`https://www.google.com/maps?q=${pt.lat},${pt.lng}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2 py-1 text-[10px] font-semibold text-[#0056A3] hover:bg-sky-50"
                          >
                            <Navigation className="h-2.5 w-2.5" />
                            Chỉ đường
                            <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                          {pt.isCustom &&
                            (canDeleteAny || pt.created_by === user?.name) && (
                              <button
                                type="button"
                                onClick={() => {
                                  deleteLocation(pt.id);
                                  if (selectedId === pt.id) setSelectedId(null);
                                  showToast('Đã xóa điểm GPS khỏi Nhost Postgres', 'info');
                                }}
                                className="rounded-lg border border-rose-200 bg-rose-50 p-1 text-rose-600 hover:bg-rose-100"
                                title="Xóa điểm GPS này"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Panel: Interactive Leaflet Map */}
          <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-3">
            <div className="h-[520px] lg:h-[650px] w-full rounded-2xl bg-white p-1.5 shadow-xs border border-gray-200/80">
              <InteractiveLeafletMap
                points={filteredPoints}
                selectedId={selectedId}
                onSelectPoint={(pt) => setSelectedId(pt.id)}
                isPickMode={isPickMode}
                draftCoords={draftCoords}
                onPickCoords={handlePickCoords}
                userCoords={userCoords}
                centerTrigger={centerTrigger}
              />
            </div>

            {selectedPoint && (
              <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="rounded px-2 py-0.5 text-[10px] font-bold text-white"
                      style={{
                        backgroundColor:
                          CATEGORY_HEX[selectedPoint.category] || '#0056A3',
                      }}
                    >
                      {selectedPoint.category}
                    </span>
                    <span className="font-mono text-[11px] text-gray-500">
                      {selectedPoint.lat.toFixed(6)}, {selectedPoint.lng.toFixed(6)}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-gray-900">
                    {selectedPoint.name}
                  </p>
                  <p className="text-xs text-gray-600">{selectedPoint.address}</p>
                  {selectedPoint.description && (
                    <p className="text-xs text-gray-700 pt-0.5">
                      {selectedPoint.description}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {selectedPoint.unit_code && (
                    <Link
                      href={`/unit-card?code=${encodeURIComponent(selectedPoint.unit_code)}`}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#0056A3]/30 bg-white px-3 text-xs font-semibold text-[#0056A3] hover:bg-sky-50"
                    >
                      Xem Thẻ QR Chi đoàn
                    </Link>
                  )}
                  <a
                    href={`https://www.google.com/maps?q=${selectedPoint.lat},${selectedPoint.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#0056A3] px-3.5 text-xs font-semibold text-white hover:bg-[#004482]"
                  >
                    <Navigation className="h-3.5 w-3.5" />
                    Chỉ đường Google Maps
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </AppLayout>
  );
}
