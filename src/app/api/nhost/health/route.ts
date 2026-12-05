import { NextResponse } from 'next/server';
import { getNhostConfig, nhostGraphql } from '@/lib/nhostServer';

export const dynamic = 'force-dynamic';

interface HealthAggregateResult {
  unit_overrides_aggregate: { aggregate: { count: number } };
  unit_dues_status_aggregate: { aggregate: { count: number } };
  union_members_aggregate: { aggregate: { count: number } };
  sister_progress_aggregate: { aggregate: { count: number } };
  nhcsxh_loans_aggregate: { aggregate: { count: number } };
  documents_custom_aggregate: { aggregate: { count: number } };
  map_locations_custom_aggregate: { aggregate: { count: number } };
  tasks_m4_aggregate: { aggregate: { count: number } };
  task_submissions_m4_aggregate: { aggregate: { count: number } };
  charity_gallery_m4_aggregate: { aggregate: { count: number } };
  governance_m4_aggregate: { aggregate: { count: number } };
  social_posts_m4_aggregate: { aggregate: { count: number } };
  auth_users_m4_aggregate: { aggregate: { count: number } };
  events_m5_aggregate: { aggregate: { count: number } };
  emulation_m5_aggregate: { aggregate: { count: number } };
  awards_m5_aggregate: { aggregate: { count: number } };
  cms_items_m5_aggregate: { aggregate: { count: number } };
}

export async function GET() {
  const config = getNhostConfig();
  if (!config.configured) {
    return NextResponse.json(
      {
        ok: false,
        configured: false,
        subdomain: config.subdomain,
        region: config.region,
        message: 'Nhost credentials are not configured on this runtime.',
      },
      { status: 200 }
    );
  }

  try {
    const data = await nhostGraphql<HealthAggregateResult>(`
      query HealthCheck {
        unit_overrides_aggregate { aggregate { count } }
        unit_dues_status_aggregate { aggregate { count } }
        union_members_aggregate { aggregate { count } }
        sister_progress_aggregate { aggregate { count } }
        nhcsxh_loans_aggregate { aggregate { count } }
        documents_custom_aggregate { aggregate { count } }
        map_locations_custom_aggregate { aggregate { count } }
        tasks_m4_aggregate { aggregate { count } }
        task_submissions_m4_aggregate { aggregate { count } }
        charity_gallery_m4_aggregate { aggregate { count } }
        governance_m4_aggregate { aggregate { count } }
        social_posts_m4_aggregate { aggregate { count } }
        auth_users_m4_aggregate { aggregate { count } }
        events_m5_aggregate { aggregate { count } }
        emulation_m5_aggregate { aggregate { count } }
        awards_m5_aggregate { aggregate { count } }
        cms_items_m5_aggregate { aggregate { count } }
      }
    `);

    return NextResponse.json({
      ok: true,
      configured: true,
      provider: 'Nhost Postgres',
      subdomain: config.subdomain,
      region: config.region,
      counts: {
        unit_overrides: data.unit_overrides_aggregate.aggregate.count,
        unit_dues_status: data.unit_dues_status_aggregate.aggregate.count,
        union_members: data.union_members_aggregate.aggregate.count,
        sister_progress: data.sister_progress_aggregate.aggregate.count,
        nhcsxh_loans: data.nhcsxh_loans_aggregate.aggregate.count,
        documents_custom: data.documents_custom_aggregate.aggregate.count,
        map_locations_custom: data.map_locations_custom_aggregate.aggregate.count,
        tasks_m4: data.tasks_m4_aggregate.aggregate.count,
        task_submissions_m4: data.task_submissions_m4_aggregate.aggregate.count,
        charity_gallery_m4: data.charity_gallery_m4_aggregate.aggregate.count,
        governance_m4: data.governance_m4_aggregate.aggregate.count,
        social_posts_m4: data.social_posts_m4_aggregate.aggregate.count,
        auth_users_m4: data.auth_users_m4_aggregate.aggregate.count,
        events_m5: data.events_m5_aggregate.aggregate.count,
        emulation_m5: data.emulation_m5_aggregate.aggregate.count,
        awards_m5: data.awards_m5_aggregate.aggregate.count,
        cms_items_m5: data.cms_items_m5_aggregate.aggregate.count,
      },
      checkedAt: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        configured: true,
        subdomain: config.subdomain,
        region: config.region,
        error: error instanceof Error ? error.message : 'Unknown Nhost error',
      },
      { status: 503 }
    );
  }
}
