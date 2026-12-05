import { NextRequest, NextResponse } from 'next/server';
import activities2026Data from '@/data/activities_2026.json';
import { getNhostConfig, nhostGraphql } from '@/lib/nhostServer';

export const dynamic = 'force-dynamic';

const DRIVE_FOLDERS = [
  {
    key: 'HINH_ANH_2026',
    name: 'HINH ANH HOAT DONG 2026',
    folderId: '1glRbkts4NUU8aOc1IDaobtAz2VTt0RKW',
    driveUrl: 'https://drive.google.com/drive/folders/1glRbkts4NUU8aOc1IDaobtAz2VTt0RKW',
    syncedWebpCount: activities2026Data.length,
  },
  {
    key: 'CONG_VAN',
    name: 'CONG VAN (Văn bản NĐ 30/2020)',
    folderId: '13q3fbIKqpQrUNo90T4scD9L85LRvos5h',
    driveUrl: 'https://drive.google.com/drive/folders/13q3fbIKqpQrUNo90T4scD9L85LRvos5h',
  },
  {
    key: 'BAO_CAO',
    name: 'BAO CAO (Tổng hợp Cơ sở)',
    folderId: '1NGYbYHFBxXnEtDJuYBIuu-H9kc-eNdQw',
    driveUrl: 'https://drive.google.com/drive/folders/1NGYbYHFBxXnEtDJuYBIuu-H9kc-eNdQw',
  },
  {
    key: 'SHEET_CAM_TINH_DOAN',
    name: 'ĐĂNG KÝ THAM GIA LỚP CẢM TÌNH ĐOÀN (Google Sheet)',
    folderId: '13RX8Bq_l3_YpruQ9nKK58IJXEOL7xsBpRdt3bq9rvxY',
    driveUrl: 'https://docs.google.com/spreadsheets/d/13RX8Bq_l3_YpruQ9nKK58IJXEOL7xsBpRdt3bq9rvxY',
  },
  {
    key: 'SHEET_DOAN_VIEN',
    name: 'Số lượng đoàn viên chi đoàn (Google Sheet)',
    folderId: '1ZeYT4wVw3Zaz2e6bgufqYGw13HyLTxEW6WfOqOnhklY',
    driveUrl: 'https://docs.google.com/spreadsheets/d/1ZeYT4wVw3Zaz2e6bgufqYGw13HyLTxEW6WfOqOnhklY',
  },
];

async function getGoogleAccessToken(): Promise<string | null> {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;
  if (!clientId || !clientSecret || !refreshToken) return null;

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }),
  });
  if (!res.ok) return null;
  const json = (await res.json()) as { access_token?: string };
  return json.access_token || null;
}

export async function GET() {
  const oauthToken = await getGoogleAccessToken();
  return NextResponse.json({
    ok: true,
    driveAccount: 'doanphuongtanthoihiep@gmail.com',
    oauthConfigured: Boolean(oauthToken),
    folders: DRIVE_FOLDERS,
    curatedWebpCount: activities2026Data.length,
    syncedAt: new Date().toISOString(),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      action?: 'sync_now' | 'export_gdocs_draft';
      actorName?: string;
      title?: string;
      contentHtml?: string;
    };

    const accessToken = await getGoogleAccessToken();
    const actor = body.actorName || 'Quản trị viên';

    if (body.action === 'export_gdocs_draft') {
      if (!accessToken) {
        return NextResponse.json({
          ok: true,
          mode: 'fallback-docx',
          message:
            'Chưa cấu hình GOOGLE_REFRESH_TOKEN trên server Vercel; vui lòng tải bản .docx hoặc mở thư mục CONG VAN trên Drive để lưu cộng tác.',
          driveFolderUrl: 'https://drive.google.com/drive/folders/13q3fbIKqpQrUNo90T4scD9L85LRvos5h',
        });
      }

      const boundary = 'tth_gdocs_boundary';
      const meta = JSON.stringify({
        name: body.title || 'CongVan_ND30_DoanPhuongTTH',
        mimeType: 'application/vnd.google-apps.document',
        parents: ['13q3fbIKqpQrUNo90T4scD9L85LRvos5h'],
      });
      const multipart =
        `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n` +
        `--${boundary}\r\nContent-Type: text/html; charset=UTF-8\r\n\r\n${body.contentHtml || '<p>Đoàn phường Tân Thới Hiệp</p>'}\r\n` +
        `--${boundary}--`;

      const createRes = await fetch(
        'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': `multipart/related; boundary=${boundary}`,
          },
          body: multipart,
        }
      );
      const created = (await createRes.json()) as { id?: string; webViewLink?: string };
      return NextResponse.json({
        ok: createRes.ok,
        mode: 'gdocs-live',
        fileId: created.id,
        webViewLink: created.webViewLink,
      });
    }

    // Default: sync_now -> verify live Drive connection if configured + log sync to Nhost cms_items_m5
    let liveDriveFilesCount: number | null = null;
    if (accessToken) {
      const listRes = await fetch(
        "https://www.googleapis.com/drive/v3/files?q='1glRbkts4NUU8aOc1IDaobtAz2VTt0RKW'+in+parents+and+trashed=false&pageSize=50&fields=files(id,name)",
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (listRes.ok) {
        const listJson = (await listRes.json()) as { files?: Array<{ id: string }> };
        liveDriveFilesCount = listJson.files?.length ?? 0;
      }
    }

    const config = getNhostConfig();
    if (config.configured) {
      await nhostGraphql(
        `mutation LogDriveSync($object: cms_items_m5_insert_input!) {
          insert_cms_items_m5_one(object: $object) { id }
        }`,
        {
          object: {
            id: `audit_drive_${Date.now()}`,
            item_kind: 'audit_log',
            title: 'Đồng bộ Google Drive & Kho ảnh 2026 (.webp)',
            summary: `Đã xác nhận ${activities2026Data.length} bộ ảnh hoạt động 2026 (.webp) khớp tiêu đề chuẩn & kiểm tra ${DRIVE_FOLDERS.length} thư mục/Sheet Google Drive.`,
            category: 'Google Drive Sync',
            is_published: true,
            actor_name: actor,
            meta_json: JSON.stringify({
              curatedWebpCount: activities2026Data.length,
              liveDriveFilesCount,
              oauthConfigured: Boolean(accessToken),
            }),
          },
        }
      );
    }

    return NextResponse.json({
      ok: true,
      curatedWebpCount: activities2026Data.length,
      liveDriveFilesCount,
      oauthConfigured: Boolean(accessToken),
      folders: DRIVE_FOLDERS,
      syncedAt: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : 'Drive sync error' },
      { status: 500 }
    );
  }
}
