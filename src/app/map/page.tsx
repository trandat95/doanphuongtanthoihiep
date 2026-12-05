'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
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
  ImagePlus,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  List,
  Map as MapIcon,
  Pencil,
  Link2,
  Route,
} from 'lucide-react';
import AppLayout from '@/components/layout/AppLayout';
import {
  BASE_LOCATION_IMAGES,
  CATEGORY_HEX,
  formatDistance,
  haversineMeters,
  type UnifiedMapPoint,
} from '@/lib/mapConstants';
import { db } from '@/lib/database';
import { normalizeVi } from '@/lib/textUtils';
import { useAuthStore } from '@/store/authStore';
import { useM3Store } from '@/store/m3Store';
import { useUnitsStore } from '@/store/unitsStore';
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

async function compressImageToWebp(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Không thể đọc file ảnh'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Ảnh không hợp lệ'));
    el.src = dataUrl;
  });

  const maxW = 720;
  const scale = img.width > maxW ? maxW / img.width : 1;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas không khả dụng');
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/webp', 0.78);
}

function MapPageInner() {
  const searchParams = useSearchParams();
  const locParam = searchParams.get('loc');
  const unitParam = searchParams.get('unit');

  const { user } = useAuthStore();
  const { customLocations, hydrateFromNhost, upsertLocation, deleteLocation } = useM3Store();
  const { unitOverrides } = useUnitsStore();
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
  const [mobilePane, setMobilePane] = useState<'map' | 'list'>('map');
  const [isPickMode, setIsPickMode] = useState(false);
  const [draftCoords, setDraftCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [sortByNearest, setSortByNearest] = useState(false);
  const [centerTrigger, setCenterTrigger] = useState<{
    lat: number;
    lng: number;
    zoom: number;
    nonce: number;
  } | null>(null);

  const [layers, setLayers] = useState<{
    core: boolean;
    gps: boolean;
    kp: boolean;
  }>({
    core: true,
    gps: true,
    kp: false,
  });

  // Form states for adding a new GPS pin
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState('Công trình TN');
  const [formAddress, setFormAddress] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formUnitCode, setFormUnitCode] = useState('');
  const [formLat, setFormLat] = useState('10.863800');
  const [formLng, setFormLng] = useState('106.642200');
  const [formImageDataUrl, setFormImageDataUrl] = useState<string | undefined>(undefined);
  const [editingPinId, setEditingPinId] = useState<string | null>(null);
  const [routeIds, setRouteIds] = useState<string[]>([]);

  useEffect(() => {
    void hydrateFromNhost();
  }, [hydrateFromNhost]);

  // Deep-link ?loc=... or ?unit=...
  useEffect(() => {
    if (unitParam) {
      const upper = unitParam.toUpperCase();
      const customMatch = customLocations.find(
        (l) => l.unit_code?.toUpperCase() === upper
      );
      if (customMatch) {
        setSelectedId(customMatch.id);
        return;
      }
      if (upper.includes('TTH.CD.KP')) {
        setLayers((prev) => ({ ...prev, kp: true }));
        setSelectedId(`kp_layer_${upper}`);
      }
      return;
    }
    if (locParam) {
      setSelectedId(locParam);
    }
  }, [locParam, unitParam, customLocations]);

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
      imageUrl: BASE_LOCATION_IMAGES[loc.id],
      isCustom: false,
      layerGroup: 'core',
    }));

    const customPoints: UnifiedMapPoint[] = customLocations.map((loc) => ({
      ...loc,
      imageUrl: loc.image_data_url || '/images/act-cayxoai.webp',
      isCustom: true,
      layerGroup: 'gps',
    }));

    const kpPoints: UnifiedMapPoint[] = db.units.khu_pho_branches.map((kp, idx) => {
      const angle = (idx / db.units.khu_pho_branches.length) * Math.PI * 2;
      const radiusLat = 0.0042 + (idx % 3) * 0.0018;
      const radiusLng = 0.0052 + (idx % 4) * 0.0016;
      const ov = unitOverrides[kp.code];
      return {
        id: `kp_layer_${kp.code}`,
        name: kp.name,
        category: 'Chi đoàn Khu phố',
        address: ov?.congressLocation || kp.congress_2026_2027.location,
        description: `Sinh hoạt: ${ov?.congressTime || kp.congress_2026_2027.time} • Quân số ${ov?.memberCount ?? kp.member_count} ĐV`,
        lat: Number((10.8642 + Math.sin(angle) * radiusLat).toFixed(6)),
        lng: Number((106.6424 + Math.cos(angle) * radiusLng).toFixed(6)),
        unit_code: kp.code,
        imageUrl:
          ov?.avatarDataUrl ||
          `/images/avatars/kp-${String(kp.kp_number).padStart(2, '0')}.webp`,
        isCustom: false,
        layerGroup: 'kp',
        secretaryName: ov?.secretaryName || kp.secretary.name,
        secretaryPhone: ov?.secretaryPhone ?? kp.secretary.phone,
      };
    });

    const combined = [
      ...(layers.gps ? customPoints : []),
      ...(layers.core ? basePoints : []),
      ...(layers.kp ? kpPoints : []),
    ];

    if (!userCoords) return combined;

    return combined.map((pt) => ({
      ...pt,
      distanceMeters: haversineMeters(userCoords.lat, userCoords.lng, pt.lat, pt.lng),
    }));
  }, [customLocations, layers, unitOverrides, userCoords]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { 'Tất cả': allPoints.length };
    for (const pt of allPoints) {
      counts[pt.category] = (counts[pt.category] || 0) + 1;
    }
    return counts;
  }, [allPoints]);

  const categories = useMemo(() => Object.keys(categoryCounts), [categoryCounts]);

  const filteredPoints = useMemo(() => {
    const q = normalizeVi(searchQuery);
    const list = allPoints.filter((pt) => {
      if (selectedCategory !== 'Tất cả' && pt.category !== selectedCategory) return false;
      if (q) {
        const hay = normalizeVi(
          `${pt.name} ${pt.category} ${pt.address} ${pt.description ?? ''} ${pt.unit_code ?? ''} ${pt.secretaryName ?? ''}`
        );
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortByNearest && userCoords) {
      return [...list].sort(
        (a, b) => (a.distanceMeters ?? Infinity) - (b.distanceMeters ?? Infinity)
      );
    }
    return list;
  }, [allPoints, selectedCategory, searchQuery, sortByNearest, userCoords]);

  const selectedIndex = useMemo(
    () => (selectedId ? filteredPoints.findIndex((p) => p.id === selectedId) : -1),
    [filteredPoints, selectedId]
  );

  const selectedPoint = useMemo(
    () =>
      (selectedIndex >= 0 ? filteredPoints[selectedIndex] : null) ??
      allPoints.find((p) => p.id === selectedId) ??
      null,
    [filteredPoints, selectedIndex, allPoints, selectedId]
  );

  const stepPoint = (dir: -1 | 1) => {
    if (filteredPoints.length === 0) return;
    if (selectedIndex < 0) {
      setSelectedId(filteredPoints[0].id);
      return;
    }
    const nextIdx =
      (selectedIndex + dir + filteredPoints.length) % filteredPoints.length;
    setSelectedId(filteredPoints[nextIdx].id);
  };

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
        setSortByNearest(true);
        setCenterTrigger({ ...coords, zoom: 16, nonce: Date.now() });
        if (isPickMode) {
          setDraftCoords(coords);
          setFormLat(coords.lat.toFixed(6));
          setFormLng(coords.lng.toFixed(6));
        }
        showToast(
          `Đã định vị & sắp xếp điểm gần bạn nhất (${coords.lat}, ${coords.lng})`,
          'success'
        );
      },
      () => {
        const fallbackCoords = { lat: 10.8617, lng: 106.6435 };
        setUserCoords(fallbackCoords);
        setSortByNearest(true);
        setCenterTrigger({ ...fallbackCoords, zoom: 15.5, nonce: Date.now() });
        showToast(
          'Không lấy được GPS thiết bị — đã dùng tâm Trụ sở phường để tính khoảng cách.',
          'info'
        );
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleResetCenter = () => {
    setSelectedId(null);
    setCenterTrigger({ lat: 10.8638, lng: 106.6422, zoom: 15, nonce: Date.now() });
  };

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const webp = await compressImageToWebp(file);
      setFormImageDataUrl(webp);
      showToast('Đã nén ảnh công trình sang .webp sẵn sàng lưu Nhost', 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Không thể xử lý file ảnh',
        'warning'
      );
    }
  };

  const startEditCustomPin = (pt: UnifiedMapPoint) => {
    setEditingPinId(pt.id);
    setFormName(pt.name);
    setFormCategory(pt.category);
    setFormAddress(pt.address);
    setFormDescription(pt.description || '');
    setFormUnitCode(pt.unit_code || '');
    setFormLat(pt.lat.toFixed(6));
    setFormLng(pt.lng.toFixed(6));
    setFormImageDataUrl(pt.imageUrl?.startsWith('data:') ? pt.imageUrl : undefined);
    setDraftCoords({ lat: pt.lat, lng: pt.lng });
    setIsPickMode(true);
    setMobilePane('list');
  };

  const resetGpsForm = () => {
    setEditingPinId(null);
    setIsPickMode(false);
    setDraftCoords(null);
    setFormName('');
    setFormAddress('');
    setFormDescription('');
    setFormUnitCode('');
    setFormImageDataUrl(undefined);
  };

  const toggleRouteStop = (ptId: string) => {
    setRouteIds((prev) => {
      if (prev.includes(ptId)) return prev.filter((id) => id !== ptId);
      if (prev.length >= 5) {
        showToast('Lộ trình hỗ trợ tối đa 5 điểm khảo sát.', 'warning');
        return prev;
      }
      return [...prev, ptId];
    });
  };

  const routePoints = useMemo(
    () =>
      routeIds
        .map((id) => allPoints.find((p) => p.id === id))
        .filter((p): p is UnifiedMapPoint => Boolean(p)),
    [routeIds, allPoints]
  );

  const multiStopGoogleUrl = useMemo(() => {
    if (routePoints.length < 2) return '';
    return `https://www.google.com/maps/dir/${routePoints
      .map((p) => `${p.lat},${p.lng}`)
      .join('/')}`;
  }, [routePoints]);

  const handleCopyLocationLink = async (pt: UnifiedMapPoint) => {
    const url = `${window.location.origin}/map?loc=${encodeURIComponent(pt.id)}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast(`Đã sao chép link mở thẳng "${pt.name}"`, 'success');
    } catch {
      showToast('Không thể sao chép link tọa độ', 'warning');
    }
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
      id: editingPinId || `loc_m3_${Date.now()}`,
      name: formName.trim(),
      category: formCategory,
      address: formAddress.trim(),
      description: formDescription.trim() || undefined,
      lat: latNum,
      lng: lngNum,
      unit_code: formUnitCode || undefined,
      image_data_url: formImageDataUrl,
      created_by: user?.name || 'Cán bộ Đoàn',
      updated_at: new Date().toISOString(),
    };

    upsertLocation(newPin);
    setLayers((prev) => ({ ...prev, gps: true }));
    setSelectedId(newPin.id);
    setMobilePane('map');
    resetGpsForm();
    showToast(
      editingPinId
        ? `Đã cập nhật "${newPin.name}" trên Nhost Postgres`
        : `Đã lưu "${newPin.name}" lên Nhost Postgres`,
      'success'
    );
  };

  return (
    <AppLayout pageTitle="Bản đồ số Địa bàn & Chấm tọa độ GPS">
      <div className="space-y-4 sm:space-y-5">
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
                  Vệ tinh Esri • Lớp 26 KP • Ảnh WebP Nhost
                </span>
              </div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-tight">
                Bản đồ số Địa bàn & Công trình Thanh niên phường Tân Thới Hiệp
              </h2>
              <p className="max-w-2xl text-xs sm:text-sm text-sky-100/90">
                Hiển thị {allPoints.length} điểm trên bản đồ Đường phố / Ảnh Vệ tinh; hỗ trợ tìm điểm gần bạn nhất, bật lớp 26 Chi đoàn Khu phố, khoanh bán kính 500m & chấm tọa độ GPS kèm ảnh `.webp`.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleLocateMe}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3.5 text-xs font-semibold text-white hover:bg-white/20"
              >
                <LocateFixed className="h-4 w-4" />
                Vị trí & Gần tôi nhất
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
                    if (isPickMode) {
                      resetGpsForm();
                    } else {
                      setEditingPinId(null);
                      setIsPickMode(true);
                      setMobilePane('map');
                    }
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

          {/* Layer Toggles Bar */}
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/15 pt-3 text-xs">
            <span className="text-[11px] font-semibold text-sky-100">Lớp bản đồ:</span>
            <button
              type="button"
              onClick={() => setLayers((l) => ({ ...l, core: !l.core }))}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                layers.core
                  ? 'bg-white text-[#0056A3]'
                  : 'bg-white/10 text-sky-100 hover:bg-white/20'
              }`}
            >
              {layers.core ? '✓ ' : ''}Điểm trọng điểm ({db.map_locations.length})
            </button>
            <button
              type="button"
              onClick={() => setLayers((l) => ({ ...l, gps: !l.gps }))}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                layers.gps
                  ? 'bg-amber-300 text-slate-900'
                  : 'bg-white/10 text-sky-100 hover:bg-white/20'
              }`}
            >
              {layers.gps ? '✓ ' : ''}Công trình GPS Nhost ({customLocations.length})
            </button>
            <button
              type="button"
              onClick={() => setLayers((l) => ({ ...l, kp: !l.kp }))}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                layers.kp
                  ? 'bg-sky-300 text-slate-900'
                  : 'bg-white/10 text-sky-100 hover:bg-white/20'
              }`}
            >
              {layers.kp ? '✓ ' : ''}26 Chi đoàn Khu phố
            </button>
          </div>
        </section>

        {/* Mobile Sticky View Toggle: Bản đồ / Danh sách */}
        <div className="flex rounded-xl border border-gray-200 bg-white p-1 shadow-xs lg:hidden">
          <button
            type="button"
            onClick={() => setMobilePane('map')}
            className={`flex flex-1 min-h-[40px] items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition-colors ${
              mobilePane === 'map'
                ? 'bg-[#0056A3] text-white'
                : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            <MapIcon className="h-4 w-4" />
            Xem Bản đồ
          </button>
          <button
            type="button"
            onClick={() => setMobilePane('list')}
            className={`flex flex-1 min-h-[40px] items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition-colors ${
              mobilePane === 'list'
                ? 'bg-[#0056A3] text-white'
                : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            <List className="h-4 w-4" />
            Danh sách ({filteredPoints.length})
          </button>
        </div>

        {/* Main Workspace Grid */}
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left Panel (Desktop always visible; Mobile visible on 'list' OR when PickMode form is open) */}
          <div
            className={`space-y-4 lg:col-span-5 xl:col-span-4 ${
              mobilePane === 'list' || isPickMode ? 'block' : 'hidden lg:block'
            }`}
          >
            {isPickMode && canPinGps && (
              <form
                onSubmit={handleSaveCustomPin}
                className="rounded-2xl border-2 border-amber-300 bg-amber-50/70 p-4 shadow-sm space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-amber-900">
                    <Plus className="h-4 w-4" />
                    <h3 className="text-sm font-bold">
                      {editingPinId
                        ? 'Cập nhật Công trình / Điểm GPS'
                        : 'Thêm Công trình / Điểm GPS mới'}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={resetGpsForm}
                    className="rounded-lg p-1 text-amber-700 hover:bg-amber-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <p className="text-[11px] text-amber-800 leading-relaxed">
                  Click lên bản đồ (hoặc chuyển nền <strong>Vệ tinh</strong> để soi rõ từng con hẻm) nhằm lấy tọa độ <strong>Lat / Lng</strong> và đính kèm ảnh hiện trường.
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
                    Ảnh hiện trường (tự nén .webp)
                  </label>
                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-amber-300 bg-white px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-50">
                    <ImagePlus className="h-4 w-4" />
                    <span>
                      {formImageDataUrl
                        ? 'Đổi ảnh công trình'
                        : 'Chọn ảnh công trình / hẻm'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageSelect}
                      className="hidden"
                    />
                  </label>
                  {formImageDataUrl && (
                    <img
                      src={formImageDataUrl}
                      alt="Xem trước công trình"
                      className="mt-2 h-24 w-full rounded-xl object-cover border border-amber-200"
                    />
                  )}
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
                  {editingPinId
                    ? 'Cập nhật Điểm GPS lên Nhost'
                    : 'Lưu Điểm GPS lên Nhost Postgres'}
                </button>
              </form>
            )}

            {/* Search & Location Directory Card */}
            <div
              className={`rounded-2xl border border-gray-200/80 bg-white p-4 shadow-xs space-y-3 ${
                mobilePane === 'list' ? 'block' : 'hidden lg:block'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-[#0056A3]" />
                  <h3 className="text-sm font-bold text-gray-900">
                    Danh sách Địa điểm ({filteredPoints.length})
                  </h3>
                </div>
                {userCoords && (
                  <button
                    type="button"
                    onClick={() => setSortByNearest((p) => !p)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-semibold transition-colors ${
                      sortByNearest
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    <ArrowUpDown className="h-3 w-3" />
                    Gần nhất
                  </button>
                )}
              </div>

              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm công trình, trường học, KP, Bí thư..."
                  className="min-h-[40px] w-full rounded-xl border border-gray-200 bg-gray-50 pl-9 pr-3 text-xs text-gray-800 placeholder:text-gray-400 focus:border-[#0056A3] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto no-scrollbar">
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
                    {cat} ({categoryCounts[cat] ?? 0})
                  </button>
                ))}
              </div>

              <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
                {filteredPoints.map((pt, idx) => {
                  const hex = CATEGORY_HEX[pt.category] || '#0056A3';
                  const active = pt.id === selectedId;
                  return (
                    <div
                      key={pt.id}
                      onClick={() => {
                        setSelectedId(pt.id);
                        setMobilePane('map');
                      }}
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
                              {sortByNearest && userCoords && idx < 3 && (
                                <span className="mr-1.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-emerald-600 text-[9px] font-bold text-white">
                                  {idx + 1}
                                </span>
                              )}
                              {pt.name}
                            </p>
                            <p className="mt-0.5 text-[11px] text-gray-600 line-clamp-2">
                              {pt.address}
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          {pt.isCustom && (
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold text-amber-800">
                              GPS
                            </span>
                          )}
                          {pt.distanceMeters !== undefined && (
                            <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700">
                              {formatDistance(pt.distanceMeters)}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="mt-2 flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] text-gray-400">
                          {pt.lat.toFixed(4)}, {pt.lng.toFixed(4)}
                        </span>
                        <div
                          className="flex items-center gap-1.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => toggleRouteStop(pt.id)}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-semibold transition-colors ${
                              routeIds.includes(pt.id)
                                ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                                : 'border-gray-200 bg-white text-gray-600 hover:border-sky-300'
                            }`}
                            title="Thêm vào tuyến khảo sát đa điểm"
                          >
                            <Route className="h-2.5 w-2.5" />
                            {routeIds.includes(pt.id) ? '✓ Tuyến' : '+ Tuyến'}
                          </button>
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
                              <>
                                <button
                                  type="button"
                                  onClick={() => startEditCustomPin(pt)}
                                  className="rounded-lg border border-sky-200 bg-sky-50 p-1 text-[#0056A3] hover:bg-sky-100"
                                  title="Chỉnh sửa điểm GPS"
                                >
                                  <Pencil className="h-3 w-3" />
                                </button>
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
                              </>
                            )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Panel: Interactive Leaflet Map & Tour Bar */}
          <div
            className={`lg:col-span-7 xl:col-span-8 flex flex-col gap-3 ${
              mobilePane === 'map' ? 'block' : 'hidden lg:flex'
            }`}
          >
            <div className="h-[500px] lg:h-[640px] w-full rounded-2xl bg-white p-1.5 shadow-xs border border-gray-200/80">
              <InteractiveLeafletMap
                points={filteredPoints}
                selectedId={selectedId}
                onSelectPoint={(pt) => setSelectedId(pt.id)}
                isPickMode={isPickMode}
                draftCoords={draftCoords}
                onPickCoords={handlePickCoords}
                userCoords={userCoords}
                centerTrigger={centerTrigger}
                activeCategory={selectedCategory}
                onSelectCategory={setSelectedCategory}
              />
            </div>

            {/* Briefing Tour & Selected Location Detail Card */}
            <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-3.5 sm:p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-200/70 pb-2.5">
                <span className="text-[11px] font-bold text-[#0056A3]">
                  {selectedPoint && selectedIndex >= 0
                    ? `Đang chọn điểm ${selectedIndex + 1} / ${filteredPoints.length}`
                    : `Chế độ lướt điểm giao ban (${filteredPoints.length} điểm)`}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => stepPoint(-1)}
                    className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0056A3] hover:bg-sky-100"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Điểm trước
                  </button>
                  <button
                    type="button"
                    onClick={() => stepPoint(1)}
                    className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0056A3] hover:bg-sky-100"
                  >
                    Điểm tiếp
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {selectedPoint ? (
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex items-start gap-3">
                    {selectedPoint.imageUrl && (
                      <img
                        src={selectedPoint.imageUrl}
                        alt={selectedPoint.name}
                        className="h-16 w-24 shrink-0 rounded-xl object-cover border border-sky-200"
                      />
                    )}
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
                        {selectedPoint.distanceMeters !== undefined && (
                          <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                            Cách bạn {formatDistance(selectedPoint.distanceMeters)}
                          </span>
                        )}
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
                    <button
                      type="button"
                      onClick={() => toggleRouteStop(selectedPoint.id)}
                      className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold ${
                        routeIds.includes(selectedPoint.id)
                          ? 'border-emerald-300 bg-emerald-100 text-emerald-800'
                          : 'border-sky-200 bg-white text-[#0056A3] hover:bg-sky-50'
                      }`}
                    >
                      <Route className="h-3.5 w-3.5" />
                      {routeIds.includes(selectedPoint.id) ? 'Đã vào tuyến' : '+ Tuyến khảo sát'}
                    </button>
                    {selectedPoint.isCustom &&
                      (canDeleteAny || selectedPoint.created_by === user?.name) && (
                        <button
                          type="button"
                          onClick={() => startEditCustomPin(selectedPoint)}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Sửa GPS
                        </button>
                      )}
                    <button
                      type="button"
                      onClick={() => handleCopyLocationLink(selectedPoint)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold text-gray-700 hover:bg-gray-100"
                    >
                      <Link2 className="h-3.5 w-3.5" />
                      Copy link
                    </button>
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
              ) : (
                <p className="text-xs text-gray-600">
                  Nhấn vào một điểm trên bản đồ hoặc bấm <strong>Điểm tiếp →</strong> để trình chiếu từng địa bàn & công trình thanh niên.
                </p>
              )}

              {routePoints.length > 0 && (
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/90 px-3 py-2 text-xs">
                  <div className="space-y-0.5">
                    <p className="font-bold text-emerald-900">
                      Tuyến khảo sát đa điểm ({routePoints.length}/5 điểm):
                    </p>
                    <p className="text-[11px] text-emerald-800">
                      {routePoints.map((p, i) => `${i + 1}. ${p.name}`).join(' → ')}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {multiStopGoogleUrl && (
                      <a
                        href={multiStopGoogleUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700"
                      >
                        <Route className="h-3.5 w-3.5" />
                        Mở lộ trình Google Maps
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => setRouteIds([])}
                      className="rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100"
                    >
                      Xóa tuyến
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </AppLayout>
  );
}

export default function MapPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-xs text-gray-500">
          Đang tải Bản đồ số Tân Thới Hiệp...
        </div>
      }
    >
      <MapPageInner />
    </Suspense>
  );
}
