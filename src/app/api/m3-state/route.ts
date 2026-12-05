import { NextRequest, NextResponse } from 'next/server';
import { getNhostConfig, nhostGraphql } from '@/lib/nhostServer';

export const dynamic = 'force-dynamic';

export interface CustomDocumentRecord {
  id: string;
  doc_number: string;
  doc_type: string;
  date: string;
  title: string;
  scope: 'Công khai' | 'Nội bộ';
  summary: string;
  body_content: string;
  recipients: string;
  signer_name: string;
  signer_title: string;
  format_style: 'doan' | 'hanhchinh';
  drive_url?: string;
  created_by?: string;
  updated_at?: string;
}

export interface CustomMapLocationRecord {
  id: string;
  name: string;
  category: string;
  address: string;
  description?: string;
  representative?: string;
  lat: number;
  lng: number;
  unit_code?: string;
  image_data_url?: string;
  created_by?: string;
  updated_at?: string;
}

interface M3QueryResult {
  documents_custom: Array<{
    id: string;
    doc_number: string;
    doc_type: string;
    date: string;
    title: string;
    scope: string;
    summary: string | null;
    body_content: string | null;
    recipients: string | null;
    signer_name: string | null;
    signer_title: string | null;
    format_style: string;
    drive_url: string | null;
    created_by: string | null;
    updated_at: string;
  }>;
  map_locations_custom: Array<{
    id: string;
    name: string;
    category: string;
    address: string;
    description: string | null;
    representative: string | null;
    lat: number;
    lng: number;
    unit_code: string | null;
    image_data_url: string | null;
    created_by: string | null;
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
    const data = await nhostGraphql<M3QueryResult>(`
      query GetM3State {
        documents_custom(order_by: { updated_at: desc }) {
          id
          doc_number
          doc_type
          date
          title
          scope
          summary
          body_content
          recipients
          signer_name
          signer_title
          format_style
          drive_url
          created_by
          updated_at
        }
        map_locations_custom(order_by: { updated_at: desc }) {
          id
          name
          category
          address
          description
          representative
          lat
          lng
          unit_code
          image_data_url
          created_by
          updated_at
        }
      }
    `);

    const customDocs: CustomDocumentRecord[] = data.documents_custom.map((d) => ({
      id: d.id,
      doc_number: d.doc_number,
      doc_type: d.doc_type,
      date: d.date,
      title: d.title,
      scope: d.scope === 'Nội bộ' ? 'Nội bộ' : 'Công khai',
      summary: d.summary || '',
      body_content: d.body_content || '',
      recipients: d.recipients || '',
      signer_name: d.signer_name || 'Phạm Hữu Lộc',
      signer_title: d.signer_title || 'BÍ THƯ',
      format_style: d.format_style === 'hanhchinh' ? 'hanhchinh' : 'doan',
      drive_url: d.drive_url || undefined,
      created_by: d.created_by || undefined,
      updated_at: d.updated_at,
    }));

    const customLocations: CustomMapLocationRecord[] = data.map_locations_custom.map((l) => ({
      id: l.id,
      name: l.name,
      category: l.category,
      address: l.address,
      description: l.description || undefined,
      representative: l.representative || undefined,
      lat: Number(l.lat),
      lng: Number(l.lng),
      unit_code: l.unit_code || undefined,
      image_data_url: l.image_data_url || undefined,
      created_by: l.created_by || undefined,
      updated_at: l.updated_at,
    }));

    return NextResponse.json({
      source: 'nhost',
      configured: true,
      region: config.region,
      customDocs,
      customLocations,
      syncedAt: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      {
        source: 'fallback',
        configured: true,
        region: config.region,
        error: error instanceof Error ? error.message : 'Failed to fetch M3 Nhost state',
      },
      { status: 500 }
    );
  }
}

type M3SyncPayload =
  | {
      action: 'upsert_document';
      doc: CustomDocumentRecord;
    }
  | {
      action: 'delete_document';
      id: string;
    }
  | {
      action: 'upsert_location';
      location: CustomMapLocationRecord;
    }
  | {
      action: 'delete_location';
      id: string;
    };

export async function POST(req: NextRequest) {
  const config = getNhostConfig();
  if (!config.configured) {
    return NextResponse.json({ ok: true, persisted: 'local-only' });
  }

  try {
    const body = (await req.json()) as M3SyncPayload;
    const nowIso = new Date().toISOString();

    switch (body.action) {
      case 'upsert_document': {
        const d = body.doc;
        await nhostGraphql(
          `mutation UpsertDocument($object: documents_custom_insert_input!) {
            insert_documents_custom_one(
              object: $object,
              on_conflict: {
                constraint: documents_custom_pkey,
                update_columns: [
                  doc_number, doc_type, date, title, scope, summary, body_content,
                  recipients, signer_name, signer_title, format_style, drive_url,
                  created_by, updated_at
                ]
              }
            ) {
              id
            }
          }`,
          {
            object: {
              id: d.id,
              doc_number: d.doc_number,
              doc_type: d.doc_type,
              date: d.date,
              title: d.title,
              scope: d.scope,
              summary: d.summary || null,
              body_content: d.body_content || null,
              recipients: d.recipients || null,
              signer_name: d.signer_name || null,
              signer_title: d.signer_title || null,
              format_style: d.format_style || 'doan',
              drive_url: d.drive_url || null,
              created_by: d.created_by || null,
              updated_at: nowIso,
            },
          }
        );
        return NextResponse.json({ ok: true, persisted: 'nhost' });
      }

      case 'delete_document': {
        await nhostGraphql(
          `mutation DeleteDocument($id: String!) {
            delete_documents_custom_by_pk(id: $id) {
              id
            }
          }`,
          { id: body.id }
        );
        return NextResponse.json({ ok: true, persisted: 'nhost' });
      }

      case 'upsert_location': {
        const l = body.location;
        await nhostGraphql(
          `mutation UpsertLocation($object: map_locations_custom_insert_input!) {
            insert_map_locations_custom_one(
              object: $object,
              on_conflict: {
                constraint: map_locations_custom_pkey,
                update_columns: [
                  name, category, address, description, representative,
                  lat, lng, unit_code, image_data_url, created_by, updated_at
                ]
              }
            ) {
              id
            }
          }`,
          {
            object: {
              id: l.id,
              name: l.name,
              category: l.category,
              address: l.address,
              description: l.description || null,
              representative: l.representative || null,
              lat: l.lat,
              lng: l.lng,
              unit_code: l.unit_code || null,
              image_data_url: l.image_data_url || null,
              created_by: l.created_by || null,
              updated_at: nowIso,
            },
          }
        );
        return NextResponse.json({ ok: true, persisted: 'nhost' });
      }

      case 'delete_location': {
        await nhostGraphql(
          `mutation DeleteLocation($id: String!) {
            delete_map_locations_custom_by_pk(id: $id) {
              id
            }
          }`,
          { id: body.id }
        );
        return NextResponse.json({ ok: true, persisted: 'nhost' });
      }

      default:
        return NextResponse.json({ ok: false, error: 'Unsupported M3 action' }, { status: 400 });
    }
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : 'M3 Nhost sync failed',
      },
      { status: 500 }
    );
  }
}
