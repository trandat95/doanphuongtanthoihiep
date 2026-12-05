'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  CircleMarker,
  Circle,
  Polygon,
  Tooltip,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import { Maximize2, Minimize2 } from 'lucide-react';
import {
  CATEGORY_HEX,
  TILE_LAYERS,
  WARD_BOUNDARY_POLYGON,
  WARD_CENTER,
  formatDistance,
  type MapTileStyle,
  type UnifiedMapPoint,
} from '@/lib/mapConstants';

export type { UnifiedMapPoint };

interface InteractiveLeafletMapProps {
  points: UnifiedMapPoint[];
  selectedId: string | null;
  onSelectPoint: (point: UnifiedMapPoint) => void;
  isPickMode: boolean;
  draftCoords: { lat: number; lng: number } | null;
  onPickCoords: (lat: number, lng: number) => void;
  userCoords: { lat: number; lng: number } | null;
  centerTrigger: { lat: number; lng: number; zoom: number; nonce: number } | null;
  activeCategory?: string;
  onSelectCategory?: (category: string) => void;
}

function createPinIcon(color: string, isSelected: boolean, isCustom?: boolean): L.DivIcon {
  const size = isSelected ? 26 : 20;
  const ring = isSelected
    ? `box-shadow: 0 0 0 5px ${color}40, 0 4px 10px rgba(15,23,42,0.35);`
    : `box-shadow: 0 2px 6px rgba(15,23,42,0.35);`;
  const innerBadge = isCustom
    ? `<span style="width:7px;height:7px;border-radius:9999px;background:#FEF08A;display:block;"></span>`
    : `<span style="width:6px;height:6px;border-radius:9999px;background:#FFFFFF;display:block;"></span>`;

  return L.divIcon({
    className: 'tth-leaflet-pin',
    html: `<div style="
      width:${size}px;
      height:${size}px;
      border-radius:9999px;
      background:${color};
      border:2.5px solid #FFFFFF;
      display:flex;
      align-items:center;
      justify-content:center;
      ${ring}
      transition: all 0.2s ease;
    ">${innerBadge}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

function createDraftPinIcon(): L.DivIcon {
  return L.divIcon({
    className: 'tth-leaflet-draft-pin',
    html: `<div style="
      width:28px;
      height:28px;
      border-radius:9999px;
      background:#F59E0B;
      border:3px solid #FFFFFF;
      box-shadow: 0 0 0 6px rgba(245,158,11,0.35), 0 4px 12px rgba(0,0,0,0.35);
      display:flex;
      align-items:center;
      justify-content:center;
    "><span style="width:8px;height:8px;border-radius:9999px;background:#FFFFFF;display:block;"></span></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });
}

function MapBehaviorController({
  points,
  selectedId,
  isPickMode,
  onPickCoords,
  centerTrigger,
}: {
  points: UnifiedMapPoint[];
  selectedId: string | null;
  isPickMode: boolean;
  onPickCoords: (lat: number, lng: number) => void;
  centerTrigger: { lat: number; lng: number; zoom: number; nonce: number } | null;
}) {
  const map = useMap();

  useMapEvents({
    click(e) {
      if (isPickMode) {
        onPickCoords(
          Number(e.latlng.lat.toFixed(6)),
          Number(e.latlng.lng.toFixed(6))
        );
      }
    },
  });

  useEffect(() => {
    const container = map.getContainer();
    container.style.cursor = isPickMode ? 'crosshair' : '';
    return () => {
      container.style.cursor = '';
    };
  }, [map, isPickMode]);

  useEffect(() => {
    if (!selectedId) return;
    const found = points.find((p) => p.id === selectedId);
    if (found) {
      map.flyTo([found.lat, found.lng], 16.5, { duration: 0.65 });
    }
  }, [map, selectedId, points]);

  useEffect(() => {
    if (!centerTrigger) return;
    map.flyTo([centerTrigger.lat, centerTrigger.lng], centerTrigger.zoom, {
      duration: 0.65,
    });
  }, [map, centerTrigger]);

  return null;
}

export default function InteractiveLeafletMap({
  points,
  selectedId,
  onSelectPoint,
  isPickMode,
  draftCoords,
  onPickCoords,
  userCoords,
  centerTrigger,
  activeCategory = 'Tất cả',
  onSelectCategory,
}: InteractiveLeafletMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [tileStyle, setTileStyle] = useState<MapTileStyle>('osm');
  const [showBoundary, setShowBoundary] = useState(true);
  const [showRadius, setShowRadius] = useState(true);
  const [showLegend, setShowLegend] = useState(false);
  const [isFs, setIsFs] = useState(false);

  const draftIcon = useMemo(() => createDraftPinIcon(), []);
  const selectedPoint = useMemo(
    () => points.find((p) => p.id === selectedId) ?? null,
    [points, selectedId]
  );

  useEffect(() => {
    const onFs = () => setIsFs(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      void containerRef.current?.requestFullscreen();
    } else {
      void document.exitFullscreen();
    }
  };

  const activeTile = TILE_LAYERS[tileStyle];

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden rounded-2xl border border-gray-200 bg-slate-100"
    >
      <MapContainer
        center={WARD_CENTER}
        zoom={14}
        scrollWheelZoom
        className="h-full w-full z-10"
        style={{ minHeight: '460px' }}
      >
        <TileLayer
          key={tileStyle}
          attribution={activeTile.attribution}
          url={activeTile.url}
        />

        <MapBehaviorController
          points={points}
          selectedId={selectedId}
          isPickMode={isPickMode}
          onPickCoords={onPickCoords}
          centerTrigger={centerTrigger}
        />

        {showBoundary && (
          <Polygon
            positions={WARD_BOUNDARY_POLYGON}
            pathOptions={{
              color: '#0056A3',
              weight: 2.5,
              dashArray: '6 5',
              fillColor: '#0EA5E9',
              fillOpacity: 0.06,
            }}
          >
            <Tooltip sticky>
              <span className="font-sans text-[11px] font-bold text-[#0056A3]">
                Ranh giới hành chính Phường Tân Thới Hiệp (sau sáp nhập Hiệp Thành + Tân Thới Hiệp)
              </span>
            </Tooltip>
          </Polygon>
        )}

        {showRadius && selectedPoint && (
          <Circle
            center={[selectedPoint.lat, selectedPoint.lng]}
            radius={500}
            pathOptions={{
              color: '#059669',
              weight: 1.5,
              dashArray: '4 4',
              fillColor: '#10B981',
              fillOpacity: 0.09,
            }}
          />
        )}

        {points.map((point) => {
          const hex = CATEGORY_HEX[point.category] || '#0056A3';
          const isSelected = point.id === selectedId;
          const icon = createPinIcon(hex, isSelected, point.isCustom);

          return (
            <Marker
              key={point.id}
              position={[point.lat, point.lng]}
              icon={icon}
              eventHandlers={{
                click: () => onSelectPoint(point),
              }}
            >
              <Tooltip direction="top" offset={[0, -10]} opacity={0.95}>
                <span className="font-sans text-[11px] font-semibold text-gray-800">
                  {point.name}
                </span>
              </Tooltip>
              <Popup minWidth={240} maxWidth={300}>
                <div className="space-y-1.5 font-sans text-xs">
                  {point.imageUrl && (
                    <img
                      src={point.imageUrl}
                      alt={point.name}
                      className="h-28 w-full rounded-lg object-cover border border-gray-200"
                    />
                  )}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className="rounded px-1.5 py-0.5 text-[10px] font-bold text-white"
                      style={{ backgroundColor: hex }}
                    >
                      {point.category}
                    </span>
                    {point.isCustom && (
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                        Chấm GPS Nhost
                      </span>
                    )}
                    {point.distanceMeters !== undefined && (
                      <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                        Cách {formatDistance(point.distanceMeters)}
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-bold text-gray-900 leading-snug">
                    {point.name}
                  </p>
                  <p className="text-[11px] text-gray-600">{point.address}</p>
                  {point.description && (
                    <p className="rounded bg-slate-50 p-1.5 text-[11px] text-gray-700 leading-relaxed">
                      {point.description}
                    </p>
                  )}
                  {point.secretaryName && (
                    <p className="text-[11px] text-gray-700">
                      <span className="font-semibold">Bí thư:</span>{' '}
                      {point.secretaryName}
                      {point.secretaryPhone ? ` (${point.secretaryPhone})` : ''}
                    </p>
                  )}
                  {point.representative && (
                    <p className="text-[11px] text-gray-600">
                      <span className="font-semibold">Đại diện:</span>{' '}
                      {point.representative}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-2">
                    <span className="font-mono text-[10px] text-gray-400">
                      {point.lat.toFixed(4)}, {point.lng.toFixed(4)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {point.unit_code && (
                        <a
                          href={`/unit-card?code=${encodeURIComponent(point.unit_code)}`}
                          className="rounded-lg border border-sky-200 bg-sky-50 px-2 py-1 text-[11px] font-semibold text-[#0056A3]"
                        >
                          Thẻ QR
                        </a>
                      )}
                      <a
                        href={`https://www.google.com/maps?q=${point.lat},${point.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg bg-[#0056A3] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#004482]"
                        style={{ color: '#FFFFFF' }}
                      >
                        Chỉ đường
                      </a>
                    </div>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}

        {draftCoords && (
          <Marker position={[draftCoords.lat, draftCoords.lng]} icon={draftIcon}>
            <Popup>
              <div className="text-xs font-sans">
                <p className="font-bold text-amber-700">Tọa độ đang chấm</p>
                <p className="font-mono text-[11px] text-gray-600">
                  {draftCoords.lat.toFixed(6)}, {draftCoords.lng.toFixed(6)}
                </p>
              </div>
            </Popup>
          </Marker>
        )}

        {userCoords && (
          <CircleMarker
            center={[userCoords.lat, userCoords.lng]}
            radius={9}
            pathOptions={{
              color: '#0056A3',
              fillColor: '#38BDF8',
              fillOpacity: 0.75,
              weight: 2.5,
            }}
          >
            <Popup>Vị trí hiện tại của bạn</Popup>
          </CircleMarker>
        )}
      </MapContainer>

      {/* Top-Right Tile Switcher & Fullscreen Control */}
      <div className="absolute right-2.5 top-2.5 z-[400] flex flex-wrap items-center gap-1.5">
        <div className="flex items-center rounded-xl border border-gray-200 bg-white/95 p-0.5 shadow-md backdrop-blur">
          {(Object.keys(TILE_LAYERS) as MapTileStyle[]).map((style) => (
            <button
              key={style}
              type="button"
              onClick={() => setTileStyle(style)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                tileStyle === style
                  ? 'bg-[#0056A3] text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {TILE_LAYERS[style].label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={toggleFullscreen}
          title={isFs ? 'Thu nhỏ bản đồ' : 'Mở bản đồ toàn màn hình'}
          className="rounded-xl border border-gray-200 bg-white/95 p-2 text-gray-700 shadow-md hover:bg-sky-50 hover:text-[#0056A3]"
        >
          {isFs ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
        </button>
      </div>

      {/* Bottom-Left Overlay Toggles + Legend */}
      <div className="absolute bottom-2.5 left-2.5 z-[400] flex flex-col items-start gap-1.5">
        {showLegend && (
          <div className="grid grid-cols-2 gap-1 rounded-xl border border-gray-200 bg-white/95 p-2 text-[10px] shadow-lg backdrop-blur">
            {Object.entries(CATEGORY_HEX).map(([label, color]) => {
              const selected = activeCategory === label;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() =>
                    onSelectCategory?.(selected ? 'Tất cả' : label)
                  }
                  className={`flex items-center gap-1.5 rounded-md px-1.5 py-1 text-left transition-colors ${
                    selected
                      ? 'bg-sky-100 font-bold text-[#0056A3]'
                      : 'hover:bg-gray-100 text-gray-700'
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full border border-white shadow-xs"
                    style={{ backgroundColor: color }}
                  />
                  <span className="truncate max-w-[125px]">{label}</span>
                </button>
              );
            })}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowBoundary((p) => !p)}
            className={`rounded-lg border px-2.5 py-1 text-[10px] font-semibold shadow-sm backdrop-blur ${
              showBoundary
                ? 'border-[#0056A3]/40 bg-sky-50/95 text-[#0056A3]'
                : 'border-gray-200 bg-white/90 text-gray-600'
            }`}
          >
            {showBoundary ? '✓ Ranh vùng phường' : 'Ranh vùng phường'}
          </button>
          <button
            type="button"
            onClick={() => setShowRadius((p) => !p)}
            className={`rounded-lg border px-2.5 py-1 text-[10px] font-semibold shadow-sm backdrop-blur ${
              showRadius
                ? 'border-emerald-300 bg-emerald-50/95 text-emerald-700'
                : 'border-gray-200 bg-white/90 text-gray-600'
            }`}
          >
            {showRadius ? '✓ Vòng 500m' : 'Vòng 500m'}
          </button>
          <button
            type="button"
            onClick={() => setShowLegend((p) => !p)}
            className="rounded-lg border border-gray-200 bg-white/95 px-2.5 py-1 text-[10px] font-semibold text-gray-700 shadow-sm hover:bg-gray-50"
          >
            {showLegend ? 'Ẩn chú giải' : 'Chú giải màu'}
          </button>
        </div>
      </div>

      {isPickMode && (
        <div className="pointer-events-none absolute left-1/2 top-12 sm:top-3 z-[400] -translate-x-1/2 rounded-full border border-amber-300 bg-amber-50/95 px-4 py-1.5 text-xs font-bold text-amber-900 shadow-md">
          Nhấn trực tiếp lên bản đồ để lấy tọa độ GPS
        </div>
      )}
    </div>
  );
}
