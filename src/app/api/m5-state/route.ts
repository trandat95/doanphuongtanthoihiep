import { NextRequest, NextResponse } from 'next/server';
import { getNhostConfig, nhostGraphql } from '@/lib/nhostServer';
import type {
  AwardGroupM5,
  AwardNominationM5,
  CmsItemM5,
  EmulationCriteriaBreakdown,
  EmulationRecordM5,
  EmulationTeamWorkData,
  EventAttendanceLogEntry,
  EventItemM5,
  EventRegistrationEntry,
} from '@/types/m5';

export const dynamic = 'force-dynamic';

function safeParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

interface M5QueryResult {
  events_m5: Array<{
    id: string;
    title: string;
    event_date: string;
    location: string;
    scope: string;
    max_teams: number;
    qr_token: string;
    qr_expires_at: string | null;
    allow_guest_reg: boolean;
    allow_unit_reg: boolean;
    registrations_json: string;
    attendance_logs_json: string;
    created_by: string | null;
    updated_at: string;
  }>;
  emulation_m5: Array<{
    id: string;
    unit_code: string;
    unit_name: string;
    block: string;
    self_score: number;
    approved_score: number;
    bonus_score: number;
    penalty_score: number;
    criteria_json: string;
    team_work_json: string;
    rank_label: string;
    status: string;
    reviewer_note: string | null;
    updated_at: string;
  }>;
  awards_m5: Array<{
    id: string;
    award_group: string;
    nominee_name: string;
    unit_code: string | null;
    unit_name: string;
    school_or_block: string | null;
    rank_tier: string | null;
    achievement_summary: string | null;
    status: string;
    reviewed_by: string | null;
    updated_at: string;
  }>;
  cms_items_m5: Array<{
    id: string;
    item_kind: string;
    title: string;
    summary: string | null;
    category: string;
    image_url: string | null;
    is_published: boolean;
    actor_name: string | null;
    meta_json: string;
    created_at: string;
    updated_at: string;
  }>;
}

export async function GET() {
  const config = getNhostConfig();
  if (!config.configured) {
    return NextResponse.json({ source: 'fallback', configured: false });
  }

  try {
    const data = await nhostGraphql<M5QueryResult>(`
      query GetM5State {
        events_m5(order_by: { event_date: asc }) {
          id title event_date location scope max_teams qr_token qr_expires_at
          allow_guest_reg allow_unit_reg registrations_json attendance_logs_json
          created_by updated_at
        }
        emulation_m5(order_by: [{ approved_score: desc }, { self_score: desc }]) {
          id unit_code unit_name block self_score approved_score bonus_score
          penalty_score criteria_json team_work_json rank_label status
          reviewer_note updated_at
        }
        awards_m5(order_by: { updated_at: desc }) {
          id award_group nominee_name unit_code unit_name school_or_block
          rank_tier achievement_summary status reviewed_by updated_at
        }
        cms_items_m5(order_by: { created_at: desc }) {
          id item_kind title summary category image_url is_published
          actor_name meta_json created_at updated_at
        }
      }
    `);

    const events: EventItemM5[] = data.events_m5.map((e) => ({
      id: e.id,
      title: e.title,
      event_date: e.event_date,
      location: e.location,
      scope: e.scope === 'Nội bộ' ? 'Nội bộ' : 'Công khai',
      max_teams: Number(e.max_teams) || 55,
      qr_token: e.qr_token,
      qr_expires_at: e.qr_expires_at || undefined,
      allow_guest_reg: Boolean(e.allow_guest_reg),
      allow_unit_reg: Boolean(e.allow_unit_reg),
      registrations: safeParse<EventRegistrationEntry[]>(e.registrations_json, []),
      attendance_logs: safeParse<EventAttendanceLogEntry[]>(e.attendance_logs_json, []),
      created_by: e.created_by || undefined,
      updated_at: e.updated_at,
    }));

    const emulationRecords: EmulationRecordM5[] = data.emulation_m5.map((m) => ({
      id: m.id,
      unit_code: m.unit_code,
      unit_name: m.unit_name,
      block: m.block,
      self_score: Number(m.self_score) || 0,
      approved_score: Number(m.approved_score) || 0,
      bonus_score: Number(m.bonus_score) || 0,
      penalty_score: Number(m.penalty_score) || 0,
      criteria: safeParse<EmulationCriteriaBreakdown>(m.criteria_json, {
        politicalEdu: 16,
        movement: 16,
        charity: 16,
        digital: 16,
        memberDev: 16,
      }),
      team_work: safeParse<EmulationTeamWorkData>(m.team_work_json, {}),
      rank_label: (m.rank_label as EmulationRecordM5['rank_label']) || 'Khá',
      status: (m.status as EmulationRecordM5['status']) || 'Chưa tự chấm',
      reviewer_note: m.reviewer_note || undefined,
      updated_at: m.updated_at,
    }));

    const awards: AwardNominationM5[] = data.awards_m5.map((a) => ({
      id: a.id,
      award_group: (a.award_group as AwardGroupM5) || 'Bằng khen Thành Đoàn',
      nominee_name: a.nominee_name,
      unit_code: a.unit_code || undefined,
      unit_name: a.unit_name,
      school_or_block: a.school_or_block || undefined,
      rank_tier: a.rank_tier || undefined,
      achievement_summary: a.achievement_summary || '',
      status: (a.status as AwardNominationM5['status']) || 'Đề xuất',
      reviewed_by: a.reviewed_by || undefined,
      updated_at: a.updated_at,
    }));

    const cmsItems: CmsItemM5[] = data.cms_items_m5.map((c) => ({
      id: c.id,
      item_kind: (c.item_kind as CmsItemM5['item_kind']) || 'article',
      title: c.title,
      summary: c.summary || '',
      category: c.category,
      image_url: c.image_url || undefined,
      is_published: Boolean(c.is_published),
      actor_name: c.actor_name || undefined,
      meta: safeParse<Record<string, unknown>>(c.meta_json, {}),
      created_at: c.created_at,
      updated_at: c.updated_at,
    }));

    return NextResponse.json({
      source: 'nhost',
      configured: true,
      events,
      emulationRecords,
      awards,
      cmsItems,
      syncedAt: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      {
        source: 'fallback',
        configured: true,
        error: error instanceof Error ? error.message : 'M5 fetch failed',
      },
      { status: 500 }
    );
  }
}

type M5Action =
  | { action: 'upsert_event'; event: EventItemM5 }
  | { action: 'upsert_emulation'; record: EmulationRecordM5 }
  | { action: 'upsert_award'; award: AwardNominationM5 }
  | { action: 'delete_award'; id: string }
  | { action: 'upsert_cms'; item: CmsItemM5 }
  | { action: 'delete_cms'; id: string };

export async function POST(req: NextRequest) {
  const config = getNhostConfig();
  if (!config.configured) {
    return NextResponse.json({ ok: true, persisted: 'local-only' });
  }

  try {
    const body = (await req.json()) as M5Action;
    const nowIso = new Date().toISOString();

    switch (body.action) {
      case 'upsert_event': {
        const e = body.event;
        await nhostGraphql(
          `mutation UpsertEventM5($object: events_m5_insert_input!) {
            insert_events_m5_one(
              object: $object,
              on_conflict: {
                constraint: events_m5_pkey,
                update_columns: [
                  title, event_date, location, scope, max_teams, qr_token, qr_expires_at,
                  allow_guest_reg, allow_unit_reg, registrations_json, attendance_logs_json,
                  created_by, updated_at
                ]
              }
            ) { id }
          }`,
          {
            object: {
              id: e.id,
              title: e.title,
              event_date: e.event_date,
              location: e.location,
              scope: e.scope,
              max_teams: e.max_teams,
              qr_token: e.qr_token,
              qr_expires_at: e.qr_expires_at || null,
              allow_guest_reg: e.allow_guest_reg,
              allow_unit_reg: e.allow_unit_reg,
              registrations_json: JSON.stringify(e.registrations || []),
              attendance_logs_json: JSON.stringify(e.attendance_logs || []),
              created_by: e.created_by || null,
              updated_at: nowIso,
            },
          }
        );
        return NextResponse.json({ ok: true, persisted: 'nhost' });
      }

      case 'upsert_emulation': {
        const m = body.record;
        await nhostGraphql(
          `mutation UpsertEmuM5($object: emulation_m5_insert_input!) {
            insert_emulation_m5_one(
              object: $object,
              on_conflict: {
                constraint: emulation_m5_pkey,
                update_columns: [
                  unit_code, unit_name, block, self_score, approved_score, bonus_score,
                  penalty_score, criteria_json, team_work_json, rank_label, status,
                  reviewer_note, updated_at
                ]
              }
            ) { id }
          }`,
          {
            object: {
              id: m.id,
              unit_code: m.unit_code,
              unit_name: m.unit_name,
              block: m.block,
              self_score: m.self_score,
              approved_score: m.approved_score,
              bonus_score: m.bonus_score,
              penalty_score: m.penalty_score,
              criteria_json: JSON.stringify(m.criteria || {}),
              team_work_json: JSON.stringify(m.team_work || {}),
              rank_label: m.rank_label,
              status: m.status,
              reviewer_note: m.reviewer_note || null,
              updated_at: nowIso,
            },
          }
        );
        return NextResponse.json({ ok: true, persisted: 'nhost' });
      }

      case 'upsert_award': {
        const a = body.award;
        await nhostGraphql(
          `mutation UpsertAwardM5($object: awards_m5_insert_input!) {
            insert_awards_m5_one(
              object: $object,
              on_conflict: {
                constraint: awards_m5_pkey,
                update_columns: [
                  award_group, nominee_name, unit_code, unit_name, school_or_block,
                  rank_tier, achievement_summary, status, reviewed_by, updated_at
                ]
              }
            ) { id }
          }`,
          {
            object: {
              id: a.id,
              award_group: a.award_group,
              nominee_name: a.nominee_name,
              unit_code: a.unit_code || null,
              unit_name: a.unit_name,
              school_or_block: a.school_or_block || null,
              rank_tier: a.rank_tier || null,
              achievement_summary: a.achievement_summary || null,
              status: a.status,
              reviewed_by: a.reviewed_by || null,
              updated_at: nowIso,
            },
          }
        );
        return NextResponse.json({ ok: true, persisted: 'nhost' });
      }

      case 'delete_award': {
        await nhostGraphql(
          `mutation DelAwardM5($id: String!) { delete_awards_m5_by_pk(id: $id) { id } }`,
          { id: body.id }
        );
        return NextResponse.json({ ok: true, persisted: 'nhost' });
      }

      case 'upsert_cms': {
        const c = body.item;
        await nhostGraphql(
          `mutation UpsertCmsM5($object: cms_items_m5_insert_input!) {
            insert_cms_items_m5_one(
              object: $object,
              on_conflict: {
                constraint: cms_items_m5_pkey,
                update_columns: [
                  item_kind, title, summary, category, image_url, is_published,
                  actor_name, meta_json, updated_at
                ]
              }
            ) { id }
          }`,
          {
            object: {
              id: c.id,
              item_kind: c.item_kind,
              title: c.title,
              summary: c.summary || null,
              category: c.category,
              image_url: c.image_url || null,
              is_published: Boolean(c.is_published),
              actor_name: c.actor_name || null,
              meta_json: JSON.stringify(c.meta || {}),
              updated_at: nowIso,
            },
          }
        );
        return NextResponse.json({ ok: true, persisted: 'nhost' });
      }

      case 'delete_cms': {
        await nhostGraphql(
          `mutation DelCmsM5($id: String!) { delete_cms_items_m5_by_pk(id: $id) { id } }`,
          { id: body.id }
        );
        return NextResponse.json({ ok: true, persisted: 'nhost' });
      }

      default:
        return NextResponse.json({ ok: false, error: 'Unsupported M5 action' }, { status: 400 });
    }
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : 'M5 Nhost sync failed' },
      { status: 500 }
    );
  }
}
