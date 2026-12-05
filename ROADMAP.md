# Kiến Trúc & Roadmap Nâng Cấp Hệ Thống Điều Hành Hoạt Động Số — Đoàn Phường Tân Thới Hiệp

> **Vai trò biên soạn:** Senior Full-Stack & System Architect  
> **Tham chiếu gốc:** [architecture_doan_phuong_tan_thoi_hiep.md](file:///d:/doanphuongtanthoihiep/architecture_doan_phuong_tan_thoi_hiep.md) (Mô hình tham khảo Tuổi trẻ Phú Mỹ — 3 cấp truy cập, 4 phân hệ, 17 bảng dữ liệu)  
> **Phạm vi:** Không bao gồm phân hệ Trợ lý AI trong các giai đoạn hiện tại.

---

## 1. Kiểm Toán Hiện Trạng (Phase 1 Audit vs. Kiến Trúc Phú Mỹ)

### 1.1. Những gì đã Implement (Phase 1 — Đã nghiệm thu & Build thành công)
| Hạng mục | Trạng thái | Chi tiết triển khai thực tế |
| :--- | :---: | :--- |
| **Core Stack & Types** | ✅ Xong | Next.js 14 App Router, TypeScript strict, Tailwind CSS, Recharts, Zustand (`src/types/database.ts`, `src/lib/database.ts`). |
| **CSDL Khởi tạo (JSON)** | ✅ Xong | `src/data/database.json` chứa metadata, 7 vai trò RBAC, BTV/BCH, 26 KP, 16 Trường, 6 HCSN, 7 Liên đội, 16 KPI, 19 tọa độ, 11 văn bản. |
| **Bộ Nhận diện `.webp`** | ✅ Xong | Tải từ Google Drive và nén tối ưu sang `.webp` trong `public/images/` (`logo-tth.webp` 40.2KB, `logo-doan.webp` 41.9KB, `logo-hoi-lhtn.webp` 8.8KB, `logo-ngang.webp` 35.7KB, `banner-hoinghi.webp` 177.7KB). |
| **Auth & RBAC 7 Vai trò** | ✅ Xong | `src/store/authStore.ts` + `src/app/login/page.tsx` hỗ trợ `GUEST`, `CD`, `LD`, `UBKT`, `BCH`, `BTV`, `TT` kèm nút test nhanh. |
| **AppLayout Responsive** | ✅ Xong | `src/components/layout/AppLayout.tsx` có Sidebar cố định Desktop, Hamburger Drawer Mobile, menu lọc theo `role`, chuông thông báo sự kiện. |
| **Dashboard Tổng quan** | ✅ Xong | `src/app/dashboard/page.tsx` + `KpiChart.tsx`: Banner chào, 4 Stat Cards, biểu đồ Recharts 16 chỉ tiêu 2026, Lịch sự kiện (lọc Public/Nội bộ), Bản đồ điểm nóng lọc danh mục, 4 Đề án, Bảng văn bản xem trước. |

### 1.2. Khoảng trống cần lấp đầy (Gap Analysis so với Bản Phú Mỹ)
1. **Header & Tiện ích vận hành:** Thiếu đồng hồ thời gian thực, nút đồng bộ `Live`, chế độ toàn màn hình (khi trình chiếu hội nghị), thanh tìm kiếm nhanh toàn hệ thống.
2. **Onboarding Gate:** Chưa có cơ chế khóa bắt buộc kê khai hồ sơ đầu kỳ cho `CD` / `LD` và nút *Đồng bộ tổng ĐV* từ Chi đoàn con lên Đoàn cơ sở.
3. **Phân hệ Tổ chức 5 Khối (`/units`):** Chưa có màn hình quản trị chi tiết 26 Chi đoàn KP, 16 Chi đoàn Trường, 6 HCSN, 7 Liên đội, Hội LHTN, Hội đồng Đội & CLB.
4. **Bàn làm việc & Giao việc (`/tasks`):** Chưa có luồng Thường trực giao việc → Cơ sở nộp minh chứng → BTV/TT lọc 5 trạng thái và duyệt + Nhật ký xử lý.
5. **Biểu quyết & Điều lệ XIII (`/governance`):** Chưa có phiên biểu quyết BTV/BCH, đề xuất chỉnh sửa, và 4 tab Điều lệ XIII (*Kỳ họp BCH & Điểm danh*, *Sinh hoạt Chi đoàn tháng*, *Nghiệp vụ ĐV & Đảng*, *UBKT, Kỷ luật & Khiếu nại*).
6. **Điểm danh QR, Thi đua & Khen thưởng (`/events`, `/emulation`, `/awards`):** Chưa có sinh/quét QR hội trường, tự chấm & thẩm định thi đua, cổng khen thưởng có đồng hồ đếm ngược.
7. **Kho Văn bản đầy đủ & Soạn nhanh NĐ 30/2020 (`/documents`):** Mới chỉ hiển thị 6 dòng xem trước ở Dashboard, chưa có trang riêng, lọc nâng cao và xuất `.doc`/`.docx` cho `BTV`/`TT`.
8. **Bản đồ số tương tác (`/map`):** Mới hiển thị dạng danh sách thẻ, chưa có bản đồ `Leaflet.js` + chấm tọa độ GPS trực tiếp trên map.
9. **Persistence thực tế:** Dữ liệu hiện đọc từ JSON tĩnh + `localStorage` cho auth; chưa có Database PostgreSQL (Supabase) để nhiều cán bộ thao tác đồng thời.

---

## 2. Đề Xuất Nâng Cấp Kiến Trúc & Tính Năng Mới (Vượt Trội Hơn Bản Gốc Phú Mỹ)

Đứng ở góc độ kiến trúc hệ thống thực chiến cho **3.205 đoàn viên** và **55 đơn vị cơ sở** tại Tân Thới Hiệp, hệ thống cần bổ sung các năng lực sau:

1. **Command Palette (`Ctrl + K` / Nút tìm kiếm nhanh trên Mobile):**
   - Cho phép Thường trực và BTV gõ tên Khu phố (VD: `KP14`), tên Bí thư, số hiệu văn bản hoặc tên chỉ tiêu để nhảy thẳng tới hồ sơ/SĐT/Zalo/tài liệu chỉ trong 1 giây.
2. **PWA (Progressive Web App) & Tối ưu Ảnh Hiện trường:**
   - Cán bộ Đoàn chủ yếu thao tác bằng điện thoại khi đi cơ sở (Chủ nhật xanh, Điểm hỗ trợ DVC Cụm KP 61–66, Điểm Suất ăn 0 đồng).
   - Hỗ trợ cài app ra màn hình chính điện thoại, và tự động **nén ảnh chụp minh chứng sang `.webp`** ngay phía client (Canvas/WebAssembly) trước khi upload lên Storage để tiết kiệm 80–90% dung lượng 4G và băng thông server.
3. **Rule-based Smart Alerts (Cảnh báo Quy trình Tự động — Không cần AI):**
   - **Cảnh báo Điều lệ XIII:** Tự động tô đỏ nếu Ủy viên BCH vắng 3 kỳ họp liên tiếp; cảnh báo Chi đoàn chưa nộp biên bản sinh hoạt tháng.
   - **Cảnh báo Tiến độ & Đại hội:** Đếm ngược hạn nộp tham luận/hồ sơ khen thưởng; nhắc lịch Đại hội Chi đoàn nhiệm kỳ 2026–2027 sắp tới hạn.
4. **Document & Excel Engine (Xuất Văn bản & Báo cáo Chuẩn):**
   - Xuất trực tiếp Công văn/Thông báo `.docx` đúng thể thức **Nghị định 30/2020/NĐ-CP** (Quốc hiệu, Tiêu ngữ, Số ký hiệu `...-CV/ĐTN`, nơi nhận).
   - Xuất Excel (`.xlsx`) tổng hợp đoàn phí 6 tháng, danh sách trích ngang BCH, bảng chấm điểm thi đua thay cho tổng hợp thủ công.
5. **Cầu nối Chuyển tiếp Google Sheets / Forms (Legacy Bridge):**
   - Trong thời gian chuyển đổi các đơn vị từ Google Forms cũ (`BÁO CÁO THÁNG`, `ĐĂNG KÝ LỚP CẢM TÌNH ĐOÀN`, `NGTTB`), cung cấp script/import `.xlsx`/`.csv` từ các bảng Google Sheets hiện hữu vào thẳng CSDL Web App để không mất dữ liệu lịch sử năm 2026.
6. **Cổng Tương tác Công khai (`GUEST` Portal Value-Add):**
   - Người dân & thanh niên phường có thể xem bản đồ **Điểm hỗ trợ DVC trực tuyến (Cụm KP 61–66)**, **Điểm Suất ăn 0 đồng**, lịch **Lễ hội Mùa đông** và gửi **Đăng ký tham gia Lớp Cảm tình Đoàn / Tình nguyện** trực tiếp.

---

## 3. Chiến Lược Nâng Cấp UI/UX Chuyên Sâu (Senior UX/UI Spec)

### 3.1. Hệ thống Thiết kế (Design System & Visual Hierarchy)
- **Typography:** Chuyển sang font `Be Vietnam Pro` hoặc `Inter` (qua `next/font/google`) để hiển thị dấu tiếng Việt sắc nét ở cả kích thước nhỏ (`11px`–`12px` trong bảng dữ liệu).
- **Bảng màu ngữ nghĩa (Semantic Tokens):**
  - Thương hiệu chính: `#0056A3` (Xanh Đoàn), Hover `#0070D2`, Nền nhấn `#EFF6FF`.
  - Trạng thái công việc (5 màu chuẩn): `Chờ duyệt` (Amber `#D97706`), `Hoàn thành` (Emerald `#059669`), `Đang làm` (Sky `#0284C7`), `Chưa làm` (Slate `#64748B`), `Quá hạn/Cảnh báo` (Rose `#E11D48`).
- **Tỷ lệ tương phản & Chế độ Trình chiếu:**
  - Đạt chuẩn WCAG AA (`>= 4.5:1`). Bổ sung **Fullscreen Presentation Mode** trên Header (ẩn Sidebar, phóng to biểu đồ & bảng số liệu) phục vụ trình chiếu trực tiếp tại Hội nghị Giao ban / Tổng kết tại Hội trường 226 Trương Thị Hoa.

### 3.2. Trải nghiệm Mobile-First & Giảm Tải Nhận Thức (Cognitive Load)
- **Mobile Bottom Navigation Bar:** Trên màn hình `< 768px`, ngoài Hamburger Drawer cho toàn bộ menu, gắn thanh điều hướng cố định phía dưới cho 4 tác vụ tần suất cao: `Tổng quan`, `Đơn vị`, `Nhiệm vụ/QR`, `Văn bản`. Vùng chạm tối thiểu `44x44px`.
- **Slide-over Detail Drawer (Thay vì chuyển trang liên tục):** Khi xem chi tiết hồ sơ Bí thư Chi đoàn KP, duyệt minh chứng đơn vị hay xem nội dung văn bản, mở **Drawer trượt từ bên phải** để giữ nguyên ngữ cảnh bảng lọc phía sau.
- **Data Table Thông minh:** Thanh lọc dính (`sticky filter bar`), cột đầu tiên cố định khi cuộn ngang trên điện thoại, hỗ trợ **1-tap Call (`tel:`)** và **Copy SĐT / Số tài khoản / Mã đơn vị** ngay trên dòng bảng.
- **Micro-interactions & Feedback:** Skeleton loading đồng bộ từng block, Toast thông báo thao tác thành công/lỗi ở góc dưới, Empty State có nút hành động gợi ý rõ ràng.

---

## 4. Roadmap Triển Khai Chi Tiết (5 Giai Đoạn)

### Giai đoạn 1: Nền tảng, Xác thực RBAC & Tổng quan (✅ Đã hoàn thành)
- Đã triển khai `/login`, `/dashboard`, `AppLayout`, `KpiChart`, bộ `.webp` từ Drive.

### Giai đoạn 2: Tổ chức Đa khối, Kho Văn bản, Bản đồ số Leaflet & Header Nâng cao
- **Routes mới:** `/units`, `/documents`, `/map`.
- **Chi tiết kỹ thuật:**
  1. **Header & UX Core:** Thêm đồng hồ thời gian thực, nút Fullscreen Presentation Mode, Command Palette (`Ctrl+K`) tìm nhanh đơn vị/văn bản/cán bộ, Mobile Bottom Bar.
  2. **Trang Tổ chức & Đơn vị (`/units`):**
     - 5 Tabs khối tổ chức: *Thường trực · BTV · BCH*, *Cơ sở Đoàn (26 KP + 16 Trường + 6 HCSN)*, *7 Liên đội*, *Hội LHTN & 7 CLB*, *Hội đồng Đội & 7 Đơn vị kết nghĩa*.
     - Data Table có tìm kiếm, lọc, Drawer xem chi tiết (Bí thư, ngày sinh, trình độ, ngân hàng, địa điểm/thời gian Đại hội 2026–2027), nút gọi nhanh `tel:` và xuất Excel/CSV.
  3. **Trang Kho Văn bản & Soạn nhanh (`/documents`):**
     - Lọc theo loại (`Kế hoạch`, `Thông báo`, `Công văn`, `Quyết định`, `Báo cáo`), phạm vi (`Công khai` / `Nội bộ`), tìm theo số hiệu.
     - Nút **`+ Soạn nhanh CV / Thông báo (.doc)`** chuẩn NĐ 30/2020/NĐ-CP mở khóa cho `BTV` và `TT` (tạo file `.doc` tải về ngay trên trình duyệt).
  4. **Trang Bản đồ số Tương tác (`/map`):**
     - Tích hợp `leaflet` + `react-leaflet` + OpenStreetMap hiển thị 19+ `map_locations` với marker phân màu theo loại.
     - Cho phép `CD`/`LD`/`BTV`/`TT` bấm **Chấm tọa độ trên bản đồ** để thêm/cập nhật Công trình Thanh niên, kèm nút **Chỉ đường Google Maps**.
- **Tiêu chí nghiệm thu (AC):** `npm run build` sạch; `GUEST` không thấy văn bản nội bộ & tab nhân sự nhạy cảm; Leaflet render mượt trên Mobile/Desktop.

### Giai đoạn 3: Onboarding Gate, Điều hành Giao việc & Nghiệp vụ Điều lệ XIII
- **Routes mới:** `/tasks`, `/governance`.
- **Chi tiết kỹ thuật:**
  1. **Onboarding Gate (`src/components/auth/OnboardingGateModal.tsx`):**
     - Tự động kiểm tra khi `CD` hoặc `LD` đăng nhập (`is_onboarded === false`): khóa thao tác nền (chặn ESC và click ngoài) cho đến khi điền đủ Bí thư, SĐT, Địa chỉ trụ sở, danh sách Chi đoàn/Chi đội con và xác nhận.
     - Nút **Đồng bộ tổng ĐV** tự động cộng dồn quân số từ các Chi đoàn con lên đơn vị cấp trên.
  2. **Bàn làm việc & Duyệt minh chứng (`/tasks`):**
     - `TT` tạo & giao nhiệm vụ mới (`tasks_assignments`) cho từng nhóm đơn vị hoặc toàn phường.
     - `CD`/`LD` nộp minh chứng (kèm nén ảnh `.webp` tự động phía client hoặc dán link Drive).
     - `BTV`/`TT` lọc 5 trạng thái (*Tất cả, Chờ duyệt, Hoàn thành, Đang làm, Chưa làm*), mở Drawer **Chi tiết & Duyệt** để phê duyệt/trả lại kèm lý do và ghi `activity_log`.
  3. **Biểu quyết BCH & Nghiệp vụ Điều lệ XIII (`/governance`):**
     - **Biểu quyết & Đề xuất:** `BTV`/`TT` tạo phiên biểu quyết (`voting_sessions`) có thời hạn; `BCH`/`BTV`/`TT` bỏ phiếu và gửi đề xuất chỉnh sửa (`amendment_proposals`).
     - **4 Tab Điều lệ XIII:**
       - Tab 1: *Kỳ họp BCH & Điểm danh* (`TT` tạo kỳ họp, tự động cảnh báo vắng 3 kỳ).
       - Tab 2: *Sinh hoạt Chi đoàn & Đại hội* (theo dõi nộp biên bản tháng, tiến độ Đại hội 2026–2027).
       - Tab 3: *Nghiệp vụ Đoàn viên & Đảng* (kết nạp mới, giới thiệu ĐV ưu tú 91/32, trưởng thành Đoàn).
       - Tab 4: *UBKT, Kỷ luật & Khiếu nại* (dành cho `UBKT`, `BTV`, `TT`).

### Giai đoạn 4: Điểm danh QR Hội trường, Thi đua & Cổng Khen thưởng
- **Routes mới:** `/events`, `/emulation`, `/awards`.
- **Chi tiết kỹ thuật:**
  1. **Sự kiện & Điểm danh QR (`/events`):**
     - Quản lý lịch tuần (`LỊCH TUẦN 2026`) và sự kiện trọng điểm (`Lễ hội Mùa đông 19/12`, `Hội nghị Tổng kết 30/12`).
     - Sinh mã **QR Code động** theo từng sự kiện (`qr_token`); trang quét QR trên camera điện thoại (`html5-qrcode`) để cán bộ/đại biểu điểm danh tại hội trường và xuất danh sách có mặt ngay lập tức.
  2. **Thi đua & Xếp hạng (`/emulation`):**
     - Bảng tiêu chí thi đua năm: Cơ sở tự chấm điểm (`self_score`), đính kèm minh chứng; BTV/TT thẩm định (`verified_score`), cộng/trừ điểm thưởng phạt và tự động xếp hạng.
  3. **Cổng Khen thưởng (`/awards`):**
     - Đồng hồ đếm ngược thời hạn nộp hồ sơ.
     - Quản lý phân bổ chỉ tiêu Tập thể/Cá nhân (Thành Đoàn, Nhà giáo trẻ tiêu biểu 2026 theo 4 khối MN/TH/THCS/NCL), tải sẵn mẫu biểu 01–03.

### Giai đoạn 5: Chuyển đổi Backend Supabase (17 Bảng), PWA & Triển khai Production
- **Hạ tầng dữ liệu thực tế:**
  - Triển khai **17 bảng PostgreSQL** trên **Supabase** đúng theo Section 5 của [architecture_doan_phuong_tan_thoi_hiep.md](file:///d:/doanphuongtanthoihiep/architecture_doan_phuong_tan_thoi_hiep.md).
  - Thiết lập **Row Level Security (RLS)** ở tầng Database khớp 7 vai trò (`GUEST`, `CD`, `LD`, `UBKT`, `BCH`, `BTV`, `TT`) để đảm bảo bảo mật dữ liệu CCCD/ngân hàng/văn bản nội bộ.
  - Cấu hình **Supabase Storage** lưu file minh chứng `.webp` và tài liệu PDF/DOCX; viết script seed toàn bộ dữ liệu từ `database.json` và import từ các Google Sheets hiện có.
- **Production Readiness:**
  - Kích hoạt PWA Service Worker, tối ưu Core Web Vitals (LCP < 2.0s), cấu hình CI/CD GitHub → Vercel và gắn tên miền chính thức.

---

## 5. Ánh Xạ Tài Nguyên Google Drive Thực Tế vào Từng Phân Hệ

| Phân hệ Web App | Giai đoạn | Tài nguyên gốc trên Google Drive (`doanphuongtanthoihiep@gmail.com`) | Cách sử dụng trong hệ thống |
| :--- | :---: | :--- | :--- |
| **Nhận diện & Media** | GĐ 1 (Xong) | `logo TTH xoa nen.png`, `logo DoanThanhnien xoa nen.png`, `logo hoi lhtn xoa nen.png`, `Logo ngang.png`, `Phong HN.jpg` | Đã nén `.webp` tại `public/images/`; mở rộng thêm thư viện ảnh từ `HINH ANH HOAT DONG 2026`. |
| **Tổ chức & Đơn vị** | GĐ 2 | `THỐNG KÊ CƠ SỞ ĐOÀN.xlsx`, `Số lượng đoàn viên chi đoàn...`, `BÁO CÁO CHI ĐOÀN NGOÀI NHÀ NƯỚC`, `DAI HOI CAC CHI DOAN`, `(VTS) DS bàn giao chỉ huy Đội` | Bổ sung dữ liệu chi đoàn ngoài nhà nước, chỉ huy Đội, tiến độ Đại hội vào `/units`. |
| **Kho Văn bản** | GĐ 2 | Thư mục `CONG VAN`, `BAO CAO`, `BIEN BAN`, `HUONG DAN`, `00. Biểu mẫu kèm theo`, `TÀI LIỆU HỘI NGHỊ 05/11/2026` | Chuẩn hóa metadata, phân tách `Công khai`/`Nội bộ`, gắn link tải & mẫu NĐ 30/2020. |
| **Giao việc & Lịch** | GĐ 3–4 | `LỊCH TUẦN 2026`, `nhiem-vu-va-cong-viec_20261202.xlsx`, `GIAO BAN NGAY 1.12.26 - DOAN HOI` | Import dữ liệu công việc & lịch tuần sang `/tasks` và `/events`. |
| **Báo cáo & Điểm danh** | GĐ 3–4 | Form/Sheet `BÁO CÁO THÁNG CÁC CSĐ TRỰC THUỘC`, `Điểm danh họp giao ban`, `ĐĂNG KÝ THAM GIA LỚP CẢM TÌNH ĐOÀN` | Thay thế Google Forms rời rạc bằng form nội bộ gắn RBAC + quét QR tại hội trường. |
| **Thi đua & Khen thưởng** | GĐ 4 | `BẰNG KHEN TĐ TỔNG KẾT NĂM 2026` (`CÁ NHÂN`, `TẬP THỂ`), `QUY CHẾ NHÀ GIÁO TRẺ TIÊU BIỂU`, 4 Form `Giáo viên` (MN/TH/THCS/NCL), `Mùa hè số 2026`, `DANH SACH DUYET HO VAY THANG 12.xls` | Số hóa hồ sơ xét NGTTB, Bằng khen Thành Đoàn, theo dõi chỉ tiêu NHCSXH & Mùa hè số. |

---

## 6. Kiến Trúc Chuyên Sâu: Tài Liệu, Nhân Sự, Đoàn Viên, Lưu Trữ CSDL & Tích Hợp Google Drive

### 6.1. Cơ sở dữ liệu (Database) sẽ được lưu ở đâu?
Hệ thống được thiết kế theo lộ trình **2 giai đoạn chuyển tiếp an toàn**:
1. **Hiện tại (Phase 1–2 — Demo & Vận hành nhẹ):**
   - Dữ liệu đọc từ `src/data/database.json` (triển khai tĩnh trên Vercel/Local) + trạng thái phiên/nháp lưu tạm tại `localStorage` của trình duyệt.
   - *Ưu điểm:* Chạy ngay 0đ, không cần cấu hình server DB, phù hợp kiểm thử giao diện và phân quyền.
   - *Giới hạn:* Khi một Chi đoàn nộp báo cáo hoặc cập nhật quân số, dữ liệu chưa đồng bộ tức thời sang máy của Thường trực.
2. **Vận hành chính thức (Phase 5 — Production):**
   - **Database quan hệ:** **Supabase PostgreSQL** (17 bảng chuẩn hóa), bảo vệ bằng **Row Level Security (RLS)** theo đúng 7 vai trò RBAC (`GUEST`, `CD`, `LD`, `UBKT`, `BCH`, `BTV`, `TT`).
   - **File nhị phân (Ảnh, PDF, DOCX):** Kết hợp **Supabase Storage** (truy cập nhanh trên Web App, ảnh tự nén `.webp`) và **Google Drive** của Đoàn phường (`doanphuongtanthoihiep@gmail.com`) làm kho lưu trữ/đồng bộ dài hạn.

---

### 6.2. Quản lý Tài liệu & Kho Văn bản (`/documents`)
- **Cấu trúc Metadata trong DB (`documents`):** `doc_number` (Số hiệu), `issued_date`, `title`, `doc_type` (Kế hoạch, Công văn, Thông báo, Quyết định, Báo cáo, Quy chế), `scope` (`Công khai` / `Nội bộ`), `unit_scope` (Toàn phường / Khối KP / Khối Trường), `file_format` (`.pdf`, `.docx`, `.xlsx`, `gdoc`), `storage_url`, `drive_file_id`.
- **Phân quyền xem & thao tác:**
  - `GUEST`: Chỉ thấy và tải văn bản `Công khai`.
  - `CD` / `LD` / `UBKT` / `BCH`: Xem thêm văn bản điều hành nội bộ, tải biểu mẫu.
  - `BTV` / `TT`: Toàn quyền upload, gắn nhãn `Nội bộ`/`Công khai`, và mở khóa tính năng **Soạn nhanh CV/Thông báo chuẩn Nghị định 30/2020/NĐ-CP**.
- **Tổ chức thư mục đồng bộ với Drive:** Tự động phân loại vào các thư mục tương ứng (`CONG VAN`, `BAO CAO`, `BIEN BAN`, `HUONG DAN`, `00. Biểu mẫu kèm theo`).

---

### 6.3. Quản lý Nhân sự Cán bộ (`users_roles` & Ban Chấp hành)
- **Đối tượng quản lý:** Thường trực (3 đ/c), Ban Thường vụ (5 đ/c), Ban Chấp hành (15 đ/c), Ủy ban Kiểm tra, Bí thư/Phó Bí thư 26 Chi đoàn KP, 16 Trường học, 6 HCSN/LLVT, và Tổng phụ trách 7 Liên đội.
- **Trường dữ liệu chuyên sâu (Bảo mật theo RBAC):**
  - *Thông tin công khai nội bộ:* Họ tên, Chức vụ, Đơn vị, SĐT (1-tap gọi/Zalo), Email, Tiến độ KPI cá nhân.
  - *Thông tin nhạy cảm (Chỉ `TT` và `BTV` được xem):* Số CCCD, Ngày vào Đoàn, Ngày vào Đảng, Trình độ chuyên môn/Lý luận chính trị, Số tài khoản ngân hàng (phục vụ chi phụ cấp/khen thưởng).
- **Theo dõi hoạt động cán bộ:** Gắn liền với `bch_meetings` (điểm danh 15 đ/c BCH, tự động cảnh báo vắng 3 kỳ theo Điều lệ XIII) và KPI hoàn thành nhiệm vụ mảng phụ trách.

---

### 6.4. Quản lý Đoàn viên (`union_members` — Quy mô 3.205+ Đoàn viên)
Để quản lý chi tiết tới từng đoàn viên (không chỉ dừng ở con số tổng của Chi đoàn), bổ sung bảng `union_members` liên kết với `units` và `sub_branches`:
- **Hồ sơ Đoàn viên:** `id`, `full_name`, `dob`, `gender`, `cccd`, `phone`, `address`, `unit_id` (thuộc Chi đoàn nào), `union_join_date`, `union_card_no` (Số thẻ Đoàn), `is_party_member` (Đảng viên / ĐV ưu tú), `status` (`Đang sinh hoạt` / `Chuyển sinh hoạt` / `Trưởng thành Đoàn` / `Xóa tên`), `dues_paid_until` (trạng thái đóng đoàn phí).
- **Luồng nghiệp vụ theo Điều lệ XIII (`member_procedures`):**
  1. *Lớp Cảm tình Đoàn & Kết nạp mới:* Nhận đăng ký → Theo dõi học lớp cảm tình → Duyệt kết nạp → Tự động tăng `member_count` của Chi đoàn.
  2. *Phân loại & Chuyển sinh hoạt:* Tiếp nhận / Chuyển đi giữa 26 KP và trường học; theo dõi danh sách ĐV ưu tú giới thiệu cho Đảng (`91 giới thiệu / 32 kết nạp`).
  3. *Quản lý Đoàn phí:* Tự động tính định mức đoàn phí 6 tháng / năm theo quân số từng Chi đoàn (`dues_6m_vnd`) và đối soát trạng thái đã nộp.
- **Bảo mật:** Bí thư Chi đoàn (`CD`) chỉ xem/sửa được danh sách đoàn viên thuộc Chi đoàn mình (`unit_id`); `TT`, `BTV`, `UBKT` xem và lọc được toàn phường.

---

### 6.5. Ứng dụng có thể Lưu file, Xuất Google Docs / Excel và Lưu thẳng lên Google Drive không?
**Câu trả lời: CÓ — Hoàn toàn làm được**, theo 2 cơ chế song song:

1. **Xuất file trực tiếp về máy người dùng (Client-side — Không cần đăng nhập Google):**
   - **Xuất Excel (`.xlsx`):** Dùng thư viện `xlsx` (SheetJS) xuất trực tiếp danh sách 26 Chi đoàn, danh sách Đoàn viên, bảng chấm điểm Thi đua, bảng Đoàn phí thành file `.xlsx` chuẩn định dạng cột/tiếng Việt.
   - **Xuất Word (`.docx`):** Dùng thư viện `docx` tạo nhanh Công văn, Thông báo, Tờ trình đúng thể thức Nghị định 30/2020/NĐ-CP và tải về ngay.

2. **Lưu file & Xuất thẳng thành Google Docs / Google Sheets lên Google Drive của Đoàn phường (`doanphuongtanthoihiep@gmail.com`):**
   - **Kiến trúc kết nối:** Tạo các Next.js API Routes (`/api/drive/upload`, `/api/export/gdocs`, `/api/export/gsheets`) kết nối bằng **Google Service Account** (hoặc **OAuth2 Refresh Token** của tài khoản `doanphuongtanthoihiep@gmail.com` lưu an toàn trong biến môi trường `.env` trên server).
   - **3 tính năng thực tế làm được ngay:**
     - **Upload minh chứng & tài liệu lên đúng thư mục Drive:** Khi Chi đoàn nộp minh chứng hoặc BTV upload văn bản trên Web App, server tự động nén ảnh `.webp` / nhận PDF và đẩy thẳng vào đúng Folder ID trên Google Drive (VD: `CONG VAN`, `BAO CAO`, `HINH ANH HOAT DONG 2026`), đồng thời lưu `drive_file_id` + link xem về Supabase DB.
     - **Xuất thành file Google Docs (`.gdoc`) để sửa cộng tác:** Server tạo nội dung HTML/DOCX chuẩn NĐ 30/2020 rồi gọi Google Drive API `files.create` với `mimeType: 'application/vnd.google-apps.document'` — Google Drive sẽ tự chuyển thành file **Google Docs** hoàn chỉnh trong thư mục `CONG VAN`, trả về link để BTV/TT mở sửa trực tiếp trên trình duyệt.
     - **Xuất & Đồng bộ sang Google Sheets:** Gọi Google Sheets API / Drive API (`mimeType: 'application/vnd.google-apps.spreadsheet'`) để đẩy bảng thống kê Đoàn viên, Điểm danh QR hội trường, hoặc Điểm Thi đua thẳng thành file **Google Sheets** trên Drive của phường.

---

## 7. Chuẩn Hóa Cơ Cấu Tổ Chức Cơ Sở Đoàn & Các Điểm Enhance Bổ Sung

Dựa trên quy định **Điều lệ Đoàn TNCS Hồ Chí Minh**, nghiệp vụ quản lý đoàn viên chuẩn Trung ương Đoàn (`quanlydoanvien.doanthanhnien.vn` / App Thanh niên Việt Nam) và dữ liệu sâu trong [database.json](file:///d:/doanphuongtanthoihiep/src/data/database.json):

### 7.1. Áp dụng Quy chuẩn Cơ cấu Tổ chức Đoàn Cấp Phường vào Hệ thống
1. **Phân biệt cấp tổ chức & Tư cách con dấu:**
   - **Đoàn cơ sở Phường Tân Thới Hiệp** (cấp cơ sở, có con dấu & tài khoản riêng) + **Hội đồng Đội phường** (`69-TB/ĐTN-HĐĐ`) + **Hội LHTN Việt Nam phường**.
   - **Chi đoàn trực thuộc** (26 Chi đoàn Khu phố, 16 Chi đoàn Trường học, 6 HCSN/LLVT) vs **Chi đoàn cơ sở / Đoàn cơ sở doanh nghiệp** (VD: Đoàn Công ty CP Giày Thiên Lộc) → Bổ sung trường `org_level` (`DOAN_CO_SO` / `CHI_DOAN_CO_SO` / `CHI_DOAN_TRUC_THUOC`) và `has_seal` (có con dấu riêng hay không).
2. **Quy tắc Bộ máy BCH Chi đoàn theo quân số (Validation tự động):**
   - Dưới **03 đoàn viên**: Cảnh báo chưa đủ điều kiện thành lập Chi đoàn độc lập (gợi ý ghép sinh hoạt).
   - Từ **03 – 08 đoàn viên** (VD: KP01 có 7 ĐV, MN Sơn Ca 6 có 8 ĐV): Hệ thống chỉ yêu cầu kê khai **Bí thư** (hoặc Bí thư + Phó Bí thư).
   - Từ **09 đoàn viên trở lên**: Hệ thống tự động mở rộng form Onboarding để kê khai đủ **BCH Chi đoàn (3–5 ủy viên)**.
3. **Chuẩn hóa Chu trình Nghiệp vụ Đoàn viên (Song song App TNVN & Sổ Đoàn giấy):**
   - **Chuyển sinh hoạt Đoàn 2 chiều (`Chuyển đi` / `Chuyển đến`):** Kiểm soát thời hạn xử lý SLA (24h–48h) và trạng thái ký xác nhận **Sổ Đoàn viên giấy**.
   - **Chương trình Rèn luyện Đoàn viên & Đánh giá xếp loại cuối năm:** Tự đánh giá → Chi đoàn bình xét → Đoàn phường duyệt xếp loại (`Hoàn thành xuất sắc / Tốt / Hoàn thành / Không hoàn thành`, đồng bộ với thông báo `71-TB/ĐTN`).
   - **Phễu Phát triển Đoàn → Đảng (`member_pipeline`):** Theo dõi xuyên suốt *Thanh niên tiên tiến / Cảm tình Đoàn → Kết nạp mới (570 ĐV) → ĐV ưu tú (91 đ/c) → Kết nạp Đảng (32 đ/c)*.

### 7.2. Các Phân hệ & Tính Năng Enhance Mới (Từ Dữ Liệu Sâu Đã Có)
1. **Quản lý 7 Đơn vị Kết nghĩa & Kế hoạch Liên tịch (`KHLT 2027`):**
   - Tận dụng node `units.sister_units_2027` (ĐH Nguyễn Tất Thành `KHLT-ĐTN-NTT-TTH`, Agribank Tây Sài Gòn `KHLT-ĐTN-AGR-TTH`, Cấp nước Trung An, Điện lực An Phú Đông, Trung tâm 286/BTL 86, Tiểu đoàn 2-4/Lữ đoàn 77, Trung đoàn Tên lửa 276) để theo dõi từng cam kết hợp tác (70 suất học bổng, 10 máy tính, Tuyến hẻm ánh sáng, Mô hình 1+1 hỗ trợ Liên đội).
2. **Tách Khối Chi đoàn Ngoài Nhà Nước / Doanh nghiệp & Quản lý 7 CLB/Đội:**
   - Thêm bộ lọc riêng cho khối Doanh nghiệp ngoài nhà nước (`BÁO CÁO CHI ĐOÀN NGOÀI NHÀ NƯỚC` trên Drive, Công ty Giày Thiên Lộc).
   - Thêm bảng theo dõi sinh hoạt định kỳ 7 CLB/Đội (đặc biệt gắn **CLB Sức sống mới** với chỉ tiêu cảm hóa 04 thanh niên hoàn lương/sau cai nghiện).
3. **Sổ Theo dõi Đoàn phí & Tín dụng Thanh niên NHCSXH:**
   - Tự động đối soát thu-nộp đoàn phí 6 tháng/năm từ trường `dues_6m_vnd` của từng đơn vị.
   - Bổ sung module theo dõi hồ sơ giải ngân vốn vay giải quyết việc làm NHCSXH (liên kết `DANH SACH DUYET HO VAY THANG 12.xls`, tổng dư nợ 1,95 tỷ đồng).
4. **Phân hệ Chuyên đề Công tác Đội & Thiếu nhi (`7 Liên đội` — `21.158` em):**
   - Theo dõi phong trào *Kế hoạch nhỏ* & *Công trình măng non 2026–2030* (`09-HD/ĐTN-HĐĐ`), danh sách *Ban Chỉ huy Liên đội*, và thí sinh *Hội thi Tin học trẻ*.
5. **Tối ưu Trang Khen thưởng với Bộ lọc Rank & Tuyên dương:**
   - Hiển thị đầy đủ ứng viên **Nhà giáo trẻ tiêu biểu 2026** (mã `NGT2026-*`, xếp loại `Rank A/B/C`), danh sách 12 tập thể & 8 cá nhân đề xuất Bằng khen Thành Đoàn, và **51 gương Thanh niên tiên tiến làm theo lời Bác** (`30-QĐ/ĐTN`).

---

## 8. Ma Trận Vận Hành 2 Trục Trọng Tâm (Lãnh Đạo Phường ↔ Bí Thư Chi Đoàn)

Để đảm bảo hệ thống phục vụ trọn vẹn cả **góc nhìn điều hành High-level** của Bí thư / Phó Bí thư Thường trực Đoàn phường lẫn **thao tác tác nghiệp hằng ngày** của Bí thư Chi đoàn:

| Nhóm nghiệp vụ | Bí thư / PBT Thường trực Đoàn phường (`TT` / `BTV`) | Bí thư Chi đoàn / Liên đội (`CD` / `LD`) | Giai đoạn |
| :--- | :--- | :--- | :---: |
| **Góc nhìn High-level & KPI** | Xem Dashboard điều hành toàn phường: ma trận tiến độ nộp báo cáo của 48 Chi đoàn + 7 Liên đội, 16 chỉ tiêu KPI, cảnh báo đơn vị trễ hạn, tỷ lệ đoàn phí & chuyên cần | Xem Dashboard riêng của đơn vị mình: chỉ tiêu được giao, hạn nộp sắp tới, thứ hạng thi đua của Chi đoàn | GĐ 1 (cơ bản) → GĐ 2–5 (đầy đủ) |
| **Check & Cập nhật thông tin** | Tra cứu toàn bộ 55+ đơn vị, nhân sự BCH, đoàn viên, CCCD/STK; duyệt yêu cầu chỉnh sửa hồ sơ & chuyển sinh hoạt | Check & tự cập nhật hồ sơ Chi đoàn, thông tin Đại hội, thêm/sửa Đoàn viên, gửi yêu cầu chuyển sinh hoạt 2 chiều | GĐ 2 & GĐ 3 |
| **Báo cáo & Giao việc** | Giao nhiệm vụ cho từng khối/Chi đoàn; lọc 5 trạng thái; xem chi tiết minh chứng ảnh `.webp` và bấm Duyệt / Trả lại | Nộp báo cáo tháng (thay Google Form), nộp minh chứng công việc kèm ảnh tự nén `.webp`, xem lịch sử phản hồi | GĐ 3 (Onboarding) & GĐ 4 (`/tasks`) |
| **Điểm danh & Họp** | Tạo mã QR điểm danh hội nghị/họp giao ban, theo dõi tỷ lệ có mặt theo thời gian thực, cảnh báo vắng 3 kỳ BCH | Mở camera điện thoại quét QR tại hội trường hoặc điểm danh sinh hoạt Chi đoàn tháng, nộp biên bản họp | GĐ 4 (`/governance`, `/events`) |
| **Đăng ký hoạt động** | Tạo đợt phát động/chương trình (Lễ hội Mùa đông, Lớp Cảm tình Đoàn, Chiến dịch hè), duyệt danh sách & chốt quân số | Đăng ký tham gia hoạt động cho Chi đoàn, nhập danh sách ĐVTN/tiết mục dự thi, theo dõi trạng thái xác nhận | GĐ 5 (`/events`) |
| **Thi đua & Khen thưởng** | Thiết lập bộ tiêu chí, thẩm định & cộng/trừ điểm, xuất bảng xếp hạng toàn phường, phân bổ chỉ tiêu khen thưởng | Tự chấm điểm thi đua định kỳ kèm minh chứng, theo dõi điểm & thứ hạng, nộp hồ sơ đề xuất khen thưởng | GĐ 5 (`/emulation`, `/awards`) |
| **Văn bản & Đồng bộ Drive** | Soạn nhanh CV/Thông báo chuẩn NĐ 30/2020 xuất `.docx` / Google Docs; xuất Excel/Google Sheets lưu thẳng lên Drive | Tra cứu & tải văn bản, biểu mẫu công khai/nội bộ; minh chứng tự động lưu đúng thư mục trên Drive | GĐ 3 & GĐ 6 |
| **Quản trị Hệ thống (`/admin`)** | Quản lý tài khoản & phân quyền 7 cấp, đăng/sửa bài viết & sự kiện, duyệt toàn bộ danh sách đăng ký, bật đồng bộ Drive | *(Không có quyền truy cập)* | GĐ 4–6 (`/admin`) |

---

## 9. Cơ Chế Đồng Bộ Tự Động Google Drive (2 Chiều) & Trang Quản Trị Admin (`/admin`)

### 9.1. Cơ chế Đọc & Xuất File với Google Drive (Tự động vs Thủ công)
Hệ thống được thiết kế để **không phải cập nhật tay hoàn toàn**, hỗ trợ **đọc/ghi 2 chiều** thông qua Next.js API Routes (`/api/drive/*`):
1. **Chiều Đọc Tự Động (Google Drive / Sheets → Web App):**
   - **Quét thư mục Drive (`Drive Folder Watcher / Sync`):** API đọc danh sách file mới trong các thư mục đã cấu hình (`CONG VAN`, `BAO CAO`, `HUONG DAN`, `HINH ANH HOAT DONG 2026`), tự động cập nhật danh mục lên Kho Văn bản (`/documents`) hoặc Thư viện ảnh.
   - **Đọc Google Sheets đang vận hành:** Đọc tự động các dòng mới từ `LỊCH TUẦN 2026`, `ĐĂNG KÝ THAM GIA LỚP CẢM TÌNH ĐOÀN`, `BÁO CÁO THÁNG`.
   - **Cơ chế kích hoạt:** Hỗ trợ cả nút **"Đồng bộ ngay"** trong `/admin` và **Cron Job tự động (mỗi 15–30 phút)** khi chạy production.
2. **Chiều Xuất & Lưu Lên Drive (Web App → Google Drive):**
   - Xuất báo cáo/danh sách ra `.xlsx` hoặc **Google Sheets** lưu thẳng vào Drive.
   - Xuất văn bản NĐ 30/2020 ra `.docx` hoặc **Google Docs** lưu vào thư mục `CONG VAN`.
   - Upload minh chứng ảnh `.webp` từ điện thoại của Chi đoàn lên thẳng thư mục minh chứng theo từng tháng/đơn vị trên Drive.

### 9.2. Phân hệ Quản Trị Toàn Diện cho Admin (`/admin` — Dành riêng cho `TT`)
Trang `/admin` đóng vai trò trung tâm điều khiển mọi nội dung trên web mà không cần sửa code:
1. **Quản lý Tài khoản & Phân quyền (Account & RBAC):**
   - Tạo mới, chỉnh sửa, tạm khóa/mở khóa tài khoản cán bộ và 48+ Chi đoàn / 7 Liên đội.
   - Cấp lại mã đăng nhập/mật khẩu, gán hoặc nâng/hạ vai trò (`GUEST`, `CD`, `LD`, `UBKT`, `BCH`, `BTV`, `TT`), theo dõi lịch sử thao tác (`audit_logs`).
2. **Quản trị Nội dung & Bài viết (CMS):**
   - Thêm/sửa/xóa/ẩn-hiện: **Bài viết hoạt động**, **Đề án & Mô hình tiêu biểu**, **Lịch sự kiện trọng điểm**, **16 Chỉ tiêu KPI**, **Địa điểm Bản đồ**, và **Banner trang chủ** (upload ảnh tự nén `.webp`).
3. **Kiểm soát & Duyệt Đăng ký (`Registration Manager`):**
   - Xem tập trung toàn bộ lượt đăng ký tham gia hoạt động (từ Chi đoàn và từ Cổng `GUEST`: Lớp Cảm tình Đoàn, Lễ hội Mùa đông, Chiến dịch tình nguyện).
   - Lọc theo trạng thái (`Chờ duyệt` / `Đã duyệt` / `Từ chối`), bấm duyệt hàng loạt và xuất danh sách ra Excel/Google Sheets.
4. **Cấu hình Kết nối Drive:**
   - Gắn `Drive Folder ID` cho từng loại dữ liệu và theo dõi log đồng bộ gần nhất.



