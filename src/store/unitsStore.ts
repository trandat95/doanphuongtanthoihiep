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
  dbSource: 'nhost' | 'local';
  dbRegion: string;
  dbHydrated: boolean;
  dbSyncing: boolean;
  lastSyncError: string | null;
  hydrateFromNhost: (force?: boolean) => Promise<void>;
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

let inFlightHydration: Promise<void> | null = null;

async function syncToNhost(
  payload: Record<string, unknown>,
  set: (partial: Partial<UnitsState>) => void
) {
  if (typeof window === 'undefined') return;
  set({ dbSyncing: true, lastSyncError: null });
  try {
    const res = await fetch('/api/units-state', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { ok?: boolean; persisted?: string; error?: string };
    if (!res.ok || data.ok === false) {
      throw new Error(data.error || `HTTP ${res.status}`);
    }
    set({
      dbSyncing: false,
      dbSource: data.persisted === 'nhost' ? 'nhost' : 'local',
      lastSyncError: null,
    });
  } catch (err) {
    set({
      dbSyncing: false,
      lastSyncError: err instanceof Error ? err.message : 'Lỗi đồng bộ Nhost',
    });
  }
}

export const useUnitsStore = create<UnitsState>()(
  persist(
    (set, get) => ({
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
      dbSource: 'local',
      dbRegion: process.env.NEXT_PUBLIC_NHOST_REGION || 'ap-southeast-1',
      dbHydrated: false,
      dbSyncing: false,
      lastSyncError: null,
      hydrateFromNhost: async (force = false) => {
        if (typeof window === 'undefined') return;
        if (!force && get().dbHydrated) return;
        if (inFlightHydration) return inFlightHydration;

        inFlightHydration = (async () => {
          set({ dbSyncing: true, lastSyncError: null });
          try {
            const res = await fetch('/api/units-state', { cache: 'no-store' });
            const data = (await res.json()) as {
              source?: 'nhost' | 'fallback';
              region?: string;
              unitOverrides?: Record<string, UnitOverride>;
              paidUnitDues?: Record<string, boolean>;
              members?: UnionMember[];
              sisterProgress?: Record<string, SisterProgressEntry>;
              loans?: NhcsxhLoanRecord[];
              error?: string;
            };
            if (!res.ok) {
              throw new Error(data.error || `HTTP ${res.status}`);
            }
            if (data.source === 'nhost') {
              set({
                unitOverrides: data.unitOverrides ?? {},
                paidUnitDues: data.paidUnitDues ?? {},
                members:
                  data.members && data.members.length > 0 ? data.members : get().members,
                sisterProgress:
                  data.sisterProgress && Object.keys(data.sisterProgress).length > 0
                    ? data.sisterProgress
                    : get().sisterProgress,
                loans: data.loans && data.loans.length > 0 ? data.loans : get().loans,
                dbSource: 'nhost',
                dbRegion: data.region || 'ap-southeast-1',
                dbHydrated: true,
                dbSyncing: false,
                lastSyncError: null,
              });
            } else {
              set({
                dbSource: 'local',
                dbHydrated: true,
                dbSyncing: false,
              });
            }
          } catch (err) {
            set({
              dbHydrated: true,
              dbSyncing: false,
              lastSyncError: err instanceof Error ? err.message : 'Không thể kết nối Nhost',
            });
          } finally {
            inFlightHydration = null;
          }
        })();

        return inFlightHydration;
      },
      addMember: (member) => {
        const newMember: UnionMember = {
          ...member,
          id: `mem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        };
        set((state) => ({
          members: [newMember, ...state.members],
        }));
        void syncToNhost({ action: 'upsert_members', members: [newMember] }, set);
      },
      importMembers: (items) => {
        const now = Date.now();
        const newMembers: UnionMember[] = items.map((m, i) => ({
          ...m,
          id: `mem_imp_${now}_${i}`,
        }));
        set((state) => ({
          members: [...newMembers, ...state.members],
        }));
        if (newMembers.length > 0) {
          void syncToNhost({ action: 'upsert_members', members: newMembers }, set);
        }
      },
      updateMember: (memberId, patch) => {
        set((state) => ({
          members: state.members.map((m) =>
            m.id === memberId ? { ...m, ...patch } : m
          ),
        }));
        void syncToNhost({ action: 'update_member_patch', memberId, patch }, set);
      },
      toggleMemberDues: (memberId) => {
        const current = get().members.find((m) => m.id === memberId);
        const nextPaid = current ? !current.dues_paid : true;
        set((state) => ({
          members: state.members.map((m) =>
            m.id === memberId ? { ...m, dues_paid: !m.dues_paid } : m
          ),
        }));
        void syncToNhost(
          { action: 'update_member_patch', memberId, patch: { dues_paid: nextPaid } },
          set
        );
      },
      togglePaperBookSync: (memberId) => {
        const current = get().members.find((m) => m.id === memberId);
        const nextSynced = current ? !current.paper_book_synced : true;
        set((state) => ({
          members: state.members.map((m) =>
            m.id === memberId ? { ...m, paper_book_synced: !m.paper_book_synced } : m
          ),
        }));
        void syncToNhost(
          {
            action: 'update_member_patch',
            memberId,
            patch: { paper_book_synced: nextSynced },
          },
          set
        );
      },
      updateMemberStatus: (memberId, status) => {
        set((state) => ({
          members: state.members.map((m) =>
            m.id === memberId ? { ...m, status } : m
          ),
        }));
        void syncToNhost(
          { action: 'update_member_patch', memberId, patch: { status } },
          set
        );
      },
      toggleUnitDuesPaid: (unitCode) => {
        const nextPaid = !get().paidUnitDues[unitCode];
        set((state) => ({
          paidUnitDues: {
            ...state.paidUnitDues,
            [unitCode]: nextPaid,
          },
        }));
        void syncToNhost(
          {
            action: 'set_unit_dues_bulk',
            entries: [{ unitCode, paid: nextPaid }],
          },
          set
        );
      },
      setBulkUnitDuesPaid: (unitCodes, paid) => {
        set((state) => {
          const next = { ...state.paidUnitDues };
          unitCodes.forEach((code) => {
            next[code] = paid;
          });
          return { paidUnitDues: next };
        });
        if (unitCodes.length > 0) {
          void syncToNhost(
            {
              action: 'set_unit_dues_bulk',
              entries: unitCodes.map((unitCode) => ({ unitCode, paid })),
            },
            set
          );
        }
      },
      setBulkMembersDuesPaid: (memberIds, paid) => {
        set((state) => {
          const idSet = new Set(memberIds);
          return {
            members: state.members.map((m) =>
              idSet.has(m.id) ? { ...m, dues_paid: paid } : m
            ),
          };
        });
        if (memberIds.length > 0) {
          void syncToNhost(
            { action: 'bulk_members_patch', memberIds, patch: { dues_paid: paid } },
            set
          );
        }
      },
      setBulkMembersPaperSynced: (memberIds, synced) => {
        set((state) => {
          const idSet = new Set(memberIds);
          return {
            members: state.members.map((m) =>
              idSet.has(m.id) ? { ...m, paper_book_synced: synced } : m
            ),
          };
        });
        if (memberIds.length > 0) {
          void syncToNhost(
            {
              action: 'bulk_members_patch',
              memberIds,
              patch: { paper_book_synced: synced },
            },
            set
          );
        }
      },
      updateUnitInfo: (unitCode, patch) => {
        set((state) => ({
          unitOverrides: {
            ...state.unitOverrides,
            [unitCode]: {
              ...(state.unitOverrides[unitCode] ?? {}),
              ...patch,
            },
          },
        }));
        void syncToNhost({ action: 'upsert_unit_override', unitCode, patch }, set);
      },
      updateSisterProgress: (docCode, entry) => {
        set((state) => ({
          sisterProgress: {
            ...state.sisterProgress,
            [docCode]: entry,
          },
        }));
        void syncToNhost(
          {
            action: 'upsert_sister_progress',
            docCode,
            status: entry.status,
            note: entry.note,
          },
          set
        );
      },
    }),
    {
      name: 'tth-youth-units-v1',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        members: state.members,
        paidUnitDues: state.paidUnitDues,
        loans: state.loans,
        unitOverrides: state.unitOverrides,
        sisterProgress: state.sisterProgress,
      }),
    }
  )
);
