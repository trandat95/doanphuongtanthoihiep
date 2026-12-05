'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import activities2026Data from '@/data/activities_2026.json';
import type {
  CharityGalleryItemM4,
  GovernanceRecordM4,
  SocialPostComment,
  SocialPostLike,
  SocialPostM4,
  TaskItemM4,
  TaskSubmissionM4,
  UnitOnboardingM4,
} from '@/types/m4';

const SEED_TASKS: TaskItemM4[] = [
  {
    id: 'task_td_01',
    title: 'Triển khai Công văn Thành Đoàn: Đội hình "Bình dân học vụ số" hỗ trợ VNeID & Dịch vụ công',
    description:
      'Thực hiện chỉ đạo của Ban Thường vụ Thành Đoàn TP.HCM về chuyển đổi số cộng đồng năm 2026: mỗi cơ sở Đoàn Khu phố cử ít nhất 3 ĐVTN trực Điểm hỗ trợ DVC hoặc hướng dẫn người dân cài đặt VNeID, thanh toán không dùng tiền mặt và chụp ảnh báo cáo minh chứng.',
    source_level: 'Thành Đoàn TP.HCM',
    doc_number: '142-CV/TĐTN-BTG',
    category: 'Triển khai CV Thành Đoàn',
    target_scope: '26 Khu phố',
    target_units: [],
    deadline: '2026-12-20',
    require_photo: true,
    require_attendance: true,
    event_lat: 10.8698,
    event_lng: 106.6472,
    event_radius_m: 1500,
    event_location_name: 'Địa bàn Phường Tân Thới Hiệp',
    strict_geofence: false,
    created_by: 'Phạm Hữu Lộc',
  },
  {
    id: 'task_td_02',
    title: 'Triển khai Hướng dẫn Thành Đoàn - HĐĐ TP: Phong trào Kế hoạch nhỏ & Công trình măng non 2026-2030',
    description:
      'Triển khai Công văn/Hướng dẫn số 09-HD/ĐTN-HĐĐ tới 07 Liên đội Tiểu học & THCS trên địa bàn phường: đăng ký ít nhất 01 Công trình măng non cấp Liên đội và cập nhật số lượng đội viên tham gia.',
    source_level: 'Thành Đoàn TP.HCM',
    doc_number: '09-HD/ĐTN-HĐĐ',
    category: 'Triển khai CV Thành Đoàn',
    target_scope: 'Trường học & 7 Liên đội',
    target_units: [],
    deadline: '2026-12-22',
    require_photo: true,
    require_attendance: true,
    created_by: 'Võ Thị Thùy Dương',
  },
  {
    id: 'task_tn_01',
    title: 'Đợt hoạt động Thiện nguyện: Điểm "Suất ăn 0 đồng – Chia sẻ yêu thương" & Chăm lo An sinh',
    description:
      'Các Chi đoàn phối hợp vận động nguồn lực xã hội hóa tổ chức phát suất ăn 0 đồng, tặng học bổng/quà cho người lao động tự do và thiếu nhi có hoàn cảnh khó khăn trên địa bàn phường.',
    source_level: 'Đoàn phường',
    doc_number: 'KHLT-ĐTN-2026',
    category: 'Thiện nguyện - An sinh',
    target_scope: 'Tất cả 55 đơn vị',
    target_units: [],
    deadline: '2026-12-25',
    require_photo: true,
    require_attendance: true,
    event_lat: 10.8732,
    event_lng: 106.6435,
    event_radius_m: 300,
    event_location_name: 'Điểm Suất ăn 0 đồng (KP17 - 26 HT43 / Trần Thị Hè)',
    strict_geofence: false,
    created_by: 'Huỳnh Công Thắng',
  },
  {
    id: 'task_lhm_01',
    title: 'Điểm danh lực lượng tham gia Chương trình Lễ hội Mùa đông năm 2026 (19/12)',
    description:
      'Các Chi đoàn 26 KP (Bảng A), Trường học, HCSN - LLVT - DN (Bảng B) điểm danh quân số tham dự, đội thi trang trí bánh kem/cây thông tái chế & thời trang mùa đông tại Trung tâm Chính trị phường.',
    source_level: 'Đoàn phường',
    doc_number: 'KH-ĐTN-LHMĐ',
    category: 'Hoạt động Phong trào',
    target_scope: 'Tất cả 55 đơn vị',
    target_units: [],
    deadline: '2026-12-19',
    require_photo: true,
    require_attendance: true,
    event_lat: 10.8698,
    event_lng: 106.6472,
    event_radius_m: 250,
    event_location_name: 'Trung tâm Chính trị Phường - 294 Lê Văn Khương',
    strict_geofence: false,
    created_by: 'Phạm Hữu Lộc',
  },
];

const SEED_GALLERY: CharityGalleryItemM4[] = [
  {
    id: 'gal_01',
    title: 'Ngày hội Hiến máu Tình nguyện "Giọt hồng Tuổi trẻ" Phường Tân Thới Hiệp',
    category: 'Thiện nguyện - An sinh',
    unit_code: 'TTH.CD.KP17',
    unit_name: 'Đoàn phường & Hội Chữ thập đỏ Tân Thới Hiệp',
    activity_date: '2026-07-12',
    location: 'Trung tâm Văn hóa & Điểm tiếp nhận Phường Tân Thới Hiệp',
    impact_summary: 'Đông đảo ĐVTN và người dân hiến máu nhân đạo • Phục vụ nhiệt tình tại điểm tiếp nhận',
    image_url: '/images/act-hienmau.webp',
    is_featured: true,
  },
  ...activities2026Data.map((a, idx) => ({
    id: `gal_2026_${a.slug}`,
    title: a.title,
    category: (a.category as CharityGalleryItemM4['category']) || 'Truyền thống & Văn hóa',
    unit_code: a.unit_code,
    unit_name: a.unit_name,
    activity_date: a.activity_date,
    location: a.location,
    impact_summary: a.impact_summary,
    image_url: a.image_url,
    is_featured: idx < 5,
  })),
  {
    id: 'gal_02',
    title: 'Công trình Thanh niên Công viên Cây Xoài (>500m², 150m² tranh tường)',
    category: 'Công trình Thanh niên',
    unit_code: 'TTH.CD.KP02',
    unit_name: 'Đoàn phường Tân Thới Hiệp',
    activity_date: '2026-10-18',
    location: 'KDC Chợ Cây Xoài, Đường Đỗ Mười',
    impact_summary: 'Cải tạo sân chơi công cộng >500m², lắp 6 máy tập thể dục ngoài trời',
    image_url: '/images/act-cayxoai.webp',
    is_featured: true,
  },
  {
    id: 'gal_03',
    title: 'Đội hình "Bình dân học vụ số" hướng dẫn VNeID & Dịch vụ công trực tuyến',
    category: 'Chuyển đổi số',
    unit_code: 'TTH.CD.KP13',
    unit_name: 'Ban Thường vụ & Cụm Chi đoàn Khu phố',
    activity_date: '2026-11-24',
    location: 'Trung tâm Phục vụ Hành chính công & Điểm DVC',
    impact_summary: '1.228 lượt hỗ trợ người dân • 52 ĐVTN nòng cốt tham gia',
    image_url: '/images/act-tthc.webp',
    is_featured: true,
  },
  {
    id: 'gal_04',
    title: 'Không gian Văn hóa Hồ Chí Minh & Hành trình về nguồn tại cơ sở tôn giáo, di tích',
    category: 'Truyền thống & Văn hóa',
    unit_code: 'TTH.CD.TTCUDVC',
    unit_name: 'Chi đoàn Trung tâm Cung ứng Dịch vụ công',
    activity_date: '2026-11-15',
    location: 'Tu viện Vĩnh Nghiêm & Đình Tân Hưng',
    impact_summary: '100% cơ sở Đoàn & Liên đội triển khai • Giải Nhất cấp phường',
    image_url: '/images/act-kgvhhcm.webp',
    is_featured: false,
  },
];

interface M4State {
  tasks: TaskItemM4[];
  submissions: TaskSubmissionM4[];
  gallery: CharityGalleryItemM4[];
  onboardingMap: Record<string, UnitOnboardingM4>;
  governanceRecords: GovernanceRecordM4[];
  socialPosts: SocialPostM4[];
  m4Hydrated: boolean;
  m4Syncing: boolean;
  hydrateFromNhost: (force?: boolean) => Promise<void>;
  upsertTask: (task: TaskItemM4) => void;
  deleteTask: (id: string) => void;
  upsertSubmission: (submission: TaskSubmissionM4) => void;
  upsertGalleryItem: (item: CharityGalleryItemM4) => void;
  deleteGalleryItem: (id: string) => void;
  upsertOnboarding: (record: UnitOnboardingM4) => void;
  upsertGovernance: (record: GovernanceRecordM4) => void;
  upsertSocialPost: (post: SocialPostM4) => void;
  deleteSocialPost: (id: string) => void;
  toggleLikeSocialPost: (postId: string, actor: SocialPostLike) => void;
  addCommentSocialPost: (postId: string, comment: SocialPostComment) => void;
}

let inFlightM4Hydration: Promise<void> | null = null;

async function syncM4(
  payload: Record<string, unknown>,
  set: (partial: Partial<M4State>) => void
) {
  if (typeof window === 'undefined') return;
  set({ m4Syncing: true });
  try {
    await fetch('/api/m4-state', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    // Offline fallback safely kept in Zustand persist
  } finally {
    set({ m4Syncing: false });
  }
}

export const useM4Store = create<M4State>()(
  persist(
    (set, get) => ({
      tasks: SEED_TASKS,
      submissions: [],
      gallery: SEED_GALLERY,
      onboardingMap: {},
      governanceRecords: [],
      socialPosts: [],
      m4Hydrated: false,
      m4Syncing: false,
      hydrateFromNhost: async (force = false) => {
        if (typeof window === 'undefined') return;
        if (!force && get().m4Hydrated) return;
        if (inFlightM4Hydration) return inFlightM4Hydration;

        inFlightM4Hydration = (async () => {
          set({ m4Syncing: true });
          try {
            const res = await fetch('/api/m4-state', { cache: 'no-store' });
            const data = (await res.json()) as {
              source?: 'nhost' | 'fallback';
              tasks?: TaskItemM4[];
              submissions?: TaskSubmissionM4[];
              gallery?: CharityGalleryItemM4[];
              onboardingMap?: Record<string, UnitOnboardingM4>;
              governanceRecords?: GovernanceRecordM4[];
              socialPosts?: SocialPostM4[];
            };
            if (res.ok && data.source === 'nhost') {
              set({
                tasks: data.tasks && data.tasks.length > 0 ? data.tasks : get().tasks,
                submissions: data.submissions ?? [],
                gallery:
                  data.gallery && data.gallery.length > 0 ? data.gallery : get().gallery,
                onboardingMap: data.onboardingMap ?? {},
                governanceRecords: data.governanceRecords ?? [],
                socialPosts: data.socialPosts ?? [],
                m4Hydrated: true,
                m4Syncing: false,
              });
            } else {
              set({ m4Hydrated: true, m4Syncing: false });
            }
          } catch {
            set({ m4Hydrated: true, m4Syncing: false });
          } finally {
            inFlightM4Hydration = null;
          }
        })();

        return inFlightM4Hydration;
      },
      upsertTask: (task) => {
        set((state) => {
          const exists = state.tasks.some((t) => t.id === task.id);
          return {
            tasks: exists
              ? state.tasks.map((t) => (t.id === task.id ? task : t))
              : [task, ...state.tasks],
          };
        });
        void syncM4({ action: 'upsert_task', task }, set);
      },
      deleteTask: (id) => {
        set((state) => ({
          tasks: state.tasks.filter((t) => t.id !== id),
        }));
        void syncM4({ action: 'delete_task', id }, set);
      },
      upsertSubmission: (submission) => {
        set((state) => {
          const exists = state.submissions.some((s) => s.id === submission.id);
          return {
            submissions: exists
              ? state.submissions.map((s) => (s.id === submission.id ? submission : s))
              : [submission, ...state.submissions],
          };
        });
        void syncM4({ action: 'upsert_submission', submission }, set);
      },
      upsertGalleryItem: (item) => {
        set((state) => {
          const exists = state.gallery.some((g) => g.id === item.id);
          return {
            gallery: exists
              ? state.gallery.map((g) => (g.id === item.id ? item : g))
              : [item, ...state.gallery],
          };
        });
        void syncM4({ action: 'upsert_gallery_item', item }, set);
      },
      deleteGalleryItem: (id) => {
        set((state) => ({
          gallery: state.gallery.filter((g) => g.id !== id),
        }));
        void syncM4({ action: 'delete_gallery_item', id }, set);
      },
      upsertOnboarding: (record) => {
        set((state) => ({
          onboardingMap: {
            ...state.onboardingMap,
            [record.unit_code]: record,
          },
        }));
        void syncM4({ action: 'upsert_onboarding', record }, set);
      },
      upsertGovernance: (record) => {
        set((state) => {
          const exists = state.governanceRecords.some((g) => g.id === record.id);
          return {
            governanceRecords: exists
              ? state.governanceRecords.map((g) => (g.id === record.id ? record : g))
              : [record, ...state.governanceRecords],
          };
        });
        void syncM4({ action: 'upsert_governance', record }, set);
      },
      upsertSocialPost: (post) => {
        set((state) => {
          const exists = state.socialPosts.some((p) => p.id === post.id);
          return {
            socialPosts: exists
              ? state.socialPosts.map((p) => (p.id === post.id ? post : p))
              : [post, ...state.socialPosts],
          };
        });
        void syncM4({ action: 'upsert_social_post', post }, set);
      },
      deleteSocialPost: (id) => {
        set((state) => ({
          socialPosts: state.socialPosts.filter((p) => p.id !== id),
        }));
        void syncM4({ action: 'delete_social_post', id }, set);
      },
      toggleLikeSocialPost: (postId, actor) => {
        const target = get().socialPosts.find((p) => p.id === postId);
        if (!target) return;
        const alreadyLiked = target.likes.some(
          (l) => l.code.toUpperCase() === actor.code.toUpperCase()
        );
        const updatedPost: SocialPostM4 = {
          ...target,
          likes: alreadyLiked
            ? target.likes.filter((l) => l.code.toUpperCase() !== actor.code.toUpperCase())
            : [...target.likes, actor],
          updated_at: new Date().toISOString(),
        };
        get().upsertSocialPost(updatedPost);
      },
      addCommentSocialPost: (postId, comment) => {
        const target = get().socialPosts.find((p) => p.id === postId);
        if (!target) return;
        const updatedPost: SocialPostM4 = {
          ...target,
          comments: [...target.comments, comment],
          updated_at: new Date().toISOString(),
        };
        get().upsertSocialPost(updatedPost);
      },
    }),
    {
      name: 'tth-youth-m4-v1',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        tasks: state.tasks,
        submissions: state.submissions,
        gallery: state.gallery,
        onboardingMap: state.onboardingMap,
        governanceRecords: state.governanceRecords,
        socialPosts: state.socialPosts,
      }),
    }
  )
);
