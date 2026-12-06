export type RegistrationStatus = 'Chờ duyệt' | 'Đã duyệt' | 'Từ chối';

export interface EventRegistrationEntry {
  id: string;
  code: string;
  unitName: string;
  fullName: string;
  phone: string;
  teamName: string;
  attendeesCount: number;
  status: RegistrationStatus;
  note: string;
  createdAt: string;
}

export interface EventAttendanceLogEntry {
  id: string;
  qrToken: string;
  unitCode: string;
  unitName: string;
  fullName: string;
  checkedInAt: string;
  method: 'qr_scan' | 'manual';
  checkinLat?: number;
  checkinLng?: number;
  distanceMeters?: number;
  geofenceStatus?: 'inside_zone' | 'outside_zone' | 'no_gps';
}

export interface EventItemM5 {
  id: string;
  title: string;
  event_date: string;
  location: string;
  scope: 'Công khai' | 'Nội bộ';
  max_teams: number;
  qr_token: string;
  qr_expires_at?: string;
  allow_guest_reg: boolean;
  allow_unit_reg: boolean;
  registrations: EventRegistrationEntry[];
  attendance_logs: EventAttendanceLogEntry[];
  created_by?: string;
  updated_at?: string;
}

export interface EmulationCriteriaBreakdown {
  politicalEdu: number; // max 20
  movement: number; // max 20
  charity: number; // max 20
  digital: number; // max 20
  memberDev: number; // max 20
  teamWork?: number;
}

export interface EmulationTeamWorkData {
  keHoachNho?: string;
  congTrinhMangNon?: string;
  tinHocTre?: string;
}

export interface EmulationRecordM5 {
  id: string;
  unit_code: string;
  unit_name: string;
  block: string;
  self_score: number;
  approved_score: number;
  bonus_score: number;
  penalty_score: number;
  criteria: EmulationCriteriaBreakdown;
  team_work: EmulationTeamWorkData;
  rank_label: 'Xuất sắc' | 'Tiên tiến' | 'Khá' | 'Trung bình';
  status: 'Chưa tự chấm' | 'Đã tự chấm' | 'Đã thẩm định';
  reviewer_note?: string;
  updated_at?: string;
}

export type AwardGroupM5 =
  | 'Bằng khen Thành Đoàn'
  | 'Nhà giáo trẻ tiêu biểu'
  | 'Thanh niên tiên tiến'
  | 'Giải thưởng khác';

export interface AwardNominationM5 {
  id: string;
  award_group: AwardGroupM5;
  nominee_name: string;
  unit_code?: string;
  unit_name: string;
  school_or_block?: string;
  rank_tier?: string;
  achievement_summary: string;
  status: 'Đề xuất' | 'Đang thẩm định' | 'Đã duyệt khen thưởng' | 'Chưa đạt';
  reviewed_by?: string;
  updated_at?: string;
}

export interface CmsItemM5 {
  id: string;
  item_kind: 'article' | 'banner' | 'audit_log';
  title: string;
  summary: string;
  category: string;
  image_url?: string;
  is_published: boolean;
  actor_name?: string;
  meta: Record<string, unknown>;
  created_at?: string;
  updated_at?: string;
}
