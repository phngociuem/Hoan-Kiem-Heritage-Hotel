# Quản lý Quầy Lễ tân Khách sạn Hoàn Kiếm Heritage

Đồ án môn Cơ sở Dữ liệu (nhóm 4 người):
1. Nguyễn Ngọc Minh (`24080439`): Phần 1, tạo khung dự án, đăng nhập và phân quyền (`Users`), hạng phòng và phòng (`RoomTypes`, `Rooms`), Dashboard, ghép code.
2. Ngô Hải Đăng (`24080381`): Phần 2, quản lý khách hàng và dịch vụ (`Customers`, `Services`), từ điển dữ liệu.
3. Nguyễn Tiến Anh (`24080377`): Phần 3, đặt phòng nhiều phòng nhiều dịch vụ, Trigger, tra cứu (`Bookings`, `BookingRooms`, `BookingServices`).
4. Quách Lê Việt Bách (`24080426`): Phần 4, sơ đồ ERD, View và Stored Procedure báo cáo, biểu đồ Chart.js, hóa đơn in A4, sao lưu dữ liệu, tổng hợp báo cáo Word và slide.

## 1. Cấu trúc 8 bảng CSDL (3NF) và thư mục dự án

8 bảng chính thức trong `HoanKiemHeritageHotel`:
1. `Users`: tài khoản `Admin` và `Staff`
2. `RoomTypes`: hạng phòng và giá niêm yết theo đêm
3. `Rooms`: danh sách phòng (`101-405`)
4. `Customers`: khách hàng lưu trú (Phần 2)
5. `Services`: dịch vụ khách sạn (Phần 2)
6. `Bookings`: đơn đặt phòng (Phần 3)
7. `BookingRooms`: chi tiết phòng theo đơn (Phần 3)
8. `BookingServices`: chi tiết dịch vụ phát sinh theo đơn (Phần 3)

```text
HoanKiemHeritageHotel/
├── .github/
│   └── pull_request_template.md    # Mẫu Pull Request
├── database/
│   ├── 01_part1_master_rooms.sql   # Tạo DB, Users, RoomTypes, Rooms, Function, View
│   └── 04_queries_minh.sql         # Truy vấn kiểm tra phần Minh (Q08, Q03, Q11)
├── public/
│   ├── css/style.css
│   ├── js/layout.js                # Thanh menu trái và các hàm dùng chung
│   ├── login.html
│   ├── dashboard.html
│   └── rooms.html
├── src/
│   ├── config/db.js                # Kết nối SQL Server qua mssql (không dùng ORM)
│   ├── middleware/auth.js          # requireLogin, requireAdmin
│   ├── routes/auth.js              # /api/auth/*
│   ├── routes/rooms.js             # /api/rooms*, /api/room-types*, /api/dashboard/summary
│   └── app.js                      # Khởi chạy Express
├── .env.example
├── .gitattributes
├── .gitignore
├── CONTRIBUTING.md                 # Cách chia nhánh Git và file cho 4 người
└── package.json
```

## 2. Cách cài đặt và chạy Phần 1

### Bước 1: Chạy file SQL trên SSMS 19
1. Mở SQL Server Management Studio 19 (SSMS 19), kết nối tới `.\SQLEXPRESS` (hoặc `localhost`).
2. Mở `database/01_part1_master_rooms.sql` rồi bấm Execute (`F5`).
3. Kiểm tra tab Messages báo thành công: DB `HoanKiemHeritageHotel` sẽ có 3 bảng (`Users`, `RoomTypes`, `Rooms`), `dbo.fn_CalculateNights`, `dbo.vw_RoomOverview` cùng dữ liệu mẫu (5 tài khoản, 5 hạng phòng, 20 phòng `101-405`).

### Bước 2: Bật đăng nhập SQL (`sa` / `Hotel@2026`) và cổng TCP/IP `1433`
1. Trong SSMS, chuột phải tên Server > Properties > Security, chọn **SQL Server and Windows Authentication mode** rồi bấm OK.
2. Mở Security > Logins, chuột phải `sa` > Properties: đặt mật khẩu chung của nhóm là `Hotel@2026`, bỏ tích *Enforce password expiration*, sau đó vào mục Status chọn Login là **Enabled** rồi bấm OK.
3. Nhấn `Windows + R`, gõ `SQLServerManager15.msc` (hoặc mở SQL Server 2019 Configuration Manager) > SQL Server Network Configuration > Protocols for SQLEXPRESS (hoặc `MSSQLSERVER`), chuột phải **TCP/IP** chọn **Enable**.
4. Nháy đúp **TCP/IP**, sang tab IP Addresses, kéo xuống mục IPAll: xóa trống ô TCP Dynamic Ports, điền `1433` vào ô TCP Port rồi bấm OK.
5. Sang mục SQL Server Services, chuột phải SQL Server (SQLEXPRESS) chọn **Restart**.

### Bước 3: Tạo `.env` và chạy Web Server
```powershell
copy .env.example .env
# File .env.example đã điền sẵn DB_USER=sa và DB_PASSWORD=Hotel@2026 (ai đặt mật khẩu khác thì sửa trong .env máy mình)
npm.cmd install
node src/app.js
```
Nếu dùng PowerShell và lệnh `npm` bị chặn Execution Policy, hãy chạy `npm.cmd install` và `node src/app.js` (hoặc `npm.cmd start`).

Mở trình duyệt tại `http://localhost:3000`.

## 3. Tài khoản đăng nhập mẫu trên Web

| Username | Mật khẩu | Vai trò | Quyền hạn |
| :--- | :--- | :--- | :--- |
| `admin` | `Admin@123` | `Admin` | Toàn quyền thêm, sửa, xóa phòng và hạng phòng, xem Dashboard |
| `letan1` | `Staff@123` | `Staff` | Xem danh sách, lọc, tìm kiếm và đổi trạng thái phòng |
| `letan2` .. `letan4` | `Staff@123` | `Staff` | Tài khoản nhân viên lễ tân |

## 4. Hướng dẫn ghép code Phần 2, 3, 4

Chi tiết nhánh Git và bảng chia file xem tại [CONTRIBUTING.md](CONTRIBUTING.md) và [.github/pull_request_template.md](.github/pull_request_template.md).
- CSDL: các file SQL tiếp theo đặt tên `01_part2_customers_services.sql`, `01_part3_bookings.sql`, `02_views_reports.sql` để chạy lần lượt sau `01_part1_master_rooms.sql`.
- Backend và Frontend: mỗi thành viên làm trên nhánh `feature/...` của mình rồi mở Pull Request vào `main`. Trưởng nhóm sẽ mở comment gắn route trong `src/app.js` và bật mục menu trong `public/js/layout.js` khi gộp nhánh.
