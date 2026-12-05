'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { db } from '@/lib/database';
import type { NhcsxhLoanRecord, UnionMember } from '@/types/database';

export interface UnitOverride {
  secretaryName?: string;
  secretaryPhone?: string;
  memberCount?: number;
  congressTime?: string;
  congressLocation?: string;
  address?: string;
  avatarDataUrl?: string;
}

export type SisterProgressStatus = 'Chưa triển khai' | 'Đang phối hợp' | 'Hoàn thành';

export interface SisterProgressEntry {
  status: SisterProgressStatus;
  note: string;
}

function buildSeedMembers(): UnionMember[] {
  const kpMembers: UnionMember[] = db.units.khu_pho_branches
    .slice(0, 10)
    .map((kp, idx) => ({
      id: `mem_kp_${kp.kp_number}`,
      full_name: kp.secretary.name,
      dob: kp.secretary.dob || '2003-01-01',
      gender: kp.secretary.gender === 'Nữ' ? 'Nữ' : 'Nam',
      unit_code: kp.code,
      card_no: `TTH-2026-${String(idx + 1).padStart(4, '0')}`,
      join_date: '2020-03-26',
      is_party_member: kp.secretary.political_level.toLowerCase().includes('đảng'),
      is_outstanding: true,
      paper_book_synced: true,
      dues_paid: idx % 3 !== 2,
      status: 'Đang sinh hoạt',
      phone: kp.secretary.phone || '',
    }));

  const extraSchoolAndDn: UnionMember[] = [
    {
      id: 'mem_bch_hue',
      full_name: 'Nguyễn Thị Huế',
      dob: '1994-12-31',
      gender: 'Nữ',
      unit_code: 'TTH.CD.THLVT',
      card_no: 'TTH-2026-0101',
      join_date: '2012-03-26',
      is_party_member: true,
      is_outstanding: true,
      paper_book_synced: true,
      dues_paid: true,
      status: 'Đang sinh hoạt',
      phone: '0931144508',
    },
    {
      id: 'mem_dn_luon',
      full_name: 'Nguyễn Ngọc Luôn',
      dob: '1997-05-15',
      gender: 'Nam',
      unit_code: 'TTH.DT.THIENLOC',
      card_no: 'TTH-2026-0201',
      join_date: '2015-05-19',
      is_party_member: true,
      is_outstanding: true,
      paper_book_synced: true,
      dues_paid: true,
      status: 'Đang sinh hoạt',
      phone: '',
    },
  ];

  return [...kpMembers, ...extraSchoolAndDn];
}

const SEED_LOANS: NhcsxhLoanRecord[] = [
  {
    id: 'loan_01',
    borrower_name: 'Nguyễn Văn Minh',
    unit_code: 'TTH.CD.KP03',
    amount_vnd: 100000000,
    purpose: 'Mở rộng xưởng gia công cơ khí nhỏ',
    status: 'Đang dư nợ',
    updated_at: '2026-12-01',
  },
  {
    id: 'loan_02',
    borrower_name: 'Trần Thị Ngọc Ánh',
    unit_code: 'TTH.CD.KP13',
    amount_vnd: 80000000,
    purpose: 'Khởi nghiệp tiệm bánh & đồ uống thanh niên',
    status: 'Đang giải ngân',
    updated_at: '2026-12-03',
  },
  {
    id: 'loan_03',
    borrower_name: 'Lê Hoàng Phúc',
    unit_code: 'TTH.CD.KP24',
    amount_vnd: 100000000,
    purpose: 'Phát triển dịch vụ sửa chữa điện lạnh',
    status: 'Đang dư nợ',
    updated_at: '2026-11-28',
  },
];

const SEED_SISTER_PROGRESS: Record<string, SisterProgressEntry> = {
  'KHLT-ĐTN-NTT-TTH': { status: 'Đang phối hợp', note: 'Chuẩn bị ký kết 30/12/2026' },
  'KHLT-ĐTN-AGR-TTH': { status: 'Đang phối hợp', note: 'Rà soát 70 suất học bổng 7 Liên đội' },
  'KHLT-ĐTN-TA-TTH': { status: 'Chưa triển khai', note: 'Dự kiến khởi động Q1/2027' },
  'KHLT-ĐTN-APD-TTH': { status: 'Đang phối hợp', note: 'Khảo sát tuyến hẻm ánh sáng' },
  'KHLT-ĐTN-286-TTH': { status: 'Hoàn thành', note: 'Đã phối hợp Mùa hè số & CNX' },
  'KHLT-ĐTN-L77-TTH': { status: 'Đang phối hợp', note: 'Kế hoạch giao lưu quân dân 2027' },
  'KHLT-ĐTN-276-TTH': { status: 'Đang phối hợp', note: 'Phối hợp Ngày Chủ nhật xanh' },
};

interface UnitsState {
  members: UnionMember[];
  paidUnitDues: Record<string, boolean>;
  loans: NhcsxhLoanRecord[];
  unitOverrides: Record<string, UnitOverride>;
  sisterProgress: Record<string, SisterProgressEntry>;
  addMember: (member: Omit<UnionMember, 'id'>) => void;
  importMembers: (items: Array<Omit<UnionMember, 'id'>>) => void;
  updateMember: (memberId: string, patch: Partial<Omit<UnionMember, 'id'>>) => void;
  toggleMemberDues: (memberId: string) => void;
  togglePaperBookSync: (memberId: string) => void;
  updateMemberStatus: (memberId: string, status: UnionMember['status']) => void;
  toggleUnitDuesPaid: (unitCode: string) => void;
  setBulkUnitDuesPaid: (unitCodes: string[], paid: boolean) => void;
  setBulkMembersDuesPaid: (memberIds: string[], paid: boolean) => void;
  setBulkMembersPaperSynced: (memberIds: string[], synced: boolean) => void;
  updateUnitInfo: (unitCode: string, patch: UnitOverride) => void;
  updateSisterProgress: (docCode: string, entry: SisterProgressEntry) => void;
}

export const useUnitsStore = create<UnitsState>()(
  persist(
    (set) => ({
      members: buildSeedMembers(),
      paidUnitDues: {
        'TTH.CD.KP01': true,
        'TTH.CD.KP03': true,
        'TTH.CD.KP06': true,
        'TTH.CD.KP13': true,
        'TTH.CD.KP17': true,
        'TTH.CD.KP18': true,
        'TTH.CD.KP24': true,
        'TTH.CD.TTCUDVC': true,
        'TTH.CD.CONGAN': true,
        'TTH.CD.QUANSU': true,
      },
      loans: SEED_LOANS,
      unitOverrides: {},
      sisterProgress: SEED_SISTER_PROGRESS,
      addMember: (member) =>
        set((state) => ({
          members: [
            {
              ...member,
              id: `mem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            },
            ...state.members,
          ],
        })),
      importMembers: (items) =>
        set((state) => ({
          members: [
            ...items.map((m, i) => ({
              ...m,
              id: `mem_imp_${Date.now()}_${i}`,
            })),
            ...state.members,
          ],
        })),
      updateMember: (memberId, patch) =>
        set((state) => ({
          members: state.members.map((m) =>
            m.id === memberId ? { ...m, ...patch } : m
          ),
        })),
      toggleMemberDues: (memberId) =>
        set((state) => ({
          members: state.members.map((m) =>
            m.id === memberId ? { ...m, dues_paid: !m.dues_paid } : m
          ),
        })),
      togglePaperBookSync: (memberId) =>
        set((state) => ({
          members: state.members.map((m) =>
            m.id === memberId ? { ...m, paper_book_synced: !m.paper_book_synced } : m
          ),
        })),
      updateMemberStatus: (memberId, status) =>
        set((state) => ({
          members: state.members.map((m) =>
            m.id === memberId ? { ...m, status } : m
          ),
        })),
      toggleUnitDuesPaid: (unitCode) =>
        set((state) => ({
          paidUnitDues: {
            ...state.paidUnitDues,
            [unitCode]: !state.paidUnitDues[unitCode],
          },
        })),
      setBulkUnitDuesPaid: (unitCodes, paid) =>
        set((state) => {
          const next = { ...state.paidUnitDues };
          unitCodes.forEach((code) => {
            next[code] = paid;
          });
          return { paidUnitDues: next };
        }),
      setBulkMembersDuesPaid: (memberIds, paid) =>
        set((state) => {
          const idSet = new Set(memberIds);
          return {
            members: state.members.map((m) =>
              idSet.has(m.id) ? { ...m, dues_paid: paid } : m
            ),
          };
        }),
      setBulkMembersPaperSynced: (memberIds, synced) =>
        set((state) => {
          const idSet = new Set(memberIds);
          return {
            members: state.members.map((m) =>
              idSet.has(m.id) ? { ...m, paper_book_synced: synced } : m
            ),
          };
        }),
      updateUnitInfo: (unitCode, patch) =>
        set((state) => ({
          unitOverrides: {
            ...state.unitOverrides,
            [unitCode]: {
              ...(state.unitOverrides[unitCode] ?? {}),
              ...patch,
            },
          },
        })),
      updateSisterProgress: (docCode, entry) =>
        set((state) => ({
          sisterProgress: {
            ...state.sisterProgress,
            [docCode]: entry,
          },
        })),
    }),
    {
      name: 'tth-youth-units-v1',
      storage: createJSONStorage(() => localStorage),
    }
  )
);
