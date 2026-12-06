'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search,
  Building2,
  Users,
  FileText,
  Target,
  MapPin,
  X,
  ArrowRight,
  Award,
  Wallet,
  QrCode,
} from 'lucide-react';
import { db } from '@/lib/database';
import { canAccessTeamEmulation } from '@/lib/geofence';
import { normalizeVi } from '@/lib/textUtils';
import { useAuthStore } from '@/store/authStore';
import { useUnitsStore } from '@/store/unitsStore';
import { useM3Store } from '@/store/m3Store';
import { useM4Store } from '@/store/m4Store';
import type { RoleCode } from '@/types/database';

interface SearchEntry {
  id: string;
  category: 'Chi đoàn' | 'Liên đội' | 'Nhân sự' | 'Văn bản' | 'Chỉ tiêu' | 'Địa điểm' | 'Lối tắt';
  title: string;
  subtitle: string;
  searchKeywords?: string;
  href: string;
  restrictedForGuest?: boolean;
}

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  role: RoleCode;
}

export default function CommandPalette({ isOpen, onClose, role }: CommandPaletteProps) {
  const router = useRouter();
  const { unitOverrides } = useUnitsStore();
  const { customDocs, customLocations } = useM3Store();
  const { tasks, gallery } = useM4Store();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setActiveIndex(0);
    }
  }, [isOpen]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const allEntries = useMemo<SearchEntry[]>(() => {
    const entries: SearchEntry[] = [
      {
        id: 'shortcut-dues',
        category: 'Lối tắt',
        title: 'Sổ đối soát Đoàn phí 6 tháng (48 Chi đoàn)',
        subtitle: 'Kiểm tra & xác nhận thu đoàn phí từng đơn vị',
        searchKeywords: 'doan phi doi soat thu chi tai chinh',
        href: '/units?tab=members&subtab=dues',
        restrictedForGuest: true,
      },
      {
        id: 'shortcut-members',
        category: 'Lối tắt',
        title: 'Quản lý Đoàn viên, Import Excel & Vốn vay NHCSXH',
        subtitle: 'Cập nhật Sổ Đoàn giấy & danh sách đoàn viên',
        searchKeywords: 'doan vien import excel nhcsxh von vay',
        href: '/units?tab=members',
        restrictedForGuest: true,
      },
      {
        id: 'shortcut-qr',
        category: 'Lối tắt',
        title: 'Thẻ QR Chi đoàn điện tử (Mẫu Khu phố 1)',
        subtitle: 'Trang công khai cho thanh niên quét chuyển sinh hoạt',
        searchKeywords: 'qr code the chi doan chuyen sinh hoat',
        href: '/unit-card?code=TTH.CD.KP01',
      },
      {
        id: 'shortcut-documents',
        category: 'Lối tắt',
        title: 'Kho Văn bản & Soạn nhanh Word NĐ 30/2020',
        subtitle: 'Tra cứu văn bản Drive & xuất nhanh file .docx đúng thể thức',
        searchKeywords: 'van ban docx word nghi dinh 30 cong van thong bao',
        href: '/documents',
      },
      {
        id: 'shortcut-map',
        category: 'Lối tắt',
        title: 'Bản đồ số Leaflet & Chấm tọa độ GPS',
        subtitle: 'Xem 19+ địa điểm toàn phường & gắn công trình thanh niên',
        searchKeywords: 'ban do map leaflet gps toa do cong trinh thanh nien',
        href: '/map',
      },
      {
        id: 'shortcut-events-qr',
        category: 'Lối tắt',
        title: 'Hoạt động, Đăng ký Lực lượng & Quét QR',
        subtitle: 'Đăng ký Lễ hội Mùa đông, Lớp Cảm tình Đoàn & Quét mã QR điểm danh',
        searchKeywords: 'hoat dong su kien qr diem danh hoi truong dang ky guest cam tinh doan',
        href: '/events',
      },
      {
        id: 'shortcut-emulation',
        category: 'Lối tắt',
        title: 'Thi đua 71-TB/ĐTN & Chuyên đề 07 Liên đội',
        subtitle: 'Tự chấm điểm, thẩm định & theo dõi Kế hoạch nhỏ / Công trình măng non',
        searchKeywords: 'thi dua tu cham diem lien doi ke hoach nho mang non tin hoc tre',
        href: '/emulation',
        restrictedForGuest: true,
      },
      {
        id: 'shortcut-awards',
        category: 'Lối tắt',
        title: 'Cổng Khen thưởng, Nhà giáo trẻ & 51 Gương TNTB',
        subtitle: 'Nộp hồ sơ Bằng khen Thành Đoàn, NGTTB 2026 & tải mẫu biểu 01-03',
        searchKeywords: 'khen thuong bang khen nha giao tre thanh nien tien tien',
        href: '/awards',
        restrictedForGuest: true,
      },
      {
        id: 'shortcut-admin-users',
        category: 'Lối tắt',
        title: 'Quản trị Tài khoản, Đổi & Reset Mật khẩu (Admin)',
        subtitle: 'Quản lý cdkp1..cdkp26, Trường học, Lãnh đạo & Reset MK 123456',
        searchKeywords: 'admin user password reset doi mat khau tai khoan cdkp pbttt',
        href: '/admin',
        restrictedForGuest: true,
      },
      {
        id: 'shortcut-feed',
        category: 'Lối tắt',
        title: 'Mạng xã hội Chi đoàn (Đăng bài, Thả tim & Bình luận)',
        subtitle: 'Không gian giao lưu hoạt động giữa 55 Chi đoàn & Liên đội',
        searchKeywords: 'mang xa hoi chi doan dang bai like comment binh luan feed',
        href: '/feed',
      },
      {
        id: 'shortcut-tasks-emulation',
        category: 'Lối tắt',
        title: 'Thi đua 55 Chi đoàn & Ma trận Tham gia Hoạt động',
        subtitle: 'Theo dõi từng hoạt động Đoàn phường, chấm GPS & bảng xếp hạng',
        searchKeywords: 'thi dua ma tran diem danh gps hoat dong 55 chi doan',
        href: '/tasks?tab=tracking',
      },
      {
        id: 'shortcut-thanhdoan',
        category: 'Lối tắt',
        title: 'Triển khai Công văn Thành Đoàn TP.HCM',
        subtitle: '1-tap xác nhận tiếp nhận & theo dõi tiến độ cơ sở',
        searchKeywords: 'thanh doan cong van chi dao xac nhan',
        href: '/tasks?tab=thanhdoan',
        restrictedForGuest: true,
      },
      {
        id: 'shortcut-gallery',
        category: 'Lối tắt',
        title: 'Thư viện Hình ảnh Hoạt động & Thiện nguyện',
        subtitle: 'Xem và đăng ảnh suất ăn 0 đồng, công trình thanh niên',
        searchKeywords: 'anh thien nguyen hoat dong webp suat an 0 dong',
        href: '/tasks?tab=gallery',
      },
      {
        id: 'shortcut-governance',
        category: 'Lối tắt',
        title: 'Biểu quyết Trực tuyến & Điều lệ XIII',
        subtitle: 'Kỳ họp BCH 15 đ/c, chuyển sinh hoạt 2 chiều & kiểm tra UBKT',
        searchKeywords: 'bieu quyet dieu le xiii bch chuyen sinh hoat ubkt',
        href: '/governance',
        restrictedForGuest: true,
      },
    ];

    tasks.forEach((t) => {
      entries.push({
        id: `m4-task-${t.id}`,
        category: 'Lối tắt',
        title: `[Hoạt động] ${t.title}`,
        subtitle: `${t.source_level} • Hạn ${t.deadline} • ${t.target_scope}`,
        searchKeywords: `${t.category} ${t.doc_number || ''} ${t.source_level}`,
        href: '/tasks',
      });
    });

    gallery.forEach((g) => {
      entries.push({
        id: `m4-gal-${g.id}`,
        category: 'Lối tắt',
        title: `[Ảnh Thiện nguyện] ${g.title}`,
        subtitle: `${g.unit_name} • ${g.activity_date}`,
        searchKeywords: `${g.category} ${g.location}`,
        href: '/tasks?tab=gallery',
      });
    });

    db.units.khu_pho_branches.forEach((kp) => {
      const ov = unitOverrides[kp.code];
      const sec = ov?.secretaryName || kp.secretary.name;
      const phone = ov?.secretaryPhone ?? kp.secretary.phone;
      const count = ov?.memberCount ?? kp.member_count;
      entries.push({
        id: `kp-${kp.code}`,
        category: 'Chi đoàn',
        title: `${kp.name} (${kp.code})`,
        subtitle: `Bí thư: ${sec}${phone ? ` (${phone})` : ''} • ${count} ĐV`,
        searchKeywords: `${kp.kp_number} khu pho ${kp.code}`,
        href: `/units?code=${encodeURIComponent(kp.code)}`,
        restrictedForGuest: true,
      });
    });

    db.units.school_youth_unions.forEach((s) => {
      const ov = unitOverrides[s.code];
      const baseSec = (s.secretary ?? '').split('(')[0].trim();
      const sec = ov?.secretaryName || baseSec;
      const count = ov?.memberCount ?? s.member_count;
      entries.push({
        id: `sch-${s.code}`,
        category: 'Chi đoàn',
        title: `${s.name} (${s.code})`,
        subtitle: `${s.level}${sec ? ` • BT: ${sec}` : ''} • ${count} ĐV`,
        searchKeywords: `truong hoc ${s.level}`,
        href: `/units?code=${encodeURIComponent(s.code)}`,
        restrictedForGuest: true,
      });
    });

    db.units.hcsn_llvt_dn_units.forEach((h) => {
      const ov = unitOverrides[h.code];
      const sec = ov?.secretaryName || h.secretary || '';
      const count = ov?.memberCount ?? h.member_count;
      entries.push({
        id: `hcsn-${h.code}`,
        category: 'Chi đoàn',
        title: `${h.name} (${h.code})`,
        subtitle: `${sec ? `BT: ${sec} • ` : ''}${count} ĐV`,
        href: `/units?code=${encodeURIComponent(h.code)}`,
        restrictedForGuest: true,
      });
    });

    db.units.lien_doi_units.forEach((ld) => {
      entries.push({
        id: `ld-${ld.code}`,
        category: 'Liên đội',
        title: `${ld.name} (${ld.code})`,
        subtitle: `${ld.pioneers_count} đội viên • ${ld.chi_doi_count} Chi đội`,
        href: `/units?tab=lien_doi&code=${encodeURIComponent(ld.code)}`,
        restrictedForGuest: true,
      });
    });

    db.leadership.ban_thuong_vu.forEach((m) => {
      entries.push({
        id: `btv-${m.id}`,
        category: 'Nhân sự',
        title: m.full_name,
        subtitle: m.position,
        href: `/units?tab=leadership`,
        restrictedForGuest: true,
      });
    });

    db.leadership.notable_bch_members.forEach((m, idx) => {
      entries.push({
        id: `bch-${idx}`,
        category: 'Nhân sự',
        title: m.full_name,
        subtitle: `BCH • ${m.position}`,
        href: `/units?tab=leadership`,
        restrictedForGuest: true,
      });
    });

    db.documents_repository.forEach((doc, idx) => {
      if (role === 'GUEST' && doc.scope !== 'Công khai') return;
      entries.push({
        id: `doc-${idx}`,
        category: 'Văn bản',
        title: `${doc.doc_number} — ${doc.title}`,
        subtitle: `${doc.type} • ${doc.scope} • ${doc.date}`,
        href: `/documents?doc=${encodeURIComponent(doc.doc_number)}`,
      });
    });

    customDocs.forEach((doc) => {
      if (doc.doc_type === '__DRIVE_LINK__') return;
      if (role === 'GUEST' && doc.scope !== 'Công khai') return;
      entries.push({
        id: `custom-doc-${doc.id}`,
        category: 'Văn bản',
        title: `${doc.doc_number} — ${doc.title}`,
        subtitle: `${doc.doc_type} (NĐ 30/2020) • ${doc.scope} • ${doc.date}`,
        href: `/documents?doc=${encodeURIComponent(doc.doc_number)}`,
      });
    });

    db.kpi_targets_2026.forEach((kpi) => {
      entries.push({
        id: `kpi-${kpi.id}`,
        category: 'Chỉ tiêu',
        title: `Chỉ tiêu ${kpi.id}: ${kpi.target_name}`,
        subtitle: `Thực hiện: ${kpi.actual} (${kpi.rate})`,
        href: `/dashboard#kpi`,
      });
    });

    db.map_locations.forEach((loc) => {
      entries.push({
        id: `loc-${loc.id}`,
        category: 'Địa điểm',
        title: loc.name,
        subtitle: `${loc.category} • ${loc.address}`,
        href: `/map?loc=${encodeURIComponent(loc.id)}`,
      });
    });

    customLocations.forEach((loc) => {
      entries.push({
        id: `custom-loc-${loc.id}`,
        category: 'Địa điểm',
        title: loc.name,
        subtitle: `${loc.category} • ${loc.address}`,
        href: `/map?loc=${encodeURIComponent(loc.id)}`,
      });
    });

    return entries;
  }, [role, unitOverrides, customDocs, customLocations]);

  const currentUser = useAuthStore((s) => s.user);

  const results = useMemo(() => {
    const visible = allEntries.filter((e) => {
      if (role === 'GUEST' && e.restrictedForGuest) return false;
      if (
        (role === 'CD' || role === 'LD' || role === 'GUEST') &&
        e.id === 'shortcut-governance'
      ) {
        return false;
      }
      if (
        e.id === 'shortcut-emulation' &&
        !canAccessTeamEmulation({ role, code: currentUser?.code })
      ) {
        return false;
      }
      return true;
    });
    const q = normalizeVi(query);
    if (!q) return visible.slice(0, 8);
    return visible
      .filter((item) => {
        const haystack = normalizeVi(
          `${item.title} ${item.subtitle} ${item.category} ${item.searchKeywords ?? ''}`
        );
        return haystack.includes(q);
      })
      .slice(0, 12);
  }, [allEntries, query, role]);

  useEffect(() => {
    itemRefs.current[activeIndex]?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  if (!isOpen) return null;

  const selectResult = (item: SearchEntry) => {
    onClose();
    router.push(item.href);
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (results.length > 0) {
        setActiveIndex((prev) => (prev + 1) % results.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (results.length > 0) {
        setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
      }
    } else if (e.key === 'Enter' && results[activeIndex]) {
      e.preventDefault();
      selectResult(results[activeIndex]);
    }
  };

  const getIcon = (cat: SearchEntry['category'], id: string) => {
    if (cat === 'Lối tắt') {
      if (id.includes('dues')) return Wallet;
      if (id.includes('qr')) return QrCode;
      return Building2;
    }
    switch (cat) {
      case 'Chi đoàn':
        return Building2;
      case 'Liên đội':
        return Award;
      case 'Nhân sự':
        return Users;
      case 'Văn bản':
        return FileText;
      case 'Chỉ tiêu':
        return Target;
      case 'Địa điểm':
        return MapPin;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/60 p-4 pt-14 sm:pt-20 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-gray-100 px-4 py-3">
          <Search className="h-5 w-5 shrink-0 text-[#0056A3]" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="Tìm không dấu: KP14, Nguyen Thi Hue, doan phi, 33-BC..."
            className="w-full bg-transparent text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
            aria-label="Đóng tìm kiếm"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {results.length === 0 ? (
            <div className="p-6 text-center text-xs text-gray-500">
              Không tìm thấy kết quả phù hợp với &ldquo;{query}&rdquo;.
            </div>
          ) : (
            <div className="space-y-1">
              {results.map((item, idx) => {
                const Icon = getIcon(item.category, item.id);
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={item.id}
                    ref={(el) => {
                      itemRefs.current[idx] = el;
                    }}
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => selectResult(item)}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                      isActive ? 'bg-sky-50 ring-1 ring-[#0056A3]/30' : 'hover:bg-sky-50/70'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                          isActive
                            ? 'bg-[#0056A3] text-white'
                            : 'bg-[#0056A3]/10 text-[#0056A3]'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs sm:text-sm font-semibold text-gray-900">
                          {item.title}
                        </p>
                        <p className="truncate text-[11px] text-gray-500">
                          {item.category} • {item.subtitle}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {isActive && (
                        <span className="hidden sm:inline-block rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#0056A3] border border-sky-200">
                          ↵ Mở
                        </span>
                      )}
                      <ArrowRight
                        className={`h-4 w-4 ${isActive ? 'text-[#0056A3]' : 'text-gray-400'}`}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-gray-100 bg-gray-50 px-4 py-2 text-[11px] text-gray-500">
          <span>↑ ↓ để chọn • Enter để mở • Hỗ trợ gõ không dấu</span>
          <span>Ctrl + K • Esc</span>
        </div>
      </div>
    </div>
  );
}
