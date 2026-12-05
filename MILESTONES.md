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

## Milestone 2: Nâng Cấp UX Core, Tổ Chức Đa Khối, Sơ Đồ Bộ Máy & Thẻ QR (`/units`, `/unit-card`) (✅ Đã hoàn thành)
- **Trạng thái:** `DONE` (Đã build & kiểm thử toàn diện Desktop + Mobile tại `http://localhost:3000`).
- **Mục tiêu:** Hoàn thiện khung điều hướng chuyên nghiệp (Desktop + Mobile), số hóa toàn bộ cơ cấu 5 khối tổ chức + 55 đơn vị + nhân sự + đoàn viên + trích xuất sâu hồ sơ & ảnh chân dung từ Google Drive.
- **Step-by-step đã triển khai:**
  - **Step 2.1 — Header, Tìm kiếm không dấu & Điều hành High-level (`AppLayout.tsx`, `CommandPalette.tsx`, `/dashboard`):**
    - Đồng hồ thời gian thực, **Fullscreen Presentation Mode**, hệ thống **Toast phản hồi nổi**, và **Mobile Bottom Navigation Bar** 5 nút (`Tổng quan`, `Đơn vị`, `Đoàn phí` kèm badge đôn đốc, `Sự kiện`, `Tìm nhanh`).
    - **Command Palette (`Ctrl + K`)** hỗ trợ tìm **không dấu tiếng Việt** và điều hướng bằng phím mũi tên (`↑` `↓` `Enter`).
    - **Bảng "Cần đôn đốc ngay" (`TT`/`BTV`)** tự động tổng hợp: 38/48 đơn vị chưa đối soát đoàn phí, danh sách đơn vị còn thiếu Bí thư, hạn nộp 03 bài tham luận 27/12/2026 và nút **Copy tin nhắn Zalo đôn đốc**.
    - Khai thác sâu Google Drive trên `/dashboard`: Modal **Thi đua & Nhà giáo trẻ tiêu biểu 2026** (kèm ảnh chân dung từ Drive), thẻ **Phường Tân Thới Hiệp sau sáp nhập 01/07/2026**, tab **Lịch Tuần 48/2026** và link mở file gốc trên Drive.
  - **Step 2.2 — Trang Tổ chức, Sơ đồ Bộ máy & Thẻ QR (`/units`, `/unit-card`):**
    - **Sơ đồ Bộ máy (`OrgChartSection.tsx`):** Sơ đồ phân tầng *Bí thư → 2 Phó Bí thư → BTV & HĐĐ → 4 Khối cơ sở*, kèm bộ **40 ảnh chân dung `.webp` thật từ Google Drive** (26/26 Bí thư KP01–KP26, BTV, BCH, UBKT, NGTTB) và **Danh bạ ảnh 26 Bí thư Khu phố**.
    - **6 Tabs quản lý (`/units`):** `Cơ sở Đoàn (48)` (4 thẻ Khối, lọc trạng thái nhanh, sắp xếp, chuyển đổi Bảng / Thẻ lưới, chỉnh sửa & **Upload Avatar** trong `UnitDetailDrawer` kèm duyệt Trước/Sau), `Thường trực · BTV · BCH`, `7 Liên đội & Đội`, `Hội LHTN & 7 CLB`, `7 Kết nghĩa (KHLT)` (sửa ghi chú tiến độ + xuất Excel), `Đoàn viên & Đoàn phí`.
    - **Thẻ QR Chi đoàn & Trang công khai `/unit-card`:** Sinh mã QR tải `.png`, **Mẫu In Poster A5** dán Văn phòng Khu phố, và trang `/unit-card?code=...` không cần đăng nhập cho thanh niên chuyển sinh hoạt gọi ngay Bí thư (`tel:`).
  - **Step 2.3 — Phân hệ Đoàn viên, Sổ Đoàn phí & Xuất/Nhập Excel (`MembersDuesSection.tsx`):**
    - Quản lý danh sách đoàn viên, theo dõi **Sổ Đoàn viên giấy**, Import/Export `.xlsx`/`.csv`, 4 thẻ **Tiến độ Đoàn phí theo Khối**, nút **Copy nhắc nợ Zalo**, và **Bulk Actions** (tick chọn nhiều đơn vị/đoàn viên cùng lúc).
- **Definition of Done (DoD):** `tsc --noEmit` & `npm run build` pass `0` lỗi; `0` lỗi console/HTTP trên Chromium Desktop & Mobile.

---

## Milestone 3: Kho Văn Bản, Xuất Word/Google Docs & Bản Đồ Số Leaflet (`/documents`, `/map`) (✅ Đã hoàn thành)
- **Trạng thái:** `DONE` (Đã build, đồng bộ Nhost Postgres & deploy production trên Vercel).
- **Mục tiêu:** Số hóa kho tài liệu đồng bộ với Google Drive & Nhost Postgres, soạn nhanh công văn chuẩn NĐ 30/2020 và nâng cấp bản đồ số tương tác.
- **Step-by-step đã triển khai:**
  - **Step 3.1 — Trang Kho Văn bản (`/documents`):**
    - Tích hợp 11 văn bản gốc, các văn bản/kế hoạch nổi bật từ Google Drive (`Lịch Tuần 48/2026`, `Lễ hội Mùa đông 2026`, `Quy chế NGTTB 2026`) và bảng `documents_custom` trên Nhost Postgres (`/api/m3-state`, `useM3Store`).
    - Tìm kiếm không dấu (`normalizeVi`), lọc theo loại văn bản, phạm vi (`Công khai` / `Nội bộ`) và nguồn; Drawer xem chi tiết, sao chép trích dẫn, mở link gốc Google Drive và tải bản `.docx`.
  - **Step 3.2 — Soạn nhanh Văn bản chuẩn Nghị định 30/2020/NĐ-CP (`DocxComposerModal.tsx`, `docxExport.ts`):**
    - Mở khóa nút `+ Soạn nhanh CV / Thông báo (NĐ 30)` dành riêng cho `BTV` và `TT`, kèm 3 mẫu nạp nhanh và xem trước bản A4 trực tiếp (*Thể thức Đoàn TNCS HCM* hoặc *Quốc hiệu NĐ 30/2020*).
    - Kết xuất file `.docx` thật qua thư viện `docx` chuẩn khổ A4, font Times New Roman 13–14pt, Quốc hiệu/Tiêu ngữ, Nơi nhận và chữ ký, đồng thời lưu đồng bộ lên Nhost Postgres.
  - **Step 3.3 — Trang Bản đồ số Tương tác (`/map`):**
    - Tích hợp `leaflet` + `react-leaflet` + OpenStreetMap hiển thị 19 địa điểm nền cùng điểm GPS tùy chỉnh từ bảng `map_locations_custom` trên Nhost Postgres (`InteractiveLeafletMap.tsx`), phân màu theo loại, tìm kiếm không dấu, định vị vị trí người dùng (`Geolocation`) và nút **Chỉ đường Google Maps**.
    - Chế độ **Chấm tọa độ GPS** (click trực tiếp lên bản đồ để lấy `Lat/Lng`, gắn với Chi đoàn/Liên đội và lưu ngay lên Nhost Postgres cho `CD`/`LD`/`UBKT`/`BCH`/`BTV`/`TT`).
- **Definition of Done (DoD):** `tsc --noEmit` & `npm run build` pass `0` lỗi; File `.docx` tải về mở chuẩn theo NĐ 30/2020; Bản đồ Leaflet hiển thị chính xác toàn bộ điểm và chấm/lưu được tọa độ mới lên Nhost Postgres.

---

## Milestone 4: Onboarding Không Khóa, Giao Việc GPS, Thi Đua 55 Chi Đoàn, Mạng Xã Hội, Quản Trị User & Điều Lệ XIII (`/tasks`, `/governance`, `/feed`, `/admin`) (✅ Đã hoàn thành)
- **Trạng thái:** `DONE` (Đã build, kiểm thử API + Chromium Desktop/Mobile & deploy Production trên Vercel).
- **Mục tiêu:** Đưa vào vận hành các luồng nghiệp vụ cốt lõi hàng tuần/hàng tháng của Lãnh đạo Đảng ủy (xem High-level), Bí thư/Phó Bí thư/BTV (trực tiếp điều hành), BCH, UBKT và 55 Cơ sở Đoàn.
- **Step-by-step đã triển khai:**
  - **Step 4.1 — Onboarding Không Khóa (`OnboardingGateModal.tsx`, `AppLayout.tsx`):**
    - Mở sẵn toàn bộ hệ thống cho `CD`/`LD` sử dụng ngay; hiển thị **Banner Cảnh báo vàng** nếu đơn vị chưa kê khai Onboarding (*Bổ sung ngay / Để sau*) và cho phép chỉnh sửa, cập nhật lại bất kỳ lúc nào.
    - Validation động theo Điều lệ Đoàn XIII: `< 3 ĐV` cảnh báo ghép sinh hoạt; `3–8 ĐV` chỉ kê khai Bí thư; `>= 9 ĐV` mở bảng BCH 3–5 đ/c; nút **Đồng bộ tổng ĐV**.
  - **Step 4.2 — Giao việc, Điểm danh Ảnh `.webp` + Bắt Tọa độ GPS, Ma trận Thi đua 55 Chi đoàn & Thư viện Thiện nguyện (`/tasks`):**
    - Giao nhiệm vụ kèm Vùng sự kiện GPS (`TTH_EVENT_ZONES`, bán kính mét) và 2 chế độ: **Giai đoạn 1** (cho nộp ảnh `.webp` + GPS, chỉ Cấp Điều hành/Lãnh đạo/UBKT thấy sai lệch `Đúng vùng / Ngoài vùng`) và **Giai đoạn 2** (khóa vùng GPS nghiêm ngặt).
    - Bảng **Thi đua & Ma trận 55 Chi đoàn × Từng Hoạt động Đoàn phường**, Triển khai CV Thành Đoàn 1-tap, và **Thư viện Hình ảnh Hoạt động & Thiện nguyện**.
  - **Step 4.3 — Biểu quyết & Nghiệp vụ Điều lệ XIII (`/governance`):**
    - Phiên biểu quyết trực tuyến `BTV`/`BCH` + đề xuất chỉnh sửa; 4 Tab Điều lệ XIII: Kỳ họp BCH 15 đ/c + **cảnh báo vắng >= 3 kỳ liên tiếp**, Sinh hoạt Chi đoàn tháng & Đại hội, Nghiệp vụ ĐV & Chuyển SH 2 chiều song song App TNVN + Sổ giấy (SLA 24–48h), và UBKT.
  - **Nâng cấp bổ sung trong Phase 4:**
    - **Mạng xã hội Chi đoàn (`/feed`):** Các Chi đoàn đăng bài + ảnh `.webp`, thả tim (Like) & bình luận (Comment) lưu Nhost Postgres (`social_posts_m4`).
    - **66 Tài khoản & Trang Admin Quản lý User (`/admin`, `/login`):** Username chuẩn hóa (`cdkp1..cdkp26`, Chi đoàn Trường học, Liên đội, `pbttt`, `bithudoan`, `phobithudoan`, `btv_03..05`, `ubkt1`) với mật khẩu mặc định `123456` (băm SHA-256 trên Nhost `auth_users_m4`), tự đổi mật khẩu, Admin reset `123456`/đặt MK/khóa/sửa role.
    - **Phân cấp Lãnh đạo vs Điều hành & Mobile UX:** `pbttt` (Phó Bí thư TT Đảng ủy) xem High-level & Giám sát; Bí thư, Phó Bí thư Đoàn phường & BTV trực tiếp điều hành; tối ưu Mobile Card Views + Bottom Nav 5 nút (`390x844`).
- **Definition of Done (DoD):** Toàn bộ 14 routes build pass `0` lỗi; Nhost Postgres lưu đồng bộ `tasks_m4`, `task_submissions_m4`, `charity_gallery_m4`, `unit_onboarding_m4`, `governance_m4`, `social_posts_m4`, `auth_users_m4`; đã nghiệm thu Desktop & Mobile.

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
