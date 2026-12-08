# Tài liệu Ôn tập Bảo vệ: Nguyễn Ngọc Minh (`24080439`)

Phạm vi chính: Trưởng nhóm, Phần 1 (CSDL gốc, Auth/RBAC, Users, Rooms 4 tầng, Dashboard, ghép nhánh, kiểm thử tự động).

---

## 1. Các file phụ trách
- **SQL**: `database/01_part1_master_rooms.sql`, `database/04_queries_minh.sql` (`Q08`, `Q03`, `Q11`).
- **Backend**: `src/app.js`, `src/config/db.js`, `src/middleware/auth.js`, `src/routes/auth.js`, `src/routes/users.js`, `src/routes/rooms.js`, `scripts/init-db.js`, `tests/run-tests.js`.
- **Frontend & Vận hành**: `public/login.html`, `public/dashboard.html`, `public/rooms.html`, `public/users.html`, `public/js/layout.js`, `public/css/style.css`, `start.bat`, `README.md`.

---

## 2. Giải thích `database/01_part1_master_rooms.sql`

### Khởi tạo DB & Bảo vệ chạy lại
- `SET NOCOUNT ON`: Tắt thông báo `(N rows affected)` để không làm nhiễu kết quả trả về cho Node.js.
- `IF DB_ID(N'HoanKiemHeritageHotel') IS NULL CREATE DATABASE HoanKiemHeritageHotel`: Chỉ tạo DB khi chưa có; `USE HoanKiemHeritageHotel` để chuyển ngữ cảnh vào đúng DB.
- `GO`: Ngắt batch bắt buộc trước/sau các lệnh `CREATE VIEW`, `CREATE FUNCTION`.
- **Guard chống xóa nhầm (dòng 26-33)**: Nếu `dbo.BookingRooms`, `dbo.Bookings`, hoặc `dbo.BookingServices` đã tồn tại thì `RAISERROR` và bật `SET NOEXEC ON` (đặt `SET NOEXEC OFF` ở cuối file) để chặn toàn bộ các batch `DROP`/`CREATE` phía sau.

### 3 bảng gốc & Ràng buộc
1. **`dbo.Users` (7 cột)**:
   - `UserID INT IDENTITY(1,1)` (`PK_Users`), `Username NVARCHAR(50)` (`UQ_Users_Username`), `PasswordHash NVARCHAR(255)` (lưu hash `bcryptjs`, không lưu mật khẩu gốc), `FullName NVARCHAR(100)`, `Role NVARCHAR(20)` (`CK_Users_Role`: chỉ nhận `'Admin'` hoặc `'Staff'`), `IsActive BIT` (`DF_Users_IsActive = 1` để khóa tài khoản thay vì xóa), `CreatedAt DATETIME2` (`DF_Users_CreatedAt = SYSDATETIME()`).
   - Dữ liệu mẫu: 1 `admin` (`Admin@123`) + 4 lễ tân `letan1`..`letan4` (`Staff@123`).
2. **`dbo.RoomTypes` (7 cột)**:
   - `RoomTypeID` (`PK_RoomTypes`), `TypeName` (`UQ_RoomTypes_TypeName`), `BasePrice DECIMAL(12,2)` (`CK_RoomTypes_BasePrice > 0`), `MaxGuests INT` (`CK_RoomTypes_MaxGuests BETWEEN 1 AND 20`), `AreaSqm INT` (`CK_RoomTypes_AreaSqm BETWEEN 10 AND 500`), `BedSummary NVARCHAR(60)`, `Description NVARCHAR(255) NULL`.
   - 5 hạng phòng: `Standard Phố Cổ` (850k, 2 khách, 22m²), `Superior Cửa Sổ` (1.150k, 2 khách, 26m²), `Deluxe View Hồ` (1.650k, 3 khách, 32m²), `Family Suite` (2.400k, 4 khách, 42m²), `Heritage Executive` (3.600k, 4 khách, 50m²).
3. **`dbo.Rooms` (6 cột)**:
   - `RoomID` (`PK_Rooms`), `RoomNumber NVARCHAR(10)` (`UQ_Rooms_RoomNumber`), `Floor INT` (`CK_Rooms_Floor BETWEEN 1 AND 50`), `RoomTypeID` (`FK_Rooms_RoomTypes`), `Status NVARCHAR(20)` (`DF_Rooms_Status = N'Available'`, `CK_Rooms_Status IN ('Available', 'Occupied', 'Cleaning', 'Maintenance')`), `Note`.
   - **Kỹ thuật nạp 20 phòng**: Dùng bảng tạm `FROM (VALUES ...) AS v(...) INNER JOIN dbo.RoomTypes AS rt ON rt.TypeName = v.TypeName` để tự ánh xạ `RoomTypeID` theo tên hạng phòng thay vì gán số cứng. Phòng `404` và `405` cố ý không gán đơn nào để phục vụ câu `Q11`.

### Hàm & View Phần 1
- **`dbo.fn_CalculateNights(@CheckInDate, @CheckOutDate)`**: Dùng `DATEDIFF(DAY, @CheckInDate, @CheckOutDate)`; nếu `< 1` hoặc `NULL` thì ép về `1` đêm. Dùng chung ở `Bookings` Triggers, `sp_RecalculateBookingTotal`, `vw_BookingInvoiceDetail`, `vw_RevenueSummary`.
- **`dbo.vw_RoomOverview`**: `INNER JOIN` `Rooms` và `RoomTypes`, liệt kê rõ 11 cột (không dùng `SELECT *`) để API và Frontend lấy đủ thông tin phòng kèm diện tích và cấu hình giường.

---

## 3. Cách giải 3 câu truy vấn (`database/04_queries_minh.sql`)

| Câu | Kỹ thuật chính | Cách giải & Kết quả thực tế |
| :--- | :--- | :--- |
| **`Q08`** | `INNER JOIN` + `GROUP BY` + Hàm tổng hợp có điều kiện | Nối `Rooms` với `RoomTypes`, `GROUP BY r.Floor`. Dùng `COUNT(r.RoomID)` đếm tổng phòng, `SUM(CASE WHEN r.Status = N'Available' THEN 1 ELSE 0 END)` đếm phòng trống, `MIN/MAX/AVG(rt.BasePrice)` tính giá. Kết quả: 4 tầng (Tầng 1 đến 4, 20 phòng, 14 `Available`). |
| **`Q03`** | `LEFT JOIN` đa bảng + Lọc trạng thái trong `ON` + `COUNT(DISTINCT)` | Bắt đầu từ `Rooms`, `LEFT JOIN BookingRooms`, `LEFT JOIN Bookings ON br.BookingID = b.BookingID AND b.Status <> N'Cancelled'`. Đặt điều kiện loại đơn hủy trong `ON` để phòng chưa có đơn vẫn hiện `0`. Đếm bằng `COUNT(DISTINCT b.BookingID)`. Kết quả: 20 phòng (`403` cao nhất 7 đơn; `404`, `405` = 0). |
| **`Q11`** | `LEFT JOIN` tìm bản ghi chưa hoạt động | Tạo subquery `ab` lấy `DISTINCT br.RoomID` của các đơn `b.Status <> N'Cancelled'`. `LEFT JOIN` từ `Rooms` sang `ab`, rồi lọc `WHERE ab.RoomID IS NULL`. Kết quả: 2 phòng `404` và `405`. |

---

## 4. Backend, Phân quyền (RBAC) & Khởi động hệ thống

- **Auth (`src/routes/auth.js`, `src/middleware/auth.js`)**:
  - `POST /api/auth/login`: So sánh mật khẩu bằng `bcrypt.compare`, kiểm tra `IsActive = 1`, gọi `req.session.regenerate` cấp Session ID mới chống Session Fixation rồi lưu vào HTTP-Only cookie (`express-session`).
  - `requireLogin`: Trên mỗi request đều truy vấn lại `dbo.Users` kiểm tra `IsActive`; nếu Admin vừa khóa tài khoản thì thu hồi session và trả `401` ngay lập tức.
  - `requireAdmin`: Trả `403 Forbidden` nếu `req.session.user.role !== 'Admin'`.
  - `POST /api/auth/change-password`: Cho phép cả `Admin` và `Staff` tự đổi mật khẩu cá nhân sau khi xác minh mật khẩu cũ.
- **Users (`src/routes/users.js`)**: Toàn bộ `GET/POST/PUT /api/users` và `PATCH /api/users/:id/active` đều gắn `requireLogin, requireAdmin`. Dùng `OUTPUT INSERTED.*` trả về bản ghi vừa cập nhật (không trả `PasswordHash`). Chặn `409` nếu Admin tự khóa hoặc tự hạ quyền chính mình.
- **Dashboard & Rooms (`src/routes/rooms.js`)**:
  - `GET /api/dashboard/summary` & `GET /api/rooms` & `GET /api/room-types`: Cho phép cả `Admin` và `Staff` xem; dùng `OUTER APPLY` lấy khách đang ở (`CheckedIn`) cho các ô `Occupied`.
  - `POST/PUT/DELETE` trên `/api/room-types` và `/api/rooms`: Chỉ `Admin` (`Staff` bị chặn `403`). Riêng `PUT /api/room-types/:id` chặn `409` nếu giảm `MaxGuests` làm đơn `Confirmed`/`CheckedIn` hiện có bị quá sức chứa; `PUT /api/rooms/:id` và `PATCH /api/rooms/:id/status` chặn `409` nếu đổi trạng thái phòng đang có đơn `CheckedIn` sang trạng thái khác `Occupied`.
  - `PATCH /api/rooms/:id/status`: Cho phép `Staff` chuyển trạng thái buồng phòng (ví dụ `Cleaning -> Available` sau khi dọn).
- **Khởi động ổn định (`start.bat`, `package.json`, `src/app.js`, `src/config/db.js`, `public/js/layout.js`)**:
  - `package.json` dùng `node --watch-path=src src/app.js` để không restart server khi chỉnh file ngoài `src/`.
  - `start.bat` chờ `/api/health` phản hồi trước khi tự mở trình duyệt; `GET /` chuyển hướng sang `/login.html` nếu chưa đăng nhập để không nháy lỗi `401`.

---

## 5. Kịch bản Demo (Phút 0:00 đến 2:30)
1. Mở `/login.html`: Giải thích kiến trúc 8 bảng 3NF, T-SQL thuần qua `mssql` (không ORM) và cơ chế session + `bcryptjs`.
2. Bấm điền nhanh `admin` / `Admin@123`, đăng nhập vào `/dashboard.html`: Chỉ sơ đồ phòng 4 tầng (`Available`, `Occupied` có tên khách + nút `Đơn / DV` và `Hóa đơn`), danh sách đơn `Nhận hôm nay`/`Trả hôm nay` và biểu đồ doanh thu 6 tháng.
3. Mở `/rooms.html`: Chuyển qua lại giữa **Sơ đồ tầng** và **Dạng bảng**, mở modal **Hạng phòng** chỉ rõ `AreaSqm` và `BedSummary`.
4. Mở `/users.html` (chỉ Admin thấy): Giới thiệu tạo/khóa tài khoản (`IsActive = 0` thu hồi phiên tức thì) và nút **Đổi mật khẩu** ở cuối Sidebar.

---

## 6. Kiến thức chéo của 3 thành viên còn lại (để trả lời khi bị hỏi chéo)
- **Đăng (Phần 2)**: `CK_Customers_IdentityFormat` dùng `COLLATE Latin1_General_BIN2` kiểm tra `CCCD` (12 số), `CMND` (9 số), `Passport` (6-15 ký tự); Filtered Index `UQ_Customers_Email WHERE Email IS NOT NULL`; `vw_CustomerServiceProfile` tách 2 subquery `ba` và `sa` chống nhân dòng; `Q10` (3 khách ID 23..25), `Q12` (2 dịch vụ ID 17..18).
- **Tiến Anh (Phần 3)**: `BookingRooms` (PK kép) vs `BookingServices` (PK tự tăng theo `UsedAt`); 4 Set-Based Triggers chống trùng lịch `A1 < B2 AND A2 > B1` (cho phép `CheckOut = CheckIn`), chặn vượt tổng `MaxGuests` và tự cập nhật `TotalAmount`; `Q06` (`NOT EXISTS` ra 13 phòng), `Q07` (subquery lồng 2 tầng trong `HAVING` ra 10 khách).
- **Bách (Phần 4)**: `vw_RevenueSummary` dùng Dual CTE `RoomAgg` + `ServiceAgg` chống nhân M×N; doanh thu hợp lệ `500.905.000 VNĐ` (37 đơn, loại 3 đơn hủy `7.150.000 VNĐ`); `RESTORE` qua `master` + `SINGLE_USER` + `resetPool()`; `Q04` (11 khách), `Q05` (8 tháng), `Q09` (4 quý).

---

## 7. Câu hỏi vấn đáp thường gặp cho Minh
1. **Vì sao `Rooms` không lưu thẳng `BasePrice` và `TypeName`?**
   Tránh lặp dữ liệu ở 20 phòng và loại bỏ phụ thuộc bắc cầu `RoomID -> RoomTypeID -> BasePrice`, đảm bảo chuẩn 3NF.
2. **Tại sao `Q03` phải đặt `b.Status <> N'Cancelled'` trong `ON` và dùng `COUNT(DISTINCT b.BookingID)`?**
   Đặt trong `ON` giúp phòng chưa có đơn vẫn hiện với số đếm `0` (nếu đặt ở `WHERE` sẽ biến `LEFT JOIN` thành `INNER JOIN` làm mất phòng 404, 405). `COUNT(DISTINCT)` tránh đếm trùng khi join nhiều bảng.
3. **Vì sao `fn_CalculateNights` ép tối thiểu bằng 1?**
   Nghiệp vụ khách sạn tính tối thiểu 1 đêm lưu trú và tránh trường hợp nhân tiền phòng với `0`.
4. **Admin khóa tài khoản nhân viên (`IsActive = 0`) thì nhân viên đang đăng nhập có bị đá ra ngay không?**
   Có. Middleware `requireLogin` kiểm tra lại `IsActive` trong `dbo.Users` trên mỗi API request; nếu `IsActive = 0`, server hủy session và trả HTTP `401` ngay lập tức.
5. **Tài khoản `Staff` gọi thẳng API `GET /api/users` hoặc `POST /api/room-types` qua Postman/DevTools thì sao?**
   Bị middleware `requireAdmin` chặn ở tầng Server và trả HTTP `403 Forbidden` (giao diện HTML chỉ là lớp ẩn nút phụ trợ).
6. **Chạy `npm.cmd run db:init` khác gì với chạy tay 4 file SQL trong SSMS?**
   `scripts/init-db.js` tự ngắt các batch theo từ khóa `GO` và chạy tuần tự đúng 4 file (`01_part1` -> `01_part2` -> `01_part3` -> `02_views_reports`) để làm sạch lại toàn bộ CSDL trong ~0,5 giây.
