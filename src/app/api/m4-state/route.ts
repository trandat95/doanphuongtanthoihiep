import { NextRequest, NextResponse } from 'next/server';
import { getNhostConfig, nhostGraphql } from '@/lib/nhostServer';
import type {
  ActivityLogEntry,
  BchDeclarantEntry,
  CharityGalleryItemM4,
  GeofenceStatus,
  GovernanceKind,
  GovernanceRecordM4,
  SocialPostCategory,
  SocialPostComment,
  SocialPostLike,
  SocialPostM4,
  SubBranchDeclarantEntry,
  SubmissionStatus,
  TaskCategory,
  TaskItemM4,
  TaskSourceLevel,
  TaskSubmissionM4,
  UnitOnboardingM4,
} from '@/types/m4';

export const dynamic = 'force-dynamic';

function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

interface M4QueryResult {
  tasks_m4: Array<{
    id: string;
    title: string;
    description: string | null;
    source_level: string;
    doc_number: string | null;
    category: string;
    target_scope: string;
    target_units_json: string;
    deadline: string;
    require_photo: boolean;
    require_attendance: boolean;
    event_lat: number | null;
    event_lng: number | null;
    event_radius_m: number | null;
    event_location_name: string | null;
    strict_geofence: boolean | null;
    created_by: string | null;
    updated_at: string;
  }>;
  task_submissions_m4: Array<{
    id: string;
    task_id: string;
    unit_code: string;
    unit_name: string;
    status: string;
    acknowledged: boolean;
    attendees_count: number;
    beneficiaries_count: number;
    funding_vnd: number | string;
    note: string | null;
    photo_data_url: string | null;
    reviewer_note: string | null;
    checkin_lat: number | null;
    checkin_lng: number | null;
    checkin_accuracy_m: number | null;
    checkin_at: string | null;
    geofence_status: string | null;
    distance_meters: number | null;
    is_public_verified: boolean | null;
    activity_log_json: string;
    submitted_by: string | null;
    reviewed_by: string | null;
    updated_at: string;
  }>;
  charity_gallery_m4: Array<{
    id: string;
    title: string;
    category: string;
    unit_code: string | null;
    unit_name: string;
    activity_date: string;
    location: string | null;
    impact_summary: string | null;
    image_url: string;
    is_featured: boolean;
    source_submission_id: string | null;
    updated_at: string;
  }>;
  unit_onboarding_m4: Array<{
    unit_code: string;
    unit_name: string;
    is_onboarded: boolean;
    secretary_name: string | null;
    secretary_phone: string | null;
    office_address: string | null;
    member_count_declared: number;
    bch_members_json: string;
    sub_branches_json: string;
    onboarded_by: string | null;
    updated_at: string;
  }>;
  governance_m4: Array<{
    id: string;
    record_kind: string;
    title: string;
    status: string;
    unit_code: string | null;
    payload_json: string;
    created_by: string | null;
    updated_at: string;
  }>;
  social_posts_m4: Array<{
    id: string;
    author_code: string;
    author_name: string;
    author_unit: string;
    author_role: string;
    category: string;
    title: string;
    content: string;
    image_url: string | null;
    location: string | null;
    likes_json: string;
    comments_json: string;
    is_pinned: boolean;
    created_at: string;
    updated_at: string;
  }>;
}

export async function GET() {
  const config = getNhostConfig();
  if (!config.configured) {
    return NextResponse.json({
      source: 'fallback',
      configured: false,
      region: config.region,
    });
  }

  try {
    const data = await nhostGraphql<M4QueryResult>(`
      query GetM4State {
        tasks_m4(order_by: { updated_at: desc }) {
          id
          title
          description
          source_level
          doc_number
          category
          target_scope
          target_units_json
          deadline
          require_photo
          require_attendance
          event_lat
          event_lng
          event_radius_m
          event_location_name
          strict_geofence
          created_by
          updated_at
        }
        task_submissions_m4(order_by: { updated_at: desc }) {
          id
          task_id
          unit_code
          unit_name
          status
          acknowledged
          attendees_count
          beneficiaries_count
          funding_vnd
          note
          photo_data_url
          reviewer_note
          checkin_lat
          checkin_lng
          checkin_accuracy_m
          checkin_at
          geofence_status
          distance_meters
          is_public_verified
          activity_log_json
          submitted_by
          reviewed_by
          updated_at
        }
        charity_gallery_m4(order_by: { activity_date: desc }) {
          id
          title
          category
          unit_code
          unit_name
          activity_date
          location
          impact_summary
          image_url
          is_featured
          source_submission_id
          updated_at
        }
        unit_onboarding_m4 {
          unit_code
          unit_name
          is_onboarded
          secretary_name
          secretary_phone
          office_address
          member_count_declared
          bch_members_json
          sub_branches_json
          onboarded_by
          updated_at
        }
        governance_m4(order_by: { updated_at: desc }) {
          id
          record_kind
          title
          status
          unit_code
          payload_json
          created_by
          updated_at
        }
        social_posts_m4(order_by: [{ is_pinned: desc }, { created_at: desc }]) {
          id
          author_code
          author_name
          author_unit
          author_role
          category
          title
          content
          image_url
          location
          likes_json
          comments_json
          is_pinned
          created_at
          updated_at
        }
      }
    `);

    const tasks: TaskItemM4[] = data.tasks_m4.map((t) => ({
      id: t.id,
      title: t.title,
      description: t.description || '',
      source_level: (t.source_level as TaskSourceLevel) || 'Đoàn phường',
      doc_number: t.doc_number || undefined,
      category: (t.category as TaskCategory) || 'Hoạt động Phong trào',
      target_scope: t.target_scope,
      target_units: safeJsonParse<string[]>(t.target_units_json, []),
      deadline: t.deadline,
      require_photo: Boolean(t.require_photo),
      require_attendance: Boolean(t.require_attendance),
      event_lat: t.event_lat !== null && t.event_lat !== undefined ? Number(t.event_lat) : undefined,
      event_lng: t.event_lng !== null && t.event_lng !== undefined ? Number(t.event_lng) : undefined,
      event_radius_m:
        t.event_radius_m !== null && t.event_radius_m !== undefined
          ? Number(t.event_radius_m)
          : 250,
      event_location_name: t.event_location_name || undefined,
      strict_geofence: Boolean(t.strict_geofence),
      created_by: t.created_by || 'Thường trực',
      updated_at: t.updated_at,
    }));

    const submissions: TaskSubmissionM4[] = data.task_submissions_m4.map((s) => ({
      id: s.id,
      task_id: s.task_id,
      unit_code: s.unit_code,
      unit_name: s.unit_name,
      status: (s.status as SubmissionStatus) || 'Đang làm',
      acknowledged: Boolean(s.acknowledged),
      attendees_count: Number(s.attendees_count) || 0,
      beneficiaries_count: Number(s.beneficiaries_count) || 0,
      funding_vnd: Number(s.funding_vnd) || 0,
      note: s.note || '',
      photo_data_url: s.photo_data_url || undefined,
      reviewer_note: s.reviewer_note || undefined,
      checkin_lat:
        s.checkin_lat !== null && s.checkin_lat !== undefined ? Number(s.checkin_lat) : undefined,
      checkin_lng:
        s.checkin_lng !== null && s.checkin_lng !== undefined ? Number(s.checkin_lng) : undefined,
      checkin_accuracy_m:
        s.checkin_accuracy_m !== null && s.checkin_accuracy_m !== undefined
          ? Number(s.checkin_accuracy_m)
          : undefined,
      checkin_at: s.checkin_at || undefined,
      geofence_status: (s.geofence_status as GeofenceStatus) || 'no_gps',
      distance_meters:
        s.distance_meters !== null && s.distance_meters !== undefined
          ? Number(s.distance_meters)
          : undefined,
      is_public_verified: Boolean(s.is_public_verified),
      activity_log: safeJsonParse<ActivityLogEntry[]>(s.activity_log_json, []),
      submitted_by: s.submitted_by || undefined,
      reviewed_by: s.reviewed_by || undefined,
      updated_at: s.updated_at,
    }));

    const gallery: CharityGalleryItemM4[] = data.charity_gallery_m4.map((g) => ({
      id: g.id,
      title: g.title,
      category:
        (g.category as CharityGalleryItemM4['category']) || 'Thiện nguyện - An sinh',
      unit_code: g.unit_code || undefined,
      unit_name: g.unit_name,
      activity_date: g.activity_date,
      location: g.location || 'Phường Tân Thới Hiệp',
      impact_summary: g.impact_summary || '',
      image_url: g.image_url,
      is_featured: Boolean(g.is_featured),
      source_submission_id: g.source_submission_id || undefined,
      updated_at: g.updated_at,
    }));

    const onboardingMap: Record<string, UnitOnboardingM4> = {};
    for (const row of data.unit_onboarding_m4) {
      onboardingMap[row.unit_code] = {
        unit_code: row.unit_code,
        unit_name: row.unit_name,
        is_onboarded: Boolean(row.is_onboarded),
        secretary_name: row.secretary_name || '',
        secretary_phone: row.secretary_phone || '',
        office_address: row.office_address || '',
        member_count_declared: Number(row.member_count_declared) || 0,
        bch_members: safeJsonParse<BchDeclarantEntry[]>(row.bch_members_json, []),
        sub_branches: safeJsonParse<SubBranchDeclarantEntry[]>(row.sub_branches_json, []),
        onboarded_by: row.onboarded_by || undefined,
        updated_at: row.updated_at,
      };
    }

    const governanceRecords: GovernanceRecordM4[] = data.governance_m4.map((g) => ({
      id: g.id,
      record_kind: (g.record_kind as GovernanceKind) || 'poll',
      title: g.title,
      status: g.status,
      unit_code: g.unit_code || undefined,
      payload: safeJsonParse<Record<string, unknown>>(g.payload_json, {}),
      created_by: g.created_by || undefined,
      updated_at: g.updated_at,
    }));

    const socialPosts: SocialPostM4[] = (data.social_posts_m4 || []).map((p) => {
      const rawLikes = safeJsonParse<Array<Record<string, unknown>>>(p.likes_json, []);
      const likes: SocialPostLike[] = Array.isArray(rawLikes)
        ? rawLikes
            .map((l) => ({
              code: String(l?.code || l?.user_code || ''),
              name: String(l?.name || l?.user_name || 'Đoàn phường'),
            }))
            .filter((l) => l.code.length > 0)
        : [];
      const rawComments = safeJsonParse<SocialPostComment[]>(p.comments_json, []);
      const comments = Array.isArray(rawComments) ? rawComments : [];
      return {
        id: p.id,
        author_code: p.author_code,
        author_name: p.author_name,
        author_unit: p.author_unit,
        author_role: p.author_role,
        category: (p.category as SocialPostCategory) || 'Hoạt động Chi đoàn',
        title: p.title,
        content: p.content,
        image_url: p.image_url || undefined,
        location: p.location || undefined,
        likes,
        comments,
        is_pinned: Boolean(p.is_pinned),
        created_at: p.created_at,
        updated_at: p.updated_at,
      };
    });

    return NextResponse.json({
      source: 'nhost',
      configured: true,
      region: config.region,
      tasks,
      submissions,
      gallery,
      onboardingMap,
      governanceRecords,
      socialPosts,
      syncedAt: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      {
        source: 'fallback',
        configured: true,
        region: config.region,
        error: error instanceof Error ? error.message : 'Failed to fetch M4 Nhost state',
      },
      { status: 500 }
    );
  }
}

type M4Payload =
  | { action: 'upsert_task'; task: TaskItemM4 }
  | { action: 'delete_task'; id: string }
  | { action: 'upsert_submission'; submission: TaskSubmissionM4 }
  | { action: 'upsert_gallery_item'; item: CharityGalleryItemM4 }
  | { action: 'delete_gallery_item'; id: string }
  | { action: 'upsert_onboarding'; record: UnitOnboardingM4 }
  | { action: 'upsert_governance'; record: GovernanceRecordM4 }
  | { action: 'upsert_social_post'; post: SocialPostM4 }
  | { action: 'delete_social_post'; id: string };

export async function POST(req: NextRequest) {
  const config = getNhostConfig();
  if (!config.configured) {
    return NextResponse.json({ ok: true, persisted: 'local-only' });
  }

  try {
    const body = (await req.json()) as M4Payload;
    const nowIso = new Date().toISOString();

    switch (body.action) {
      case 'upsert_task': {
        const t = body.task;
        await nhostGraphql(
          `mutation UpsertTask($object: tasks_m4_insert_input!) {
            insert_tasks_m4_one(
              object: $object,
              on_conflict: {
                constraint: tasks_m4_pkey,
                update_columns: [
                  title, description, source_level, doc_number, category,
                  target_scope, target_units_json, deadline, require_photo,
                  require_attendance, event_lat, event_lng, event_radius_m,
                  event_location_name, strict_geofence, created_by, updated_at
                ]
              }
            ) { id }
          }`,
          {
            object: {
              id: t.id,
              title: t.title,
              description: t.description || null,
              source_level: t.source_level,
              doc_number: t.doc_number || null,
              category: t.category,
              target_scope: t.target_scope,
              target_units_json: JSON.stringify(t.target_units || []),
              deadline: t.deadline,
              require_photo: t.require_photo,
              require_attendance: t.require_attendance,
              event_lat: t.event_lat ?? null,
              event_lng: t.event_lng ?? null,
              event_radius_m: t.event_radius_m ?? 250,
              event_location_name: t.event_location_name || null,
              strict_geofence: Boolean(t.strict_geofence),
              created_by: t.created_by || null,
              updated_at: nowIso,
            },
          }
        );
        return NextResponse.json({ ok: true, persisted: 'nhost' });
      }

      case 'delete_task': {
        await nhostGraphql(
          `mutation DeleteTask($id: String!) {
            delete_tasks_m4_by_pk(id: $id) { id }
          }`,
          { id: body.id }
        );
        return NextResponse.json({ ok: true, persisted: 'nhost' });
      }

      case 'upsert_submission': {
        const s = body.submission;
        await nhostGraphql(
          `mutation UpsertSubmission($object: task_submissions_m4_insert_input!) {
            insert_task_submissions_m4_one(
              object: $object,
              on_conflict: {
                constraint: task_submissions_m4_pkey,
                update_columns: [
                  task_id, unit_code, unit_name, status, acknowledged,
                  attendees_count, beneficiaries_count, funding_vnd, note,
                  photo_data_url, reviewer_note, checkin_lat, checkin_lng,
                  checkin_accuracy_m, checkin_at, geofence_status, distance_meters,
                  is_public_verified, activity_log_json,
                  submitted_by, reviewed_by, updated_at
                ]
              }
            ) { id }
          }`,
          {
            object: {
              id: s.id,
              task_id: s.task_id,
              unit_code: s.unit_code,
              unit_name: s.unit_name,
              status: s.status,
              acknowledged: s.acknowledged,
              attendees_count: s.attendees_count || 0,
              beneficiaries_count: s.beneficiaries_count || 0,
              funding_vnd: s.funding_vnd || 0,
              note: s.note || null,
              photo_data_url: s.photo_data_url || null,
              reviewer_note: s.reviewer_note || null,
              checkin_lat: s.checkin_lat ?? null,
              checkin_lng: s.checkin_lng ?? null,
              checkin_accuracy_m: s.checkin_accuracy_m ?? null,
              checkin_at: s.checkin_at || null,
              geofence_status: s.geofence_status || 'no_gps',
              distance_meters: s.distance_meters ?? null,
              is_public_verified: Boolean(s.is_public_verified),
              activity_log_json: JSON.stringify(s.activity_log || []),
              submitted_by: s.submitted_by || null,
              reviewed_by: s.reviewed_by || null,
              updated_at: nowIso,
            },
          }
        );
        return NextResponse.json({ ok: true, persisted: 'nhost' });
      }

      case 'upsert_gallery_item': {
        const g = body.item;
        await nhostGraphql(
          `mutation UpsertGallery($object: charity_gallery_m4_insert_input!) {
            insert_charity_gallery_m4_one(
              object: $object,
              on_conflict: {
                constraint: charity_gallery_m4_pkey,
                update_columns: [
                  title, category, unit_code, unit_name, activity_date,
                  location, impact_summary, image_url, is_featured,
                  source_submission_id, updated_at
                ]
              }
            ) { id }
          }`,
          {
            object: {
              id: g.id,
              title: g.title,
              category: g.category,
              unit_code: g.unit_code || null,
              unit_name: g.unit_name,
              activity_date: g.activity_date,
              location: g.location || null,
              impact_summary: g.impact_summary || null,
              image_url: g.image_url,
              is_featured: g.is_featured,
              source_submission_id: g.source_submission_id || null,
              updated_at: nowIso,
            },
          }
        );
        return NextResponse.json({ ok: true, persisted: 'nhost' });
      }

      case 'delete_gallery_item': {
        await nhostGraphql(
          `mutation DeleteGallery($id: String!) {
            delete_charity_gallery_m4_by_pk(id: $id) { id }
          }`,
          { id: body.id }
        );
        return NextResponse.json({ ok: true, persisted: 'nhost' });
      }

      case 'upsert_onboarding': {
        const r = body.record;
        await nhostGraphql(
          `mutation UpsertOnboarding($object: unit_onboarding_m4_insert_input!) {
            insert_unit_onboarding_m4_one(
              object: $object,
              on_conflict: {
                constraint: unit_onboarding_m4_pkey,
                update_columns: [
                  unit_name, is_onboarded, secretary_name, secretary_phone,
                  office_address, member_count_declared, bch_members_json,
                  sub_branches_json, onboarded_by, updated_at
                ]
              }
            ) { unit_code }
          }`,
          {
            object: {
              unit_code: r.unit_code,
              unit_name: r.unit_name,
              is_onboarded: r.is_onboarded,
              secretary_name: r.secretary_name || null,
              secretary_phone: r.secretary_phone || null,
              office_address: r.office_address || null,
              member_count_declared: r.member_count_declared || 0,
              bch_members_json: JSON.stringify(r.bch_members || []),
              sub_branches_json: JSON.stringify(r.sub_branches || []),
              onboarded_by: r.onboarded_by || null,
              updated_at: nowIso,
            },
          }
        );
        return NextResponse.json({ ok: true, persisted: 'nhost' });
      }

      case 'upsert_governance': {
        const g = body.record;
        await nhostGraphql(
          `mutation UpsertGov($object: governance_m4_insert_input!) {
            insert_governance_m4_one(
              object: $object,
              on_conflict: {
                constraint: governance_m4_pkey,
                update_columns: [
                  record_kind, title, status, unit_code, payload_json,
                  created_by, updated_at
                ]
              }
            ) { id }
          }`,
          {
            object: {
              id: g.id,
              record_kind: g.record_kind,
              title: g.title,
              status: g.status,
              unit_code: g.unit_code || null,
              payload_json: JSON.stringify(g.payload || {}),
              created_by: g.created_by || null,
              updated_at: nowIso,
            },
          }
        );
        return NextResponse.json({ ok: true, persisted: 'nhost' });
      }

      case 'upsert_social_post': {
        const p = body.post;
        await nhostGraphql(
          `mutation UpsertSocialPost($object: social_posts_m4_insert_input!) {
            insert_social_posts_m4_one(
              object: $object,
              on_conflict: {
                constraint: social_posts_m4_pkey,
                update_columns: [
                  author_code, author_name, author_unit, author_role,
                  category, title, content, image_url, location,
                  likes_json, comments_json, is_pinned, updated_at
                ]
              }
            ) { id }
          }`,
          {
            object: {
              id: p.id,
              author_code: p.author_code,
              author_name: p.author_name,
              author_unit: p.author_unit,
              author_role: p.author_role,
              category: p.category,
              title: p.title,
              content: p.content,
              image_url: p.image_url || null,
              location: p.location || null,
              likes_json: JSON.stringify(p.likes || []),
              comments_json: JSON.stringify(p.comments || []),
              is_pinned: Boolean(p.is_pinned),
              created_at: p.created_at || nowIso,
              updated_at: nowIso,
            },
          }
        );
        return NextResponse.json({ ok: true, persisted: 'nhost' });
      }

      case 'delete_social_post': {
        await nhostGraphql(
          `mutation DeleteSocialPost($id: String!) {
            delete_social_posts_m4_by_pk(id: $id) { id }
          }`,
          { id: body.id }
        );
        return NextResponse.json({ ok: true, persisted: 'nhost' });
      }

      default:
        return NextResponse.json({ ok: false, error: 'Unsupported action' }, { status: 400 });
    }
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : 'M4 Nhost sync failed',
      },
      { status: 500 }
    );
  }
}
