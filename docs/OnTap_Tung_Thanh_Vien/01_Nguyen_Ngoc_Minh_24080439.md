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

Bạn phụ trách **4 slide: Slide 1, Slide 2, Slide 5 và Slide 9** (tổng thời gian đọc gọn khoảng 40 giây).

| Slide | Tiếng Anh (Đọc to, ~10s/slide) | Nghĩa tiếng Việt | Chỉ tay & Chuyển mic (EN) |
| :--- | :--- | :--- | :--- |
| **Slide 1**<br>*(Cover: Hoan Kiem Heritage Hotel)*<br>**Mở đầu** | Good morning, teachers. We are Group 2. Today we present our hotel system for Hoan Kiem Heritage Hotel. | Chào quý thầy cô. Nhóm em là Nhóm 2. Hôm nay nhóm trình bày hệ thống quản lý Khách sạn Hoàn Kiếm Heritage. | Trỏ tên 2 GVHD và khung `20 Rooms · 500.905M VND`.<br>**Chuyển:** *"Let's move to Slide 2."* |
| **Slide 2**<br>*(1. Front Desk Scope & 3-Tier Architecture)*<br>**Nói liền sau Slide 1** | Our 20-room hotel uses 3 layers: 11 offline web pages, a Node.js backend, and 8 SQL Server tables. | Khách sạn 20 phòng dùng 3 tầng: 11 trang web chạy offline, backend Node.js và 8 bảng SQL Server. | Trỏ 3 thẻ cột trái.<br>**Chuyển:** *"Now Dang will present Slide 3."* |
| **Slide 5**<br>*(4. Dashboard & 4-Floor Room Management)*<br>**Nói sau Slide 4 của Bách** | In Part 1, I built login, Dashboard, and the 4-floor room map. Queries Q08, Q03, and Q11 check rooms. | Ở Phần 1, em làm đăng nhập, Dashboard và sơ đồ phòng 4 tầng. Ba câu Q08, Q03, Q11 thống kê phòng. | Chỉ biểu đồ trái và sơ đồ 4 tầng phải.<br>**Chuyển:** *"Next, Dang will present Slide 6."* |
| **Slide 9**<br>*(8. User Management & 4 Operational Upgrades)*<br>**Nói sau Slide 8 của Bách** | On the Users page, locking an account logs staff out right away. We also added guest limits and error checks. | Trên trang Nhân viên, khóa tài khoản sẽ đăng xuất nhân viên ngay. Nhóm cũng thêm giới hạn khách và kiểm tra lỗi. | Chỉ ảnh `/users.html` trái và 4 thẻ phải.<br>**Chuyển:** *"Next, Dang will show Slide 10."* |

---

## 3. Nền tảng vỡ lòng cho người mới tinh (Ai cũng phải thuộc)

### 6 ý vỡ lòng (nhớ trong 1 dòng)
1. **Chuẩn 3NF:** Mỗi bảng chỉ lưu 1 chủ đề riêng, tránh ghi lặp (như tách `RoomTypes` khỏi `Rooms` để đổi giá 1 lần là xong).
2. **`1-N` vs `N-N`:** `1-N` nối trực tiếp bằng 1 cột mã (`RoomTypes -> Rooms`); `N-N` phải thêm bảng giữa (`BookingRooms`, `BookingServices`).
3. **`View` / `SP` / `Trigger`:** `View` là bảng ảo để đọc cho gọn; `SP` là hàm lưu sẵn để gọi; `Trigger` tự chạy ngầm chặn dữ liệu sai.
4. **Chống SQL Injection:** Mọi dữ liệu người dùng nhập đều truyền qua `.input(...)`, còn cột sắp xếp `ORDER BY` chọn từ danh sách cố định (`SORT_MAP`).
5. **Thứ tự 4 file SQL (`1 -> 2 -> 3 -> 4`):** Bảng cha tạo trước bảng con; 3 file đầu có khóa `SET NOEXEC` chặn chạy nhầm đè dữ liệu.
6. **Vì sao giữ 8 bảng:** Khách sạn 20 phòng thu tiền 1 lần khi Check-out nên lưu luôn trên `Bookings` cho gọn; khi nào có đặt cọc nhiều đợt mới thêm bảng `Payments`.

### Từ điển 12 từ tiếng Anh hay gặp khi bảo vệ

| Thuật ngữ | Nghĩa dễ hiểu | Thuật ngữ | Nghĩa dễ hiểu |
| :--- | :--- | :--- | :--- |
| **Primary Key (PK)** | Mã riêng của từng dòng (như số CCCD) | **Rollback** | Hủy hết thao tác dở dang khi có lỗi |
| **Foreign Key (FK)** | Cột móc nối sang mã PK bảng khác | **Collation (`BIN2`)** | So từng chữ cái/số chuẩn, không lẫn dấu |
| **3NF** | Tách bảng để không lặp dữ liệu | **Stored Procedure** | Hàm SQL lưu sẵn, gọi chạy bằng `EXEC` |
| **Junction Table** | Bảng giữa tách quan hệ nhiều-nhiều (`N-N`) | **View** | Bảng ảo gom sẵn nhiều bảng để đọc nhanh |
| **Trigger** | Lệnh tự chạy ngầm khi thêm/sửa/xóa bảng | **CTE (`WITH`)** | Bảng tạm viết đầu câu để gom số liệu |
| **Transaction** | Gộp nhiều lệnh: xong hết hoặc hủy hết | **Subquery** | Câu `SELECT` lồng bên trong câu khác |

---

## 4. Phần Minh làm (Nhớ gọn 3 ý)

- **3 bảng gốc (`01_part1_master_rooms.sql`):**
  - `Users`: lưu tài khoản, mã hóa mật khẩu bằng `bcryptjs`, khóa nhân viên nghỉ việc bằng `IsActive = 0` (không xóa để giữ lịch sử đơn).
  - `RoomTypes`: tách riêng khỏi `Rooms` để không lặp giá, lưu thêm diện tích `AreaSqm`, giường `BedSummary`, tối đa `MaxGuests`.
  - `Rooms`: 20 phòng (`101` đến `405`); cố ý để phòng `404` và `405` chưa từng đặt để test câu `Q11`.
- **Hàm & View:** `fn_CalculateNights` tính số đêm ở (ép ít nhất `1` đêm để không nhân giá với `0`); `vw_RoomOverview` ghép sẵn `Rooms` và `RoomTypes` cho web đọc nhanh.
- **Bảo mật & Chặn lỗi (`auth.js`, `users.js`, `rooms.js`):**
  - Đăng nhập xong đổi mã phiên mới (`session.regenerate`) để tránh bị dùng ké phiên cũ.
  - Mỗi lần gọi API, `requireLogin` kiểm tra lại `IsActive` trong DB -> Admin bấm khóa là nhân viên bị đá ra (`401`) ngay lập tức. `Staff` vào trang Admin bị chặn `403`.
  - Đổi trạng thái phòng đang có khách `CheckedIn` hoặc hạ `MaxGuests` nhỏ hơn đơn đang ở đều bị chặn `409 Conflict`.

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
  - **Hiểu dễ:** Ghép phòng với hạng phòng, gom theo 4 tầng rồi đếm tổng phòng và đếm riêng phòng `Available`.
  - **Bẫy hay hỏi:** *Sao không lọc `WHERE r.Status = N'Available'`?* -> Lọc ở `WHERE` sẽ bỏ mất phòng đang ở, làm sai tổng số phòng và giá trung bình của tầng.

- **`Q03` - Đếm đơn hợp lệ mỗi phòng:**
  ```sql
  SELECT r.RoomID, r.RoomNumber, COUNT(DISTINCT b.BookingID) AS BookingCount
  FROM dbo.Rooms r INNER JOIN dbo.RoomTypes rt ON r.RoomTypeID = rt.RoomTypeID
  LEFT JOIN dbo.BookingRooms br ON r.RoomID = br.RoomID
  LEFT JOIN dbo.Bookings b ON br.BookingID = b.BookingID AND b.Status <> N'Cancelled'
  GROUP BY r.RoomID, r.RoomNumber, r.Floor, rt.TypeName;
  ```
  - **Hiểu dễ:** Dùng `LEFT JOIN` từ `Rooms` để giữ đủ 20 phòng, bỏ đơn hủy ngay ở `ON` và dùng `COUNT(DISTINCT)` để không đếm trùng đơn.
  - **Bẫy hay hỏi:** *Đưa `b.Status <> N'Cancelled'` xuống `WHERE` thì sao?* -> Sẽ làm rơi mất 2 phòng `404`, `405` đang có `0` đơn.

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
  - **Hiểu dễ:** Bảng con `ab` gom danh sách các phòng đã từng có đơn hợp lệ; lấy `Rooms` đối chiếu sang, phòng nào không khớp (`IS NULL`) chính là `404` và `405`.
  - **Bẫy hay hỏi:** *Sao bảng con `ab` cần `DISTINCT`?* -> Để mỗi phòng chỉ xuất hiện 1 dòng trước khi nối, gọn và chính xác.

---

## 6. Kịch bản Demo trực tiếp (Phút 4:00 - 5:30, đồng bộ kịch bản nhóm)

1. Mở `/login.html`: Nói ngắn gọn T-SQL thuần qua `mssql` (không ORM), `bcryptjs` + `session.regenerate` và `public/vendor/` chạy offline. Bấm **`Quản lý (admin)`** rồi bấm **`Đăng nhập vào quầy lễ tân`**.
2. Trên `/dashboard.html`: Chỉ sơ đồ phòng 4 tầng (`Available`, `Occupied` hiện tên khách + nút **`Đơn / DV`**, **`Hóa đơn`**), bảng **`Khách đang lưu trú & Đơn sắp nhận`** (đúng ngày `09/12/2026`, dòng `HK2026-0039` hiện nhãn **`Nhận hôm nay`**), và biểu đồ **Doanh thu 6 tháng gần nhất**.
3. Bấm menu trái **`Phòng & Hạng phòng`** (`/rooms.html`): Chuyển giữa **`Sơ đồ tầng`** và **`Dạng bảng`**, bấm nút **`Quản lý Hạng phòng`** chỉ rõ `AreaSqm` (m²) và `BedSummary`.
4. Bấm menu trái **`Nhân viên & Tài khoản`** (`/users.html`): Chỉ nút **`Khóa`** (`IsActive = 0`). Bấm **`Đăng xuất`** ở góc dưới thanh menu trái, bấm **`Lễ tân (letan1)`** rồi **`Đăng nhập vào quầy lễ tân`** chứng minh nhóm menu **`Quản trị & Tài chính`** biến mất, biểu đồ doanh thu đổi sang **`Công suất & Buồng phòng cần xử lý`**, và API Admin chặn `403`. Xong bấm **`Đăng xuất`** và đăng nhập lại bằng **`Quản lý (admin)`** cho Đăng demo tiếp.

---

## 7. Bộ 10 câu hỏi vấn đáp tủ (Dạng BẢNG Song ngữ Anh - Việt)

| # | Câu hỏi (VI / EN) | Hiểu nhanh (1 câu tiếng Việt) | Trả lời tiếng Anh ngắn, dễ đọc |
| :--- | :--- | :--- | :--- |
| 1 | Vì sao `Rooms` không lưu thẳng giá và tên hạng phòng?<br>*Why separate `RoomTypes` from `Rooms`?* | Tách bảng để không lặp giá ở 20 phòng, sửa giá 1 chỗ là xong (đạt 3NF). | We separate RoomTypes to avoid repeating prices across 20 rooms and follow 3NF. |
| 2 | Vì sao trong `Q08` phải dùng `SUM(CASE WHEN ...)`?<br>*Why use `SUM(CASE WHEN ...)` in `Q08`?* | Nếu lọc `Available` ở `WHERE` sẽ mất phòng đang ở, làm sai tổng số phòng và giá tầng. | Filtering Available in WHERE drops occupied rooms and makes floor totals wrong. |
| 3 | Vì sao `Q03` đặt `b.Status <> N'Cancelled'` trong `ON`?<br>*Why put `b.Status <> N'Cancelled'` in `ON`?* | Đưa xuống `WHERE` sẽ biến thành `INNER JOIN` và làm mất 2 phòng `404`, `405` có 0 đơn. | Moving it to WHERE turns LEFT JOIN into INNER JOIN and hides rooms 404 and 405. |
| 4 | Vì sao `fn_CalculateNights` ép tối thiểu bằng `1`?<br>*Why enforce a minimum of 1 night?* | Khách ở trong ngày vẫn tính tối thiểu 1 đêm, tránh nhân tiền phòng với 0. | It enforces at least one night so same-day stays never multiply room rates by zero. |
| 5 | Admin khóa `IsActive = 0` thì nhân viên bị đá ra ngay không?<br>*Does deactivating a user revoke their active session?* | Có, `requireLogin` kiểm tra lại DB ở mọi request nên khóa xong là đá ra (`401`) ngay. | Yes. Every API request checks IsActive in SQL Server and logs locked users out with 401. |
| 6 | Chặn sửa sai phòng đang có khách thế nào?<br>*How do you protect occupied rooms from wrong edits?* | API kiểm tra phòng có đơn `CheckedIn` hay không, nếu sửa sai hoặc hạ chỗ sẽ chặn `409`. | Room APIs check active CheckedIn bookings and return 409 Conflict on invalid edits. |
| 7 | Hệ thống chống SQL Injection ra sao?<br>*How does the backend prevent SQL Injection?* | Giá trị nhập truyền qua `.input(...)`, còn cột sắp xếp `ORDER BY` chọn từ danh sách trắng. | We pass all inputs with .input() parameters and check ORDER BY columns against an allowlist. |
| 8 | Vì sao giữ nguyên 8 bảng mà không tách thêm bảng `Payments`?<br>*Why keep 8 tables instead of adding a `Payments` table?* | Khách sạn 20 phòng thu tiền 1 lần lúc Check-out nên lưu trên `Bookings` cho gọn. | Guests pay once at check-out, so storing payment on Bookings keeps our 8 tables simple. |
| 9 | **Hỏi chéo (Đăng/Tiến Anh):** Kiểm tra hộ chiếu và sức chứa thế nào?<br>*How do you validate passports and guest capacity?* | Hộ chiếu kiểm tra ký tự không dấu bằng `BIN2`; sức chứa chặn ở web, API và Trigger SQL. | Passports use BIN2 character checks, and capacity is checked on the UI, API, and SQL triggers. |
| 10 | **Hỏi chéo (Bách):** Vì sao doanh thu là `500.905.000` mà không bị nhân đôi?<br>*How does reporting avoid double-counting rooms and services?* | `vw_RevenueSummary` tách riêng 2 CTE tiền phòng và tiền dịch vụ, rồi bỏ 3 đơn hủy. | Two CTEs sum rooms and services separately, and we exclude the 3 cancelled bookings. |

**3 câu "chữa cháy" bằng tiếng Anh khi bị bí:**
- *Khi quên chi tiết phần bạn khác làm:* `"My teammate built that module. Let me show how it links to our Bookings table."`
- *Khi muốn mở code/SQL ra nhìn rồi mới trả lời:* `"May I open the SQL file on screen to show you line by line?"`
- *Khi nghe chưa rõ câu hỏi:* `"Sorry, could you repeat that? Are you asking about the SQL rule or the API check?"`
