export interface WeeklyScheduleItem {
  day: string;
  time: string;
  content: string;
  location: string;
  assignee: string;
}

export const LICH_TUAN_SHEET_URL =
  'https://docs.google.com/spreadsheets/d/1iqAeHqOL1BY11_878jWQc_oLx9oG3ao-D_QLgxRGf_g/view';

export const NGTTB_REGULATION_DRIVE_URL =
  'https://drive.google.com/file/d/1owy1wRuWkqLji4TO3jn0Lo9ahTN88uH4/view';

export const WINTER_FESTIVAL_PLAN_DRIVE_URL =
  'https://drive.google.com/file/d/1aqcaHvuLVoXy-wGErl6BAXE7ETsRQJr5/view';

export const DRIVE_WEEKLY_SCHEDULE: {
  weekLabel: string;
  dateRange: string;
  items: WeeklyScheduleItem[];
} = {
  weekLabel: 'Tuần 48/2026',
  dateRange: '30/11/2026 – 06/12/2026',
  items: [
    {
      day: 'Thứ hai (30/11)',
      time: '08g00',
      content: 'Hội ý Ban Thường trực',
      location: 'Phòng CCB',
      assignee: 'Hữu Lộc',
    },
    {
      day: 'Thứ hai (30/11)',
      time: '14g00',
      content: 'Tập huấn trực tuyến hệ thống giám sát phục vụ TP.HCM không ma túy',
      location: 'Trung tâm Chính trị',
      assignee: 'Hữu Lộc',
    },
    {
      day: 'Thứ hai (30/11)',
      time: '14g00',
      content: 'Họp tổ công tác chấm điểm thi đua Đảng',
      location: 'Phòng họp 1',
      assignee: 'Thùy Dương',
    },
    {
      day: 'Thứ hai (30/11)',
      time: '16g00',
      content: 'Họp cơ quan Ủy ban MTTQ Việt Nam phường',
      location: 'Phòng CCB',
      assignee: 'Thường trực',
    },
    {
      day: 'Thứ ba (01/12)',
      time: '08g00',
      content: 'Hội nghị toàn quốc về Vị trí việc làm',
      location: 'Hội trường UBND',
      assignee: 'Thường trực',
    },
    {
      day: 'Thứ ba (01/12)',
      time: '15g00',
      content: 'Giao ban Ban Công tác Mặt trận 26 khu phố',
      location: 'Hội trường UBND',
      assignee: 'Hữu Lộc',
    },
    {
      day: 'Thứ ba (01/12)',
      time: '18g00',
      content: 'Giao ban công tác Đoàn – Hội tháng 12/2026',
      location: 'Hội trường UBND',
      assignee: 'Thường trực',
    },
    {
      day: 'Thứ tư (02/12)',
      time: '14g00',
      content: 'Dự Đại hội Chi đoàn Trung tâm Cung ứng dịch vụ công',
      location: 'TTCU – Nhà thi đấu',
      assignee: 'Thùy Dương',
    },
    {
      day: 'Thứ năm (03/12)',
      time: '14g00',
      content: 'Họp Chi bộ cơ quan Ủy ban MTTQ phường',
      location: 'Phòng họp 2',
      assignee: 'Thường trực',
    },
    {
      day: 'Thứ sáu (04/12)',
      time: '07g30',
      content: 'Lễ ra mắt Khu phố thanh toán không dùng tiền mặt cụm 1',
      location: 'Sân đình Tân Hưng',
      assignee: 'Hữu Lộc',
    },
    {
      day: 'Thứ sáu (04/12)',
      time: '14g00',
      content: 'Tổng kết nhiệm vụ quân sự, quốc phòng địa phương năm 2026',
      location: 'Hội trường UBND',
      assignee: 'Thùy Dương',
    },
    {
      day: 'Chủ nhật (06/12)',
      time: '08g00',
      content: 'Họp mặt đảng viên sinh hoạt theo Quy định 213/221',
      location: 'Trường THCS Nguyễn Chí Thanh',
      assignee: 'Thường trực',
    },
  ],
};

export const DOCUMENT_DRIVE_LINKS: Record<string, string> = {
  '33-BC/ĐTN': 'https://drive.google.com/file/d/1qQlmqgHi3OPXOOpXbw13HayymbKKv8Py/view',
  '35-BC/ĐTN': 'https://drive.google.com/file/d/1AUcFYQsHWnEw1USrexiuI_lrbQDgF8Re/view',
  '04-CTr/ĐTN': 'https://drive.google.com/file/d/1PHqSRNxQFUer9OTizXg-BJ5L7ZZy-9JO/view',
  '09-HD/ĐTN-HĐĐ': 'https://drive.google.com/file/d/1tpEjsmDAHUK60RrcvClSvFWN_8kY5N_0/view',
  '69-TB/ĐTN-HĐĐ': 'https://drive.google.com/file/d/1FyT3HDcTmqV0hpm6DtbLaD-RJcpvE4V2/view',
  '71-TB/ĐTN': 'https://drive.google.com/file/d/1cqtZKKH5No0fuM14pzr-32_SjDjSx0sF/view',
  '89-QĐ/ĐTN': 'https://drive.google.com/file/d/1mdIJXwnmXiVUP9tNVxYeWEKf6PSJ2f0M/view',
};
