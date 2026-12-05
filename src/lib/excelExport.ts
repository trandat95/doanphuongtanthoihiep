import * as XLSX from 'xlsx';
import type { UnionMember } from '@/types/database';

export function exportRowsToExcel(
  sheetName: string,
  fileName: string,
  rows: Array<Record<string, string | number | boolean>>
) {
  const safeRows = rows.length > 0 ? rows : [{ 'Thông báo': 'Không có dữ liệu' }];
  const worksheet = XLSX.utils.json_to_sheet(safeRows);

  const keys = Object.keys(safeRows[0]);
  worksheet['!cols'] = keys.map((key) => {
    const maxLen = Math.max(
      key.length,
      ...safeRows.map((row) => String(row[key] ?? '').length)
    );
    return { wch: Math.min(Math.max(maxLen + 3, 12), 48) };
  });

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 31));
  XLSX.writeFile(workbook, fileName.endsWith('.xlsx') ? fileName : `${fileName}.xlsx`);
}

export function downloadMembersTemplate(defaultUnitCode = 'TTH.CD.KP01') {
  exportRowsToExcel('MauDoanVien', 'mau-import-doan-vien-tth.xlsx', [
    {
      'Họ và tên': 'Nguyễn Văn An',
      'Mã đơn vị': defaultUnitCode,
      'Số thẻ Đoàn': 'TTH-2026-0501',
      'Ngày sinh': '2004-05-19',
      'Giới tính': 'Nam',
      'SĐT': '0901234567',
      'Đảng viên': 'Không',
      'Đoàn phí': 'Đã nộp',
    },
  ]);
}

export async function parseMembersFromExcelFile(
  file: File,
  fallbackUnitCode: string,
  forceUnitCode?: string
): Promise<Array<Omit<UnionMember, 'id'>>> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
  if (!firstSheet) return [];

  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet, {
    defval: '',
  });

  const today = new Date().toISOString().slice(0, 10);
  const parsed: Array<Omit<UnionMember, 'id'>> = [];

  for (const row of rawRows) {
    const name = String(
      row['Họ và tên'] ?? row['Ho ten'] ?? row['full_name'] ?? row['Tên'] ?? ''
    ).trim();
    if (!name) continue;

    const rawUnit = String(
      row['Mã đơn vị'] ?? row['Ma don vi'] ?? row['unit_code'] ?? fallbackUnitCode
    ).trim();
    const unitCode = forceUnitCode ? forceUnitCode : rawUnit || fallbackUnitCode;

    const rawGender = String(row['Giới tính'] ?? row['gender'] ?? 'Nam').toLowerCase();
    const gender: 'Nam' | 'Nữ' = rawGender.includes('nữ') || rawGender.includes('nu') ? 'Nữ' : 'Nam';

    const rawParty = String(row['Đảng viên'] ?? row['is_party_member'] ?? '').toLowerCase();
    const isParty = rawParty === 'có' || rawParty === 'co' || rawParty === 'true' || rawParty === 'x';

    const rawDues = String(row['Đoàn phí'] ?? row['dues_paid'] ?? 'Đã nộp').toLowerCase();
    const duesPaid = !rawDues.includes('chưa') && !rawDues.includes('chua') && rawDues !== 'false';

    parsed.push({
      full_name: name,
      dob: String(row['Ngày sinh'] ?? row['dob'] ?? '2004-01-01').trim() || '2004-01-01',
      gender,
      unit_code: unitCode,
      card_no:
        String(row['Số thẻ Đoàn'] ?? row['card_no'] ?? '').trim() ||
        `TTH-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      join_date: today,
      is_party_member: isParty,
      is_outstanding: false,
      paper_book_synced: false,
      dues_paid: duesPaid,
      status: 'Đang sinh hoạt',
      phone: String(row['SĐT'] ?? row['phone'] ?? '').trim(),
    });
  }

  return parsed;
}
