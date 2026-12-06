export type RoleCode = 'GUEST' | 'CD' | 'LD' | 'UBKT' | 'BCH' | 'BTV' | 'TT';

export interface RbacRole {
  role_code: RoleCode;
  name: string;
  prefix: string;
  scope: string;
}

export interface SystemMetadata {
  system_name: string;
  organization: string;
  parent_organization: string;
  address: string;
  email: string;
  fanpage: {
    name: string;
    followers: number;
    posts_2026: number;
    views_2026: number;
    interactions_2026: number;
  };
  administrative_context: {
    reorganization_date: string;
    description: string;
    total_union_members: number;
    total_subordinate_units: number;
    total_pioneers_and_children: number;
    total_youth_union_members_lhtn: number;
    total_branches_detail?: string;
  };
  generated_at: string;
  schema_reference: string;
}

export interface BtvMember {
  id: string;
  full_name: string;
  dob: string;
  gender: string;
  hometown: string;
  role_code: RoleCode;
  position: string;
  phone: string;
  email: string;
  kpi_2026?: number;
  responsibility?: string;
}

export interface BchMember {
  full_name: string;
  dob?: string;
  position: string;
  phone: string;
  email: string;
}

export interface DeepProfile2026 {
  achievements: string[];
  gaps: string[];
  next_month_plan: string;
  proof_links: string[];
  suggestions?: string;
  audit_updated_at: string;
}

export interface KhuPhoBranch {
  kp_number: number;
  code: string;
  name: string;
  member_count: number;
  congress_member_count: number;
  dues_6m_vnd: number;
  secretary: {
    name: string;
    dob: string;
    gender: string;
    education: string;
    degree: string;
    political_level: string;
    religion: string;
    phone: string;
    bank_account: string;
    bank: string;
    address: string;
  };
  congress_2026_2027: {
    location: string;
    time: string;
  };
  youth_project_2026?: { name: string; description: string };
  november_2026_report?: {
    reporter: string;
    email: string;
    activities: string;
    proof_links: string;
    meeting_proof: string;
    next_month_plan: string;
  };
  nov_cds_campaign?: {
    participated: string;
    volunteers: string;
    frequency: string;
    notes: string;
    suggestion: string;
  };
  rating_2026?: string;
  attendance_summary_2026?: {
    total_attended: number;
    post_merge_count: number;
    monthly_report_nov: boolean;
    recent_attendees: string[];
  };
  tntt_2026_nominees?: string[];
  nhcsxh_group?: string;
  deep_profile_2026?: DeepProfile2026;
}

export interface SchoolYouthUnion {
  code: string;
  name: string;
  level: string;
  member_count: number;
  dues_6m_vnd: number;
  secretary?: string;
  deputy_secretary?: string;
  rating_2026?: string;
  youth_project_2026?: { name: string; description: string };
  november_2026_report?: {
    reporter: string;
    email: string;
    activities: string;
    proof_links: string;
    meeting_proof: string;
    next_month_plan: string;
  };
  attendance_summary_2026?: {
    total_attended: number;
    post_merge_count: number;
    monthly_report_nov: boolean;
    recent_attendees: string[];
  };
  tntt_2026_nominees?: string[];
  deep_profile_2026?: DeepProfile2026;
}

export interface HcsnUnit {
  code: string;
  name: string;
  sector?: string;
  address?: string;
  member_count: number;
  party_members?: number;
  dues_6m_vnd?: number;
  established_decision?: string;
  secretary?: string;
  deputy_secretary?: string;
  total_workers?: number;
  rating_2026?: string;
  youth_project_2026?: { name: string; description: string };
  november_2026_report?: {
    reporter: string;
    email: string;
    activities: string;
    proof_links: string;
    meeting_proof: string;
    next_month_plan: string;
  };
  attendance_summary_2026?: {
    total_attended: number;
    post_merge_count: number;
    monthly_report_nov: boolean;
    recent_attendees: string[];
  };
  tntt_2026_nominees?: string[];
  deep_profile_2026?: DeepProfile2026;
}

export interface UnionMember {
  id: string;
  full_name: string;
  dob: string;
  gender: 'Nam' | 'Nữ';
  unit_code: string;
  card_no: string;
  join_date: string;
  is_party_member: boolean;
  is_outstanding: boolean;
  paper_book_synced: boolean;
  dues_paid: boolean;
  status: 'Đang sinh hoạt' | 'Chuyển đi' | 'Trưởng thành Đoàn';
  phone: string;
}

export interface NhcsxhLoanRecord {
  id: string;
  borrower_name: string;
  unit_code: string;
  amount_vnd: number;
  purpose: string;
  status: 'Đang giải ngân' | 'Đang dư nợ' | 'Đã tất toán';
  updated_at: string;
}

export interface LienDoiUnit {
  code: string;
  name: string;
  pioneers_count: number;
  children_count: number;
  chi_doi_count: number;
  tpt_teachers?: number;
  tpt_fulltime?: number;
  tpt_name?: string;
  total_students?: number;
  classes_count?: number;
}

export interface KpiTarget {
  id: number;
  target_name: string;
  planned: string;
  actual: string;
  rate: string;
}

export interface EventAssignedUnit {
  unit: string;
  topic: string;
}

export interface EventScheduleItem {
  id: string;
  title: string;
  start_at: string;
  end_at?: string;
  location: string;
  organizer?: string;
  is_public: boolean;
  activities?: string[];
  assigned_units?: EventAssignedUnit[];
  expected_attendees?: number;
  agenda?: string[];
}

export interface MapLocation {
  id: string;
  name: string;
  category: string;
  address: string;
  lat: number;
  lng: number;
}

export interface InitiativeModel {
  name: string;
  field?: string;
  period?: string;
  location?: string;
  authors?: string[];
  metrics: string;
}

export interface DocumentItem {
  doc_number: string;
  date: string;
  title: string;
  scope: string;
  type: string;
  drive_url?: string;
}

export interface NgttbCandidate {
  code: string;
  name: string;
  dob: string;
  school: string;
  phone: string;
  rank: string;
}

export interface AwardNominations2026 {
  thanh_doan_commendation_collectives: string[];
  thanh_doan_commendation_individuals: Array<{ name: string; role: string }>;
  nha_giao_tre_tieu_bieu_2026_candidates: NgttbCandidate[];
}

export interface DatabaseSchema {
  metadata: SystemMetadata;
  rbac_roles: RbacRole[];
  leadership: {
    ban_thuong_vu: BtvMember[];
    hoi_dong_doi_thuong_truc: Array<{ full_name: string; position: string; phone: string }>;
    notable_bch_members: BchMember[];
  };
  units: {
    khu_pho_branches: KhuPhoBranch[];
    school_youth_unions: SchoolYouthUnion[];
    hcsn_llvt_dn_units: HcsnUnit[];
    lien_doi_units: LienDoiUnit[];
    clubs_and_teams: Array<{ name: string; type: string }>;
    sister_units_2027: Array<{ name: string; doc_code: string; focus: string }>;
  };
  kpi_targets_2026: KpiTarget[];
  events_schedule: EventScheduleItem[];
  map_locations: MapLocation[];
  award_nominations_2026: AwardNominations2026;
  initiatives_and_models: InitiativeModel[];
  documents_repository: DocumentItem[];
  activities_gallery_2026?: Array<{
    id: string;
    slug: string;
    title: string;
    category: string;
    unit_code: string;
    unit_name: string;
    activity_date: string;
    location: string;
    impact_summary: string;
    image_url: string;
  }>;
}

export interface AuthUser {
  id: string;
  username?: string;
  code: string;
  name: string;
  role: RoleCode;
  roleName: string;
  position: string;
  unitName?: string;
  block?: string;
  phone?: string;
  email?: string;
  kpi2026?: number;
  mustChangePassword?: boolean;
}
