import { normalizeVi } from '@/lib/textUtils';

const KP_AVATAR_MAP: Record<string, string> = Object.fromEntries(
  Array.from({ length: 26 }, (_, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    return [`TTH.CD.KP${num}`, `/images/avatars/kp-${num}.webp`];
  })
);

export const UNIT_AVATARS: Record<string, string> = {
  ...KP_AVATAR_MAP,
  'TTH.CD.THLVT': '/images/avatars/bch-hue.webp',
  'TTH.CD.THVTS': '/images/avatars/sch-thvts.webp',
  'TTH.CD.THNT': '/images/avatars/sch-thnt.webp',
  'TTH.CD.CONGAN': '/images/avatars/hcsn-congan.webp',
};

export const LEADERSHIP_AVATARS: Record<string, string> = {
  btv_02: '/images/avatars/btv-02.webp',
  btv_03: '/images/avatars/btv-03.webp',
  btv_04: '/images/avatars/btv-04.webp',
  'vo thi thuy duong': '/images/avatars/btv-02.webp',
  'huynh cong luan': '/images/avatars/btv-03.webp',
  'huynh cong thang': '/images/avatars/btv-04.webp',
  'nguyen thi hue': '/images/avatars/bch-hue.webp',
  'nguyen huu truong thi': '/images/avatars/kp-17.webp',
  'le trung kien': '/images/avatars/kp-18.webp',
  'vo tran lam': '/images/avatars/sch-thvts.webp',
  'do khoa bao ngoc': '/images/avatars/sch-thnt.webp',
  'dinh cong luan': '/images/avatars/hcsn-congan.webp',
  'nguyen thi thanh hien': '/images/avatars/ubkt-hien.webp',
};

export const NGTTB_AVATARS: Record<string, string> = {
  'NGT2026-THCS-00993': '/images/avatars/sch-thvts.webp',
  'NGT2026-THCS-01050': '/images/avatars/bch-hue.webp',
  'NGT2026-THCS-01012': '/images/avatars/sch-thnt.webp',
};

export const NGTTB_DRIVE_HOA_MAI_2 = [
  { code: '13', name: 'Phạm Thị Phượng', src: '/images/avatars/ngt-13.webp' },
  { code: '14', name: 'Nguyễn Thị Ngọc Thảo', src: '/images/avatars/ngt-14.webp' },
  { code: '15', name: 'Trương Thị Như Ý', src: '/images/avatars/ngt-15.webp' },
  { code: '16', name: 'Trần Thị Phương Mai', src: '/images/avatars/ngt-16.webp' },
  { code: '17', name: 'Nguyễn Thị Thu Thảo', src: '/images/avatars/ngt-17.webp' },
  { code: '18', name: 'Nguyễn Thị Linh Nhâm', src: '/images/avatars/ngt-18.webp' },
];

export function getUnitAvatar(unitCode: string, overrideUrl?: string): string | undefined {
  if (overrideUrl) return overrideUrl;
  return UNIT_AVATARS[unitCode.toUpperCase()];
}

export function getPersonAvatar(idOrName: string): string | undefined {
  const key = idOrName.toLowerCase().trim();
  if (LEADERSHIP_AVATARS[key]) return LEADERSHIP_AVATARS[key];
  const norm = normalizeVi(idOrName);
  return LEADERSHIP_AVATARS[norm];
}

export function getNgttbAvatar(code: string, name?: string): string | undefined {
  const byCode = NGTTB_AVATARS[code.toUpperCase()];
  if (byCode) return byCode;
  return name ? getPersonAvatar(name) : undefined;
}
