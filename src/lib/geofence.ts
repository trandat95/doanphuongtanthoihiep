import type { GeofenceStatus } from '@/types/m4';
import type { RoleCode } from '@/types/database';

export interface EventZonePreset {
  id: string;
  label: string;
  lat: number;
  lng: number;
  radiusM: number;
}

export const TTH_EVENT_ZONES: EventZonePreset[] = [
  {
    id: 'truso',
    label: 'Trung tâm Chính trị / Trụ sở Đoàn phường - 294 Lê Văn Khương',
    lat: 10.8698,
    lng: 106.6472,
    radiusM: 250,
  },
  {
    id: 'suatan',
    label: 'Điểm "Suất ăn 0 đồng" (KP17 - 26 HT43 / Trần Thị Hè)',
    lat: 10.8732,
    lng: 106.6435,
    radiusM: 300,
  },
  {
    id: 'cayxoai',
    label: 'Công viên Cây Xoài / KDC Đỗ Mười',
    lat: 10.8665,
    lng: 106.6498,
    radiusM: 250,
  },
  {
    id: 'thpt_nhc',
    label: 'Trường THPT Nguyễn Hữu Cầu & Cụm Trường học',
    lat: 10.8655,
    lng: 106.6410,
    radiusM: 300,
  },
  {
    id: 'ward_wide',
    label: 'Toàn địa bàn Phường Tân Thới Hiệp (các điểm KP / Trường)',
    lat: 10.8698,
    lng: 106.6472,
    radiusM: 1500,
  },
];

/**
 * Haversine distance in meters between two WGS84 lat/lng coordinates.
 */
export function haversineDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export function evaluateGeofence(
  checkinLat?: number | null,
  checkinLng?: number | null,
  eventLat?: number | null,
  eventLng?: number | null,
  radiusM = 250
): { status: GeofenceStatus; distanceMeters: number | null } {
  if (
    checkinLat === undefined ||
    checkinLat === null ||
    checkinLng === undefined ||
    checkinLng === null ||
    Number.isNaN(checkinLat) ||
    Number.isNaN(checkinLng)
  ) {
    return { status: 'no_gps', distanceMeters: null };
  }

  const targetLat = eventLat ?? 10.8698;
  const targetLng = eventLng ?? 106.6472;
  const allowedRadius = radiusM > 0 ? radiusM : 250;
  const distanceMeters = haversineDistanceMeters(
    checkinLat,
    checkinLng,
    targetLat,
    targetLng
  );

  return {
    status: distanceMeters <= allowedRadius ? 'inside_zone' : 'outside_zone',
    distanceMeters,
  };
}

/**
 * High-Level Leadership View:
 * Phó Bí thư Thường trực Đảng ủy (`pbttt` / `TTH.PBT.DU`) monitors
 * high-level KPIs, ward activities, emulation leaderboard, GPS compliance & governance.
 */
export function isHighLevelLeader(
  user?: { username?: string | null; code?: string | null } | null
): boolean {
  if (!user) return false;
  const u = (user.username || '').toLowerCase();
  const c = (user.code || '').toUpperCase();
  return u === 'pbttt' || c === 'TTH.PBT.DU';
}

/**
 * Direct Operational Management Tier:
 * Bí thư Đoàn phường, Phó Bí thư Đoàn phường & Ban Thường vụ directly execute
 * daily operational actions (assign tasks, approve evidence, mark attendance, manage users).
 */
export function isDirectOperator(
  user?: { username?: string | null; code?: string | null; role?: RoleCode | null } | null
): boolean {
  if (!user) return false;
  if (isHighLevelLeader(user)) return false;
  return user.role === 'TT' || user.role === 'BTV';
}

/**
 * Shared Executive Visibility Tier (includes High-Level Leadership + Direct Operators).
 */
export function isOpsManagerRole(role?: RoleCode | null): boolean {
  return role === 'TT' || role === 'BTV';
}

export function isGeoAuditorRole(role?: RoleCode | null): boolean {
  return role === 'TT' || role === 'BTV' || role === 'UBKT';
}

/**
 * Permission gate for exporting Excel reports, attendance logs, documents,
 * and copying Zalo reminder messages. Chi đoàn (CD), Liên đội (LD), and GUEST
 * are strictly read-only for ward-wide exports/Zalo dispatches.
 */
export function canExportOrCopyZalo(role?: RoleCode | null): boolean {
  return role === 'TT' || role === 'BTV' || role === 'BCH' || role === 'UBKT';
}

/**
 * Thi đua & Chuyên đề Đội (/emulation): chỉ hiển thị cho Admin/Lãnh đạo (TT, BTV, BCH, UBKT)
 * và các Chi đoàn Trường Tiểu học, Trung học & 7 Liên đội.
 * Khối Khu phố, Mầm non, HCSN/LLVT/DN và Khách không sử dụng phân hệ này.
 */
export function canAccessTeamEmulation(
  user?: { role?: RoleCode | null; code?: string | null } | null
): boolean {
  if (!user || !user.role) return false;
  if (
    user.role === 'TT' ||
    user.role === 'BTV' ||
    user.role === 'BCH' ||
    user.role === 'UBKT' ||
    user.role === 'LD'
  ) {
    return true;
  }
  if (user.role === 'CD') {
    const code = (user.code || '').toUpperCase();
    return (
      code.startsWith('TTH.CD.TH') ||
      code.startsWith('TTH.CD.GVTHPT') ||
      code.startsWith('TTH.DT.THPT')
    );
  }
  return false;
}

const GPS_TAG_REGEX = /\s*\[GPS:(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?),(\d+)\]\s*$/i;

export function parseLocationGpsTag(rawLocation?: string | null): {
  lat: number;
  lng: number;
  radiusM: number;
} | null {
  if (!rawLocation) return null;
  const m = rawLocation.match(GPS_TAG_REGEX);
  if (!m) return null;
  const lat = Number(m[1]);
  const lng = Number(m[2]);
  const radiusM = Math.max(50, Number(m[3]) || 250);
  if (Number.isNaN(lat) || Number.isNaN(lng)) return null;
  return { lat, lng, radiusM };
}

export function stripLocationGpsTag(rawLocation?: string | null): string {
  if (!rawLocation) return '';
  return rawLocation.replace(GPS_TAG_REGEX, '').trim();
}
