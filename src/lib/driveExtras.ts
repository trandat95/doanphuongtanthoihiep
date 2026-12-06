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
  weekLabel: 'Tuần 49/2026',
  dateRange: '07/12/2026 – 13/12/2026',
  items: [
    {
      day: 'Thứ hai (07/12)',
      time: '07g15',
      content: 'Chào cờ đầu tuần toàn cơ quan Đảng ủy – HĐND – UBND – UBMTTQVN phường',
      location: 'Sân Trụ sở hành chính phường',
      assignee: 'Thường trực',
    },
    {
      day: 'Thứ hai (07/12)',
      time: '08g00',
      content: 'Hội ý Ban Thường trực Ủy ban MTTQ Việt Nam & Đoàn phường',
      location: 'Phòng CT UB MTTQVN/P',
      assignee: 'Hữu Lộc',
    },
    {
      day: 'Thứ ba (08/12)',
      time: '08g00',
      content: 'Họp giao ban Thường trực Đảng ủy lần thứ 47 & Triển khai kế hoạch Lễ hội Mùa đông',
      location: 'Phòng họp 2',
      assignee: 'Thường trực',
    },
    {
      day: 'Thứ tư (09/12)',
      time: '14g00',
      content: 'Rà soát hồ sơ xét 99 Nhà giáo trẻ tiêu biểu & Giải thưởng thi đua 55 Cơ sở Đoàn',
      location: 'Văn phòng Đoàn phường',
      assignee: 'Thùy Dương',
    },
    {
      day: 'Thứ năm (10/12)',
      time: '08g00',
      content: 'Hội nghị tập huấn & Tổng kết Bảo vệ nền tảng tư tưởng của Đảng trong ĐVTN TP.HCM 2026',
      location: 'Hội trường UB MTTQ P. Tân Đông Hiệp',
      assignee: 'Hữu Lộc',
    },
    {
      day: 'Thứ năm (10/12)',
      time: '08g00',
      content: 'Hội nghị Ban Thường vụ Đảng ủy lần thứ 44',
      location: 'Phòng họp 1',
      assignee: 'Thường trực',
    },
    {
      day: 'Thứ bảy (12/12)',
      time: '07g30',
      content: 'Ra quân Tình nguyện Mùa Đông – Đội hình Công dân số hỗ trợ tại 26 Khu phố',
      location: '26 Khu phố Phường Tân Thới Hiệp',
      assignee: 'Công Luận',
    },
    {
      day: 'Chủ nhật (13/12)',
      time: '08g00',
      content: 'Tổng duyệt chuẩn bị Tham luận Hội nghị Tổng kết Công tác Đoàn 2026',
      location: 'Hội trường UBND phường',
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
  '49-LT/VPĐU': 'https://drive.google.com/file/d/1lmUuWf_zL4vfvx00vKy18zhhonYLGPxZ/view',
  'SK-2026/MTTQ': 'https://drive.google.com/file/d/1-W2LhHWN8SB4rL0Inl5bkeEjLyptbUep/view',
  'MH-2026/HĐĐ': 'https://drive.google.com/file/d/1jg_EugIR8aUYFWwN5beVR4Jlw1Rks0Al/view',
  'DS-CTTN/ĐTN': 'https://drive.google.com/file/d/190lUVFFj-Xt63GUy4-9Qat7SqpIkERva/view',
  'KHLT-NTT/2027': 'https://drive.google.com/file/d/1zb37NQLuB2dGRRjjrolONFGI-AgblkFt/view',
  'KHLT-KHTN/2027': 'https://drive.google.com/file/d/1JDpJxjfLUaURZ76Fmgs9BNaQrwFmTJVN/view',
  'KHLT-AGR/2027': 'https://drive.google.com/file/d/1_NnQ1qLPDFLiNeKZqe1oofjqiSfJujQg/view',
  'KHLT-286/2027': 'https://drive.google.com/file/d/1Kf0J7Ee3BZ2uoDfkA7hEcRybD-EXrLtu/view',
  'KHLT-L77/2027': 'https://drive.google.com/file/d/1ByBU0PFDBuBmzbtekJEn7JkgU7qsd6vi/view',
  'KHLT-276/2027': 'https://drive.google.com/file/d/15_Qqm0yD48CGSURqjsZzyAo9qQF9UaTm/view',
  'KHLT-TA/2027': 'https://drive.google.com/file/d/1-PYdIY1wgRCMqj4d276v55KOAHHJmZ3r/view',
  'KHLT-APD/2027': 'https://drive.google.com/file/d/184Gg_M6XmiIW4Mpck8cDcaE08L1y-O2k/view',
  'KHLT-HĐĐ-NAB': 'https://drive.google.com/file/d/1SPOjvaFLoVk-psng8i7mE47xq3R1GJTL/view',
  'KHLT-HĐĐ-BVNĐ1': 'https://drive.google.com/file/d/1Mui-V4VLVUI-xwQ9NO-7m3BsGoLqKv47/view',
};

export const CAM_TINH_DOAN_WARD_SUMMARY = {
  totalCandidates: 37,
  sheetUrl:
    'https://docs.google.com/spreadsheets/d/13RX8Bq_l3_YpruQ9nKK58IJXEOL7xsBpRdt3bq9rvxY/view',
  byLabel: [
    { unitLabel: 'Khu phố 34 (cũ)', count: 8 },
    { unitLabel: 'Khu phố 58 (cũ)', count: 8 },
    { unitLabel: 'Khu phố 67 (cũ)', count: 4 },
    { unitLabel: 'Khu phố 12', count: 2 },
    { unitLabel: 'Khu phố 22', count: 2 },
    { unitLabel: 'Khu phố 30 (cũ)', count: 2 },
    { unitLabel: 'Khu phố 36, 38, 41, 44, 55, 62, 69 (cũ)', count: 7 },
    { unitLabel: 'Đoàn viên/TN ghi chung Khu phố', count: 4 },
  ],
};
