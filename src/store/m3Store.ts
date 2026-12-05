'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { CustomDocumentRecord, CustomMapLocationRecord } from '@/app/api/m3-state/route';

const SEED_CUSTOM_LOCATIONS: CustomMapLocationRecord[] = [
  {
    id: 'loc_m3_seed_01',
    name: 'Tuyến hẻm Văn minh - An toàn KP 13 (Công trình TN 2026)',
    category: 'Công trình TN',
    address: 'Hẻm 154 Nguyễn Thị Kiểu, Khu phố 13, P. Tân Thới Hiệp',
    description:
      'Công trình camera an ninh + đèn năng lượng mặt trời kết nối Chi đoàn KP 13 và đơn vị kết nghĩa.',
    lat: 10.867355,
    lng: 106.644699,
    unit_code: 'TTH.CD.KP13',
    created_by: 'Phạm Hữu Lộc',
  },
];

interface M3State {
  customDocs: CustomDocumentRecord[];
  customLocations: CustomMapLocationRecord[];
  m3Hydrated: boolean;
  m3Syncing: boolean;
  hydrateFromNhost: (force?: boolean) => Promise<void>;
  upsertDocument: (doc: CustomDocumentRecord) => void;
  deleteDocument: (id: string) => void;
  upsertLocation: (location: CustomMapLocationRecord) => void;
  deleteLocation: (id: string) => void;
}

let inFlightM3Hydration: Promise<void> | null = null;

async function postM3Sync(
  payload: Record<string, unknown>,
  set: (partial: Partial<M3State>) => void
) {
  if (typeof window === 'undefined') return;
  set({ m3Syncing: true });
  try {
    await fetch('/api/m3-state', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    // Graceful local fallback already saved in Zustand + localStorage
  } finally {
    set({ m3Syncing: false });
  }
}

export const useM3Store = create<M3State>()(
  persist(
    (set, get) => ({
      customDocs: [],
      customLocations: SEED_CUSTOM_LOCATIONS,
      m3Hydrated: false,
      m3Syncing: false,
      hydrateFromNhost: async (force = false) => {
        if (typeof window === 'undefined') return;
        if (!force && get().m3Hydrated) return;
        if (inFlightM3Hydration) return inFlightM3Hydration;

        inFlightM3Hydration = (async () => {
          set({ m3Syncing: true });
          try {
            const res = await fetch('/api/m3-state', { cache: 'no-store' });
            const data = (await res.json()) as {
              source?: 'nhost' | 'fallback';
              customDocs?: CustomDocumentRecord[];
              customLocations?: CustomMapLocationRecord[];
            };
            if (res.ok && data.source === 'nhost') {
              set({
                customDocs: data.customDocs ?? [],
                customLocations: data.customLocations ?? [],
                m3Hydrated: true,
                m3Syncing: false,
              });
            } else {
              set({ m3Hydrated: true, m3Syncing: false });
            }
          } catch {
            set({ m3Hydrated: true, m3Syncing: false });
          } finally {
            inFlightM3Hydration = null;
          }
        })();

        return inFlightM3Hydration;
      },
      upsertDocument: (doc) => {
        set((state) => {
          const exists = state.customDocs.some((d) => d.id === doc.id);
          return {
            customDocs: exists
              ? state.customDocs.map((d) => (d.id === doc.id ? doc : d))
              : [doc, ...state.customDocs],
          };
        });
        void postM3Sync({ action: 'upsert_document', doc }, set);
      },
      deleteDocument: (id) => {
        set((state) => ({
          customDocs: state.customDocs.filter((d) => d.id !== id),
        }));
        void postM3Sync({ action: 'delete_document', id }, set);
      },
      upsertLocation: (location) => {
        set((state) => {
          const exists = state.customLocations.some((l) => l.id === location.id);
          return {
            customLocations: exists
              ? state.customLocations.map((l) => (l.id === location.id ? location : l))
              : [location, ...state.customLocations],
          };
        });
        void postM3Sync({ action: 'upsert_location', location }, set);
      },
      deleteLocation: (id) => {
        set((state) => ({
          customLocations: state.customLocations.filter((l) => l.id !== id),
        }));
        void postM3Sync({ action: 'delete_location', id }, set);
      },
    }),
    {
      name: 'tth-youth-m3-v1',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        customDocs: state.customDocs,
        customLocations: state.customLocations,
      }),
    }
  )
);
