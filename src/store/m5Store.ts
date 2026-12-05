'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type {
  AwardNominationM5,
  CmsItemM5,
  EmulationRecordM5,
  EventItemM5,
} from '@/types/m5';

interface M5State {
  events: EventItemM5[];
  emulationRecords: EmulationRecordM5[];
  awards: AwardNominationM5[];
  cmsItems: CmsItemM5[];
  m5Hydrated: boolean;
  m5Syncing: boolean;
  hydrateFromNhost: (force?: boolean) => Promise<void>;
  upsertEvent: (event: EventItemM5) => void;
  upsertEmulation: (record: EmulationRecordM5) => void;
  upsertAward: (award: AwardNominationM5) => void;
  deleteAward: (id: string) => void;
  upsertCms: (item: CmsItemM5) => void;
  deleteCms: (id: string) => void;
  logAudit: (actorName: string, title: string, summary: string) => void;
}

let inFlightM5: Promise<void> | null = null;

async function syncM5(payload: Record<string, unknown>, set: (p: Partial<M5State>) => void) {
  if (typeof window === 'undefined') return;
  set({ m5Syncing: true });
  try {
    await fetch('/api/m5-state', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    // Keep optimistic Zustand state
  } finally {
    set({ m5Syncing: false });
  }
}

export const useM5Store = create<M5State>()(
  persist(
    (set, get) => ({
      events: [],
      emulationRecords: [],
      awards: [],
      cmsItems: [],
      m5Hydrated: false,
      m5Syncing: false,
      hydrateFromNhost: async (force = false) => {
        if (typeof window === 'undefined') return;
        if (!force && get().m5Hydrated) return;
        if (inFlightM5) return inFlightM5;
        inFlightM5 = (async () => {
          set({ m5Syncing: true });
          try {
            const res = await fetch('/api/m5-state', { cache: 'no-store' });
            const data = (await res.json()) as {
              source?: string;
              events?: EventItemM5[];
              emulationRecords?: EmulationRecordM5[];
              awards?: AwardNominationM5[];
              cmsItems?: CmsItemM5[];
            };
            if (res.ok && data.source === 'nhost') {
              set({
                events: data.events ?? [],
                emulationRecords: data.emulationRecords ?? [],
                awards: data.awards ?? [],
                cmsItems: data.cmsItems ?? [],
                m5Hydrated: true,
                m5Syncing: false,
              });
            } else {
              set({ m5Hydrated: true, m5Syncing: false });
            }
          } catch {
            set({ m5Hydrated: true, m5Syncing: false });
          } finally {
            inFlightM5 = null;
          }
        })();
        return inFlightM5;
      },
      upsertEvent: (event) => {
        set((state) => {
          const exists = state.events.some((e) => e.id === event.id);
          return {
            events: exists
              ? state.events.map((e) => (e.id === event.id ? event : e))
              : [event, ...state.events],
          };
        });
        void syncM5({ action: 'upsert_event', event }, set);
      },
      upsertEmulation: (record) => {
        set((state) => {
          const exists = state.emulationRecords.some((r) => r.id === record.id);
          return {
            emulationRecords: exists
              ? state.emulationRecords.map((r) => (r.id === record.id ? record : r))
              : [record, ...state.emulationRecords],
          };
        });
        void syncM5({ action: 'upsert_emulation', record }, set);
      },
      upsertAward: (award) => {
        set((state) => {
          const exists = state.awards.some((a) => a.id === award.id);
          return {
            awards: exists
              ? state.awards.map((a) => (a.id === award.id ? award : a))
              : [award, ...state.awards],
          };
        });
        void syncM5({ action: 'upsert_award', award }, set);
      },
      deleteAward: (id) => {
        set((state) => ({ awards: state.awards.filter((a) => a.id !== id) }));
        void syncM5({ action: 'delete_award', id }, set);
      },
      upsertCms: (item) => {
        set((state) => {
          const exists = state.cmsItems.some((c) => c.id === item.id);
          return {
            cmsItems: exists
              ? state.cmsItems.map((c) => (c.id === item.id ? item : c))
              : [item, ...state.cmsItems],
          };
        });
        void syncM5({ action: 'upsert_cms', item }, set);
      },
      deleteCms: (id) => {
        set((state) => ({ cmsItems: state.cmsItems.filter((c) => c.id !== id) }));
        void syncM5({ action: 'delete_cms', id }, set);
      },
      logAudit: (actorName, title, summary) => {
        const audit: CmsItemM5 = {
          id: `audit_${Date.now()}`,
          item_kind: 'audit_log',
          title,
          summary,
          category: 'Nhật ký hệ thống',
          is_published: true,
          actor_name: actorName,
          meta: {},
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        get().upsertCms(audit);
      },
    }),
    {
      name: 'tth-youth-m5-v1',
      storage: createJSONStorage(() => localStorage),
    }
  )
);
