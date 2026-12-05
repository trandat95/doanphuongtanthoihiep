import { NextRequest, NextResponse } from 'next/server';
import { getNhostConfig, nhostGraphql } from '@/lib/nhostServer';
import { DEFAULT_USER_PASSWORD, hashPassword } from '@/lib/authCrypto';

export const dynamic = 'force-dynamic';

interface SafeAuthUserRow {
  username: string;
  unit_code: string;
  full_name: string;
  role_code: string;
  position: string;
  unit_name: string;
  block: string;
  phone: string | null;
  email: string | null;
  must_change_password: boolean;
  is_active: boolean;
  last_login_at: string | null;
  updated_at: string;
}

async function verifyAdminActor(actorUsername: string): Promise<boolean> {
  if (!actorUsername) return false;
  const res = await nhostGraphql<{
    auth_users_m4_by_pk: { username: string; role_code: string; is_active: boolean } | null;
  }>(
    `query CheckAdmin($username: String!) {
      auth_users_m4_by_pk(username: $username) {
        username
        role_code
        is_active
      }
    }`,
    { username: actorUsername.toLowerCase() }
  );
  const actor = res.auth_users_m4_by_pk;
  if (!actor || !actor.is_active) return false;
  if (actor.username.toLowerCase() === 'pbttt') return false;
  return actor.role_code === 'TT' || actor.role_code === 'BTV';
}

export async function GET() {
  const config = getNhostConfig();
  if (!config.configured) {
    return NextResponse.json({ ok: false, users: [] }, { status: 503 });
  }

  try {
    const data = await nhostGraphql<{ auth_users_m4: SafeAuthUserRow[] }>(`
      query ListSafeAuthUsers {
        auth_users_m4(order_by: [{ block: asc }, { username: asc }]) {
          username
          unit_code
          full_name
          role_code
          position
          unit_name
          block
          phone
          email
          must_change_password
          is_active
          last_login_at
          updated_at
        }
      }
    `);
    return NextResponse.json({ ok: true, users: data.auth_users_m4 });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : 'Failed to list users' },
      { status: 500 }
    );
  }
}

type AdminActionBody =
  | { action: 'reset_password'; actorUsername: string; targetUsername: string }
  | { action: 'set_password'; actorUsername: string; targetUsername: string; newPassword: string }
  | { action: 'toggle_active'; actorUsername: string; targetUsername: string; isActive: boolean }
  | {
      action: 'update_user';
      actorUsername: string;
      targetUsername: string;
      fullName: string;
      roleCode: string;
      position: string;
      phone?: string;
    }
  | {
      action: 'create_user';
      actorUsername: string;
      username: string;
      unitCode: string;
      fullName: string;
      roleCode: string;
      position: string;
      unitName: string;
      block: string;
      phone?: string;
      password?: string;
    };

export async function POST(req: NextRequest) {
  const config = getNhostConfig();
  if (!config.configured) {
    return NextResponse.json({ ok: false, error: 'Nhost not configured' }, { status: 503 });
  }

  try {
    const body = (await req.json()) as AdminActionBody;
    const isAdmin = await verifyAdminActor(body.actorUsername);
    if (!isAdmin) {
      return NextResponse.json(
        {
          ok: false,
          error:
            'Chỉ Bí thư, Phó Bí thư & Ban Thường vụ (cấp trực tiếp điều hành) mới có quyền chỉnh sửa/reset tài khoản.',
        },
        { status: 403 }
      );
    }

    const now = new Date().toISOString();

    switch (body.action) {
      case 'reset_password': {
        await nhostGraphql(
          `mutation ResetPass($username: String!, $hash: String!, $now: timestamptz!) {
            update_auth_users_m4_by_pk(
              pk_columns: { username: $username }
              _set: {
                password_hash: $hash
                must_change_password: true
                updated_at: $now
              }
            ) { username }
          }`,
          {
            username: body.targetUsername.toLowerCase(),
            hash: hashPassword(DEFAULT_USER_PASSWORD),
            now,
          }
        );
        return NextResponse.json({ ok: true, message: `Đã reset mật khẩu về ${DEFAULT_USER_PASSWORD}` });
      }

      case 'set_password': {
        if (!body.newPassword || body.newPassword.length < 6) {
          return NextResponse.json(
            { ok: false, error: 'Mật khẩu mới phải tối thiểu 6 ký tự.' },
            { status: 400 }
          );
        }
        await nhostGraphql(
          `mutation AdminSetPass($username: String!, $hash: String!, $now: timestamptz!) {
            update_auth_users_m4_by_pk(
              pk_columns: { username: $username }
              _set: {
                password_hash: $hash
                must_change_password: false
                updated_at: $now
              }
            ) { username }
          }`,
          {
            username: body.targetUsername.toLowerCase(),
            hash: hashPassword(body.newPassword),
            now,
          }
        );
        return NextResponse.json({ ok: true, message: 'Đã cập nhật mật khẩu mới' });
      }

      case 'toggle_active': {
        await nhostGraphql(
          `mutation ToggleActive($username: String!, $active: Boolean!, $now: timestamptz!) {
            update_auth_users_m4_by_pk(
              pk_columns: { username: $username }
              _set: { is_active: $active, updated_at: $now }
            ) { username }
          }`,
          {
            username: body.targetUsername.toLowerCase(),
            active: Boolean(body.isActive),
            now,
          }
        );
        return NextResponse.json({ ok: true });
      }

      case 'update_user': {
        await nhostGraphql(
          `mutation UpdateUserMeta(
            $username: String!, $fullName: String!, $roleCode: String!,
            $position: String!, $phone: String, $now: timestamptz!
          ) {
            update_auth_users_m4_by_pk(
              pk_columns: { username: $username }
              _set: {
                full_name: $fullName
                role_code: $roleCode
                position: $position
                phone: $phone
                updated_at: $now
              }
            ) { username }
          }`,
          {
            username: body.targetUsername.toLowerCase(),
            fullName: body.fullName.trim(),
            roleCode: body.roleCode,
            position: body.position.trim(),
            phone: (body.phone || '').trim(),
            now,
          }
        );
        return NextResponse.json({ ok: true });
      }

      case 'create_user': {
        const cleanUsername = body.username.trim().toLowerCase().replace(/[^a-z0-9._-]/g, '');
        if (!cleanUsername || cleanUsername.length < 3) {
          return NextResponse.json(
            { ok: false, error: 'Tên đăng nhập tối thiểu 3 ký tự (chữ thường, số, ., _).' },
            { status: 400 }
          );
        }
        const passPlain = body.password && body.password.length >= 6 ? body.password : DEFAULT_USER_PASSWORD;
        await nhostGraphql(
          `mutation CreateAuthUser($object: auth_users_m4_insert_input!) {
            insert_auth_users_m4_one(
              object: $object,
              on_conflict: {
                constraint: auth_users_m4_pkey,
                update_columns: [full_name, role_code, position, unit_name, block, phone, updated_at]
              }
            ) { username }
          }`,
          {
            object: {
              username: cleanUsername,
              unit_code: body.unitCode.trim().toUpperCase() || cleanUsername.toUpperCase(),
              full_name: body.fullName.trim(),
              role_code: body.roleCode,
              position: body.position.trim(),
              unit_name: body.unitName.trim() || body.fullName.trim(),
              block: body.block,
              phone: (body.phone || '').trim(),
              password_hash: hashPassword(passPlain),
              must_change_password: passPlain === DEFAULT_USER_PASSWORD,
              is_active: true,
              updated_at: now,
            },
          }
        );
        return NextResponse.json({ ok: true, username: cleanUsername });
      }

      default:
        return NextResponse.json({ ok: false, error: 'Unsupported action' }, { status: 400 });
    }
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : 'Admin update failed' },
      { status: 500 }
    );
  }
}
