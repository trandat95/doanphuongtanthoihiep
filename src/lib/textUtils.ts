export function normalizeVi(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

/**
 * Abbreviates lengthy unit prefixes ("Chi đoàn..." -> "CĐ...") so unit numbers
 * and school names remain visible on narrow mobile tables instead of truncating.
 */
export function abbreviateUnitName(name: string): string {
  return (name || '')
    .replace(/^Chi đoàn Giáo viên Trường\s+/i, 'CĐ GV ')
    .replace(/^Chi đoàn Trường\s+/i, 'CĐ Trường ')
    .replace(/^Chi đoàn\s+/i, 'CĐ ')
    .replace(/^Liên đội Trường\s+/i, 'LĐ ')
    .replace(/^Liên đội\s+/i, 'LĐ ')
    .replace(/^Đoàn Trường\s+/i, 'ĐT ')
    .trim();
}
