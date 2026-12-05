import { NextRequest, NextResponse } from 'next/server';
import { getNhostConfig, nhostGraphql } from '@/lib/nhostServer';
import { verifyPassword } from '@/lib/authCrypto';
import type { RoleCode } from '@/types/database';

export const dynamic = 'force-dynamic';

interface AuthUserRow {
  username: string;
  unit_code: string;
  full_name: string;
  role_code: string;
  position: string;
  unit_name: string;
  block: string;
  phone: string | null;
  email: string | null;
  password_hash: string;
  must_change_password: boolean;
  is_active: boolean;
}

const ROLE_NAMES: Record<RoleCode, string> = {
  GUEST: 'Khách xem công khai',
  CD: 'Chi đoàn trực thuộc',
  LD: 'Liên đội trực thuộc',
  UBKT: 'Ủy ban Kiểm tra Đoàn phường',
  BCH: 'Ban Chấp hành Đoàn phường',
  BTV: 'Ban Thường vụ — Quản lý Vận hành',
  TT: 'Thường trực / Lãnh đạo — Quản lý Vận hành',
};

export async function POST(req: NextRequest) {
  const config = getNhostConfig();
  if (!config.configured) {
    return NextResponse.json(
      { ok: false, error: 'Chưa cấu hình kết nối Nhost Postgres.' },
      { status: 503 }
    );
  }

  try {
    const body = (await req.json()) as { identifier?: string; password?: string };
    const rawId = (body.identifier || '').trim();
    const rawPass = body.password || '';

    if (!rawId || !rawPass) {
      return NextResponse.json(
        { ok: false, error: 'Vui lòng nhập đầy đủ Tên đăng nhập và Mật khẩu.' },
        { status: 400 }
      );
    }

    const lower = rawId.toLowerCase();
    const upper = rawId.toUpperCase();

    const data = await nhostGraphql<{ auth_users_m4: AuthUserRow[] }>(
      `query FindAuthUser($lower: String!, $upper: String!) {
        auth_users_m4(
          where: {
            _or: [
              { username: { _eq: $lower } }
              { unit_code: { _eq: $upper } }
              { email: { _ilike: $lower } }
            ]
          }
          limit: 1
        ) {
          username
          unit_code
          full_name
          role_code
          position
          unit_name
          block
          phone
          email
          password_hash
          must_change_password
          is_active
        }
      }`,
      { lower, upper }
    );

    const row = data.auth_users_m4[0];
    if (!row) {
      return NextResponse.json(
        {
          ok: false,
          error:
            'Không tìm thấy tài khoản. VD tên đăng nhập: cdkp1, cdkp2, pbttt, bithudoan, btv_04, cdthptnhc, ldthnt.',
        },
        { status: 401 }
      );
    }

    if (!row.is_active) {
      return NextResponse.json(
        {
          ok: false,
          error: 'Tài khoản này đang bị tạm khóa. Vui lòng liên hệ Ban Thường vụ / Admin để mở khóa.',
        },
        { status: 403 }
      );
    }

    if (!verifyPassword(rawPass, row.password_hash)) {
      return NextResponse.json(
        { ok: false, error: 'Mật khẩu không đúng. (Mật khẩu mặc định ban đầu là 123456)' },
        { status: 401 }
      );
    }

    const nowIso = new Date().toISOString();
    await nhostGraphql(
      `mutation TouchLastLogin($username: String!, $now: timestamptz!) {
        update_auth_users_m4_by_pk(
          pk_columns: { username: $username }
          _set: { last_login_at: $now }
        ) {
          username
        }
      }`,
      { username: row.username, now: nowIso }
    );

    const roleCode = (row.role_code as RoleCode) || 'CD';
    return NextResponse.json({
      ok: true,
      mustChangePassword: Boolean(row.must_change_password),
      user: {
        id: row.username,
        username: row.username,
        code: row.unit_code,
        name: row.full_name,
        role: roleCode,
        roleName: ROLE_NAMES[roleCode] || roleCode,
        position: row.position,
        unitName: row.unit_name,
        block: row.block,
        phone: row.phone || undefined,
        email: row.email || undefined,
        mustChangePassword: Boolean(row.must_change_password),
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : 'Lỗi xác thực máy chủ',
      },
      { status: 500 }
    );
  }
}
