import { NextRequest, NextResponse } from 'next/server';
import { getNhostConfig, nhostGraphql } from '@/lib/nhostServer';
import type { NhcsxhLoanRecord, UnionMember } from '@/types/database';

export const dynamic = 'force-dynamic';

interface UnitOverrideRow {
  unit_code: string;
  secretary_name: string | null;
  secretary_phone: string | null;
  member_count: number | null;
  congress_time: string | null;
  congress_location: string | null;
  address: string | null;
  avatar_data_url: string | null;
}

interface UnitDuesRow {
  unit_code: string;
  paid: boolean;
}

interface UnionMemberRow {
  id: string;
  full_name: string;
  dob: string | null;
  gender: string | null;
  unit_code: string;
  card_no: string | null;
  join_date: string | null;
  is_party_member: boolean;
  is_outstanding: boolean;
  paper_book_synced: boolean;
  dues_paid: boolean;
  status: string;
  phone: string | null;
}

interface SisterProgressRow {
  doc_code: string;
  status: string;
  note: string | null;
}

interface LoanRow {
  id: string;
  borrower_name: string;
  unit_code: string;
  amount_vnd: number | string;
  purpose: string | null;
  disbursed_at: string | null;
  status: string;
}

interface FullStateQueryResult {
  unit_overrides: UnitOverrideRow[];
  unit_dues_status: UnitDuesRow[];
  union_members: UnionMemberRow[];
  sister_progress: SisterProgressRow[];
  nhcsxh_loans: LoanRow[];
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
    const data = await nhostGraphql<FullStateQueryResult>(`
      query GetUnitsState {
        unit_overrides {
          unit_code
          secretary_name
          secretary_phone
          member_count
          congress_time
          congress_location
          address
          avatar_data_url
        }
        unit_dues_status {
          unit_code
          paid
        }
        union_members(order_by: { updated_at: desc }) {
          id
          full_name
          dob
          gender
          unit_code
          card_no
          join_date
          is_party_member
          is_outstanding
          paper_book_synced
          dues_paid
          status
          phone
        }
        sister_progress {
          doc_code
          status
          note
        }
        nhcsxh_loans(order_by: { id: asc }) {
          id
          borrower_name
          unit_code
          amount_vnd
          purpose
          disbursed_at
          status
        }
      }
    `);

    const unitOverrides: Record<string, Record<string, string | number>> = {};
    for (const row of data.unit_overrides) {
      const entry: Record<string, string | number> = {};
      if (row.secretary_name !== null) entry.secretaryName = row.secretary_name;
      if (row.secretary_phone !== null) entry.secretaryPhone = row.secretary_phone;
      if (row.member_count !== null) entry.memberCount = row.member_count;
      if (row.congress_time !== null) entry.congressTime = row.congress_time;
      if (row.congress_location !== null) entry.congressLocation = row.congress_location;
      if (row.address !== null) entry.address = row.address;
      if (row.avatar_data_url !== null) entry.avatarDataUrl = row.avatar_data_url;
      unitOverrides[row.unit_code] = entry;
    }

    const paidUnitDues: Record<string, boolean> = {};
    for (const row of data.unit_dues_status) {
      paidUnitDues[row.unit_code] = row.paid;
    }

    const members: UnionMember[] = data.union_members.map((m) => ({
      id: m.id,
      full_name: m.full_name,
      dob: m.dob || '2003-01-01',
      gender: m.gender === 'Nữ' ? 'Nữ' : 'Nam',
      unit_code: m.unit_code,
      card_no: m.card_no || '',
      join_date: m.join_date || '2026-03-26',
      is_party_member: Boolean(m.is_party_member),
      is_outstanding: Boolean(m.is_outstanding),
      paper_book_synced: Boolean(m.paper_book_synced),
      dues_paid: Boolean(m.dues_paid),
      status:
        m.status === 'Chuyển đi' || m.status === 'Trưởng thành Đoàn'
          ? m.status
          : 'Đang sinh hoạt',
      phone: m.phone || '',
    }));

    const sisterProgress: Record<string, { status: string; note: string }> = {};
    for (const row of data.sister_progress) {
      sisterProgress[row.doc_code] = {
        status: row.status,
        note: row.note || '',
      };
    }

    const loans: NhcsxhLoanRecord[] = data.nhcsxh_loans.map((l) => ({
      id: l.id,
      borrower_name: l.borrower_name,
      unit_code: l.unit_code,
      amount_vnd: Number(l.amount_vnd) || 0,
      purpose: l.purpose || '',
      updated_at: l.disbursed_at || '',
      status:
        l.status === 'Đang giải ngân' || l.status === 'Đã tất toán'
          ? l.status
          : 'Đang dư nợ',
    }));

    return NextResponse.json({
      source: 'nhost',
      configured: true,
      region: config.region,
      unitOverrides,
      paidUnitDues,
      members,
      sisterProgress,
      loans,
      syncedAt: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      {
        source: 'fallback',
        configured: true,
        region: config.region,
        error: error instanceof Error ? error.message : 'Failed to fetch Nhost state',
      },
      { status: 500 }
    );
  }
}

type SyncPayload =
  | {
      action: 'upsert_unit_override';
      unitCode: string;
      patch: {
        secretaryName?: string;
        secretaryPhone?: string;
        memberCount?: number;
        congressTime?: string;
        congressLocation?: string;
        address?: string;
        avatarDataUrl?: string;
      };
    }
  | {
      action: 'set_unit_dues_bulk';
      entries: Array<{ unitCode: string; paid: boolean }>;
    }
  | {
      action: 'upsert_members';
      members: UnionMember[];
    }
  | {
      action: 'update_member_patch';
      memberId: string;
      patch: Partial<Omit<UnionMember, 'id'>>;
    }
  | {
      action: 'bulk_members_patch';
      memberIds: string[];
      patch: { dues_paid?: boolean; paper_book_synced?: boolean };
    }
  | {
      action: 'upsert_sister_progress';
      docCode: string;
      status: string;
      note: string;
    };

export async function POST(req: NextRequest) {
  const config = getNhostConfig();
  if (!config.configured) {
    return NextResponse.json({ ok: true, persisted: 'local-only' });
  }

  try {
    const body = (await req.json()) as SyncPayload;
    const nowIso = new Date().toISOString();

    switch (body.action) {
      case 'upsert_unit_override': {
        const obj: Record<string, unknown> = {
          unit_code: body.unitCode,
          updated_at: nowIso,
        };
        const updateColumns: string[] = ['updated_at'];

        if (body.patch.secretaryName !== undefined) {
          obj.secretary_name = body.patch.secretaryName;
          updateColumns.push('secretary_name');
        }
        if (body.patch.secretaryPhone !== undefined) {
          obj.secretary_phone = body.patch.secretaryPhone;
          updateColumns.push('secretary_phone');
        }
        if (body.patch.memberCount !== undefined) {
          obj.member_count = body.patch.memberCount;
          updateColumns.push('member_count');
        }
        if (body.patch.congressTime !== undefined) {
          obj.congress_time = body.patch.congressTime;
          updateColumns.push('congress_time');
        }
        if (body.patch.congressLocation !== undefined) {
          obj.congress_location = body.patch.congressLocation;
          updateColumns.push('congress_location');
        }
        if (body.patch.address !== undefined) {
          obj.address = body.patch.address;
          updateColumns.push('address');
        }
        if (body.patch.avatarDataUrl !== undefined) {
          obj.avatar_data_url = body.patch.avatarDataUrl;
          updateColumns.push('avatar_data_url');
        }

        await nhostGraphql(
          `mutation UpsertUnitOverride($object: unit_overrides_insert_input!, $updateColumns: [unit_overrides_update_column!]!) {
            insert_unit_overrides_one(
              object: $object,
              on_conflict: { constraint: unit_overrides_pkey, update_columns: $updateColumns }
            ) {
              unit_code
            }
          }`,
          { object: obj, updateColumns }
        );
        return NextResponse.json({ ok: true, persisted: 'nhost' });
      }

      case 'set_unit_dues_bulk': {
        const objects = body.entries.map((e) => ({
          unit_code: e.unitCode,
          paid: Boolean(e.paid),
          updated_at: nowIso,
        }));
        await nhostGraphql(
          `mutation UpsertUnitDues($objects: [unit_dues_status_insert_input!]!) {
            insert_unit_dues_status(
              objects: $objects,
              on_conflict: { constraint: unit_dues_status_pkey, update_columns: [paid, updated_at] }
            ) {
              affected_rows
            }
          }`,
          { objects }
        );
        return NextResponse.json({ ok: true, persisted: 'nhost' });
      }

      case 'upsert_members': {
        const objects = body.members.map((m) => ({
          id: m.id,
          full_name: m.full_name,
          dob: m.dob,
          gender: m.gender,
          unit_code: m.unit_code,
          card_no: m.card_no,
          join_date: m.join_date,
          is_party_member: m.is_party_member,
          is_outstanding: m.is_outstanding,
          paper_book_synced: m.paper_book_synced,
          dues_paid: m.dues_paid,
          status: m.status,
          phone: m.phone,
          updated_at: nowIso,
        }));
        await nhostGraphql(
          `mutation UpsertMembers($objects: [union_members_insert_input!]!) {
            insert_union_members(
              objects: $objects,
              on_conflict: {
                constraint: union_members_pkey,
                update_columns: [
                  full_name, dob, gender, unit_code, card_no, join_date,
                  is_party_member, is_outstanding, paper_book_synced,
                  dues_paid, status, phone, updated_at
                ]
              }
            ) {
              affected_rows
            }
          }`,
          { objects }
        );
        return NextResponse.json({ ok: true, persisted: 'nhost' });
      }

      case 'update_member_patch': {
        await nhostGraphql(
          `mutation UpdateMemberByPk($id: String!, $set: union_members_set_input!) {
            update_union_members_by_pk(pk_columns: { id: $id }, _set: $set) {
              id
            }
          }`,
          {
            id: body.memberId,
            set: { ...body.patch, updated_at: nowIso },
          }
        );
        return NextResponse.json({ ok: true, persisted: 'nhost' });
      }

      case 'bulk_members_patch': {
        if (body.memberIds.length === 0) {
          return NextResponse.json({ ok: true, persisted: 'nhost' });
        }
        await nhostGraphql(
          `mutation BulkUpdateMembers($ids: [String!]!, $set: union_members_set_input!) {
            update_union_members(where: { id: { _in: $ids } }, _set: $set) {
              affected_rows
            }
          }`,
          {
            ids: body.memberIds,
            set: { ...body.patch, updated_at: nowIso },
          }
        );
        return NextResponse.json({ ok: true, persisted: 'nhost' });
      }

      case 'upsert_sister_progress': {
        await nhostGraphql(
          `mutation UpsertSisterProgress($object: sister_progress_insert_input!) {
            insert_sister_progress_one(
              object: $object,
              on_conflict: { constraint: sister_progress_pkey, update_columns: [status, note, updated_at] }
            ) {
              doc_code
            }
          }`,
          {
            object: {
              doc_code: body.docCode,
              status: body.status,
              note: body.note,
              updated_at: nowIso,
            },
          }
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
        error: error instanceof Error ? error.message : 'Sync failed',
      },
      { status: 500 }
    );
  }
}
