# Tài liệu Ôn tập Bảo vệ: Nguyễn Tiến Anh (`24080377`)

Vai trò: Thành viên Phần 3 (`01_part3_bookings.sql`, 4 Set-Based Triggers, `sp_RecalculateBookingTotal`, `/booking-form.html`, `/bookings.html`, `Q01`/`Q06`/`Q07`, và Slide chốt demo).

---

## 1. Nhớ nhanh 30 giây & Checklist 5 phút trước khi vào phòng

- **Con số vàng của đồ án:** `8 bảng chuẩn 3NF` · `59 cột` · `20 phòng` / `4 tầng` · `25 khách` · `18 dịch vụ` · **`40 đơn` (37 đơn hợp lệ = `500.905.000 VNĐ`, 3 đơn `Cancelled` = `7.150.000 VNĐ`; `59` dòng `BookingRooms` và `66` dòng `BookingServices`)** · `16/16` test PASS.
- **Công thức vàng chống trùng phòng:** `[A1, A2)` trùng với `[B1, B2)` khi `A1 < B2 AND A2 > B1`. Dùng `<` và `>` (không dùng `<=` / `>=`) để khách mới vẫn nhận phòng được buổi chiều ngày khách cũ vừa trả sáng đó (`CheckOut = CheckIn`).
- **Quy trình Check-in / Check-out:** Bấm `Lưu & Check-in ngay` ghi `CheckedInAt = SYSDATETIME()` và đổi phòng sang `Occupied`; bấm `Check-out` bắt buộc chọn `Cash`/`Transfer`/`Card`, ghi `CheckedOutAt` và chuyển phòng sang `Cleaning`.

**Checklist 5 phút trước giờ G:**
1. Phối hợp cả nhóm bật SQL Server, chạy `reset-db.bat` và xác nhận `npm.cmd test` đạt `16/16` PASS.
2. Mở sẵn Chrome tại `http://localhost:3000` (đã login `admin`) và `docs/g2_slide.pdf` toàn màn hình.
3. Chú ý lúc Đăng demo xong tại `/customers.html`, Tiến Anh nhận máy chuyển sang `/rooms.html` bấm `+ Đặt phòng`.

---

## 2. Nội dung thuyết trình Slide của bạn (Dạng BẢNG Song ngữ Anh - Việt)

Bạn phụ trách **3 slide: Slide 7, Slide 11 và Slide 14**.

| Slide | Tiếng Anh (Đọc to) | Nghĩa tiếng Việt | Chỉ tay & Chuyển mic (EN) |
| :--- | :--- | :--- | :--- |
| **Slide 7**<br>*(6. Master-Detail Bookings & 4 Triggers)*<br>**Nói sau Slide 6 của Đăng** | For Part 3, I built Master-Detail bookings across Bookings, BookingRooms, and BookingServices. Every booking runs inside an atomic sql.Transaction so any error rolls back cleanly. Four set-based triggers block overlapping dates using A1 < B2 AND A2 > B1, enforce guest capacity against total MaxGuests, and update TotalAmount. Queries Q01, Q06, and Q07 join 6 tables, find available rooms, and rank high-spending guests. | Ở Phần 3, em làm quy trình đặt phòng nhiều phòng và nhiều dịch vụ trên `Bookings`, `BookingRooms` và `BookingServices`. Mọi thao tác đều bọc trong `sql.Transaction` để nếu lỗi thì hủy sạch. Bốn Trigger xử lý theo tập dòng giúp chặn trùng lịch (`A1 < B2 AND A2 > B1`), chặn vượt sức chứa theo tổng `MaxGuests` và tự cộng lại `TotalAmount`. Ba câu Q01, Q06, Q07 ghép 6 bảng, tìm phòng trống và lọc khách chi tiêu cao. | Chỉ form đặt phòng bên trái (`Lưu & Check-in ngay`) và bảng đơn bên phải (`Check-out`).<br>**Chuyển:** *"Next, Bach will show Part 4 revenue reports and backup on Slide 8."* |
| **Slide 11**<br>*(10. A4 VietQR Invoice & 5-Step Live Demo)*<br>**Nói sau Slide 10 của Đăng** | Our printable A4 invoice automatically renders a dynamic VietQR code for unpaid bookings like HK2026-0040, and switches to a Paid confirmation badge after check-out. On the right is our 5-step live demo plan covering login, customer filtering, Walk-in check-in, check-out with cleaning reset, and business analytics. | Hóa đơn A4 tự sinh mã VietQR động kèm số tiền đúng cho đơn chưa thanh toán như `HK2026-0040`, và chuyển sang nhãn `Đã thanh toán` sau khi check-out. Bên phải là lộ trình demo trực tiếp 5 bước gồm đăng nhập, lọc khách, nhận phòng Walk-in, trả phòng kèm dọn buồng và xem báo cáo kèm sao lưu. | Chỉ ảnh hóa đơn VietQR bên trái (`19.800.000đ`) và 5 bước đánh số bên phải.<br>**Chuyển:** *"Next, Bach will show our automated test suite results on Slide 12."* |
| **Slide 14**<br>*(Thank You & Ready for Live Demo)*<br>**Nói sau Slide 13 của Đăng (kết Slide)** | To summarize, our system highlights three engineering strengths: set-based booking triggers with batch room inserts, Dual CTE revenue views preventing row inflation, and role-based security with safe database restore. Thank you very much for listening. Now we switch to Google Chrome, and Minh will begin Step 1 of our live demo. | Tóm tắt lại, hệ thống có 3 điểm kỹ thuật chính: Trigger theo tập dòng kết hợp chèn nhiều phòng theo lô, View Dual CTE tránh cộng trùng doanh thu, và phân quyền RBAC cùng khôi phục CSDL an toàn. Em cảm ơn quý thầy cô đã lắng nghe. Bây giờ nhóm xin chuyển sang Chrome để Minh bắt đầu Bước 1 phần demo trực tiếp. | Trỏ 3 thẻ dưới (`Set-Based Triggers`, `Dual CTE Revenue`, `RBAC, BIN2 & Backup`).<br>**Chuyển:** Nói thẳng câu kết mời Minh mở Chrome bắt đầu Demo! |

---

## 3. Nền tảng vỡ lòng cho người mới tinh (Ai cũng phải thuộc)

### 6 quy tắc nhập môn nhớ trong 1 câu
1. **Chuẩn 3NF là gì:** Mỗi bảng chỉ lưu thông tin của riêng bảng đó; không lưu cột lặp lại và không lưu cột phụ thuộc bắc cầu.
2. **Quan hệ `1-N` vs `N-N`:** `1-N` nối bằng 1 khóa ngoại (`Users -> Bookings`); `N-N` tách qua bảng trung gian (`BookingRooms`, `BookingServices`).
3. **`View` vs `Stored Procedure` vs `Trigger`:** `View` là bảng ảo để đọc; `Stored Procedure` (`sp_RecalculateBookingTotal`) gọi khi cần tính lại tiền; `Trigger` tự động canh gác mỗi khi bảng bị `INSERT` hay `UPDATE`.
4. **Chống SQL Injection ở Backend:** Giá trị nhập trong `bookings.js` đều truyền qua `.input(...)`; cột `ORDER BY` chọn từ danh sách trắng `ALLOWED_BOOKING_SORTS`.
5. **Thứ tự chạy 4 file SQL (`1 -> 2 -> 3 -> 4`):** Phần 3 (`01_part3_bookings.sql`) nối khóa ngoại sang Phần 1 và Phần 2 nên phải chạy thứ 3; đầu file có khóa `SET NOEXEC ON/OFF` kiểm tra đủ bảng/dữ liệu mẫu trước khi chạy.
6. **Vì sao giữ 8 bảng mà không tách thêm `Payments` / `HousekeepingLogs`:** Ở quy mô 20 phòng thanh toán 1 lần lúc Check-out, gắn `PaymentMethod`, `CheckedInAt`, `CheckedOutAt` ngay lên `Bookings` giúp truy vấn gọn hơn; mở rộng đặt cọc nhiều đợt sau này mới tách `Payments`.

### Từ điển 12 từ tiếng Anh hay gặp khi bảo vệ

| Thuật ngữ | Nghĩa dễ hiểu | Thuật ngữ | Nghĩa dễ hiểu |
| :--- | :--- | :--- | :--- |
| **Primary Key (PK)** | Mã duy nhất phân biệt từng dòng | **Rollback** | Hủy toàn bộ thay đổi dở dang khi gặp lỗi |
| **Foreign Key (FK)** | Dây móc nối sang PK của bảng khác | **Set-Based Trigger** | Trigger xử lý cả bảng `inserted`/`deleted` cùng lúc |
| **Normalization (3NF)** | Tách bảng bỏ trùng lặp và phụ thuộc bắc cầu | **Stored Procedure** | Hàm SQL lưu sẵn, gọi chạy bằng `EXEC` |
| **Junction Table** | Bảng trung gian nối nhiều-nhiều (`BookingRooms`) | **View** | Bảng ảo ghép sẵn để đọc cho gọn |
| **Snapshot Price** | Chốt cứng giá lịch sử tại lúc giao dịch | **Nested Subquery** | Câu `SELECT` lồng bên trong câu `SELECT` khác |
| **Transaction** | Bọc nhiều lệnh thành 1 khối an toàn (`BEGIN TRAN`) | **Same-Day Turnover** | Khách cũ trả phòng sáng, khách mới vào buổi chiều |

---

## 4. Kiến thức chuyên sâu Phần 3 của Tiến Anh

- **3 bảng giao dịch (`01_part3_bookings.sql`):**
  - `Bookings` (Master, 15 cột): Có `CK_Bookings_Dates` (`CheckOutDate > CheckInDate`), `CK_Bookings_CheckOutTime` (`CheckedOutAt >= CheckedInAt`), và **`CK_Bookings_PaymentSync`** (`Unpaid` bắt buộc `PaymentMethod IS NULL`, `Paid` bắt buộc `PaymentMethod IS NOT NULL`).
  - `BookingRooms` (Detail N-N, 3 cột): Khóa chính kép `(BookingID, RoomID)` để 1 phòng không gán trùng 2 lần trong cùng đơn; giữ `PricePerNight` chốt tại thời điểm đặt.
  - `BookingServices` (Detail N-N, 6 cột): Dùng khóa tự tăng `BookingServiceID` (không dùng khóa kép) vì khách có thể gọi cùng 1 dịch vụ nhiều lần tại các giờ `UsedAt` khác nhau; giữ `UnitPrice` lịch sử.
- **4 Trigger Set-Based & Thủ tục `sp_RecalculateBookingTotal`:**
  1. `trg_BookingRooms_CheckOverlap` (`AFTER INSERT, UPDATE`): Chặn trùng ngày `A1 < B2 AND A2 > B1` với đơn `Confirmed`/`CheckedIn`, và chặn nếu `b.GuestCount > SUM(rt.MaxGuests)`. Không gắn `DELETE` để `PUT /api/bookings/:id` xóa phòng cũ trước rồi chèn lô mới mà không bị vướng giữa chừng.
  2. `trg_BookingItems_UpdateTotal` & 3. `trg_BookingItems_UpdateTotal_Services`: Gom `BookingID` từ `inserted UNION deleted` rồi `UPDATE` thẳng `TotalAmount` bằng `fn_CalculateNights`.
  4. `trg_Bookings_UpdateDatesOrStatus` (`AFTER UPDATE` trên `Bookings`): Dòng đầu viết `IF NOT (UPDATE(CheckInDate) OR UPDATE(CheckOutDate) OR UPDATE(Status) OR UPDATE(GuestCount)) RETURN;` để thoát ngay khi chỉ có `TotalAmount` đổi (chống lặp vô hạn).

---

## 5. Làm chủ 12 câu truy vấn SQL (`Q01`-`Q12`)

### 5.1 Bảng tra nhanh 12 câu Q theo 5 kỹ thuật barem (4 thành viên dùng chung)

| Câu | Người làm | Kỹ thuật chính theo barem | Tóm tắt mục đích | Kết quả mẫu |
| :--- | :--- | :--- | :--- | :--- |
| **`Q01`** | **Tiến Anh** | **JOIN >= 3 bảng** (6 bảng) | Chi tiết đơn + khách + nhân viên + phòng + hạng phòng + số đêm | 59 dòng phòng đặt |
| **`Q02`** | Đăng | **JOIN >= 3 bảng** (4 bảng) | Lịch sử dùng dịch vụ + giá lịch sử `bs.UnitPrice` | 66 lượt dịch vụ |
| **`Q03`** | Minh | **JOIN >= 3 bảng** + Lọc trong `ON` | Đếm số đơn hợp lệ theo từng phòng (hiện cả phòng 0 đơn) | 20 phòng (P.403: 7 đơn) |
| **`Q04`** | Bách | **GROUP BY + HAVING** | Khách thân thiết có `>= 2` đơn và tổng chi `>= 5.000.000` | 11 khách VIP |
| **`Q05`** | Bách | **GROUP BY + HAVING** (trên View) | Các tháng trong năm 2026 có doanh thu `> 20.000.000` | 8 tháng (Tháng 11 đỉnh) |
| **`Q06`** | **Tiến Anh** | **Subquery** (`NOT EXISTS`) | Tìm phòng trống trong khoảng ngày `09/12 - 11/12/2026` | 13 phòng trống |
| **`Q07`** | **Tiến Anh** | **Subquery** (lồng 2 tầng `HAVING`) | Khách có tổng chi vượt mức chi tiêu trung bình 1 khách | 10 khách hàng |
| **`Q08`** | Minh | **SUM, COUNT, AVG, MAX, MIN** | Thống kê tổng phòng, phòng sẵn sàng và giá theo 4 tầng | 4 tầng, 20 phòng, 14 trống |
| **`Q09`** | Bách | **SUM, COUNT, AVG** (theo Quý) | Tổng hợp doanh thu 4 quý năm 2026 | 37 đơn / `500.905.000 VNĐ` |
| **`Q10`** | Đăng | **LEFT JOIN chưa hoạt động** | Khách hàng chưa có đơn hợp lệ (lọc `Cancelled` trong `ON`) | 3 khách (ID `23, 24, 25`) |
| **`Q11`** | Minh | **LEFT JOIN chưa hoạt động** | Phòng chưa từng có đơn đặt hợp lệ | 2 phòng (`404`, `405`) |
| **`Q12`** | Đăng | **LEFT JOIN chưa hoạt động** | Dịch vụ trong danh mục chưa từng được sử dụng | 2 dịch vụ (ID `17`, `18`) |

### 5.2 Giải chi tiết 3 câu SQL của Tiến Anh (`database/04_queries_tienanh.sql`)

- **`Q01` - JOIN 6 bảng xem chi tiết đơn đặt phòng:**
  ```sql
  SELECT b.BookingCode, c.FullName, u.FullName AS CreatedByName, r.RoomNumber,
         rt.TypeName, dbo.fn_CalculateNights(b.CheckInDate, b.CheckOutDate) AS Nights, br.PricePerNight
  FROM dbo.Bookings b
  INNER JOIN dbo.Customers c ON b.CustomerID = c.CustomerID
  INNER JOIN dbo.Users u ON b.CreatedByUserID = u.UserID
  INNER JOIN dbo.BookingRooms br ON b.BookingID = br.BookingID
  INNER JOIN dbo.Rooms r ON br.RoomID = r.RoomID
  INNER JOIN dbo.RoomTypes rt ON r.RoomTypeID = rt.RoomTypeID;
  ```
  - **Hiểu dễ:** Đi từ `Bookings` nối sang `Customers` (tên khách), `Users` (nhân viên lập đơn), `BookingRooms` (phòng nào và giá chốt bao nhiêu), `Rooms` (số phòng) và `RoomTypes` (hạng phòng).
  - **Câu bẫy hay hỏi:** *Vì sao hiển thị `br.PricePerNight` chứ không lấy `rt.BasePrice`?* -> `br.PricePerNight` là giá lịch sử chốt lúc khách đặt; sửa giá niêm yết ở `RoomTypes` không làm thay đổi giá các đơn đã lập.

- **`Q06` - Subquery `NOT EXISTS` tìm phòng trống (`09/12 - 11/12/2026`):**
  ```sql
  SELECT r.RoomNumber, r.Floor, rt.TypeName, rt.BasePrice, rt.MaxGuests
  FROM dbo.Rooms r INNER JOIN dbo.RoomTypes rt ON r.RoomTypeID = rt.RoomTypeID
  WHERE r.Status <> N'Maintenance'
    AND (@RoomTypeID IS NULL OR r.RoomTypeID = @RoomTypeID)
    AND NOT EXISTS (
        SELECT 1 FROM dbo.BookingRooms br INNER JOIN dbo.Bookings b ON br.BookingID = b.BookingID
        WHERE br.RoomID = r.RoomID AND b.Status IN (N'Confirmed', N'CheckedIn')
          AND b.CheckInDate < @To AND b.CheckOutDate > @From
    );
  ```
  - **Hiểu dễ:** Lấy mọi phòng không bảo trì, rồi loại các phòng đang nằm trong đơn `Confirmed` hoặc `CheckedIn` có ngày giao với `[@From, @To)`. Biến `@RoomTypeID IS NULL` cho phép bỏ lọc hạng phòng khi cần xem tất cả.
  - **Câu bẫy hay hỏi:** *Vì sao dùng `NOT EXISTS` thay cho `NOT IN`?* -> Nếu tập con trong `NOT IN` có dù chỉ một giá trị `NULL`, toàn bộ `NOT IN` sẽ không trả về dòng nào; `NOT EXISTS` an toàn tuyệt đối với `NULL` và chạy nhanh hơn nhờ dừng sớm.

- **`Q07` - Subquery lồng 2 tầng trong `HAVING`:**
  ```sql
  SELECT c.CustomerID, c.FullName, COUNT(b.BookingID) AS BookingCount, SUM(b.TotalAmount) AS TotalSpent
  FROM dbo.Customers c INNER JOIN dbo.Bookings b ON c.CustomerID = b.CustomerID
  WHERE b.Status <> N'Cancelled'
  GROUP BY c.CustomerID, c.FullName, c.Phone
  HAVING SUM(b.TotalAmount) > (
      SELECT AVG(t.CustomerTotal) FROM (
          SELECT SUM(b2.TotalAmount) AS CustomerTotal FROM dbo.Bookings b2
          WHERE b2.Status <> N'Cancelled' GROUP BY b2.CustomerID
      ) AS t
  );
  ```
  - **Hiểu dễ:** Lớp trong cùng (`t`) cộng tổng tiền từng khách để ra danh sách chi tiêu; lớp giữa tính trung bình `AVG(t.CustomerTotal)`; lớp ngoài chỉ giữ 10 khách có `SUM` lớn hơn mức trung bình đó.
  - **Câu bẫy hay hỏi:** *Vì sao phải lồng 2 tầng `SELECT` trong `HAVING` mà không viết thẳng `AVG(SUM(b2.TotalAmount))`?* -> SQL Server cấm lồng trực tiếp hai hàm tổng hợp (`AVG(SUM(...))` báo lỗi cú pháp ngay), bắt buộc phải qua bảng con `t`.

---

## 6. Kịch bản Demo trực tiếp (Phút 7:00 - 8:30, đồng bộ kịch bản nhóm)

1. Từ `/rooms.html` (hoặc `/dashboard.html`), bấm **+ Đặt phòng** ngay trên một ô phòng `Available` để sang `/booking-form.html?roomId=...`.
2. Trên `/booking-form.html`: Chỉ ô tìm nhanh hoặc nút **+ Thêm khách mới** tại chỗ; thử nhập `GuestCount` vượt `MaxGuests` để hiện cảnh báo 3 tầng; chọn `BookingSource` (`WalkIn`), thêm 1 dịch vụ và bấm **Lưu & Check-in ngay** (giải thích `sql.Transaction`, `CheckedInAt`, `Occupied`, Trigger cộng tiền).
3. Sang `/bookings.html`: Bấm **Check-out** trên đơn vừa nhận, chọn phương thức `Transfer`, rồi quay lại `/rooms.html` cho thấy phòng đã sang màu `Cleaning`, bấm **Đã dọn xong** trả về `Available`. *(Xong chuyển mic sang Bách mở `/reports.html`).*

---

## 7. Bộ 10 câu hỏi vấn đáp tủ (Dạng BẢNG Song ngữ Anh - Việt)

| # | Câu hỏi (VI / EN) | Hiểu nhanh (Tiếng Việt) | Trả lời ngắn bằng tiếng Anh (Đọc thẳng) |
| :--- | :--- | :--- | :--- |
| 1 | Vì sao trùng lịch dùng `<` và `>` thay vì `<=` và `>=`?<br>*Why check overlap with `<` and `>` instead of `<=` and `>=`?* | Để khách mới nhận phòng buổi chiều đúng ngày khách cũ trả sáng đó. | Strict `<` and `>` allow same-day turnover, where one guest checks out in the morning and another checks in that afternoon. |
| 2 | Vì sao `BookingRooms` PK kép còn `BookingServices` PK tự tăng?<br>*Why composite PK for `BookingRooms` vs `IDENTITY` for `BookingServices`?* | Một phòng chỉ gắn 1 lần, còn một dịch vụ khách có thể gọi nhiều lần theo giờ. | Each room joins a booking once, while a guest can order the same service multiple times at different `UsedAt` timestamps. |
| 3 | Vì sao `trg_BookingRooms_CheckOverlap` không gắn `DELETE`?<br>*Why omit `DELETE` from `trg_BookingRooms_CheckOverlap`?* | Để API `PUT /api/bookings/:id` xóa phòng cũ trước rồi chèn mới mà không bị chặn giữa chừng. | `PUT /api/bookings/:id` deletes old rooms before batch-inserting new ones; omitting `DELETE` avoids false capacity rollbacks mid-update. |
| 4 | Vì sao `Q07` phải viết subquery lồng 2 tầng?<br>*Why does `Q07` nest two `SELECT` layers inside `HAVING`?* | Vì SQL Server không cho phép viết gộp `AVG(SUM(...))`. | SQL Server forbids nesting aggregate functions like `AVG(SUM(...))`, so the inner query sums per customer first before computing `AVG`. |
| 5 | Làm sao `trg_Bookings_UpdateDatesOrStatus` không chạy lặp vô hạn?<br>*How does the update trigger prevent infinite recursion?* | Dòng đầu kiểm tra `IF NOT UPDATE(...) RETURN`, bỏ qua khi chỉ đổi `TotalAmount`. | Its first line runs `IF NOT (UPDATE(CheckInDate) OR UPDATE(CheckOutDate) OR UPDATE(Status) OR UPDATE(GuestCount)) RETURN;`, skipping `TotalAmount` writes. |
| 6 | Nếu đơn nhiều phòng bị trùng ở phòng thứ 2 thì phòng 1 có bị lưu nhầm không?<br>*If room 2 conflicts in a multi-room booking, is room 1 left behind?* | Không, `sql.Transaction` + `ROLLBACK` của Trigger hủy sạch và trả `409 Conflict`. | No. The trigger rolls back the entire `sql.Transaction` cleanly, returning HTTP `409 Conflict` with zero partial records left behind. |
| 7 | Hệ thống chống SQL Injection thế nào?<br>*How does the backend prevent SQL Injection?* | Tham số qua `.input()` và `ORDER BY` chọn từ `ALLOWED_BOOKING_SORTS`. | All filter inputs bind safely via `mssql` `.input()`, while dynamic `ORDER BY` clauses pick constants from allowlists like `ALLOWED_BOOKING_SORTS`. |
| 8 | Vì sao giữ nguyên 8 bảng mà không tách thêm bảng `Payments`?<br>*Why keep 8 tables instead of adding a `Payments` table?* | Quy mô 20 phòng thanh toán 1 lần khi Check-out nên lưu trên `Bookings` cho gọn. | Single-payment check-out fits directly on `Bookings` without extra joins; `Payments` is scoped as a future extension for partial deposits. |
| 9 | **Hỏi chéo (Minh/Đăng):** Làm sao chặn hộ chiếu sai và khóa tài khoản nhân viên đang dùng?<br>*How do you validate passports and lock active staff accounts?* | Hộ chiếu check `COLLATE Latin1_General_BIN2`, khóa tài khoản dùng `requireLogin` check lại `IsActive`. | Passports are verified using `Latin1_General_BIN2`, and `requireLogin` queries `IsActive` on every API call to revoke disabled users at once. |
| 10 | **Hỏi chéo (Bách):** Vì sao báo cáo dùng 2 CTE và làm sao khôi phục `.bak`?<br>*Why use dual CTEs for revenue and how does DB restore work?* | Tách `RoomAgg` + `ServiceAgg` chống nhân dòng; restore kết nối `master` + `SINGLE_USER` + `resetPool()`. | Dual CTEs split rooms and services to avoid `M x N` inflation, while restore uses `master`, `SINGLE_USER`, and `resetPool()` to refresh Node.js sockets. |

**3 câu "chữa cháy" bằng tiếng Anh khi bị bí:**
- *Khi quên chi tiết của bạn khác:* `"That constraint is handled in my teammate's module; on the booking side we rely on it inside our transaction."`
- *Khi muốn nhìn lại file SQL:* `"May I open `01_part3_bookings.sql` or `04_queries_tienanh.sql` to verify the exact lines?"`
- *Khi nghe chưa rõ:* `"Sorry, could you please repeat the question? Did you ask about the trigger or query Q06?"`
