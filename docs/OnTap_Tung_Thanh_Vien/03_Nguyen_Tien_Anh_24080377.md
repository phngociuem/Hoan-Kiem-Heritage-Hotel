# Tài liệu Ôn tập Bảo vệ: Nguyễn Tiến Anh (`24080377`)

Phạm vi chính: Phần 3 (Đặt phòng nhiều phòng/dịch vụ N-N, 4 Triggers Set-Based, Stored Procedure tính tiền, Tìm phòng trống, Check-in ngay, Check-out -> Cleaning).

---

## 1. Các file phụ trách
- **SQL**: `database/01_part3_bookings.sql`, `database/04_queries_tienanh.sql` (`Q01`, `Q06`, `Q07`).
- **Backend**: `src/routes/bookings.js`, `src/routes/search.js`.
- **Frontend**: `public/bookings.html`, `public/booking-form.html`.

---

## 2. Giải thích `database/01_part3_bookings.sql`

### Khởi tạo an toàn & 3 bảng giao dịch
- **`SET XACT_ABORT ON`**: Đảm bảo nếu có lỗi runtime bất kỳ trong giao dịch, toàn bộ transaction tự rollback sạch sẽ.
- **Guard `SET NOEXEC ON` (dòng 14-31)**: Nếu thiếu bảng của Phần 1/2 hoặc chưa đủ 25 khách / 18 dịch vụ, SQL Server bật `NOEXEC ON` để bỏ qua phần thực thi phía dưới (không chạy dở dang), đến cuối file mới `SET NOEXEC OFF`.
- **3 bảng giao dịch**:
  1. **`dbo.Bookings` (15 cột, Master)**:
     - Khóa ngoại `FK_Bookings_Customers`, `FK_Bookings_Users`.
     - Ràng buộc ngày: `CK_Bookings_Dates` (`CheckOutDate > CheckInDate`), `CK_Bookings_CheckOutTime` (`CheckedOutAt IS NULL OR CheckedInAt IS NULL OR CheckedOutAt >= CheckedInAt`).
     - Ràng buộc nghiệp vụ: `GuestCount` (`1..100`), `BookingSource` (`WalkIn`, `Phone`, `Website`, `OTA`), `Status` (`Confirmed`, `CheckedIn`, `CheckedOut`, `Cancelled`), `PaymentStatus` (`Unpaid`, `Paid`), `PaymentMethod` (`Cash`, `Transfer`, `Card`).
     - **`CK_Bookings_PaymentSync`**: `Unpaid` bắt buộc `PaymentMethod IS NULL`; `Paid` bắt buộc `PaymentMethod IS NOT NULL`.
  2. **`dbo.BookingRooms` (3 cột, Detail N-N)**: Khóa chính kép `(BookingID, RoomID)` để một phòng không bị gắn 2 lần trong cùng một đơn; lưu `PricePerNight` (đóng băng giá phòng lúc đặt).
  3. **`dbo.BookingServices` (6 cột, Detail N-N)**: Dùng khóa chính tự tăng `BookingServiceID` (thay vì khóa kép) vì khách có thể gọi cùng 1 dịch vụ nhiều lần tại các thời điểm `UsedAt` khác nhau; lưu `UnitPrice` lịch sử.
- **3 Index**: `IX_BookingRooms_RoomID`, `IX_BookingServices_BookingID`, `IX_Bookings_Dates` tăng tốc tra cứu phòng trống và cộng tiền chi tiết.

### Stored Procedure & 4 Triggers Set-Based
- **`dbo.sp_RecalculateBookingTotal(@BookingID)`**: Tính `TotalAmount = fn_CalculateNights * ISNULL(SUM(PricePerNight), 0) + ISNULL(SUM(Quantity * UnitPrice), 0)`. Luôn bọc `ISNULL(..., 0)` để đơn không có dịch vụ không bị `TotalAmount = NULL`.
- **4 Triggers viết theo tập hợp (dùng `inserted`/`deleted`, không viết `SELECT @Id = ...` đơn dòng)**:
  1. **`trg_BookingRooms_CheckOverlap` (`AFTER INSERT, UPDATE` trên `BookingRooms`)**:
     - Chặn trùng lịch với đơn `Confirmed`/`CheckedIn` khác theo công thức `newB.CheckInDate < otherB.CheckOutDate AND newB.CheckOutDate > otherB.CheckInDate`. Dùng `<` và `>` để cho phép khách mới nhận đúng ngày khách cũ trả (`CheckOut = CheckIn`).
     - Kiểm tra sức chứa theo tập đơn `TouchedBookings`: chặn nếu `b.GuestCount > ISNULL(SUM(rt.MaxGuests), 0)` và `ROLLBACK TRANSACTION`.
     - Chỉ gắn `INSERT, UPDATE` (không gắn `DELETE`) để luồng sửa đơn `PUT /api/bookings/:id` xóa phòng cũ trước rồi chèn phòng mới trong transaction mà không bị chặn giữa chừng.
  2. **`trg_BookingItems_UpdateTotal` (`AFTER INSERT, UPDATE, DELETE` trên `BookingRooms`)**: Gom `BookingID` từ `inserted UNION deleted` rồi `UPDATE` trực tiếp `Bookings.TotalAmount`.
  3. **`trg_BookingItems_UpdateTotal_Services` (`AFTER INSERT, UPDATE, DELETE` trên `BookingServices`)**: Tương tự Trigger 2 cho nhánh dịch vụ.
  4. **`trg_Bookings_UpdateDatesOrStatus` (`AFTER UPDATE` trên `Bookings`)**:
     - Chặn đệ quy ngay dòng đầu: `IF NOT (UPDATE(CheckInDate) OR UPDATE(CheckOutDate) OR UPDATE(Status) OR UPDATE(GuestCount)) RETURN;` để bỏ qua khi Trigger 2/3 chỉ cập nhật `TotalAmount`.
     - Nếu đổi ngày/trạng thái: kiểm tra lại trùng phòng; nếu đổi `GuestCount`/trạng thái: kiểm tra lại sức chứa; nếu đổi ngày: tính lại `TotalAmount`.

### Dữ liệu mẫu 40 đơn (`BEGIN TRANSACTION ... COMMIT`)
- Dùng biến bảng `@B` chứa 40 đơn rải đều 12 tháng năm 2026 (37 đơn hợp lệ gồm 32 `CheckedOut/Paid`, 2 `CheckedIn/Unpaid`, 3 `Confirmed/Unpaid`; cộng 3 đơn `Cancelled`), nối `ROW_NUMBER()` của `Customers` và `Users`, rồi nạp 59 `BookingRooms` và 66 `BookingServices`. Trigger tự tính `TotalAmount` cho toàn bộ 40 đơn.

---

## 3. Cách giải 3 câu truy vấn (`database/04_queries_tienanh.sql`)

| Câu | Kỹ thuật chính | Cách giải & Kết quả thực tế |
| :--- | :--- | :--- |
| **`Q01`** | `INNER JOIN` 6 bảng | Nối `Bookings -> Customers -> Users -> BookingRooms -> Rooms -> RoomTypes` để lấy tên khách, nhân viên lập đơn, số phòng, hạng phòng, giá phòng lịch sử và gọi `fn_CalculateNights`. Kết quả: 59 dòng phòng đặt. |
| **`Q06`** | Subquery `NOT EXISTS` | Lọc phòng không bảo trì (`r.Status <> N'Maintenance'`) và loại các phòng có mặt trong đơn `Confirmed`/`CheckedIn` trùng khoảng `[@From, @To)` theo `b.CheckInDate < @To AND b.CheckOutDate > @From`. Với `09/12` đến `11/12/2026`, ra 13 phòng trống. |
| **`Q07`** | Subquery lồng 2 tầng trong `HAVING` | Nhánh ngoài tính `SUM(b.TotalAmount)` theo từng khách (loại `Cancelled`). `HAVING` so sánh lớn hơn `SELECT AVG(t.CustomerTotal) FROM (SELECT SUM(b2.TotalAmount) ... GROUP BY b2.CustomerID) AS t`. Kết quả: 10 khách chi vượt mức trung bình. |

---

## 4. Backend, Transaction & Phân quyền (RBAC)

- **Tìm phòng trống (`src/routes/search.js` - `GET /api/rooms/available`)**: Dùng cùng logic `NOT EXISTS` như `Q06`, hỗ trợ `excludeBookingId` khi đang sửa đơn để không tự loại phòng của chính đơn đó.
- **Tra cứu đơn (`GET /api/bookings/search` trong `src/routes/bookings.js`)**:
  - Chống SQL Injection ở `ORDER BY` bằng danh sách trắng `ALLOWED_BOOKING_SORTS`.
  - Bắt lỗi `fromDate > toDate` trả `400` thay vì âm thầm trả bảng rỗng.
- **Tạo/Sửa đơn (`POST /api/bookings`, `PUT /api/bookings/:id`)**:
  - Bọc toàn bộ trong `withTransaction` (`sql.Transaction`). Chặn `400` nếu `roomIds` rỗng hoặc có phòng trùng trong cùng đơn, chặn nếu `guestCount > totalCapacity`.
  - Dùng `insertBookingRoomsBatch` chèn nhiều phòng trong 1 câu `INSERT` để Trigger sức chứa cộng đúng tổng `MaxGuests`.
  - Hỗ trợ `checkInNow: true` (`Lưu & Check-in ngay`): set `Status = 'CheckedIn'`, `CheckedInAt = SYSDATETIME()`, đổi các phòng trong đơn sang `Occupied`.
- **Check-out & Xóa đơn**:
  - `PATCH /api/bookings/:id/status`: Khi Check-out bắt buộc chọn `PaymentMethod` (`Cash`/`Transfer`/`Card`), set `PaymentStatus = 'Paid'`, `CheckedOutAt = SYSDATETIME()`, tự động chuyển phòng sang `Cleaning` (chỉ chuyển nếu phòng không còn đơn `CheckedIn` nào khác).
  - `DELETE /api/bookings/:id`: Hủy mềm (`Cancelled`) mở cho cả `Admin` và `Staff`; xóa vĩnh viễn (`?permanent=true` trên đơn đã hủy) chỉ dành cho `Admin` (`Staff` bị chặn `403`).

---

## 5. Kịch bản Demo (Phút 5:00 đến 7:30)
1. Từ `/rooms.html` hoặc `/dashboard.html`, bấm **+ Đặt phòng** trên 1 ô `Available` để mở `/booking-form.html?roomId=...`.
2. Trên form: dùng tìm nhanh khách (hoặc `+ Khách mới`), nhập `GuestCount` vượt tổng `MaxGuests` để thấy cảnh báo sức chứa 3 tầng, chọn `BookingSource`, thêm 1 dịch vụ và bấm **Lưu & Check-in ngay**.
3. Sang `/bookings.html`: bấm **Check-out** trên đơn `CheckedIn`, chọn `Transfer` -> quay lại `/rooms.html` cho thấy phòng đã tự chuyển sang `Cleaning`, bấm **Đã dọn xong** để trả về `Available`.

---

## 6. Kiến thức chéo của 3 thành viên còn lại (để trả lời khi bị hỏi chéo)
- **Minh (Phần 1)**: `Users`, `RoomTypes`, `Rooms` (20 phòng), `fn_CalculateNights`, `vw_RoomOverview`, `Q08` (4 tầng), `Q03` (20 phòng), `Q11` (`404`, `405`), RBAC `requireLogin`/`requireAdmin` (`401`/`403`).
- **Đăng (Phần 2)**: `Customers` (`IdType`, `Nationality`, `CK_Customers_IdentityFormat` dùng `COLLATE Latin1_General_BIN2`, `UQ_Customers_Email WHERE Email IS NOT NULL`), `Services`, `vw_CustomerServiceProfile` (2 subquery `ba` + `sa`), `Q02` (66 dòng), `Q10` (ID 23..25), `Q12` (ID 17..18).
- **Bách (Phần 4)**: `vw_RevenueSummary` (Dual CTE `RoomAgg` + `ServiceAgg`), `sp_GetRevenueReport`, doanh thu `500.905.000 VNĐ` (37 đơn hợp lệ, loại 3 đơn hủy `7.150.000 VNĐ`), xuất CSV BOM, VietQR, Backup/Restore qua `master` + `resetPool()`, `Q04` (11 khách), `Q05` (8 tháng), `Q09` (4 quý).

---

## 7. Câu hỏi vấn đáp thường gặp cho Tiến Anh
1. **Vì sao điều kiện giao ngày dùng `<` và `>` mà không dùng `<=` và `>=`?**
   Khách A trả phòng sáng ngày 10/12 và khách B nhận phòng chiều ngày 10/12 là hợp lệ (`CheckOut = CheckIn`), dùng `<=` sẽ chặn nhầm ngày liền kề.
2. **Vì sao `BookingRooms` dùng khóa chính kép `(BookingID, RoomID)` còn `BookingServices` dùng `BookingServiceID` tự tăng?**
   Một phòng chỉ xuất hiện tối đa 1 lần trong cùng đơn, còn một dịch vụ (ví dụ nước suối, ăn uống) có thể được khách gọi nhiều lần ở nhiều giờ `UsedAt` khác nhau trong cùng đơn.
3. **Vì sao `trg_BookingRooms_CheckOverlap` chỉ gắn `AFTER INSERT, UPDATE` mà không gắn `DELETE`?**
   Để API `PUT /api/bookings/:id` xóa phòng cũ rồi chèn phòng mới trong cùng transaction mà không bị Trigger sức chứa chặn giữa chừng lúc chưa chèn phòng mới.
4. **Khi chèn đơn 2 phòng với `GuestCount = 4` (mỗi phòng `MaxGuests = 2`) trực tiếp trên SSMS, cần lưu ý gì?**
   Phải chèn cả 2 phòng trong 1 câu `INSERT INTO dbo.BookingRooms VALUES (...), (...)` (giống `insertBookingRoomsBatch`); nếu chèn 2 câu riêng lẻ thì câu đầu chỉ có `MaxGuests = 2 < 4` nên bị Trigger rollback ngay.
5. **Làm sao `trg_Bookings_UpdateDatesOrStatus` không bị chạy vòng lặp vô hạn khi Trigger khác cập nhật `TotalAmount`?**
   Dòng đầu tiên của Trigger kiểm tra `IF NOT (UPDATE(CheckInDate) OR UPDATE(CheckOutDate) OR UPDATE(Status) OR UPDATE(GuestCount)) RETURN;`, nên khi chỉ sửa `TotalAmount` Trigger thoát ngay.
6. **Nếu đang tạo đơn có 2 phòng mà phòng thứ 2 bị trùng lịch thì điều gì xảy ra?**
   Trigger gọi `ROLLBACK TRANSACTION`, API bắt lỗi SQL `50000` trả HTTP `409 Conflict` và toàn bộ đơn `Bookings` + `BookingRooms` + `BookingServices` đều được hủy sạch, không để lại đơn rỗng.
