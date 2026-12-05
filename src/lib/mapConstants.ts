export interface UnifiedMapPoint {
  id: string;
  name: string;
  category: string;
  address: string;
  description?: string;
  representative?: string;
  lat: number;
  lng: number;
  unit_code?: string;
  imageUrl?: string;
  isCustom?: boolean;
  layerGroup: 'core' | 'gps' | 'kp';
  created_by?: string;
  secretaryName?: string;
  secretaryPhone?: string;
  distanceMeters?: number;
}

export type MapTileStyle = 'osm' | 'satellite' | 'light';

export const TILE_LAYERS: Record<
  MapTileStyle,
  { label: string; url: string; attribution: string }
> = {
  osm: {
    label: 'Đường phố',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
  },
  satellite: {
    label: 'Vệ tinh',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri World Imagery',
  },
  light: {
    label: 'Nền sáng',
    url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; CARTO & OpenStreetMap',
  },
};

export const CATEGORY_HEX: Record<string, string> = {
  'Công trình TN': '#059669',
  'Trụ sở hành chính': '#0056A3',
  'Thiết chế văn hóa - chính trị': '#4F46E5',
  'Cơ sở Đoàn': '#0284C7',
  'Cơ sở Đoàn trường học': '#0284C7',
  'Chi đoàn Khu phố': '#0EA5E9',
  'Chuyển đổi số': '#0891B2',
  'An sinh xã hội': '#E11D48',
  'Cơ sở Tôn giáo': '#D97706',
  'Di tích - Tín ngưỡng': '#B45309',
  'Liên đội': '#DC2626',
  'Điểm tình nguyện': '#7C3AED',
};

export const BASE_LOCATION_IMAGES: Record<string, string> = {
  loc_01: '/images/info-daihoi.webp',
  loc_02: '/images/cover-2026.webp',
  loc_04: '/images/act-cayxoai.webp',
  loc_05: '/images/act-tthc.webp',
  loc_06: '/images/act-hienmau.webp',
  loc_07: '/images/act-hienmau.webp',
  loc_08: '/images/act-kgvhhcm.webp',
  loc_09: '/images/act-95nam.webp',
  loc_10: '/images/act-kgvhhcm.webp',
};

// Khu vực bao quanh địa bàn Phường Tân Thới Hiệp sau sáp nhập 01/07/2026
export const WARD_BOUNDARY_POLYGON: Array<[number, number]> = [
  [10.8758, 106.6328],
  [10.8764, 106.6435],
  [10.8752, 106.6512],
  [10.8655, 106.6520],
  [10.8550, 106.6488],
  [10.8546, 106.6382],
  [10.8602, 106.6330],
];

export function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(2)} km`;
}
