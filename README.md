# Quản lý Quầy Lễ tân Khách sạn Hoàn Kiếm Heritage

Đồ án môn Cơ sở Dữ liệu (nhóm 4 thành viên):
1. Nguyễn Ngọc Minh (`24080439`): Phần 1 (Khởi tạo dự án, đăng nhập và phân quyền `Users`, hạng phòng và phòng `RoomTypes`, `Rooms`, Dashboard, ghép code).
2. Ngô Hải Đăng (`24080381`): Phần 2 (Quản lý khách hàng và dịch vụ `Customers`, `Services`, View tổng hợp chi tiêu, từ điển dữ liệu).
3. Nguyễn Tiến Anh (`24080377`): Phần 3 (Đặt phòng nhiều phòng và nhiều dịch vụ `Bookings`, `BookingRooms`, `BookingServices`, Trigger và Stored Procedure tính tổng tiền, tra cứu phòng trống).
4. Quách Lê Việt Bách (`24080426`): Phần 4 (Sơ đồ ERD, View và Stored Procedure báo cáo doanh thu, biểu đồ Chart.js, xuất CSV, hóa đơn in A4, sao lưu và khôi phục CSDL).

## 1. Cấu trúc CSDL (8 bảng, 3NF) và thư mục dự án

Hệ thống gồm 8 bảng (59 cột) trên SQL Server theo chuẩn 3NF, bổ sung 9 cột vận hành khách sạn. Toàn bộ tài khoản mẫu, hồ sơ khách hàng, đơn đặt phòng và giao dịch dùng trong kiểm thử đều là dữ liệu mô phỏng học thuật.
1. `Users`: Tài khoản đăng nhập (`Admin`, `Staff`).
2. `RoomTypes`: Hạng phòng, giá niêm yết, số khách tối đa, diện tích (`AreaSqm`) và cấu hình giường (`BedSummary`).
3. `Rooms`: Danh sách 20 phòng (`101` đến `405`).
4. `Customers`: Hồ sơ khách hàng (SĐT, email, loại giấy tờ `IdType` gồm CCCD/CMND/Passport, quốc tịch `Nationality`).
5. `Services`: Danh mục dịch vụ khách sạn.
6. `Bookings`: Đơn đặt phòng (ngày nhận/trả, `GuestCount`, `BookingSource`, trạng thái, `PaymentMethod`, `CheckedInAt`, `CheckedOutAt`).
7. `BookingRooms`: Chi tiết phòng theo đơn (Detail N-N, đóng băng giá phòng).
8. `BookingServices`: Chi tiết dịch vụ phát sinh theo đơn (Detail N-N, đóng băng đơn giá).

```text
HoanKiemHeritageHotel/
├── .github/
│   └── pull_request_template.md
├── database/
│   ├── 01_part1_master_rooms.sql       # Tạo DB, Users, RoomTypes, Rooms, fn_CalculateNights, vw_RoomOverview
│   ├── 01_part2_customers_services.sql # Bảng Customers, Services và dữ liệu mẫu (25 khách, 18 dịch vụ)
│   ├── 01_part3_bookings.sql           # Bảng Bookings, BookingRooms, BookingServices, 4 Trigger, SP, 40 đơn mẫu
│   ├── 02_views_reports.sql            # 3 View báo cáo/hồ sơ (gồm vw_CustomerServiceProfile) & sp_GetRevenueReport
│   ├── 04_queries_minh.sql             # Truy vấn phần Minh (Q08 theo tầng, Q03, Q11)
│   ├── 04_queries_dang.sql             # Truy vấn phần Đăng (Q02, Q10, Q12)
│   ├── 04_queries_tienanh.sql          # Truy vấn phần Tiến Anh (Q01, Q06, Q07)
│   └── 04_queries_bach.sql             # Truy vấn phần Bách (Q04, Q05, Q09)
├── docs/
│   ├── g2_erd.png                                # Sơ đồ ERD 8 bảng (59 cột)
│   ├── g2_data_dictionary.docx                   # Từ điển dữ liệu chi tiết bằng tiếng Anh (8 bảng, 59 cột)
│   ├── g2_report.docx                            # Báo cáo đồ án cuối kỳ bằng tiếng Anh (21 trang)
│   ├── g2_slide.pptx                             # Slide thuyết trình tiếng Anh (14 trang, kèm g2_slide.pdf)
│   ├── Tom_Tat_Nang_Cap_Nhom.md                  # Tóm tắt nâng cấp 9 cột, Trigger, View và tính năng Web theo 4 phần
│   ├── Kich_Ban_Demo_Va_Van_Dap.md               # Kịch bản demo 10 phút, 13 câu hỏi vấn đáp và bảng tóm tắt 9 cột mở rộng
│   ├── Huong_Dan_On_Tap_SQL_4_Thanh_Vien.md      # Hướng dẫn ôn tập file SQL, lệnh T-SQL và 12 câu truy vấn cho từng thành viên
│   └── OnTap_Tung_Thanh_Vien/                    # Tài liệu ôn tập bảo vệ riêng cho từng thành viên (Minh, Đăng, Tiến Anh, Bách)
├── public/
│   ├── css/style.css                   # Giao diện dùng chung (Navy & Gold)
│   ├── vendor/                         # Bootstrap 5.3.3 & Chart.js 4.4.7 bản offline (không phụ thuộc CDN)
│   ├── js/layout.js                    # Sidebar, đổi mật khẩu, apiFetch, escapeHtml, formatVND, formatCode
│   ├── login.html                      # Đăng nhập
│   ├── dashboard.html                  # Tổng quan quầy lễ tân, sơ đồ phòng 4 tầng (nút nhanh Đơn / DV, Hóa đơn) & biểu đồ 6 tháng
│   ├── rooms.html                      # Quản lý phòng (Sơ đồ tầng Grid / Bảng) và hạng phòng
│   ├── users.html                      # Quản lý nhân viên & phân quyền (chỉ Admin)
│   ├── customers.html                  # Quản lý khách hàng, 5 chip lọc phân khúc & lịch sử đặt phòng
│   ├── services.html                   # Quản lý dịch vụ
│   ├── bookings.html                   # Tra cứu đơn, Check-in, Check-out (PaymentMethod), Hủy
│   ├── booking-form.html               # Tạo và sửa đơn đặt phòng (Master-Detail, Check-in ngay)
│   ├── reports.html                    # Báo cáo doanh thu, Top N, Tab 3 Kênh đặt/Thanh toán/Dịch vụ, biểu đồ Chart.js, xuất CSV
│   ├── invoice.html                    # Xem và in hóa đơn A4/PDF kèm mã VietQR
│   └── backup.html                     # Sao lưu và khôi phục CSDL (.bak)
├── src/
│   ├── config/db.js                    # Kết nối SQL Server qua driver mssql và resetPool()
│   ├── middleware/auth.js              # requireLogin, requireAdmin
│   ├── routes/
│   │   ├── auth.js                     # /api/auth/* (gồm change-password)
│   │   ├── users.js                    # /api/users* (chỉ Admin)
│   │   ├── rooms.js                    # /api/rooms*, /api/room-types*, /api/dashboard/summary
│   │   ├── customers.js                # /api/customers*
│   │   ├── services.js                 # /api/services*
│   │   ├── bookings.js                 # /api/bookings*
│   │   ├── search.js                   # /api/rooms/available
│   │   ├── reports.js                  # /api/reports/* (gồm /api/reports/insights)
│   │   └── backup.js                   # /api/backup/*
│   └── app.js                          # Khởi chạy Express server (tự tạo CSDL lần đầu nếu chưa có)
├── scripts/
│   └── init-db.js                      # Nạp/làm mới 4 file SQL qua 1 lệnh (npm run db:init)
├── tests/
│   └── run-tests.js                    # Bộ kiểm thử tự động 16 nhóm (SQL, API, RBAC, nghiệp vụ và Backup/Restore)
├── start.bat                           # Bấm đúp để chạy nhanh trên Windows & tự mở trình duyệt
├── reset-db.bat                        # Bấm đúp để làm sạch lại dữ liệu mẫu trên Windows
├── .env.example
├── .gitattributes
├── .gitignore
├── CONTRIBUTING.md
└── package.json
```

## 2. Cài đặt và chạy toàn bộ hệ thống

Yêu cầu cài sẵn Node.js LTS (v20+), Git và VS Code.

```bash
git clone https://github.com/phngociuem/Hoan-Kiem-Heritage-Hotel.git
cd Hoan-Kiem-Heritage-Hotel
```

### Chạy nhanh (dùng cho cả nhóm)

Sau khi SQL Server đã bật (`sa`, mật khẩu `Hotel@2026`, cổng `1433`):

- Trên Windows: bấm đúp file `start.bat`. Script tự tạo `.env` từ `.env.example`, tự cài `npm install` nếu thiếu, tự nạp CSDL lần đầu nếu máy chưa có `HoanKiemHeritageHotel`, bật server chế độ tự tải lại (`dev`) và mở trình duyệt tại `http://localhost:3000`.
- Trên macOS / Terminal:
  ```bash
  cp .env.example .env
  npm install
  npm run db:init
  npm run dev
  ```
- Khi sửa giao diện (`public/`) hoặc API (`src/`): giữ nguyên cửa sổ `start.bat` / `npm run dev` đang chạy, chỉ cần nhấn `F5` trên trình duyệt. Không cần chạy lại SQL và không cần tắt mở lại terminal.
- Khi sửa file `.sql` hoặc cần làm sạch dữ liệu mẫu trước giờ demo: bấm đúp `reset-db.bat` (Windows) hoặc chạy `npm.cmd run db:init` (~2 giây).
- Chạy kiểm thử tự động toàn hệ thống (`16/16` nhóm, gồm nhóm `3c` kiểm tra `admin` và `letan1`..`letan4` trên toàn bộ route `200`/`403`):
  ```bash
  npm test
  ```
  (Trên Windows PowerShell dùng `npm.cmd test`.)

### Cấu hình SQL Server (chỉ làm 1 lần khi cài máy mới)

Trên Windows (SQL Server 2019 + SSMS 19):
1. Mở SSMS 19, kết nối tới `localhost` hoặc `.\SQLEXPRESS`.
2. Chuột phải tên Server > Properties > Security, chọn SQL Server and Windows Authentication mode rồi bấm OK.
3. Mở Security > Logins, chuột phải `sa` > Properties: đặt mật khẩu `Hotel@2026`, bỏ tích Enforce password expiration; sang tab Status chọn Login là Enabled rồi bấm OK.
4. Nhấn `Windows + R`, chạy `SQLServerManager15.msc` > SQL Server Network Configuration > Protocols for SQLEXPRESS (hoặc `MSSQLSERVER`), bật TCP/IP. Nháy đúp TCP/IP, sang tab IP Addresses mục IPAll: xóa trống ô `TCP Dynamic Ports`, điền `1433` vào ô `TCP Port` rồi bấm OK.
5. Sang mục SQL Server Services, chuột phải SQL Server (SQLEXPRESS) chọn Restart.

Trên macOS (MacBook):
Cài Docker Desktop và extension SQL Server (mssql) trong VS Code:
- Chip Apple Silicon (M1 đến M4):
  ```bash
  docker run -e "ACCEPT_EULA=Y" -e "MSSQL_SA_PASSWORD=Hotel@2026" -p 1433:1433 --name sqlserver -d mcr.microsoft.com/azure-sql-edge
  ```
- Chip Intel (hoặc đã bật Rosetta):
  ```bash
  docker run -e "ACCEPT_EULA=Y" -e "MSSQL_SA_PASSWORD=Hotel@2026" -p 1433:1433 --name sqlserver -d mcr.microsoft.com/mssql/server:2022-latest
  ```

### Chạy thủ công từng file SQL trong SSMS 19 (dành cho giảng viên đối soát)

Nếu muốn tự Execute từng file trong SSMS 19 thay cho `npm run db:init`, chạy đúng thứ tự 4 file sau (`F5`):

1. `database/01_part1_master_rooms.sql` (tạo database `HoanKiemHeritageHotel`, bảng `Users`, `RoomTypes`, `Rooms`, hàm `fn_CalculateNights`, view `vw_RoomOverview`).
2. `database/01_part2_customers_services.sql` (tạo bảng `Customers`, `Services` cùng 25 khách hàng gồm khách Việt Nam & quốc tế và 18 dịch vụ mẫu).
3. `database/01_part3_bookings.sql` (tạo bảng `Bookings`, `BookingRooms`, `BookingServices`, `sp_RecalculateBookingTotal`, 4 Triggers kiểm tra trùng lịch, sức chứa và tự động tính tổng tiền, cùng 40 đơn mẫu).
4. `database/02_views_reports.sql` (tạo `vw_CustomerServiceProfile`, `vw_BookingInvoiceDetail`, `vw_RevenueSummary` và `sp_GetRevenueReport`).

Sau khi khởi tạo 4 file trên, có thể chạy kiểm thử các câu truy vấn báo cáo tại 4 file:
- `database/04_queries_minh.sql` (`Q08`, `Q03`, `Q11`)
- `database/04_queries_dang.sql` (`Q02`, `Q10`, `Q12`)
- `database/04_queries_tienanh.sql` (`Q01`, `Q06`, `Q07`)
- `database/04_queries_bach.sql` (`Q04`, `Q05`, `Q09`)

## 3. Tài khoản mẫu và phân quyền trên Web

| Username | Mật khẩu | Vai trò | Quyền hạn |
| :--- | :--- | :--- | :--- |
| `admin` | `Admin@123` | `Admin` | Toàn quyền: CRUD nhân viên (`/users.html`), phòng, hạng phòng, dịch vụ, khách hàng, đặt phòng, xóa hẳn đơn đã hủy, xem báo cáo doanh thu và phân tích (`/reports.html`), in hóa đơn, Sao lưu & Khôi phục CSDL, tự đổi mật khẩu |
| `letan1` | `Staff@123` | `Staff` | Xem Dashboard vận hành buồng phòng, xem/đổi trạng thái phòng (`Cleaning -> Available`), CRUD khách hàng, xem dịch vụ, tạo/sửa/check-in/check-out/hủy đơn đặt phòng, in hóa đơn khách (`/invoice.html`), tự đổi mật khẩu (bị chặn `403` ở báo cáo doanh thu tổng và các chức năng Admin) |
| `letan2` .. `letan4` | `Staff@123` | `Staff` | Tài khoản nhân viên lễ tân (`Nguyễn Tiến Anh`, `Quách Lê Việt Bách`, `Trần Thu Hà`), có cùng quyền `Staff` như `letan1` (`200` ở route nghiệp vụ, `403` ở toàn bộ route Admin) |

## 4. Tóm tắt đối tượng CSDL đã cài đặt

- 8 bảng chuẩn 3NF (59 cột, gồm 9 cột vận hành mở rộng: `RoomTypes.AreaSqm`, `BedSummary`; `Customers.IdType`, `Nationality`; `Bookings.GuestCount`, `BookingSource`, `PaymentMethod`, `CheckedInAt`, `CheckedOutAt`), kèm 56 ràng buộc đặt tên (`PK_`, `FK_`, `UQ_`, `CK_`, `DF_`) và 1 Filtered Unique Index (`UQ_Customers_Email`).
- 4 Views: `vw_RoomOverview`, `vw_CustomerServiceProfile`, `vw_BookingInvoiceDetail`, `vw_RevenueSummary`.
- 2 Stored Procedures & 1 Scalar Function: `sp_RecalculateBookingTotal`, `sp_GetRevenueReport`, `fn_CalculateNights`.
- 4 Triggers (Set-Based): `trg_BookingRooms_CheckOverlap`, `trg_BookingItems_UpdateTotal`, `trg_BookingItems_UpdateTotal_Services`, `trg_Bookings_UpdateDatesOrStatus`.
- 12 câu truy vấn SQL (`Q01` đến `Q12`): phân bố đều trong `database/04_queries_*.sql`.
- Bộ kiểm thử tự động `tests/run-tests.js` (`16/16` nhóm đạt chuẩn): kiểm tra cú pháp JS/HTML, cấu trúc CSDL sống, đối chiếu doanh thu 4 nguồn (`500,905,000 VNĐ` trên 37 đơn hợp lệ), ràng buộc CHECK/Trigger, phân quyền RBAC (`admin` và `letan1`..`letan4`), xoay vòng phiên `session.regenerate`, chặn `409` đổi trạng thái phòng đang lưu trú hoặc hạ `MaxGuests` vượt đơn hiện tại, SQLi, UTF-8 BOM CSV, luồng Walk-in và vòng lặp Backup/Restore.
- Tài liệu nộp bài và bảo vệ: `docs/g2_report.docx`, `docs/g2_data_dictionary.docx`, `docs/g2_slide.pptx` (và `docs/g2_slide.pdf`), `docs/g2_erd.png`, `docs/Kich_Ban_Demo_Va_Van_Dap.md`, `docs/Tom_Tat_Nang_Cap_Nhom.md`, `docs/Huong_Dan_On_Tap_SQL_4_Thanh_Vien.md`, thư mục `docs/OnTap_Tung_Thanh_Vien/` (4 file riêng cho từng thành viên).
