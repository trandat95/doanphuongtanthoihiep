# Kế Hoạch Thực Hiện Từng Bước (Milestones) — Hệ Thống Điều Hành Số Đoàn Phường Tân Thới Hiệp

Tài liệu này chia nhỏ lộ trình trong [ROADMAP.md](file:///d:/doanphuongtanthoihiep/ROADMAP.md) thành các **Milestone thực thi từng bước (Step-by-Step)**, có tiêu chí nghiệm thu rõ ràng để triển khai tuần tự, tránh làm sót tính năng hoặc xung đột kiến trúc.

### Bảng Định Vị Nhanh Theo Nhu Cầu Thực Tế
| Nhu cầu sử dụng | Cấp sử dụng | Nằm ở Milestone |
| :--- | :--- | :--- |
| Xem tổng quan High-level KPI, sự kiện, bản đồ điểm nóng | Bí thư / PBT Thường trực / Chi đoàn | **Milestone 1** (Đã xong) + nâng cấp ở **M2–M5** |
| Check & Cập nhật thông tin Chi đoàn, Đoàn viên, Đoàn phí | Bí thư Chi đoàn ↔ Thường trực | **Milestone 2** (`/units`) + **Milestone 4** (Onboarding) |
| Tra cứu Văn bản, Soạn nhanh CV NĐ 30/2020, Chấm tọa độ Map | Thường trực / BTV ↔ Chi đoàn | **Milestone 3** (`/documents`, `/map`) |
| Nộp Báo cáo tháng, Giao việc & Duyệt minh chứng ảnh `.webp` | Bí thư Chi đoàn ↔ Thường trực / BTV | **Milestone 4** (`/tasks`, `/governance`) |
| Điểm danh QR, Đăng ký tham gia Hoạt động, Tự chấm Thi đua | Bí thư Chi đoàn ↔ Thường trực / BTV | **Milestone 5** (`/events`, `/emulation`, `/awards`) |
| Quản trị toàn bộ trang: bài viết, check đăng ký, tài khoản & phân quyền | Admin / Thường trực (`TT`) | **Milestone 5** (`/admin` CMS & Đăng ký) + **Milestone 6** (Auth/RBAC thật) |
| Đồng bộ dữ liệu thật nhiều người dùng + Đọc/Lưu/Xuất Google Drive/Docs/Sheets | Toàn hệ thống | **Milestone 6** (Supabase + Google API + Cron Sync + Vercel) |

---

## Milestone 1: Nền Tảng MVP, Nhận Diện `.webp` & Dashboard (✅ Đã hoàn thành)
- **Trạng thái:** `DONE` (Đã build & kiểm thử tại `http://localhost:3000`).
- **Đã thực hiện:**
  - Step 1.1: Khởi tạo repo GitHub `trandat95/doanphuongtanthoihiep`, cài đặt Next.js 14 App Router, TypeScript strict, Tailwind CSS, Zustand, Recharts.
  - Step 1.2: Chuẩn hóa dữ liệu gốc (`src/data/database.json`), TypeScript types (`src/types/database.ts`), helper (`src/lib/database.ts`).
  - Step 1.3: Tải bộ nhận diện & ảnh thật từ Google Drive và nén sang `.webp` trong `public/images/` (`logo-tth.webp`, `logo-doan.webp`, `logo-hoi-lhtn.webp`, `logo-doi.webp`, `logo-daihoi.webp`, `logo-95nam.webp`, `cover-2026.webp`, `info-daihoi.webp`, `act-tthc.webp`, `act-kgvhhcm.webp`, `act-cayxoai.webp`, `act-nhansu.webp`, `act-hienmau.webp`, `act-95nam.webp`).
  - Step 1.4: Xây dựng Mock Auth RBAC 7 vai trò (`GUEST`, `CD`, `LD`, `UBKT`, `BCH`, `BTV`, `TT`) tại `src/store/authStore.ts` và `/login`.
  - Step 1.5: Xây dựng `AppLayout.tsx` Responsive (Desktop Sidebar + Mobile Drawer + Notification Bell) và `/dashboard` (4 Stat Cards, Recharts 16 KPI, Lịch sự kiện, Bản đồ điểm nóng lọc danh mục, 4 Đề án, Bảng văn bản xem trước).
  - Step 1.6 (Mobile UI/UX & Executive Polish):
    - Nạp font tiếng Việt `Be Vietnam Pro` + favicon `logo-tth.webp`.
    - Bổ sung **Mobile Bottom Navigation Bar** (vùng chạm `>= 44px`), Notification Dropdown chống tràn màn hình nhỏ, Biểu đồ Recharts cuộn ngang mượt trên màn hình 375px, và **Card View cho Văn bản trên Mobile** (thay bảng cuộn ngang).
    - Nâng cấp góc nhìn **High-level cho `TT`/`BTV`** trên `/dashboard` (Đoàn phí 6 tháng 48 Chi đoàn, Tiến độ Đại hội 26 KP, Đề xuất Khen thưởng & NGTTB Rank A), thẻ **"Đơn vị của bạn"** cho `CD`/`LD` kèm quy chuẩn BCH theo quân số, badge **đếm ngược ngày sự kiện**, hiển thị đủ 4 chỉ số Fanpage, mở rộng chi tiết Sự kiện (`agenda` & `assigned_units`), nút **Chỉ đường Google Maps** cho 19 điểm, tìm kiếm nhanh 11 văn bản, Popover Hồ sơ cá nhân + Đổi nhanh góc nhìn vai trò, Footer hành chính chuẩn và nút test nhanh `BCH` / `UBKT` trên `/login`.

---

## Milestone 2: Nâng Cấp UX Core, Tổ Chức Đa Khối & Nhân Sự (`/units`)
- **Mục tiêu:** Hoàn thiện khung điều hướng chuyên nghiệp (Desktop + Mobile) và số hóa toàn bộ cơ cấu 5 khối tổ chức + nhân sự cán bộ + đoàn viên.
- **Step-by-step:**
  - **Step 2.1 — Header & UX Core (`AppLayout.tsx` & High-level Dashboard `TT`/`BTV`):**
    - Thêm đồng hồ thời gian thực, nút **Fullscreen Presentation Mode** (phục vụ trình chiếu hội trường).
    - Xây dựng **Command Palette (`Ctrl + K`)** tìm kiếm tức thời đơn vị, Bí thư, văn bản, chỉ tiêu.
    - Thêm **Mobile Bottom Navigation Bar** (4 nút chạm tối thiểu `44x44px`: Tổng quan, Đơn vị, Nhiệm vụ, Văn bản).
    - Chuyển font sang `Be Vietnam Pro` tối ưu hiển thị tiếng Việt.
    - Nâng cấp góc nhìn **High-level cho Bí thư / PBT Thường trực (`TT`/`BTV`)** trên `/dashboard`: thêm thẻ tổng hợp tỷ lệ hoàn thành Đại hội, tình trạng nộp đoàn phí toàn phường và cảnh báo đơn vị cần đôn đốc.
  - **Step 2.2 — Trang Tổ chức & Đơn vị (`/units`):**
    - 5 Tabs phân khối: `Thường trực · BTV · BCH`, `Cơ sở Đoàn (26 KP + 16 Trường + 6 HCSN & Ngoài nhà nước)`, `7 Liên đội & Công tác Đội`, `Hội LHTN & 7 CLB`, `Hội đồng Đội & 7 Đơn vị kết nghĩa (KHLT)`.
    - Hiển thị badge cấp tổ chức (`Đoàn cơ sở` / `Chi đoàn cơ sở` / `Chi đoàn trực thuộc`, có con dấu riêng hay không) và quy mô BCH theo Điều lệ (`< 9 ĐV` chỉ Bí thư vs `>= 9 ĐV` BCH 3–5 đ/c).
    - Data Table hỗ trợ tìm kiếm, lọc theo khối (có bộ lọc riêng Khối Ngoài nhà nước/Doanh nghiệp), cột cố định trên Mobile.
    - **Slide-over Detail Drawer** hiển thị hồ sơ chi tiết: 1-tap Call (`tel:`), Copy SĐT/STK, thông tin Đại hội 2026–2027, tiến độ cam kết KHLT (với 7 đơn vị kết nghĩa) và sinh hoạt CLB (CLB Sức sống mới, Mùa hè số...).
    - Phân quyền che/hiện dữ liệu nhạy cảm (CCCD, ngày vào Đoàn/Đảng, STK chỉ `TT`/`BTV` thấy).
  - **Step 2.3 — Phân hệ Quản lý Đoàn viên & Đoàn phí (`/units/[code]` hoặc tab Đoàn viên):**
    - Bảng danh sách đoàn viên (`union_members`) gắn theo `unit_id`: số thẻ Đoàn, ĐV ưu tú, trạng thái sinh hoạt, Sổ Đoàn viên giấy, định mức & tình trạng nộp đoàn phí (`dues_6m_vnd`).
    - Phân quyền chặt: `CD` chỉ xem/cập nhật đoàn viên của Chi đoàn mình; `TT`/`BTV`/`UBKT` xem toàn phường.
    - Thêm tab **Theo dõi Đoàn phí & Vốn vay NHCSXH** cho `TT`/`BTV`.
  - **Step 2.4 — Xuất Excel (`.xlsx`):**
    - Tích hợp `xlsx` (SheetJS) xuất danh sách Chi đoàn, nhân sự BCH và bảng Đoàn viên ra file `.xlsx`.
- **Definition of Done (DoD):** `npm run build` pass 0 lỗi; `GUEST` bị chặn truy cập thông tin nhân sự nhạy cảm; Mobile drawer & Bottom bar thao tác mượt.

---

## Milestone 3: Kho Văn Bản, Xuất Word/Google Docs & Bản Đồ Số Leaflet (`/documents`, `/map`)
- **Mục tiêu:** Số hóa kho tài liệu đồng bộ với Google Drive, soạn nhanh công văn chuẩn NĐ 30/2020 và nâng cấp bản đồ số tương tác.
- **Step-by-step:**
  - **Step 3.1 — Trang Kho Văn bản (`/documents`):**
    - Tìm kiếm theo số hiệu/trích yếu, lọc theo loại văn bản và phạm vi (`Công khai` / `Nội bộ`).
    - Mở Drawer xem chi tiết metadata, link xem/tải file gốc trên Google Drive.
  - **Step 3.2 — Soạn nhanh Văn bản chuẩn Nghị định 30/2020/NĐ-CP:**
    - Mở khóa nút `+ Soạn nhanh CV / Thông báo` dành riêng cho `BTV` và `TT`.
    - Form nhập nhanh: Loại văn bản, Số hiệu, Trích yếu, Nội dung, Nơi nhận → Xuất tải ngay file `.docx` (dùng thư viện `docx`) đúng thể thức Quốc hiệu, Tiêu ngữ, chữ ký.
  - **Step 3.3 — Trang Bản đồ số Tương tác (`/map`):**
    - Tích hợp `leaflet` + `react-leaflet` + OpenStreetMap hiển thị 19+ `map_locations` với marker phân màu theo loại.
    - Nút **Chỉ đường Google Maps** cho từng địa điểm.
    - Chế độ **Chấm tọa độ GPS** (click trên bản đồ để lấy `lat/lng` và thêm/cập nhật Công trình Thanh niên cho `CD`/`LD`/`BTV`/`TT`).
- **Definition of Done (DoD):** File `.docx` tải về mở chuẩn trên Microsoft Word / Google Docs; Bản đồ Leaflet hiển thị chính xác 19 điểm và chấm được tọa độ mới.

---

## Milestone 4: Onboarding Gate, Điều Hành Giao Việc & Điều Lệ XIII (`/tasks`, `/governance`)
- **Mục tiêu:** Đưa vào vận hành các luồng nghiệp vụ cốt lõi hàng tuần/hàng tháng của Thường trực, BTV, BCH, UBKT và Cơ sở Đoàn.
- **Step-by-step:**
  - **Step 4.1 — Onboarding Gate (`OnboardingGateModal.tsx`):**
    - Kiểm tra trạng thái `is_onboarded` khi `CD` hoặc `LD` đăng nhập; khóa thao tác nền cho đến khi kê khai đủ Bí thư, SĐT, trụ sở, danh sách Chi đoàn/Chi đội con.
    - Validation động theo Điều lệ Đoàn: `< 3 ĐV` cảnh báo ghép sinh hoạt; `3–8 ĐV` chỉ kê khai Bí thư; `>= 9 ĐV` mở form kê khai đủ BCH Chi đoàn (3–5 đ/c).
    - Nút **Đồng bộ tổng ĐV** cộng dồn quân số từ Chi đoàn con lên đơn vị cấp trên.
  - **Step 4.2 — Bàn làm việc Giao việc & Duyệt minh chứng (`/tasks`):**
    - `TT` giao nhiệm vụ mới cho từng đơn vị/khối kèm hạn chót.
    - `CD`/`LD` nộp minh chứng (hỗ trợ chọn ảnh từ điện thoại → **tự nén `.webp` phía client** trước khi đính kèm).
    - `BTV`/`TT` lọc 5 trạng thái (*Tất cả, Chờ duyệt, Hoàn thành, Đang làm, Chưa làm*), mở Drawer **Chi tiết & Duyệt** để phê duyệt/trả lại kèm `activity_log`.
  - **Step 4.3 — Biểu quyết & Nghiệp vụ Điều lệ Đoàn (`/governance`):**
    - Phiên biểu quyết trực tuyến `BTV`/`BCH` + gửi đề xuất chỉnh sửa.
    - 4 Tab Điều lệ Đoàn: (1) Kỳ họp BCH & Điểm danh 15 đ/c + **cảnh báo vắng 3 kỳ**; (2) Sinh hoạt Chi đoàn tháng & Đại hội; (3) Nghiệp vụ ĐV & Đảng (Cảm tình Đoàn → Kết nạp → ĐV ưu tú → Phát triển Đảng; **Chuyển sinh hoạt 2 chiều song song App TNVN & Sổ Đoàn giấy** với SLA duyệt 24–48h); (4) UBKT, Kỷ luật & Khiếu nại.
- **Definition of Done (DoD):** Cơ sở chưa onboard không thể bỏ qua modal; luồng giao việc → nộp ảnh `.webp` → duyệt → cập nhật log chạy khép kín.

---

## Milestone 5: Điểm Danh QR, Thi Đua, Khen Thưởng & Cổng `GUEST` (`/events`, `/emulation`, `/awards`)
- **Mục tiêu:** Thay thế các Google Forms điểm danh/báo cáo rời rạc bằng quy trình khép kín trên Web App.
- **Step-by-step:**
  - **Step 5.1 — Sự kiện, Đăng ký Hoạt động & Điểm danh QR Hội trường (`/events`):**
    - Đồng bộ lịch tuần (`LỊCH TUẦN 2026`) và các sự kiện trọng điểm.
    - **Đăng ký hoạt động (`CD`/`LD`):** Bí thư Chi đoàn/Liên đội đăng ký danh sách lực lượng, đội thi, tiết mục tham gia từng chương trình (VD: Lễ hội Mùa đông bảng A/B, Lớp Cảm tình Đoàn, Chiến dịch tình nguyện) và theo dõi trạng thái xác nhận từ Đoàn phường.
    - Sinh mã **QR Code động** theo `qr_token` cho từng sự kiện; tích hợp camera quét QR trên Mobile (`html5-qrcode`) ghi nhận `attendance_logs` và xuất Excel danh sách điểm danh.
  - **Step 5.2 — Thi đua, Rèn luyện Đoàn viên & Xếp hạng (`/emulation`):**
    - Cơ sở tự chấm điểm theo bộ tiêu chí năm + Rèn luyện đoàn viên; BTV/TT thẩm định, cộng/trừ điểm thưởng phạt và tự động xếp hạng (`71-TB/ĐTN`).
    - Bảng theo dõi chuyên đề Đội (`Kế hoạch nhỏ`, `Công trình măng non` theo `09-HD/ĐTN-HĐĐ`, `Tin học trẻ`).
  - **Step 5.3 — Cổng Khen thưởng & Tuyên dương (`/awards`):**
    - Đồng hồ đếm ngược hạn nộp; theo dõi phân bổ chỉ tiêu Tập thể/Cá nhân (12 tập thể & 8 cá nhân Bằng khen Thành Đoàn).
    - Bảng xét chọn **Nhà giáo trẻ tiêu biểu 2026** (mã `NGT2026-*`, lọc theo 4 khối MN/TH/THCS/NCL & `Rank A/B/C`) và **51 gương Thanh niên tiên tiến làm theo lời Bác** (`30-QĐ/ĐTN`); tải mẫu biểu 01–03.
  - **Step 5.4 — Cổng Tương tác `GUEST`, Cầu nối Google Sheets & Trang Quản trị Admin (`/admin`):**
    - Form công khai cho thanh niên đăng ký Lớp Cảm tình Đoàn / Tình nguyện.
    - Công cụ import dữ liệu `.xlsx`/`.csv` từ các Google Sheets hiện hữu (`BÁO CÁO THÁNG`, `LỚP CẢM TÌNH ĐOÀN`, `LỊCH TUẦN 2026`).
    - **Trang Quản trị Admin (`/admin` — chỉ `TT`):**
      - *Quản lý Bài viết & Nội dung (CMS):* Tạo/sửa/ẩn-hiện bài viết hoạt động, sự kiện, đề án, chỉ tiêu KPI, banner (kèm nén ảnh `.webp`).
      - *Check & Duyệt Đăng ký:* Xem toàn bộ danh sách đăng ký từ Chi đoàn & `GUEST`, duyệt/từ chối và xuất Excel.
      - *Quản lý Tài khoản & Quyền:* Danh sách tài khoản cán bộ/đơn vị, bật/tắt trạng thái hoạt động, gán vai trò RBAC (`CD`, `LD`, `UBKT`, `BCH`, `BTV`, `TT`), xem nhật ký hoạt động (`audit_logs`).
- **Definition of Done (DoD):** Quét QR trên điện thoại ghi nhận đúng đơn vị/người tham dự; bảng thi đua tự tính tổng điểm và xếp hạng chính xác; Admin (`TT`) sửa được bài viết, duyệt được đăng ký và đổi quyền tài khoản ngay trên giao diện.

---

## Milestone 6: Backend Supabase (17+ Bảng), Tích Hợp Lưu Google Drive/Docs/Sheets & Deploy Production
- **Mục tiêu:** Chuyển từ dữ liệu tĩnh sang hệ thống đa người dùng thời gian thực, kết nối lưu trữ & xuất file trực tiếp lên Google Drive và phát hành chính thức.
- **Step-by-step:**
  - **Step 6.1 — Khởi tạo Supabase PostgreSQL & Storage:**
    - Tạo 17 bảng theo thiết kế + bảng `union_members`, viết script seed dữ liệu từ `database.json` và các file Excel trên Drive.
    - Thiết lập **Row Level Security (RLS)** khớp chính xác 7 vai trò RBAC (`GUEST`, `CD`, `LD`, `UBKT`, `BCH`, `BTV`, `TT`).
    - Cấu hình **Supabase Storage** lưu ảnh minh chứng `.webp` và tài liệu.
  - **Step 6.2 — API Đồng bộ 2 Chiều với Google Drive, Google Docs & Google Sheets:**
    - Thiết lập xác thực server-side (Google Service Account hoặc OAuth2 Refresh Token của `doanphuongtanthoihiep@gmail.com`).
    - `/api/drive/sync` (Đọc tự động Drive/Sheets → Web App): Quét thư mục `CONG VAN`, `BAO CAO`, `HINH ANH HOAT DONG 2026` và đọc Google Sheets (`LỊCH TUẦN 2026`, `ĐĂNG KÝ LỚP CẢM TÌNH ĐOÀN`) theo nút **"Đồng bộ ngay"** trong `/admin` hoặc **Cron Job tự động (15–30 phút/lần)**.
    - `/api/drive/upload` (Web App → Drive): Tự động đẩy minh chứng ảnh `.webp`/văn bản từ Web App vào đúng thư mục trên Google Drive.
    - `/api/export/gdocs`: Xuất văn bản NĐ 30/2020 thành file **Google Docs** trực tiếp trong thư mục `CONG VAN` để BTV/TT mở sửa cộng tác.
    - `/api/export/gsheets`: Xuất & đồng bộ bảng Đoàn viên, Điểm danh QR, Danh sách đăng ký, Thi đua thành **Google Sheets** trên Drive.
  - **Step 6.3 — PWA, Tối ưu & Deploy Vercel:**
    - Bật PWA (cài ra màn hình chính điện thoại), kiểm tra Lighthouse / Core Web Vitals (LCP < 2.0s).
    - Push code lên GitHub `trandat95/doanphuongtanthoihiep`, kết nối **Vercel** deploy production và gắn tên miền chính thức.
- **Definition of Done (DoD):** 2 tài khoản khác nhau đăng nhập cùng lúc thấy dữ liệu đồng bộ qua Supabase; xuất thử 1 văn bản sang Google Docs và 1 bảng sang Google Sheets thấy xuất hiện ngay trong Drive của phường; bản production chạy ổn định trên Vercel.
