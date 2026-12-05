'use client';

import React, { useEffect, useMemo } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  CircleMarker,
  useMap,
  useMapEvents,
} from 'react-leaflet';

import { CATEGORY_HEX, type UnifiedMapPoint } from '@/lib/mapConstants';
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
}: InteractiveLeafletMapProps) {
  const draftIcon = useMemo(() => createDraftPinIcon(), []);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl border border-gray-200">
      <MapContainer
        center={[10.8638, 106.6422]}
        zoom={15}
        scrollWheelZoom
        className="h-full w-full z-10"
        style={{ minHeight: '460px' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapBehaviorController
          points={points}
          selectedId={selectedId}
          isPickMode={isPickMode}
          onPickCoords={onPickCoords}
          centerTrigger={centerTrigger}
        />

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
              <Popup minWidth={230} maxWidth={290}>
                <div className="space-y-1.5 font-sans text-xs">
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

      {isPickMode && (
        <div className="pointer-events-none absolute left-1/2 top-3 z-[400] -translate-x-1/2 rounded-full border border-amber-300 bg-amber-50/95 px-4 py-1.5 text-xs font-bold text-amber-900 shadow-md">
          Nhấn trực tiếp lên bản đồ để lấy tọa độ GPS
        </div>
      )}
    </div>
  );
}
