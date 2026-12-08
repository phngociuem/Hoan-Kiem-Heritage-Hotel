# Tài liệu Ôn tập Bảo vệ: Nguyễn Ngọc Minh (`24080439`)

Vai trò: Trưởng nhóm, phụ trách Phần 1 (`01_part1_master_rooms.sql`, Auth/RBAC, `/users.html`, `/dashboard.html`, `/rooms.html`, `Q08`/`Q03`/`Q11` và bộ test `16/16`).

---

## 1. Nhớ nhanh 30 giây & Checklist 5 phút trước khi vào phòng

- **Con số vàng của đồ án:** `8 bảng chuẩn 3NF` · `59 cột` (gồm 9 cột mở rộng) · `20 phòng` / `4 tầng` (`101` đến `405`) · `25 khách` (`21 CCCD` + `4 Passport`) · `18 dịch vụ` · `40 đơn` (**37 đơn hợp lệ = `500.905.000 VNĐ`**, loại 3 đơn hủy `7.150.000 VNĐ`) · **`16/16` nhóm test PASS**.
- **Phần Minh phụ trách:** 3 bảng gốc (`Users`, `RoomTypes`, `Rooms`), hàm `fn_CalculateNights`, view `vw_RoomOverview`, `Q08`/`Q03`/`Q11`, đăng nhập `bcryptjs` + `session.regenerate`, phân quyền `Admin`/`Staff`, 4 giao diện chính, và gói thư viện offline `public/vendor/`.

**Checklist 5 phút trước giờ G:**
1. Bật dịch vụ SQL Server (`MSSQLSERVER` hoặc `SQLEXPRESS`).
2. Bấm đúp `reset-db.bat` (hoặc chạy `npm.cmd run db:init`) để đưa CSDL về 40 đơn sạch ban đầu.
3. Chạy `npm.cmd test` xác nhận xanh `16/16` nhóm PASS.
4. Bấm đúp `start.bat` (hoặc `npm.cmd run dev`) để mở sẵn `http://localhost:3000` trên Chrome.
5. Mở toàn màn hình file `docs/g2_slide.pdf` (hoặc `docs/g2_slide.pptx`) cạnh cửa sổ Chrome.

---

## 2. Nội dung thuyết trình Slide của bạn (Dạng BẢNG Song ngữ Anh - Việt)

Bạn phụ trách **4 slide: Slide 1, Slide 2, Slide 5 và Slide 9** (trong quỹ 4 phút slide đầu giờ).

| Slide | Tiếng Anh (Đọc to) | Nghĩa tiếng Việt | Chỉ tay & Chuyển mic (EN) |
| :--- | :--- | :--- | :--- |
| **Slide 1**<br>*(Cover: Hoan Kiem Heritage Hotel)*<br>**Mở đầu** | Good morning, respected Committee Members. We are Group 2 from VNU-HSB: Minh, Dang, Tien Anh, and Bach. Today we present our Database Project: the Front Desk Management System for Hoan Kiem Heritage Hotel, running on SQL Server 2019 with raw T-SQL, 8 tables in 3NF, and 16 out of 16 passing automated tests. | Em xin chào quý thầy cô Hội đồng. Nhóm 2 VNU-HSB gồm Minh, Đăng, Tiến Anh và Bách trình bày đồ án Hệ thống Quản lý Quầy Lễ tân Khách sạn Hoàn Kiếm Heritage trên SQL Server 2019 với T-SQL thuần, 8 bảng 3NF và đạt 16/16 nhóm kiểm thử. | Trỏ tên 2 GVHD (`Dr. Ngo Trung Kien`, `Dr. Vuong Thi Nhung`) và khung `20 Rooms · 500.905M VND`.<br>**Chuyển:** *"Now let's move to our architecture on Slide 2."* |
| **Slide 2**<br>*(1. Front Desk Scope & 3-Tier Architecture)*<br>**Nói liền sau Slide 1** | Our system models a 20-room hotel at 28 Hang Trong, Hanoi using synthetic academic data. It has 3 tiers: Presentation uses 11 HTML pages with offline Bootstrap and Chart.js; Application uses Node.js Express with bcryptjs and transactions; Database uses SQL Server with 8 3NF tables, 4 Views, 2 Stored Procedures, 1 Function, and 4 Triggers. | Hệ thống mô phỏng khách sạn 20 phòng tại 28 Hàng Trống dùng dữ liệu học thuật. Kiến trúc 3 tầng gồm: Giao diện (11 trang HTML dùng Bootstrap/Chart.js offline), Ứng dụng (Node.js Express, bcryptjs, transaction) và CSDL (SQL Server với 8 bảng 3NF, 4 View, 2 SP, 1 Function, 4 Trigger). | Trỏ 3 thẻ trái (`Presentation`, `Application`, `Database`) và hình Login.<br>**Chuyển:** *"Next, Dang will present our 3NF normalization on Slide 3."* |
| **Slide 5**<br>*(4. Dashboard & 4-Floor Room Management)*<br>**Nói sau Slide 4 của Bách** | Back to Part 1, I built master room tables, login security, Dashboard, and the 4-floor room map. Each tile uses SQL OUTER APPLY to show active CheckedIn guests with quick Booking and Invoice buttons. Queries Q08, Q03, and Q11 summarize floor rates, count valid bookings led by room 403, and detect inactive rooms 404 and 405. | Ở Phần 1, em làm các bảng phòng gốc, bảo mật đăng nhập, Dashboard và sơ đồ 4 tầng. Mỗi ô phòng dùng SQL `OUTER APPLY` hiện khách đang ở kèm nút đặt đơn và hóa đơn. Ba câu Q08, Q03, Q11 thống kê giá 4 tầng, đếm đơn hợp lệ (P.403 nhiều nhất) và tìm ra phòng 404, 405 chưa có đơn. | Chỉ biểu đồ 6 tháng bên trái và ô phòng trên sơ đồ 4 tầng bên phải.<br>**Chuyển:** *"Next, Dang will cover Customers and Services on Slide 6."* |
| **Slide 9**<br>*(8. User Management & 4 Operational Upgrades)*<br>**Nói sau Slide 8 của Bách** | On the Users screen, when an Admin deactivates a staff account, active sessions are revoked immediately on the next request. Across the team, we also added batch capacity triggers, live guest names on room tiles, 5 customer chips, and HTTP 409 conflict guards preventing edits on occupied rooms or shrinking room capacity below active bookings. | Tại trang Nhân viên, khi Admin khóa tài khoản, phiên đăng nhập đó bị thu hồi ngay lập tức ở request kế tiếp. Cả nhóm cũng bổ sung kiểm tra sức chứa theo lô, hiện tên khách đang ở trên ô phòng, 5 chip lọc khách hàng và chặn lỗi HTTP 409 khi sửa phòng đang có khách hoặc hạ sức chứa vượt đơn đang chạy. | Chỉ ảnh `/users.html` bên trái và 4 thẻ nâng cấp bên phải.<br>**Chuyển:** *"Next, Dang will share our Tab 3 Insights on Slide 10."* |

---

## 3. Nền tảng vỡ lòng cho người mới tinh (Ai cũng phải thuộc)

### 6 quy tắc nhập môn nhớ trong 1 câu
1. **Chuẩn 3NF là gì:** Mỗi bảng chỉ nói về một đối tượng riêng; tách bảng để khi sửa giá hoặc tên hạng phòng không phải đi sửa lặp lại hàng chục dòng.
2. **Quan hệ `1-N` vs `N-N`:** `1-N` nối trực tiếp bằng 1 khóa ngoại (1 hạng phòng có nhiều phòng); `N-N` bắt buộc tách thêm bảng trung gian (1 đơn đặt nhiều phòng và 1 phòng nằm ở nhiều đơn qua `BookingRooms`).
3. **`View` vs `Stored Procedure` vs `Trigger`:** `View` là bảng ảo để đọc cho gọn; `Stored Procedure` là hàm lưu sẵn để gọi tính toán/lọc báo cáo; `Trigger` là người gác cổng tự động chạy ngầm mỗi khi `INSERT` hoặc `UPDATE`.
4. **Chống SQL Injection ở Backend:** Mọi giá trị người dùng gõ vào `WHERE` đều đi qua `.input(tên, kiểu, giáTrị)` (không ghép chuỗi thô), còn tên cột `ORDER BY` chọn từ bảng danh sách trắng (`SORT_MAP` / `ALLOWED_BOOKING_SORTS`).
5. **Thứ tự chạy 4 file SQL (`1 -> 2 -> 3 -> 4`):** Bảng cha (`Users`, `Customers`, `Rooms`) phải có trước bảng con (`Bookings`, `BookingRooms`); đầu 3 file cài đặt đều có khóa `SET NOEXEC ON/OFF` chặn chạy nhầm đè dữ liệu.
6. **Vì sao giữ 8 bảng mà không tách thêm `Payments` / `HousekeepingLogs`:** Quy mô 20 phòng thanh toán 1 lần lúc Check-out chỉ cần thêm cột `PaymentMethod`, `CheckedInAt`, `CheckedOutAt` trên `Bookings` là đủ, không gây chia nhỏ truy vấn; khi mở rộng đặt cọc nhiều đợt mới gắn thêm bảng `Payments`.

### Từ điển 12 từ tiếng Anh hay gặp khi bảo vệ

| Thuật ngữ | Nghĩa dễ hiểu | Thuật ngữ | Nghĩa dễ hiểu |
| :--- | :--- | :--- | :--- |
| **Primary Key (PK)** | Mã định danh duy nhất của mỗi dòng (như số CCCD) | **Rollback** | Hủy toàn bộ thay đổi dở dang khi có lỗi xảy ra |
| **Foreign Key (FK)** | Cột móc nối sang PK bảng khác để tránh nhập sai mã | **Collation** | Quy tắc so sánh ký tự (ví dụ `BIN2` kiểm tra ASCII chuẩn) |
| **Normalization (3NF)** | Tách bảng bỏ dữ liệu lặp và phụ thuộc bắc cầu | **Stored Procedure** | Đoạn lệnh SQL đóng gói sẵn, gọi bằng lệnh `EXEC` |
| **Junction Table** | Bảng trung gian tách quan hệ nhiều-nhiều (`N-N`) | **View** | Câu lệnh `SELECT` đặt tên sẵn dùng như bảng ảo |
| **Trigger** | Lệnh tự kích hoạt khi bảng bị `INSERT`/`UPDATE`/`DELETE` | **CTE (`WITH`)** | Bảng tạm tạo trong lúc chạy 1 câu truy vấn để gom nhóm riêng |
| **Transaction** | Bọc nhiều bước thành 1 khối: xong hết hoặc hủy hết | **Subquery** | Câu `SELECT` lồng bên trong câu `SELECT`/`WHERE`/`HAVING` |

---

## 4. Kiến thức chuyên sâu Phần 1 của Minh

- **3 bảng gốc (`01_part1_master_rooms.sql`):**
  - `Users`: `UserID` (PK), `Username` (UQ), `PasswordHash` (mã hóa `bcryptjs`), `Role` (`Admin`/`Staff`), `IsActive` (khóa mềm bằng `0` thay vì xóa mất lịch sử).
  - `RoomTypes`: tách khỏi `Rooms` (bỏ phụ thuộc bắc cầu `RoomID -> RoomTypeID -> BasePrice`), có `AreaSqm` (`10..500`), `BedSummary`, `MaxGuests` (`1..20`), `BasePrice > 0`.
  - `Rooms`: 20 phòng (`101` đến `405`) nối sang `RoomTypes`; cố ý để phòng `404` và `405` chưa từng có đơn hợp lệ để phục vụ `Q11`.
- **Hàm `fn_CalculateNights` & View `vw_RoomOverview`:** `fn_CalculateNights` lấy `DATEDIFF(DAY, CheckInDate, CheckOutDate)`, ép tối thiểu bằng `1` đêm. `vw_RoomOverview` ghép `Rooms` và `RoomTypes` liệt kê rõ 11 cột.
- **Bảo mật Auth/RBAC & Guards (`src/routes/auth.js`, `users.js`, `rooms.js`):**
  - Đăng nhập xong gọi `req.session.regenerate` đổi ID phiên mới chống đánh cắp phiên (`Session Fixation`).
  - `requireLogin` truy vấn lại `IsActive` trong `dbo.Users` ở mọi API request -> khóa `IsActive = 0` là bị đá `401` ngay lập tức. `requireAdmin` chặn `Staff` trả `403`.
  - `PATCH /api/rooms/:id/status`, `PUT /api/rooms/:id`, `PUT /api/room-types/:id`: chặn `409 Conflict` nếu cố đổi trạng thái phòng đang có đơn `CheckedIn` sang khác `Occupied`, hoặc hạ `MaxGuests` làm đơn đang chạy vượt sức chứa.

---

## 5. Làm chủ 12 câu truy vấn SQL (`Q01`-`Q12`)

### 5.1 Bảng tra nhanh 12 câu Q theo 5 kỹ thuật barem (4 thành viên dùng chung)

| Câu | Người làm | Kỹ thuật chính theo barem | Tóm tắt mục đích | Kết quả mẫu |
| :--- | :--- | :--- | :--- | :--- |
| **`Q01`** | Tiến Anh | **JOIN >= 3 bảng** (6 bảng) | Chi tiết đơn + khách + nhân viên + phòng + hạng phòng + số đêm | 59 dòng phòng đặt |
| **`Q02`** | Đăng | **JOIN >= 3 bảng** (4 bảng) | Lịch sử dùng dịch vụ + giá lịch sử `bs.UnitPrice` | 66 lượt dịch vụ |
| **`Q03`** | **Minh** | **JOIN >= 3 bảng** + Lọc trong `ON` | Đếm số đơn hợp lệ theo từng phòng (hiện cả phòng 0 đơn) | 20 phòng (P.403: 7 đơn) |
| **`Q04`** | Bách | **GROUP BY + HAVING** | Khách thân thiết có `>= 2` đơn và tổng chi `>= 5.000.000` | 11 khách VIP |
| **`Q05`** | Bách | **GROUP BY + HAVING** (trên View) | Các tháng trong năm 2026 có doanh thu `> 20.000.000` | 8 tháng (Tháng 11 đỉnh) |
| **`Q06`** | Tiến Anh | **Subquery** (`NOT EXISTS`) | Tìm phòng trống trong khoảng ngày `09/12 - 11/12/2026` | 13 phòng trống |
| **`Q07`** | Tiến Anh | **Subquery** (lồng 2 tầng `HAVING`) | Khách có tổng chi vượt mức chi tiêu trung bình 1 khách | 10 khách hàng |
| **`Q08`** | **Minh** | **SUM, COUNT, AVG, MAX, MIN** | Thống kê tổng phòng, phòng sẵn sàng và giá theo 4 tầng | 4 tầng, 20 phòng, 14 trống |
| **`Q09`** | Bách | **SUM, COUNT, AVG** (theo Quý) | Tổng hợp doanh thu 4 quý năm 2026 | 37 đơn / `500.905.000 VNĐ` |
| **`Q10`** | Đăng | **LEFT JOIN chưa hoạt động** | Khách hàng chưa có đơn hợp lệ (lọc `Cancelled` trong `ON`) | 3 khách (ID `23, 24, 25`) |
| **`Q11`** | **Minh** | **LEFT JOIN chưa hoạt động** | Phòng chưa từng có đơn đặt hợp lệ | 2 phòng (`404`, `405`) |
| **`Q12`** | Đăng | **LEFT JOIN chưa hoạt động** | Dịch vụ trong danh mục chưa từng được sử dụng | 2 dịch vụ (ID `17`, `18`) |

### 5.2 Giải chi tiết 3 câu SQL của Minh (`database/04_queries_minh.sql`)

- **`Q08` - Thống kê theo tầng:**
  ```sql
  SELECT r.Floor, COUNT(r.RoomID) AS TotalRooms,
         SUM(CASE WHEN r.Status = N'Available' THEN 1 ELSE 0 END) AS AvailableRooms,
         MIN(rt.BasePrice), MAX(rt.BasePrice), CAST(AVG(rt.BasePrice) AS DECIMAL(12,2))
  FROM dbo.Rooms r INNER JOIN dbo.RoomTypes rt ON r.RoomTypeID = rt.RoomTypeID
  GROUP BY r.Floor ORDER BY r.Floor ASC;
  ```
  - **Hiểu dễ:** Ghép mỗi phòng với hạng phòng, chia theo tầng (`GROUP BY r.Floor`), rồi đếm tổng và đếm có điều kiện các phòng `Available`.
  - **Câu bẫy hay hỏi:** *Nếu đưa `WHERE r.Status = N'Available'` xuống dưới thay vì dùng `SUM(CASE WHEN ...)` thì sai chỗ nào?* -> Sẽ mất các phòng đang `Occupied`/`Cleaning`/`Maintenance`, làm sai cả `TotalRooms` lẫn `MIN/AVG BasePrice` của tầng đó.

- **`Q03` - Đếm đơn hợp lệ mỗi phòng:**
  ```sql
  SELECT r.RoomID, r.RoomNumber, COUNT(DISTINCT b.BookingID) AS BookingCount
  FROM dbo.Rooms r INNER JOIN dbo.RoomTypes rt ON r.RoomTypeID = rt.RoomTypeID
  LEFT JOIN dbo.BookingRooms br ON r.RoomID = br.RoomID
  LEFT JOIN dbo.Bookings b ON br.BookingID = b.BookingID AND b.Status <> N'Cancelled'
  GROUP BY r.RoomID, r.RoomNumber, r.Floor, rt.TypeName;
  ```
  - **Hiểu dễ:** Bắt đầu từ `Rooms` dùng `LEFT JOIN` để giữ đủ 20 phòng; điều kiện loại đơn hủy nằm ngay trên cầu `ON` của `LEFT JOIN` và đếm không trùng mã đơn bằng `COUNT(DISTINCT)`.
  - **Câu bẫy hay hỏi:** *Chuyển `b.Status <> N'Cancelled'` xuống `WHERE` thì sao?* -> Biến `LEFT JOIN` thành `INNER JOIN`, làm rơi mất 2 phòng `404`, `405` đang có 0 đơn.

- **`Q11` - Phòng chưa từng có đơn hợp lệ:**
  ```sql
  SELECT r.RoomNumber, r.Floor, rt.TypeName, rt.BasePrice, r.Status
  FROM dbo.Rooms r INNER JOIN dbo.RoomTypes rt ON r.RoomTypeID = rt.RoomTypeID
  LEFT JOIN (
      SELECT DISTINCT br.RoomID FROM dbo.BookingRooms br
      INNER JOIN dbo.Bookings b ON br.BookingID = b.BookingID WHERE b.Status <> N'Cancelled'
  ) AS ab ON r.RoomID = ab.RoomID
  WHERE ab.RoomID IS NULL;
  ```
  - **Hiểu dễ:** Tạo danh sách tạm `ab` gom tất cả phòng đã từng có đơn hợp lệ, rồi lấy `Rooms` đối chiếu sang; bên nào không khớp (`IS NULL`) chính là `404` và `405`.
  - **Câu bẫy hay hỏi:** *Vì sao cần bảng tạm `ab` với `DISTINCT br.RoomID`?* -> Để gọn bảng phải thành mỗi phòng tối đa 1 dòng trước khi `LEFT JOIN`, không bị nhân bản rồi mới lọc `IS NULL`.

---

## 6. Kịch bản Demo trực tiếp (Phút 4:00 - 5:30, đồng bộ kịch bản nhóm)

1. Vào `/login.html`: Nói ngắn gọn T-SQL thuần qua `mssql` (không ORM), `bcryptjs` + `session.regenerate` và `public/vendor/` chạy offline. Bấm điền nhanh `admin` / `Admin@123`.
2. Trên `/dashboard.html`: Chỉ sơ đồ phòng 4 tầng (`Occupied` hiện tên khách + nút `Đơn / DV`, `Hóa đơn`), danh sách `Nhận hôm nay`/`Trả hôm nay` và biểu đồ 6 tháng.
3. Vào `/rooms.html`: Bấm chuyển giữa **Sơ đồ tầng** và **Dạng bảng**, mở modal **Hạng phòng** chỉ rõ `AreaSqm` và `BedSummary`.
4. Vào `/users.html`: Chỉ tính năng khóa tài khoản (`IsActive = 0`), rồi thử đăng nhập nhanh `letan1` / `Staff@123` chứng minh menu ẩn và API Admin chặn `403`, xong đăng nhập lại `admin` cho Đăng demo tiếp.

---

## 7. Bộ 10 câu hỏi vấn đáp tủ (Dạng BẢNG Song ngữ Anh - Việt)

| # | Câu hỏi (VI / EN) | Hiểu nhanh (Tiếng Việt) | Trả lời ngắn bằng tiếng Anh (Đọc thẳng) |
| :--- | :--- | :--- | :--- |
| 1 | Vì sao `Rooms` không lưu thẳng giá và tên hạng phòng?<br>*Why separate `RoomTypes` from `Rooms`?* | Bỏ lặp dữ liệu ở 20 phòng và bỏ phụ thuộc bắc cầu, đạt chuẩn 3NF. | Extracting `RoomTypes` removes transitive dependencies from `Rooms` and eliminates price duplication across 20 rooms for 3NF. |
| 2 | Vì sao trong `Q08` phải dùng `SUM(CASE WHEN ...)`?<br>*Why use `SUM(CASE WHEN ...)` in `Q08`?* | Lọc ở `WHERE` sẽ làm mất phòng đang ở và sai tổng số phòng/giá tầng. | Filtering `Available` inside `WHERE` would drop occupied rooms and corrupt total floor counts and average rates. |
| 3 | Vì sao `Q03` đặt `b.Status <> N'Cancelled'` trong `ON`?<br>*Why put `b.Status <> N'Cancelled'` in `ON`?* | Đặt ở `WHERE` làm mất 2 phòng 0 đơn (`404`, `405`). | Putting it in `WHERE` turns the `LEFT JOIN` into an `INNER JOIN`, dropping rooms `404` and `405` that have zero valid bookings. |
| 4 | Vì sao `fn_CalculateNights` ép tối thiểu bằng `1`?<br>*Why enforce a minimum of 1 night?* | Nghiệp vụ tính tối thiểu 1 đêm và không nhân tiền phòng với `0`. | It prevents multiplying nightly rates by zero on same-day stays, following standard hotel billing rules. |
| 5 | Admin khóa `IsActive = 0` thì nhân viên bị đá ra ngay không?<br>*Does deactivating a user revoke their active session?* | Có, `requireLogin` kiểm tra lại `IsActive` trong DB ở mọi request. | Yes. `requireLogin` re-checks `IsActive` in SQL Server on every request, destroys disabled sessions, and returns HTTP `401`. |
| 6 | Chặn sửa sai phòng đang có khách thế nào?<br>*How do you protect active occupied rooms from wrong edits?* | API kiểm tra đơn `CheckedIn` gắn phòng và trả `409 Conflict`. | Room status/type endpoints check for active `CheckedIn` bookings and return HTTP `409 Conflict` on invalid transitions or capacity cuts. |
| 7 | Hệ thống chống SQL Injection ra sao?<br>*How does the backend prevent SQL Injection?* | Mọi giá trị lọc bind qua `.input()`, còn `ORDER BY` chọn qua danh sách trắng `SORT_MAP`. | All filter values bind through `mssql` `.input()` parameters, while dynamic `ORDER BY` columns map through strict allowlists. |
| 8 | Vì sao giữ nguyên 8 bảng mà không tách thêm bảng `Payments`?<br>*Why keep 8 tables instead of adding a `Payments` table?* | Quy mô 20 phòng thanh toán 1 lần lúc Check-out nên lưu trên `Bookings` tránh phân mảnh. | Single-checkout settlement fits cleanly on `Bookings`; a `Payments` table is planned if partial deposits are added later. |
| 9 | **Hỏi chéo (Đăng/Tiến Anh):** Kiểm tra hộ chiếu và sức chứa phòng thế nào?<br>*How do you validate passports and guest capacity?* | Hộ chiếu dùng `COLLATE Latin1_General_BIN2`, sức chứa chặn 3 tầng gồm Trigger `SUM(MaxGuests)`. | Passport rules use `Latin1_General_BIN2` binary checks, while API batch inserts and triggers verify `GuestCount <= total MaxGuests`. |
| 10 | **Hỏi chéo (Bách):** Vì sao doanh thu là `500.905.000` mà không bị nhân đôi?<br>*How does reporting avoid double-counting rooms and services?* | `vw_RevenueSummary` tách 2 CTE `RoomAgg` + `ServiceAgg` và trừ 3 đơn hủy. | `vw_RevenueSummary` aggregates rooms and services in two independent CTEs before joining and excludes the 3 cancelled bookings. |

**3 câu "chữa cháy" bằng tiếng Anh khi bị bí:**
- *Khi quên chi tiết phần bạn khác làm:* `"That module was implemented by my teammate; let me highlight how it connects to our main Bookings table."`
- *Khi muốn mở code/SQL ra nhìn rồi mới trả lời:* `"May I open the exact SQL script / live UI on screen so I can show you line by line?"`
- *Khi nghe chưa rõ câu hỏi:* `"Could you please repeat that part? Do you mean the SQL constraint or the API validation?"`
