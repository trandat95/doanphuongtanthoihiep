export interface UnifiedMapPoint {
  id: string;
  name: string;
  category: string;
  address: string;
  description?: string;
  representative?: string;
  lat: number;
  lng: number;
  unit_code?: string;
  isCustom?: boolean;
  created_by?: string;
}

export const CATEGORY_HEX: Record<string, string> = {
  'Công trình TN': '#059669',
  'Trụ sở hành chính': '#0056A3',
  'Thiết chế văn hóa - chính trị': '#4F46E5',
  'Cơ sở Đoàn': '#0284C7',
  'Cơ sở Đoàn trường học': '#0284C7',
  'Chuyển đổi số': '#0891B2',
  'An sinh xã hội': '#E11D48',
  'Cơ sở Tôn giáo': '#D97706',
  'Di tích - Tín ngưỡng': '#B45309',
  'Liên đội': '#DC2626',
  'Điểm tình nguyện': '#7C3AED',
};
