# Khách sạn Hoàn Kiếm Heritage (Hà Nội) — Hệ thống Quản lý Quầy Lễ tân

Đồ án môn Cơ sở Dữ liệu (Databases) — Nhóm 4 thành viên (25% / người):
1. **Nguyễn Ngọc Minh (`24080439`)** — Trưởng nhóm · Phần 1: Khung dự án, Đăng nhập & Phân quyền (`Users`), Hạng phòng & Phòng (`RoomTypes`, `Rooms`), Dashboard, Ghép code & `README.md`
2. **Ngô Hải Đăng (`24080381`)** — Phần 2: Danh mục Khách hàng & Dịch vụ (`Customers`, `Services`) & Từ điển dữ liệu
3. **Nguyễn Tiến Anh (`24080377`)** — Phần 3: Đặt phòng Master–Detail, Triggers & Tra cứu (`Bookings`, `BookingRooms`, `BookingServices`)
4. **Quách Lê Việt Bách (`24080426`)** — Phần 4: Sơ đồ ERD, 2 Views & SP Báo cáo, Chart.js, Hóa đơn A4, Backup/Restore, Báo cáo Word & Slide

---

## 1. Cấu trúc 8 bảng CSDL (chuẩn 3NF) & Thư mục hiện tại

**8 bảng CSDL chính thức:**
1. `Users` — Tài khoản `Admin` / `Staff`
2. `RoomTypes` — Hạng phòng & giá niêm yết
3. `Rooms` — Danh sách phòng (`101–405`)
4. `Customers` — Khách hàng lưu trú *(Phần 2 — Đăng)*
5. `Services` — Dịch vụ khách sạn *(Phần 2 — Đăng)*
6. `Bookings` — Đơn đặt phòng *(Phần 3 — Tiến Anh)*
7. `BookingRooms` — Chi tiết phòng thuộc đơn (N–N) *(Phần 3 — Tiến Anh)*
8. `BookingServices` — Chi tiết dịch vụ phát sinh theo đơn (N–N) *(Phần 3 — Tiến Anh)*

```text
HoanKiemHeritageHotel/
├── .github/
│   └── pull_request_template.md    # Mẫu Pull Request cho 4 thành viên
├── database/
│   ├── 01_part1_master_rooms.sql   # Tạo DB + Users, RoomTypes, Rooms + Function + View (Minh)
│   └── 04_queries_minh.sql         # Bộ truy vấn kiểm thử phần Minh (Q08, Q03, Q11)
├── public/
│   ├── css/style.css               # Giao diện chung
│   ├── js/layout.js                # Helper escapeHtml, formatVND, apiFetch, Sidebar dùng chung
│   ├── login.html                  # Đăng nhập
│   ├── dashboard.html              # Tổng quan tình trạng phòng
│   └── rooms.html                  # Quản lý Phòng & Hạng phòng (CRUD, lọc, sắp xếp, phân trang)
├── src/
│   ├── config/db.js                # Kết nối SQL Server qua mssql (không ORM)
│   ├── middleware/auth.js          # requireLogin, requireAdmin
│   ├── routes/auth.js              # /api/auth/*
│   ├── routes/rooms.js             # /api/rooms*, /api/room-types*, /api/dashboard/summary
│   └── app.js                      # Express server
├── .env.example
├── .gitattributes
├── .gitignore
├── CONTRIBUTING.md                 # Quy trình Git & bảng chia file để không đụng code
└── package.json
```

---

## 2. Hướng dẫn chạy Phần 1 (SQL Server 2019 + Node.js)

### Bước 1: Chạy script CSDL trên SSMS 19
1. Mở **SQL Server Management Studio 19 (SSMS 19)** và kết nối tới `.\SQLEXPRESS` (hoặc `localhost`).
2. Mở file `database/01_part1_master_rooms.sql` -> bấm **Execute (F5)**.
3. Kiểm tra tab Messages báo thành công: tạo DB `HoanKiemHeritageHotel`, 3 bảng (`Users`, `RoomTypes`, `Rooms`), `dbo.fn_CalculateNights`, `dbo.vw_RoomOverview` và dữ liệu mẫu (5 tài khoản, 5 hạng phòng, 20 phòng `101–405`).

### Bước 2: Bật SQL Server Authentication & TCP/IP port 1433 (để Node.js kết nối)
1. Trong SSMS: chuột phải tên Server -> **Properties** -> **Security** -> chọn **SQL Server and Windows Authentication mode**.
2. Vào **Security -> Logins -> sa** (hoặc tạo login mới có quyền `db_owner` trên `HoanKiemHeritageHotel`): đặt mật khẩu và chuyển **Status -> Login: Enabled**.
3. Mở **SQL Server 2019 Configuration Manager** -> **SQL Server Network Configuration** -> **Protocols for SQLEXPRESS** -> bật **TCP/IP (Enabled)** -> tab **IP Addresses** -> mục **IPAll**, đặt **TCP Port = 1433**.
4. Khởi động lại service **SQL Server (SQLEXPRESS)**.

### Bước 3: Cấu hình `.env` và chạy Web Server
```powershell
copy .env.example .env
# Mở .env điền DB_PASSWORD thật của SQL Server
npm install
npm start
```
*(Lưu ý trên Windows PowerShell: nếu lệnh `npm` bị chặn Execution Policy, hãy chạy `npm.cmd install` và `npm.cmd start` hoặc `node src/app.js`.)*

Mở trình duyệt tại `http://localhost:3000`.

---

## 3. Tài khoản đăng nhập mẫu (chạy xong script SQL)

| Username | Mật khẩu | Vai trò (`Role`) | Quyền chính |
| :--- | :--- | :--- | :--- |
| `admin` | `Admin@123` | `Admin` | Toàn quyền quản lý phòng, hạng phòng, xem dashboard |
| `letan1` | `Staff@123` | `Staff` | Xem phòng, lọc/tìm kiếm phòng, cập nhật trạng thái phòng |
| `letan2` .. `letan4` | `Staff@123` | `Staff` | Tài khoản nhân viên lễ tân |

---

## 4. Quy trình GitHub cho thành viên nhóm (Phần 2, 3, 4)

Xem hướng dẫn chi tiết trong [CONTRIBUTING.md](CONTRIBUTING.md) và mẫu PR trong [.github/pull_request_template.md](.github/pull_request_template.md).
- Database: Các script tiếp theo đặt tên `01_part2_customers_services.sql`, `01_part3_bookings.sql`, `02_views_reports.sql` để chạy nối tiếp sau `01_part1_master_rooms.sql`.
- Backend & Frontend: Mỗi thành viên code trên nhánh `feature/...` riêng; khi gửi Pull Request vào `main`, trưởng nhóm sẽ mở comment mount route trong `src/app.js` và bật link menu trong `public/js/layout.js`.
