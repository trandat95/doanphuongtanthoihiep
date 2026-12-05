import rawDb from '@/data/database.json';
import type { DatabaseSchema, KpiTarget, RoleCode } from '@/types/database';

export const db = rawDb as unknown as DatabaseSchema;

export function getRoleInfo(roleCode: RoleCode) {
  return db.rbac_roles.find((r) => r.role_code === roleCode) ?? db.rbac_roles[0];
}

/**
 * Extracts a numeric completion percentage from a KPI `rate` string
 * (e.g., "100%", "400%", "102.5% / 100%", "Đạt và vượt").
 */
export function parseKpiPercent(kpi: KpiTarget): number {
  if (kpi.rate.toLowerCase().includes('đạt và vượt')) {
    return 115;
  }
  const match = kpi.rate.match(/(\d+(?:\.\d+)?)/);
  if (!match) return 100;
  return Number.parseFloat(match[1]);
}
