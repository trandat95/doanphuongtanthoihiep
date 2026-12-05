import { NextRequest, NextResponse } from 'next/server';
import { getNhostConfig, nhostGraphql } from '@/lib/nhostServer';
import { hashPassword, verifyPassword } from '@/lib/authCrypto';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const config = getNhostConfig();
  if (!config.configured) {
    return NextResponse.json(
      { ok: false, error: 'Chưa cấu hình Nhost Postgres.' },
      { status: 503 }
    );
  }

  try {
    const body = (await req.json()) as {
      username?: string;
      currentPassword?: string;
      newPassword?: string;
    };

    const username = (body.username || '').trim().toLowerCase();
    const currentPassword = body.currentPassword || '';
    const newPassword = body.newPassword || '';

    if (!username || !currentPassword || !newPassword) {
      return NextResponse.json(
        { ok: false, error: 'Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới.' },
        { status: 400 }
      );
    }

    if (newPassword.length < 6) {
      return NextResponse.json(
        { ok: false, error: 'Mật khẩu mới phải có ít nhất 6 ký tự.' },
        { status: 400 }
      );
    }

    const res = await nhostGraphql<{
      auth_users_m4_by_pk: { username: string; password_hash: string; is_active: boolean } | null;
    }>(
      `query GetUserPass($username: String!) {
        auth_users_m4_by_pk(username: $username) {
          username
          password_hash
          is_active
        }
      }`,
      { username }
    );

    const row = res.auth_users_m4_by_pk;
    if (!row) {
      return NextResponse.json(
        { ok: false, error: 'Không tìm thấy tài khoản trên hệ thống.' },
        { status: 404 }
      );
    }

    if (!verifyPassword(currentPassword, row.password_hash)) {
      return NextResponse.json(
        { ok: false, error: 'Mật khẩu hiện tại không chính xác.' },
        { status: 401 }
      );
    }

    await nhostGraphql(
      `mutation UpdateOwnPassword($username: String!, $hash: String!, $now: timestamptz!) {
        update_auth_users_m4_by_pk(
          pk_columns: { username: $username }
          _set: {
            password_hash: $hash
            must_change_password: false
            updated_at: $now
          }
        ) {
          username
        }
      }`,
      {
        username,
        hash: hashPassword(newPassword),
        now: new Date().toISOString(),
      }
    );

    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : 'Đổi mật khẩu thất bại' },
      { status: 500 }
    );
  }
}
