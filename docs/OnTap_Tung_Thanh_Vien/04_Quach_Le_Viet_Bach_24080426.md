# Tài liệu Ôn tập Bảo vệ: Quách Lê Việt Bách (`24080426`)

Phạm vi chính: Phần 4 (Sơ đồ ERD 8 bảng, Views và Stored Procedure báo cáo doanh thu, biểu đồ Chart.js, xuất CSV UTF-8 BOM, Hóa đơn A4 VietQR, Sao lưu & Khôi phục `.bak`).

---

## 1. Các file phụ trách
- **SQL & ERD**: `docs/ERD.png`, `database/02_views_reports.sql` (`vw_BookingInvoiceDetail`, `vw_RevenueSummary`, `sp_GetRevenueReport`), `database/04_queries_bach.sql` (`Q04`, `Q05`, `Q09`).
- **Backend**: `src/routes/reports.js` (trừ `/api/reports/insights`), `src/routes/backup.js`.
- **Frontend**: `public/reports.html`, `public/invoice.html`, `public/backup.html`.

---

## 2. Giải thích `database/02_views_reports.sql`

### 1) `dbo.vw_BookingInvoiceDetail`
- Ghép `Bookings`, `Customers`, `Users` bằng `INNER JOIN`, liệt kê tường minh 25 cột (không dùng `SELECT *` để không lộ `PasswordHash`).
- Cung cấp đủ dữ liệu cho trang in hóa đơn `/invoice.html`: số đêm (`fn_CalculateNights`), `IdType`, `IdentityNumber`, `Nationality`, `GuestCount`, `BookingSource`, `PaymentMethod`, `CheckedInAt`, `CheckedOutAt`.

### 2) `dbo.vw_RevenueSummary` (Dual CTE chống nhân bản ghi)
- **Bẫy Fan-Out (nhân dòng)**: Nếu nối thẳng `Bookings` với `BookingRooms` (2 phòng) và `BookingServices` (3 dịch vụ), một đơn sẽ nở thành `2 × 3 = 6` dòng; khi `SUM(TotalAmount)` sẽ bị nhân sai lên 6 lần.
- **Giải pháp 2 CTE độc lập**:
  - `RoomAgg`: Gom `BookingRooms` theo `BookingID` (`RoomCount`, `NightlyRoomSum`).
  - `ServiceAgg`: Gom `BookingServices` theo `BookingID` (`ServiceItemCount`, `ServiceQuantitySum`, `ServiceRevenue`).
  - `LEFT JOIN` cả `RoomAgg` và `ServiceAgg` vào `Bookings` theo `BookingID`, lọc `WHERE b.Status <> N'Cancelled'`.
- **Số liệu kiểm chứng**: 37 đơn hợp lệ đạt `500.905.000 VNĐ` (tiền phòng `418.050.000 VNĐ` chiếm `83,5%` + dịch vụ `82.855.000 VNĐ` chiếm `16,5%`). 3 đơn `Cancelled` (`7.150.000 VNĐ`) bị loại.

### 3) `dbo.sp_GetRevenueReport(@FromDate, @ToDate, @PeriodType, @RoomTypeID)`
- Chuẩn hóa `@PeriodType` (`LOWER(LTRIM(RTRIM(...)))`), chỉ nhận `'day'`, `'month'`, `'quarter'`, `'year'`; sai thì `RAISERROR` mức 16 và `RETURN`.
- Đọc từ `dbo.vw_RevenueSummary`, lọc `@FromDate`/`@ToDate` theo `CheckInDate`.
- Khi lọc theo `@RoomTypeID`: Dùng `EXISTS (SELECT 1 FROM dbo.BookingRooms br INNER JOIN dbo.Rooms r ... WHERE br.BookingID = v.BookingID AND r.RoomTypeID = @RoomTypeID)` để không làm nhân dòng kết quả.
- Tạo 2 cột kỳ: `PeriodKey` (dạng `2026-11`, `2026-Q4`) để `ORDER BY PeriodKey ASC` đúng thứ tự thời gian, và `PeriodLabel` (dạng `Tháng 11/2026`, `Quý 4/2026`) để hiển thị lên bảng và biểu đồ.

---

## 3. Cách giải 3 câu truy vấn (`database/04_queries_bach.sql`)

| Câu | Kỹ thuật chính | Cách giải & Kết quả thực tế |
| :--- | :--- | :--- |
| **`Q04`** | `INNER JOIN` + `GROUP BY` + `HAVING` | Nối `Customers` với `Bookings`, lọc `WHERE b.Status <> N'Cancelled'`, `GROUP BY` theo khách, lọc `HAVING COUNT(b.BookingID) >= 2 AND SUM(b.TotalAmount) >= 5000000`. Sắp xếp `TotalSpending DESC, BookingCount DESC, c.CustomerID ASC`. Kết quả: 11 khách thân thiết (Phạm Thị Hương Giang dẫn đầu `65.000.000 VNĐ`). |
| **`Q05`** | `GROUP BY` + `HAVING` trên View | Đọc `dbo.vw_RevenueSummary`, gom theo tháng (`YEAR`, `MONTH`, `CONVERT(VARCHAR(7), v.CheckInDate, 23)`), lọc `HAVING SUM(v.TotalAmount) > 20000000`. Kết quả: 8 tháng vượt 20 triệu (cao nhất Tháng 11/2026 đạt `95.250.000 VNĐ`). |
| **`Q09`** | `SUM`, `COUNT`, `AVG` theo Quý | Đọc `dbo.vw_RevenueSummary`, dùng `DATEPART(QUARTER, v.CheckInDate)` gom thành 4 quý năm 2026. Tổng 4 quý: 37 đơn, `500.905.000 VNĐ` (Quý IV cao nhất `212.910.000 VNĐ` / 12 đơn). |

---

## 4. Backend, Hóa đơn VietQR, CSV & Backup/Restore (RBAC)

- **Báo cáo & Xuất CSV (`src/routes/reports.js`)**:
  - `GET /api/reports/revenue`, `/top`, `/insights`, `/export/csv`: Đều gắn `requireLogin, requireAdmin` (`Staff` bị chặn `403`). Chặn `fromDate > toDate` trả `400`.
  - Xuất CSV thêm **UTF-8 BOM (`\uFEFF`)** đầu file để Excel trên Windows mở đúng tiếng Việt có dấu, và dùng `escapeCsvCell` chống lỗi công thức Excel (`=`, `+`, `-`, `@`).
  - `GET /api/reports/invoice/:id`: Cho phép cả `Admin` và `Staff` xem để in hóa đơn cho khách tại quầy.
- **Hóa đơn A4 (`/invoice.html`)**: Đơn `Unpaid` (như `HK2026-0040`, `19.800.000 VNĐ`) tự sinh mã VietQR động kèm số tiền và mã đơn; đơn đã `Paid` ẩn khung QR thừa và hiển thị nhãn **Đã thanh toán** kèm `PaymentMethod` và `CheckedOutAt`.
- **Sao lưu & Khôi phục (`src/routes/backup.js`)**:
  - Cả 3 API (`/create`, `/list`, `/restore`) chỉ dành cho `Admin` (`Staff` nhận `403`).
  - Chặn Path Traversal: Tên file phải khớp `^[a-zA-Z0-9_-]+\.bak$`, gửi `../evil.bak` trả ngay `400`.
  - **Quy trình Restore**: Mở pool riêng tới `master`, chạy `ALTER DATABASE ... SET SINGLE_USER WITH ROLLBACK IMMEDIATE` -> `RESTORE DATABASE ... WITH REPLACE` -> `SET MULTI_USER` (đặt trong `try/finally` để không bị kẹt ở `SINGLE_USER`), sau đó gọi `await resetPool()` trong `src/config/db.js` để làm mới connection pool cho Express.

---

## 5. Kịch bản Demo (Phút 7:30 đến 10:00)
1. Mở `/reports.html`: Chọn khoảng ngày / nhóm theo tháng xem biểu đồ Chart.js (trục Y bắt đầu từ `0`), bảng Top hạng phòng & khách hàng, mở Tab 3 Insights rồi bấm **Xuất CSV**.
2. Mở `/invoice.html`: Mở trước 1 đơn `Unpaid` (`HK2026-0040`) để thấy mã VietQR động, sau đó mở 1 đơn `Paid` (`HK2026-0035`) để thấy nhãn xác nhận đã thanh toán và bấm **In / Lưu PDF**.
3. Mở `/backup.html`: Tạo 1 bản `.bak`, giải thích cơ chế `master` + `SINGLE_USER` + `resetPool()`; cuối cùng chạy `npm.cmd test` cho thấy 16/16 nhóm đều đạt.

---

## 6. Kiến thức chéo của 3 thành viên còn lại (để trả lời khi bị hỏi chéo)
- **Minh (Phần 1)**: `Users`, `RoomTypes`, `Rooms` (20 phòng), `fn_CalculateNights`, `vw_RoomOverview`, `Q08` (4 tầng), `Q03` (20 phòng), `Q11` (`404`, `405`), RBAC `requireLogin`/`requireAdmin` (`401`/`403`).
- **Đăng (Phần 2)**: `Customers` (`IdType`, `Nationality`, `CK_Customers_IdentityFormat` dùng `Latin1_General_BIN2`, `UQ_Customers_Email WHERE Email IS NOT NULL`), `Services`, `vw_CustomerServiceProfile` (2 subquery `ba` + `sa`), `Q02` (66 dòng), `Q10` (ID 23..25), `Q12` (ID 17..18).
- **Tiến Anh (Phần 3)**: `Bookings`, `BookingRooms`, `BookingServices`, `sp_RecalculateBookingTotal`, 4 Triggers set-based chống trùng lịch `A1 < B2 AND A2 > B1` và chặn quá sức chứa, `Q01` (59 dòng), `Q06` (13 phòng trống), `Q07` (10 khách chi vượt TB).

---

## 7. Câu hỏi vấn đáp thường gặp cho Bách
1. **Vì sao `vw_RevenueSummary` phải tách 2 CTE `RoomAgg` và `ServiceAgg`?**
   Nếu `JOIN` trực tiếp `Bookings` với cả `BookingRooms` và `BookingServices`, số dòng bị nhân theo tích Descartes `M × N`, làm `SUM(TotalAmount)` tăng sai nhiều lần.
2. **Vì sao tổng `TotalAmount` 40 đơn trong bảng `Bookings` là `508.055.000 VNĐ`, còn báo cáo chỉ là `500.905.000 VNĐ`?**
   Báo cáo loại 3 đơn `Cancelled` (tổng `7.150.000 VNĐ`) để không tính đơn hủy vào doanh thu.
3. **Khi lọc `@RoomTypeID` trong `sp_GetRevenueReport`, đơn đặt 2 phòng khác hạng tính thế nào?**
   `EXISTS` chọn đơn có ít nhất 1 phòng thuộc hạng đó và cộng doanh thu cả đơn (vì dịch vụ gắn ở cấp đơn); giao diện `/reports.html` có dòng ghi chú rõ quy ước này.
4. **Vì sao biểu đồ cột trên Dashboard và Reports luôn đặt `beginAtZero: true`?**
   Để giữ trung thực trực quan, không cắt gốc trục Y làm phóng đại chênh lệch doanh thu giữa các tháng.
5. **Điều gì xảy ra nếu sau khi `RESTORE DATABASE` mà không gọi `resetPool()`?**
   Các kết nối cũ trong `ConnectionPool` đã bị `SET SINGLE_USER WITH ROLLBACK IMMEDIATE` ngắt, các API tiếp theo sẽ bị lỗi socket đóng cho tới khi gọi `resetPool()` mở pool mới.
6. **Nếu nhân viên `Staff` gõ thẳng URL `/reports.html` hoặc `/backup.html` thì sao?**
   Trang HTML kiểm tra vai trò và hiển thị thông báo từ chối mà không gọi API; nếu cố gọi thẳng API `/api/reports/revenue` hay `/api/backup/list`, Backend trả `403 Forbidden`.
