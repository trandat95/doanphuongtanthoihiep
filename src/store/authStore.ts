'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { db, getRoleInfo } from '@/lib/database';
import type { AuthUser, RoleCode } from '@/types/database';

interface LoginResult {
  ok: boolean;
  error?: string;
  user?: AuthUser;
}

interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
  hasHydrated: boolean;
  setHasHydrated: (state: boolean) => void;
  login: (identifier: string) => LoginResult;
  loginWithPassword: (identifier: string, password: string) => Promise<LoginResult>;
  clearMustChangePassword: () => void;
  loginAsGuest: () => AuthUser;
  logout: () => void;
}

function buildUser(
  id: string,
  code: string,
  name: string,
  role: RoleCode,
  position: string,
  extra?: Partial<AuthUser>
): AuthUser {
  const roleInfo = getRoleInfo(role);
  return {
    id,
    code,
    name,
    role,
    roleName: roleInfo.name,
    position,
    ...extra,
  };
}

export function resolveAccountByIdentifier(rawInput: string): AuthUser | null {
  const query = rawInput.trim();
  if (!query) return null;
  const upper = query.toUpperCase();
  const lower = query.toLowerCase();

  if (upper === 'GUEST' || lower === 'khach') {
    return buildUser(
      'guest',
      'GUEST',
      'Khách tham quan',
      'GUEST',
      'Khách xem cổng thông tin công khai'
    );
  }

  if (
    upper === 'TTH.PBT.DU' ||
    upper === 'PBT_DANGUY' ||
    upper === 'PBT.DU' ||
    lower === 'pbttt' ||
    lower === 'phobithu_danguy'
  ) {
    return buildUser(
      'pbttt',
      'TTH.PBT.DU',
      'Phó Bí thư Thường trực Đảng ủy phường',
      'TT',
      'Phó Bí thư Thường trực Đảng ủy — Quản lý Vận hành',
      {
        username: 'pbttt',
        unitName: db.metadata.organization,
      }
    );
  }

  // Friendly short Khu Pho usernames cdkp1..cdkp26
  const kpShortMatch = lower.match(/^cdkp(\d{1,2})$/);
  if (kpShortMatch) {
    const kpNum = Number(kpShortMatch[1]);
    const kp = db.units.khu_pho_branches.find((item) => item.kp_number === kpNum);
    if (kp) {
      return buildUser(kpShortMatch[0], kp.code, kp.secretary.name, 'CD', `Bí thư ${kp.name}`, {
        username: kpShortMatch[0],
        unitName: kp.name,
        phone: kp.secretary.phone,
      });
    }
  }

  // Friendly short bithudoan / phobithudoan
  if (lower === 'bithudoan') {
    const bt = db.leadership.ban_thuong_vu[0];
    return buildUser('bithudoan', 'BTV_01', bt.full_name, 'TT', bt.position, {
      username: 'bithudoan',
      unitName: db.metadata.organization,
      phone: bt.phone,
      email: bt.email,
      kpi2026: bt.kpi_2026,
    });
  }
  if (lower === 'phobithudoan') {
    const pbt = db.leadership.ban_thuong_vu[1];
    return buildUser('phobithudoan', 'BTV_02', pbt.full_name, 'BTV', pbt.position, {
      username: 'phobithudoan',
      unitName: db.metadata.organization,
      phone: pbt.phone,
      email: pbt.email,
    });
  }

  // 1. Ban Thường vụ / Thường trực (e.g. btv_01, btv_04)
  const btvMatch = db.leadership.ban_thuong_vu.find(
    (m) => m.id.toLowerCase() === lower || m.email.toLowerCase() === lower
  );
  if (btvMatch) {
    return buildUser(
      btvMatch.id,
      btvMatch.id.toUpperCase(),
      btvMatch.full_name,
      btvMatch.role_code,
      btvMatch.position,
      {
        unitName: db.metadata.organization,
        phone: btvMatch.phone,
        email: btvMatch.email,
        kpi2026: btvMatch.kpi_2026,
      }
    );
  }

  // 2. Chi đoàn Khu phố (26 units: TTH.CD.KP01 .. TTH.CD.KP26)
  const kpMatch = db.units.khu_pho_branches.find((kp) => kp.code.toUpperCase() === upper);
  if (kpMatch) {
    return buildUser(
      kpMatch.code,
      kpMatch.code,
      kpMatch.secretary.name,
      'CD',
      `Bí thư ${kpMatch.name}`,
      {
        unitName: kpMatch.name,
        phone: kpMatch.secretary.phone,
      }
    );
  }

  // 3. Chi đoàn Trường học (16 units: TTH.CD.*)
  const schoolMatch = db.units.school_youth_unions.find((s) => s.code.toUpperCase() === upper);
  if (schoolMatch) {
    const secretaryName = (schoolMatch.secretary ?? '').split('(')[0].trim();
    return buildUser(
      schoolMatch.code,
      schoolMatch.code,
      secretaryName || schoolMatch.name,
      'CD',
      `Bí thư ${schoolMatch.name}`,
      {
        unitName: schoolMatch.name,
      }
    );
  }

  // 4. Chi đoàn HCSN / LLVT / DN (6 units: TTH.CD.*)
  const hcsnMatch = db.units.hcsn_llvt_dn_units.find((h) => h.code.toUpperCase() === upper);
  if (hcsnMatch) {
    return buildUser(
      hcsnMatch.code,
      hcsnMatch.code,
      hcsnMatch.name,
      'CD',
      `Đại diện ${hcsnMatch.name}`,
      {
        unitName: hcsnMatch.name,
      }
    );
  }

  // 5. Liên đội trực thuộc (7 units: TTH.LD.*)
  const ldMatch = db.units.lien_doi_units.find((ld) => ld.code.toUpperCase() === upper);
  if (ldMatch) {
    return buildUser(
      ldMatch.code,
      ldMatch.code,
      `Tổng phụ trách ${ldMatch.name}`,
      'LD',
      `Liên đội trưởng / TPT Đội — ${ldMatch.name}`,
      {
        unitName: ldMatch.name,
      }
    );
  }

  // 6. BCH / UBKT prefixes or notable BCH members
  const bchMatch = db.leadership.notable_bch_members.find(
    (b) => b.email.toLowerCase() === lower
  );
  if (bchMatch) {
    return buildUser(
      bchMatch.email,
      'TTH.BCH',
      bchMatch.full_name,
      'BCH',
      bchMatch.position,
      {
        unitName: db.metadata.organization,
        phone: bchMatch.phone,
        email: bchMatch.email,
      }
    );
  }

  if (upper.startsWith('TTH.UBKT')) {
    return buildUser(
      upper,
      upper,
      'Cán bộ Ủy ban Kiểm tra',
      'UBKT',
      'Thành viên Ủy ban Kiểm tra Đoàn phường',
      { unitName: db.metadata.organization }
    );
  }

  if (upper.startsWith('TTH.BCH')) {
    return buildUser(
      upper,
      upper,
      'Ủy viên Ban Chấp hành',
      'BCH',
      'Ủy viên BCH Đoàn phường Tân Thới Hiệp',
      { unitName: db.metadata.organization }
    );
  }

  return null;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      hasHydrated: false,
      setHasHydrated: (state: boolean) => set({ hasHydrated: state }),
      login: (identifier: string) => {
        const resolved = resolveAccountByIdentifier(identifier);
        if (!resolved) {
          return {
            ok: false,
            error:
              'Không tìm thấy mã đơn vị hoặc mã cán bộ. Vui lòng kiểm tra lại (VD: cdkp1, pbttt, bithudoan, ldthnt).',
          };
        }
        set({ user: resolved, isAuthenticated: true });
        return { ok: true, user: resolved };
      },
      loginWithPassword: async (identifier: string, password: string) => {
        try {
          const res = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ identifier, password }),
          });
          const data = (await res.json()) as {
            ok?: boolean;
            error?: string;
            user?: AuthUser;
          };
          if (!res.ok || !data.ok || !data.user) {
            return {
              ok: false,
              error: data.error || 'Đăng nhập thất bại. Vui lòng kiểm tra tài khoản & mật khẩu.',
            };
          }
          set({ user: data.user, isAuthenticated: true });
          return { ok: true, user: data.user };
        } catch {
          return {
            ok: false,
            error: 'Không kết nối được máy chủ xác thực. Vui lòng thử lại.',
          };
        }
      },
      clearMustChangePassword: () =>
        set((state) => ({
          user: state.user ? { ...state.user, mustChangePassword: false } : null,
        })),
      loginAsGuest: () => {
        const guest = buildUser(
          'guest',
          'GUEST',
          'Khách tham quan',
          'GUEST',
          'Khách xem cổng thông tin công khai'
        );
        set({ user: guest, isAuthenticated: true });
        return guest;
      },
      logout: () => set({ user: null, isAuthenticated: false }),
    }),
    {
      name: 'tth-youth-auth-v1',
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
