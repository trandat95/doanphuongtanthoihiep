# Kiến Trúc Hệ Thống Điều Hành Hoạt Động Số — Đoàn Phường Tân Thới Hiệp

Tài liệu này phân tích ngược (reverse-engineer) toàn bộ kiến trúc **3 cấp truy cập** (Công khai, Cơ sở Đoàn, và Ủy viên Ban Thường vụ) của hệ thống tham khảo **Tuổi trẻ Phú Mỹ** (`https://sites.google.com/view/tuoitrephumy-hcmc`), từ đó thiết kế bản thiết kế kỹ thuật chuẩn hóa để học tập và xây dựng **Hệ thống Điều hành Hoạt động Tuổi trẻ Phường Tân Thới Hiệp, TP. Hồ Chí Minh**.

## 1\. Phân Tích Hệ Thống Tham Chiếu (Tuổi Trẻ Phú Mỹ)

Trang web `tuoitrephumy-hcmc` sử dụng mô hình **Google Sites làm vỏ bọc (Wrapper)** nhúng toàn màn hình (`iframe` full-viewport) một **Ứng dụng Web Điều hành Số (SPA)** cho công tác Đoàn – Hội – Đội.

### 1.1. Cơ chế Onboarding Bắt Buộc & Khung Giao Diện

* **Thanh tiêu đề (Header):** Logo nhận diện, đồng hồ thời gian thực, thời tiết địa phương, chuông thông báo (`badge`), nút đồng bộ `Live`, chế độ toàn màn hình và nút **Đăng nhập / Tài khoản đơn vị**.  
    
* **Onboarding Gate (Khóa kê khai lần đầu cho Cơ sở Đoàn):** Khi Cơ sở Đoàn đăng nhập lần đầu hoặc chưa đủ hồ sơ chuẩn, hệ thống bật hộp thoại bắt buộc *“Kê khai Biểu số liệu Đoàn cơ sở”* khóa toàn bộ thao tác nền (không cho đóng `×` hay nhấn `Escape`) cho đến khi điền đủ các trường `*` (Bí thư, Địa chỉ trụ sở, BCH, Chi đoàn con trực thuộc) và tích xác nhận đồng bộ. Tài khoản cấp phường (`BTV.*`) đi thẳng vào màn hình điều hành.  
    
* **Nút nổi & Chân trang:** Biểu trưng Đoàn – Hội – Đội, thông tin tác giả và **Chatbot Trợ lý Công tác Đoàn** ở góc dưới bên phải.

### 1.2. So Sánh Cấu Trúc & Quyền Hạn Theo 3 Cấp Đã Khảo Sát

| Nhóm / Phân hệ | Khách xem công khai (`GUEST`) | Cơ sở Đoàn (`CD.* / DT.*`) | Ủy viên Ban Thường vụ (`BTV.*`) |
| :---- | :---- | :---- | :---- |
| **1\. Bàn làm việc & Giải quyết công việc** | `Tổng quan`, `Lịch công tác` | `Tổng quan`, `Tổng quan Đoàn cơ sở`, `Nhiệm vụ được giao` (nộp minh chứng), `Lịch công tác`, `Nghiệp vụ Cơ sở` (2 tab: *Sinh hoạt Chi đoàn & Đại hội*, *Nghiệp vụ Đoàn viên & Đảng*) | `Tổng quan`, `Theo dõi Nhiệm vụ` (nút **Chi tiết & Duyệt** toàn phường), `Lịch công tác`, **Biểu quyết & Đề xuất chỉnh sửa** (`+ Tạo phiên biểu quyết`, `+ Gửi đề xuất`), **Kỳ họp BCH & UBKT** (4 tab: *1\. Kỳ họp BCH & Điểm danh 15 đ/c*, *2\. Sinh hoạt Chi đoàn*, *3\. Nghiệp vụ ĐV & Đảng*, *4\. UBKT, Kỷ luật & Khiếu nại*; riêng `+ Tạo kỳ họp` thuộc quyền Thường trực) |
| **2\. Tổ chức & Đơn vị** | *(Ẩn)* | `Thường trực • BTV • BCH (15)`, `BCH Đoàn cơ sở`, `Chi đoàn trực thuộc` (*Đồng bộ tổng ĐV*), `Câu lạc bộ trực thuộc` | `Thường trực · BTV · BCH (15)` (xem đầy đủ CCCD, ngày vào Đoàn/Đảng, gọi/copy SĐT), `Cơ sở Đoàn trực thuộc (31)`, `Các Liên đội trực thuộc (8)`, **Hội LHTN Việt Nam (25)**, **Hội đồng Đội phường (11)** |
| **3\. Hoạt động, Thi đua & Báo cáo** | *(Tích hợp trên Tổng quan)* | `Hoạt động & Tin bài` (*Quét QR tại hội trường*), `Thi đua & Xếp hạng` (tự chấm điểm), `Hồ sơ Khen thưởng` (nộp hồ sơ đơn vị) | `Hoạt động & Tin bài` (duyệt/xem bài toàn phường), `Hồ sơ Khen thưởng (45)` (lọc toàn bộ 28 đơn vị phân bổ, xem/tải văn bản & mẫu 01–03) |
| **4\. Tài nguyên & Bản đồ số** | `Bản đồ số Tuổi trẻ (23)` | `Kho Văn bản & Biểu mẫu` (chỉ tải mục Công khai, khóa nút soạn CV), `Bản đồ số Tuổi trẻ` (+ *Chấm tọa độ*, *\+ Thêm địa điểm*) | `Kho Văn bản & Biểu mẫu` (xem cả mục **Nội bộ**, **mở khóa** nút `+ Soạn nhanh CV / Thông báo (.doc)` chuẩn HD 29-HD/TWĐTN-VP), `Bản đồ số Tuổi trẻ` (quản trị 23 điểm) |

## 2\. Kiến Trúc Tổng Thể Đề Xuất Cho Đoàn Phường Tân Thới Hiệp

Để vừa dễ học tập, vừa vận hành thực tế lâu dài cho **Đoàn phường Tân Thới Hiệp**, hệ thống được thiết kế theo mô hình 3 tầng tách biệt: **Presentation (SPA)**, **Application & RBAC (Nghiệp vụ & Phân quyền 7 cấp)**, và **Data & Integrations (CSDL quan hệ \+ Bản đồ \+ AI)**.

```
flowchart TB
    User["Người dùng (Khách / Thường trực / BTV / BCH / UBKT / Cơ sở Đoàn / Liên đội)"] --> Wrapper["Cổng truy cập (Domain riêng hoặc Google Sites Wrapper)"]
    Wrapper --> Frontend["Web App SPA (Next.js / React + Tailwind CSS)"]

    subgraph CoreModules["4 Phân hệ Nghiệp vụ Cốt lõi (14+ Màn hình theo RBAC)"]
        M1["1. Bàn làm việc, Duyệt nhiệm vụ, Biểu quyết BTV/BCH & Điều lệ XIII"]
        M2["2. Tổ chức 5 Khối (Đoàn, Đội, Hội LHTN, Hội đồng Đội, CLB)"]
        M3["3. Hoạt động QR, Thi đua & Cổng Khen thưởng (28+ đơn vị)"]
        M4["4. Kho Văn bản NĐ 30/2020 + Soạn nhanh .doc & Bản đồ số"]
        M5["Trợ lý AI Công tác Đoàn (Chatbot)"]
    end

    Frontend --> Gate["Onboarding Gate (Áp dụng cho Cơ sở Đoàn / Liên đội)"]
    Gate --> CoreModules
    CoreModules --> Auth["Xác thực & Phân quyền RBAC (7 Vai trò)"]
    CoreModules --> DataLayer["Supabase PostgreSQL (Row Level Security) / Google Sheets"]
    CoreModules --> MapAPI["Bản đồ số (Leaflet + OSM + Chấm tọa độ GPS)"]
    CoreModules --> Storage["Kho File (Supabase Storage / Google Drive)"]
    M5 --> RAG["Gemini API + Dữ liệu nội bộ (Lịch, Văn bản, Điều lệ)"]

```

## 3\. Lựa Chọn Công Nghệ (Tech Stack) Để Học Tập & Triển Khai

| Thành phần | Phương án A: Google Ecosystem (Nhanh, 0đ) | Phương án B: Modern Full-Stack (Khuyên dùng để học & mở rộng) |
| :---- | :---- | :---- |
| **Cổng nhúng** | Google Sites (nhúng full-page iframe) | Custom Domain hoặc Vercel (`tuoitretanthoihiep.vn`) |
| **Frontend** | HTML/CSS/JS thuần hoặc React CDN | Next.js (App Router) \+ TypeScript \+ Tailwind CSS |
| **UI & Biểu đồ** | Tailwind \+ Chart.js | Shadcn/UI \+ Recharts / Chart.js |
| **Bản đồ số** | Leaflet.js \+ OSM / Google Maps Embed | Leaflet.js \+ Chấm tọa độ click-on-map \+ Google Maps Directions |
| **Database & Auth** | Google Sheets \+ Google Apps Script | Supabase (PostgreSQL \+ RLS \+ Auth 7 vai trò) |
| **Điểm danh** | Google Forms đồng bộ về Sheets | Sinh QR động theo sự kiện \+ Quét QR tại hội trường lưu PostgreSQL |
| **Kho văn bản** | Google Drive links | Supabase Storage \+ Metadata DB \+ Xuất `.docx` chuẩn NĐ 30/2020 |
| **Chatbot Trợ lý** | Rule-based JSON \+ Gemini API | Gemini API \+ RAG (`pgvector`) trên lịch, văn bản & Điều lệ Đoàn |

## 4\. Kiến Trúc Phân Quyền 7 Vai Trò (RBAC Matrix)

| Mã vai trò | Tên vai trò | Phạm vi dữ liệu | Quyền thao tác chính |
| :---- | :---- | :---- | :---- |
| `GUEST` | Khách xem công khai | Trang Tổng quan, Lịch công khai, Bản đồ số, Văn bản công khai | Xem, lọc, tải biểu mẫu công khai, hỏi Chatbot |
| `CD` / `LD` | Cơ sở Đoàn / Liên đội (`TTH.CD.*`, `TTH.LD.*`) | Dữ liệu công khai \+ Hồ sơ & Chi đoàn trực thuộc đơn vị mình | Hoàn tất Onboarding, nộp minh chứng nhiệm vụ, báo cáo sinh hoạt tháng, tự chấm thi đua, nộp hồ sơ khen thưởng, chấm tọa độ công trình |
| `UBKT` | Ủy ban Kiểm tra (`TTH.UBKT.*`) | Toàn bộ hồ sơ sinh hoạt Chi đoàn, Đại hội, điểm danh, kỷ luật/khiếu nại | Kiểm tra định kỳ, đối soát số liệu, xử lý mục *UBKT, Kỷ luật & Khiếu nại* |
| `BCH` | Ủy viên BCH (`TTH.BCH.*`) | Toàn bộ hoạt động, lịch, nhiệm vụ, phiên biểu quyết BCH | Tham gia biểu quyết BCH, gửi đề xuất chỉnh sửa, cập nhật tiến độ mảng phụ trách |
| `BTV` | Ủy viên BTV (`TTH.BTV.*`) | Toàn bộ hệ thống (Đoàn, Đội, Hội LHTN, Hội đồng Đội, Khen thưởng, Văn bản nội bộ) | **Chi tiết & Duyệt** minh chứng đơn vị, **\+ Tạo phiên biểu quyết**, xem/tải văn bản **Nội bộ**, **\+ Soạn nhanh CV/Thông báo (.doc)**, xem hồ sơ nhân sự chi tiết (chưa có nút `+ Tạo kỳ họp BCH` và giao việc cấp phường) |
| `TT` | Thường trực Đoàn phường (`TTH.TT.*`) | Toàn bộ hệ thống (Full Access) | Quản trị tối cao: phân quyền, giao nhiệm vụ mới, `+ Tạo kỳ họp & Điểm danh BCH`, phân bổ chỉ tiêu khen thưởng |

## 5\. Thiết Kế Cơ Sở Dữ Liệu Chuẩn Hóa (Database Schema)

Cấu trúc bảng quan hệ đầy đủ cho toàn bộ 4 phân hệ (tương thích PostgreSQL/Supabase hoặc ánh xạ sang từng Sheet):

| Tên bảng | Phân hệ | Các trường dữ liệu chính (Columns) |
| :---- | :---- | :---- |
| `units` | Tổ chức | `id`, `code`, `name`, `org_type` (Đoàn CS / Liên đội / Hội LHTN / Hội đồng Đội / CLB), `block_type` (Khu phố / Trường học / LLVT & ĐVSN), `member_count`, `address`, `lat`, `lng`, `is_onboarded` |
| `users_roles` | Phân quyền | `id`, `username`, `full_name`, `role_code` (`TT`, `BTV`, `BCH`, `UBKT`, `CD`, `LD`), `unit_id`, `position`, `cccd`, `union_join_date`, `party_join_date`, `phone`, `email`, `facebook_url` |
| `sub_branches` | Tổ chức | `id`, `unit_id`, `name`, `group_grade`, `secretary_name`, `secretary_phone`, `deputy_name`, `deputy_phone`, `member_count`, `status` |
| `tasks_assignments` | Bàn làm việc | `id`, `title`, `topic`, `assigned_unit_id`, `due_date`, `status` (Chờ duyệt / Hoàn thành / Đang làm / Chưa làm), `evidence_url`, `reviewer_id`, `activity_log` |
| `voting_sessions` | BTV / BCH | `id`, `title`, `scope` (`BTV` / `BCH`), `created_by`, `deadline_at`, `options_json`, `results_json`, `status` |
| `amendment_proposals` | BTV / BCH | `id`, `author_id`, `target_module`, `content`, `status`, `created_at` |
| `bch_meetings` | Điều lệ XIII | `id`, `meeting_title`, `meeting_date`, `attendee_ids`, `absent_warnings` (cảnh báo vắng 3 kỳ), `created_by` |
| `branch_meetings` | Điều lệ XIII | `id`, `unit_id`, `month_year` (`YYYY-MM`), `submitted_at`, `attendance_rate`, `report_url`, `ubkt_status` |
| `congress_terms` | Điều lệ XIII | `id`, `unit_id`, `term_label`, `last_congress_date`, `next_congress_due`, `reviewer_id`, `status` |
| `member_procedures` | Điều lệ XIII | `id`, `unit_id`, `proc_type` (Kết nạp / ĐV ưu tú / Trưởng thành / Xóa tên), `member_name`, `submitted_at`, `approval_status` |
| `ubkt_cases` | Điều lệ XIII | `id`, `case_type` (Kiểm tra / Kỷ luật / Khiếu nại), `unit_or_person`, `summary`, `handler_id`, `status` |
| `events_schedule` | Hoạt động | `id`, `title`, `event_type`, `start_at`, `end_at`, `location_name`, `unit_id`, `is_public`, `qr_token`, `campaign_id` |
| `attendance_logs` | Hoạt động | `id`, `event_id`, `unit_id`, `participant_name`, `checked_in_at`, `source` (`QR_HALL` / `FORM`) |
| `emulation_scores` | Thi đua | `id`, `unit_id`, `period` (`2026-2027`), `self_score`, `verified_score`, `bonus_penalty`, `total_score`, `rank_label`, `status` |
| `award_nominations` | Khen thưởng | `id`, `unit_id`, `period_year`, `award_type` (Tập thể / Cá nhân), `nominee_name`, `cccd`, `form_01_url`, `status`, `deadline_at` |
| `documents` | Tài nguyên | `id`, `doc_number`, `title`, `doc_type`, `file_format` (`.docx`, `.pdf`, `.xlsx`), `file_url`, `scope` (Công khai / Nội bộ), `issued_date` |
| `map_locations` | Bản đồ số | `id`, `name`, `category` (Công trình TN / Cơ sở Đoàn / Liên đội / Khu phố / Sinh hoạt), `address`, `lat`, `lng`, `unit_id`, `status` |

## 6\. Đặc Tả Các Tính Năng Trọng Tâm Cho Tân Thới Hiệp

1. **Onboarding Gate & Đồng bộ Tổng ĐV tự động:** Bắt buộc cơ sở cập nhật đầy đủ thông tin Bí thư, Phó Bí thư, địa chỉ trụ sở và danh sách Chi đoàn con ngay lần đầu đăng nhập; nút *Đồng bộ tổng ĐV* tự động cộng dồn từ `sub_branches` lên `units`.  
     
2. **Điều hành Giao việc & Duyệt minh chứng tập trung:** Thường trực giao nhiệm vụ; Cơ sở Đoàn nộp minh chứng; **Ủy viên BTV** sử dụng nút *Chi tiết & Duyệt* lọc theo 5 trạng thái (*Tất cả, Chờ duyệt, Hoàn thành, Đang làm, Chưa làm*) và xem *Nhật ký*.  
     
3. **Biểu quyết Trực tuyến & Kỳ họp BCH theo Điều lệ XIII:** Hỗ trợ BTV/BCH tạo phiên biểu quyết, gửi đề xuất chỉnh sửa (Điều 5, Điều 16); theo dõi chuyên cần 15 đ/c BCH, cảnh báo vắng 3 kỳ, quản lý sinh hoạt Chi đoàn tháng (Điều 17.3) và hồ sơ UBKT/Kỷ luật/Khiếu nại.  
     
4. **Quản lý Đa khối Tổ chức (Đoàn – Hội – Đội):** Quản trị tập trung cả 5 mạng lưới tại phường Tân Thới Hiệp gồm *Thường trực/BTV/BCH*, *Cơ sở Đoàn trực thuộc*, *Liên đội trực thuộc*, *Hội LHTN Việt Nam* và *Hội đồng Đội phường*.  
     
5. **Điểm danh QR tại hội trường, Thi đua & Khen thưởng:** Sinh mã QR điểm danh hội trường; cơ sở tự chấm thi đua; Cổng Khen thưởng có đồng hồ đếm ngược, phân bổ chỉ tiêu Tập thể/Cá nhân và tải sẵn mẫu biểu chuẩn.  
     
6. **Kho Văn bản chuẩn Nghị định 30/2020/NĐ-CP & Soạn nhanh:** Phân tách văn bản *Công khai / Nội bộ*, mở khóa tính năng *Soạn nhanh CV / Thông báo (.doc)* cho cấp BTV và Thường trực.  
     
7. **Bản đồ số & Trợ lý AI Tân Thới Hiệp:** Hỗ trợ *Chấm tọa độ GPS* công trình thanh niên trên bản đồ phường Tân Thới Hiệp; Chatbot AI tra cứu nhanh lịch tuần, văn bản, chỉ tiêu và Điều lệ Đoàn.

## 7\. Lộ Trình Học Tập & Xây Dựng (3 Giai Đoạn)

### Giai đoạn 1: Dựng khung MVP & Công khai dữ liệu (Tuần 1 – 2\)

* Chuẩn hóa dữ liệu gốc của Đoàn phường Tân Thới Hiệp (danh sách Chi đoàn khu phố, trường học, LLVT, Liên đội, Hội LHTN, Thường trực, tọa độ bản đồ, bộ mẫu `.docx` chuẩn NĐ 30/2020).  
    
* Dựng giao diện Dashboard Tổng quan, Lịch công tác và Bản đồ số với Leaflet.js (hỗ trợ chấm tọa độ).

### Giai đoạn 2: Onboarding Gate, Nghiệp vụ Nội bộ & Điểm danh QR (Tuần 3 – 4\)

* Thiết lập Supabase PostgreSQL với 17 bảng chuẩn hóa và Row Level Security cho 7 vai trò (`TTH.*`, `BTV.*`, `BCH.*`, `UBKT.*`, `CD.*`, `LD.*`).  
    
* Xây dựng luồng Onboarding bắt buộc, module Duyệt minh chứng nhiệm vụ, Biểu quyết BTV/BCH, Nghiệp vụ Điều lệ Đoàn XIII (4 tab) và Quét QR tại hội trường.

### Giai đoạn 3: Cổng Thi đua, Khen thưởng, Soạn nhanh Văn bản & Trợ lý AI (Tuần 5+)

* Hoàn thiện bảng tự chấm & thẩm định Thi đua, Cổng nộp Hồ sơ Khen thưởng có đồng hồ đếm ngược và tính năng *Soạn nhanh CV / Thông báo (.doc)* cho Thường trực/BTV.  
    
* Tích hợp Chatbot Trợ lý AI kết nối dữ liệu thực của phường và tối ưu giao diện Mobile.