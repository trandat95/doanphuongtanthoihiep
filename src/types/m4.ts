export type TaskSourceLevel = 'Thành Đoàn TP.HCM' | 'Đoàn phường' | 'Hội đồng Đội';

export type TaskCategory =
  | 'Triển khai CV Thành Đoàn'
  | 'Hoạt động Phong trào'
  | 'Thiện nguyện - An sinh'
  | 'Báo cáo & Đại hội';

export type SubmissionStatus =
  | 'Chưa làm'
  | 'Đang làm'
  | 'Chờ duyệt'
  | 'Hoàn thành'
  | 'Trả lại';

export type GeofenceStatus = 'inside_zone' | 'outside_zone' | 'no_gps';

export interface ActivityLogEntry {
  at: string;
  actor: string;
  action: string;
  note?: string;
}

export interface TaskItemM4 {
  id: string;
  title: string;
  description: string;
  source_level: TaskSourceLevel;
  doc_number?: string;
  category: TaskCategory;
  target_scope: string;
  target_units: string[];
  deadline: string;
  require_photo: boolean;
  require_attendance: boolean;
  event_lat?: number;
  event_lng?: number;
  event_radius_m?: number;
  event_location_name?: string;
  strict_geofence?: boolean;
  created_by: string;
  updated_at?: string;
}

export interface TaskSubmissionM4 {
  id: string;
  task_id: string;
  unit_code: string;
  unit_name: string;
  status: SubmissionStatus;
  acknowledged: boolean;
  attendees_count: number;
  beneficiaries_count: number;
  funding_vnd: number;
  note: string;
  photo_data_url?: string;
  reviewer_note?: string;
  checkin_lat?: number;
  checkin_lng?: number;
  checkin_accuracy_m?: number;
  checkin_at?: string;
  geofence_status?: GeofenceStatus;
  distance_meters?: number;
  is_public_verified?: boolean;
  activity_log: ActivityLogEntry[];
  submitted_by?: string;
  reviewed_by?: string;
  updated_at?: string;
}

export interface CharityGalleryItemM4 {
  id: string;
  title: string;
  category:
    | 'Thiện nguyện - An sinh'
    | 'Công trình Thanh niên'
    | 'Chuyển đổi số'
    | 'Truyền thống & Văn hóa';
  unit_code?: string;
  unit_name: string;
  activity_date: string;
  location: string;
  impact_summary: string;
  image_url: string;
  is_featured: boolean;
  source_submission_id?: string;
  updated_at?: string;
}

export interface BchDeclarantEntry {
  name: string;
  role: string;
  phone: string;
}

export interface SubBranchDeclarantEntry {
  name: string;
  memberCount: number;
}

export interface UnitOnboardingM4 {
  unit_code: string;
  unit_name: string;
  is_onboarded: boolean;
  secretary_name: string;
  secretary_phone: string;
  office_address: string;
  member_count_declared: number;
  bch_members: BchDeclarantEntry[];
  sub_branches: SubBranchDeclarantEntry[];
  onboarded_by?: string;
  updated_at?: string;
}

export type GovernanceKind =
  | 'poll'
  | 'bch_meeting'
  | 'unit_meeting'
  | 'member_transfer'
  | 'ubkt_case';

export interface GovernanceRecordM4 {
  id: string;
  record_kind: GovernanceKind;
  title: string;
  status: string;
  unit_code?: string;
  payload: Record<string, unknown>;
  created_by?: string;
  updated_at?: string;
}

export interface SocialPostLike {
  code: string;
  name: string;
}

export interface SocialPostComment {
  id: string;
  authorCode: string;
  authorName: string;
  authorRole: string;
  content: string;
  createdAt: string;
}

export type SocialPostCategory =
  | 'Hoạt động Chi đoàn'
  | 'Công trình Thanh niên'
  | 'Thiện nguyện - An sinh'
  | 'Chuyển đổi số'
  | 'Gương sáng ĐVTN'
  | 'Truyền thống & Văn hóa';

export interface SocialPostM4 {
  id: string;
  author_code: string;
  author_name: string;
  author_unit: string;
  author_role: string;
  category: SocialPostCategory;
  title: string;
  content: string;
  image_url?: string;
  location?: string;
  likes: SocialPostLike[];
  comments: SocialPostComment[];
  is_pinned?: boolean;
  created_at: string;
  updated_at?: string;
}
