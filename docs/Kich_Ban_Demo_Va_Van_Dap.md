# Kịch bản Bảo vệ 10 phút (Slide + Demo) và Bộ câu hỏi Vấn đáp

Kịch bản trình bày trọn vẹn 10 phút gồm **4 phút thuyết trình 14 Slide tiếng Anh** (`docs/g2_slide.pptx` / `docs/g2_slide.pdf`) và **6 phút Demo trực tiếp trên Chrome** kết nối SQL Server thật, đối chiếu trực tiếp với báo cáo tiếng Anh `docs/g2_report.docx` và từ điển `docs/g2_data_dictionary.docx`. Toàn bộ hồ sơ khách hàng, đơn đặt phòng và giao dịch mẫu đều là dữ liệu mô phỏng học thuật.

## 1. Lộ trình 10 phút Bảo vệ (0:00 - 10:00)

### Chuẩn bị trước giờ bảo vệ (2 phút)
1. Bật SQL Server Service (Windows `MSSQLSERVER` hoặc `SQLEXPRESS`, hoặc macOS Docker container).
2. Bấm đúp `reset-db.bat` (hoặc chạy `npm.cmd run db:init`) để đưa CSDL về trạng thái sạch ban đầu, rồi chạy `npm.cmd test` kiểm tra nhanh (`16/16` nhóm PASS).
3. Bấm đúp `start.bat` (hoặc chạy `npm.cmd run dev`) để mở giao diện tại `http://localhost:3000`.
4. Mở sẵn file `docs/g2_slide.pdf` (hoặc `docs/g2_slide.pptx`) toàn màn hình cạnh cửa sổ Chrome `http://localhost:3000`.

### Giai đoạn 1 (Phút 0:00 - 3:30): Thuyết trình 14 Slide tiếng Anh (~14-15 giây/slide)

Bấm chuyển slide đều tay và đọc câu nối tiếng Anh ngắn để người tiếp theo vào nhịp ngay:

| Slide | Tiêu đề Slide tiếng Anh (`g2_slide.pptx`) | Người nói | Thời lượng | Câu nối chuyển mic bằng tiếng Anh |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Cover: Front Desk Booking, Stay & Billing Management | Minh | 15s | *(Mở đầu chào Hội đồng)* -> *Let's move to Slide 2.* |
| 2 | 1. Front Desk Scope & 3-Tier Architecture | Minh | 14s | *Next, Dang will present Slide 3.* |
| 3 | 2. 3NF Normalization (8 Tables, 59 Columns) | Đăng | 14s | *Now Bach will show our ERD on Slide 4.* |
| 4 | 3. 8-Table ERD (`docs/g2_erd.png`) | Bách | 14s | *Back to Minh for Slide 5.* |
| 5 | 4. Dashboard & 4-Floor Room Management | Minh | 14s | *Next, Dang will cover Slide 6.* |
| 6 | 5. Domestic/International Customers & Services | Đăng | 14s | *Now Tien Anh will present Slide 7.* |
| 7 | 6. Master-Detail Bookings & 4 Triggers | Tiến Anh | 15s | *Next, Bach will cover Slide 8.* |
| 8 | 7. Dual CTE Revenue Reports & .bak Backup | Bách | 15s | *Next, Minh will cover Slide 9.* |
| 9 | 8. User Management & 4 Operational Upgrades | Minh | 14s | *Next, Dang will share Slide 10.* |
| 10 | 9. Business Insights Tab 3 (37 Valid 2026 Bookings) | Đăng | 14s | *Next, Tien Anh will present Slide 11.* |
| 11 | 10. A4 VietQR Invoice & 5-Step Live Demo | Tiến Anh | 14s | *Next, Bach will show Slide 12.* |
| 12 | 11. Automated Testing (`npm test`) | Bách | 14s | *Next, Dang will present Slide 13.* |
| 13 | 12. 25% × 4 Contributions & 4 Future Tables | Đăng | 14s | *Finally, Tien Anh will wrap up on Slide 14.* |
| 14 | Thank You for Listening / Ready for Live Demo & Q&A | Tiến Anh | 12s | *Minh will now start our live demo.* |

### Giai đoạn 2 (Phút 4:00 - 10:00): Demo trực tiếp 6 phút (4 người x 1,5 phút)

#### Phút 4:00 - 5:30: Nguyễn Ngọc Minh (Phần 1: Kiến trúc, Phân quyền, Phòng & Dashboard)
1. Mở `/login.html`: giải thích ngắn kiến trúc 8 bảng 3NF, T-SQL thuần qua `mssql` (không dùng ORM), `bcryptjs` + `session.regenerate` và bộ thư viện Bootstrap/Chart.js đóng gói offline trong `public/vendor/`. Bấm nút **`Quản lý (admin)`** rồi bấm **`Đăng nhập vào quầy lễ tân`**.
2. Trên `/dashboard.html`: chỉ sơ đồ phòng 4 tầng (`Available`, `Occupied` hiện tên khách kèm nút **`Đơn / DV`**, **`Hóa đơn`**), bảng **`Khách đang lưu trú & Đơn sắp nhận`** (đúng ngày `09/12/2026`, dòng `HK2026-0039` hiện nhãn **`Nhận hôm nay`**), và biểu đồ **Doanh thu 6 tháng gần nhất**.
3. Bấm menu trái **`Phòng & Hạng phòng`** (`/rooms.html`): chuyển qua lại giữa **`Sơ đồ tầng`** và **`Dạng bảng`**, bấm nút **`Quản lý Hạng phòng`** để chỉ rõ `AreaSqm` (m²) và `BedSummary`.
4. Bấm menu trái **`Nhân viên & Tài khoản`** (`/users.html`, chỉ Admin thấy): giới thiệu nút **`Khóa`** (`IsActive = 0` thu hồi phiên tức thì). Bấm **`Đăng xuất`** ở góc dưới thanh menu trái, bấm **`Lễ tân (letan1)`** rồi **`Đăng nhập vào quầy lễ tân`** để chứng minh cả nhóm menu **`Quản trị & Tài chính`** biến mất, biểu đồ doanh thu trên Dashboard đổi sang **`Công suất & Buồng phòng cần xử lý`**, và API Admin chặn `403`. Xong bấm **`Đăng xuất`** rồi đăng nhập lại bằng **`Quản lý (admin)`** cho Đăng demo tiếp.

#### Phút 5:30 - 7:00: Ngô Hải Đăng (Phần 2: Khách hàng quốc tế & Dịch vụ)
1. Bấm menu trái **`Khách hàng`** (`/customers.html`):
   - Bấm qua 5 chip lọc phân khúc (`Tất cả khách` 25, `Khách quốc tế` 4, `Khách Việt Nam` 21, `Khách thân thiết VIP` 15, `Chưa đặt phòng` 3). Gõ **`Nhật`** (hoặc **`Pháp`**) vào ô tìm kiếm rồi bấm **`Tìm kiếm`** để lọc theo quốc tịch (lưu ý không gõ chữ `Passport` vì ô tìm kiếm tìm theo Tên, SĐT, Số giấy tờ, Quốc tịch chứ không tìm tên cột `IdType`). Nhớ phân biệt chip `Khách thân thiết VIP` (`15` khách: `>= 3` đơn hoặc `>= 10` triệu) với `Q04` (`11` khách: `>= 2` đơn và `>= 5` triệu).
   - Bấm **`+ Thêm khách hàng`**, đổi loại giấy tờ giữa `CCCD` (12 số), `CMND` (9 số) và `Passport` (6-15 ký tự) để minh họa nhãn và ràng buộc `CK_Customers_IdentityFormat` đồng bộ xuống SQL Server (xong đóng hộp thoại).
   - Bấm **`Chi tiết`** của 1 khách VIP để xem tổng chi tiêu (`vw_CustomerServiceProfile`), lịch sử đặt phòng kèm nguồn đặt/thanh toán và nút **`+ Đặt phòng cho khách này`**.
2. Bấm menu trái **`Dịch vụ`** (`/services.html`): bấm lọc qua 5 chip nhóm dịch vụ (`Ăn uống`, `Vận chuyển`, `Giặt là`, `Spa & Thư giãn`, `Tour & Tiện ích`) và nhắc quyền xem (`Staff`) với quyền sửa giá (`Admin`).

#### Phút 7:00 - 8:30: Nguyễn Tiến Anh (Phần 3: Đặt phòng Master-Detail, Walk-in & Housekeeping)
1. Từ menu trái **`Phòng & Hạng phòng`** (`/rooms.html`), bấm **`+ Đặt phòng`** ngay trên **Phòng `101`** (góc trên trái, `Available`, `MaxGuests = 2`; tránh `303`, `305`, `401` vì đã có đơn đặt trước `HK2026-0038`/`0039` trong tháng 12, và tránh `404`/`405` để giữ sạch cho `Q11`) để mở sẵn `/booking-form.html?roomId=...`.
2. Trên `/booking-form.html`:
   - Giữ nguyên `Ngày nhận phòng` là hôm nay để nút **`Lưu & Check-in ngay`** sáng; chỉ ô tìm nhanh khách hàng hoặc nút **`+ Thêm khách mới`**, rồi chọn 1 khách.
   - Thử nhập `Số lượng khách` = `3` (vượt `MaxGuests = 2`) để badge góc trên phải chuyển đỏ **`3 khách / 2 sức chứa tối đa`** minh họa chặn sức chứa 3 tầng (`Frontend`, `Backend src/routes/bookings.js`, Trigger SQL Server), sau đó hạ lại về `2`.
   - Giữ `Nguồn đặt phòng` là **`Trực tiếp (Walk-in)`**, bấm **`+ Thêm dịch vụ`** chọn 1 dịch vụ và bấm **`Lưu & Check-in ngay`** (giải thích `sql.Transaction`, `CheckedInAt`, phòng `101` chuyển sang `Occupied` và Trigger tự tính `TotalAmount`).
3. Sang menu trái **`Đặt phòng & Check-in`** (`/bookings.html`): bấm **`Check-out`** trên đơn vừa nhận, chọn **`Chuyển khoản / VietQR`** (`Transfer`) rồi bấm **`Xác nhận Check-out`**. Mở lại **`Phòng & Hạng phòng`** (`/rooms.html`) thấy Phòng `101` đã chuyển màu **`Đang dọn`** (`Cleaning`), bấm **`Đã dọn xong`** trả về `Available`.

#### Phút 8:30 - 10:00: Quách Lê Việt Bách (Phần 4: Báo cáo CTE, Hóa đơn VietQR, Backup & Test)
1. Mở menu trái **`Báo cáo doanh thu`** (`/reports.html`):
   - Trên Tab **`1. Báo cáo doanh thu & Biểu đồ`**, chỉ biểu đồ Chart.js (`beginAtZero: true`) và tổng `38` đơn (`37` đơn gốc = `500.905.000 VNĐ` cộng đúng `1` đơn Tiến Anh vừa Check-out trực tiếp, chứng minh báo cáo cập nhật thời gian thực từ SQL Server).
   - Lướt nhanh Tab **`2. Top hạng phòng & Khách hàng`**, mở Tab **`3. Kênh đặt, Thanh toán & Dịch vụ`** (`GET /api/reports/insights`) rồi bấm nút góc trên phải **`Xuất CSV (Excel)`** (có UTF-8 BOM nên mở Excel không lỗi font).
2. Mở menu trái **`Hóa đơn khách`** (`/invoice.html`):
   - Dùng ô **`Chọn đơn:`** trên thanh tiêu đề (vì `HK2026-0040` ở trạng thái `Confirmed` nên không có nút `Hóa đơn` bên `/bookings.html`), chọn **`HK2026-0040`** (`19.800.000 VNĐ`) để chỉ mã VietQR động tự sinh theo số tiền và mã đơn (nếu phòng mất Wi-Fi sẽ tự hiện khung `VietQR Offline`).
   - Đổi ô **`Chọn đơn:`** sang **`HK2026-0035`** để thấy mã QR tự ẩn và hiện nhãn **`Đã thanh toán (Chuyển khoản VietQR)`** kèm `CheckedOutAt`, rồi bấm **`In / Lưu PDF`**.
3. Mở menu trái **`Sao lưu & Khôi phục`** (`/backup.html`): bấm **`+ Tạo bản sao lưu`**, giải thích cơ chế `master` + `SINGLE_USER` + `resetPool()` (nút **`Khôi phục`** có hộp thoại xác nhận 2 bước); chuyển sang terminal chỉ kết quả `npm.cmd test` đạt `16/16` nhóm PASS.

## 2. Bộ 13 câu hỏi vấn đáp và gợi ý trả lời

1. **Vì sao nhóm giữ nguyên 8 bảng mà không tách thêm bảng `Payments` hay `HousekeepingLogs`?**
   - Hệ thống đã tách đạt **3NF** ở cả 8 bảng (tách `RoomTypes` khỏi `Rooms` bỏ phụ thuộc bắc cầu; tách `BookingRooms` và `BookingServices` cho hai quan hệ N-N và đóng băng giá lịch sử).
   - Ở quy mô quầy lễ tân 20 phòng thanh toán 1 lần khi Check-out, thêm `PaymentMethod`, `CheckedInAt`, `CheckedOutAt` ngay trên `Bookings` giải quyết đầy đủ nghiệp vụ mà không gây phân mảnh truy vấn hoặc phá vỡ phạm vi 8 bảng đã chốt. Nếu mở rộng cho phép đặt cọc nhiều đợt, mới tách bảng `Payments`.

2. **Tại sao `BookingRooms` và `BookingServices` phải lưu lại `PricePerNight` và `UnitPrice` dù `RoomTypes` và `Services` đã có giá?**
   - Đó là giá tại thời điểm giao dịch (price snapshot). Khi quản trị viên tăng giá phòng hoặc giá buffet vào mùa cao điểm, các hóa đơn đã lập trước đó không bị đổi tổng tiền sai lệch.

3. **Tại sao `BookingRooms` dùng khóa chính kép `(BookingID, RoomID)` còn `BookingServices` dùng khóa chính tự tăng `BookingServiceID`?**
   - Trong một đơn đặt phòng, một phòng cụ thể (`302`) chỉ xuất hiện một lần. Ngược lại, khách có thể gọi cùng một dịch vụ nhiều lần ở các thời điểm khác nhau (ví dụ hai lần gọi nước suối vào ngày hôm trước và hôm sau), nên `BookingServices` cần khóa giả `BookingServiceID` để phân biệt từng lần phát sinh theo `UsedAt`.

4. **Ràng buộc `CK_Customers_IdentityFormat` dùng `COLLATE Latin1_General_BIN2` để làm gì?**
   - Trong collation tiếng Việt không phân biệt hoa thường (`CI_AS`), một số dải ký tự mở rộng hoặc khoảng kiểm tra `[^0-9A-Za-z]` có thể match theo thứ tự bảng chữ cái ngôn ngữ thay vì mã ASCII/Unicode nhị phân. Ép `Latin1_General_BIN2` giúp kiểm tra chính xác từng ký tự số `0-9` và chữ cái `A-Z`, `a-z`.

5. **Trigger trong `01_part3_bookings.sql` có xử lý đúng khi `INSERT` hoặc `UPDATE` nhiều dòng cùng lúc không?**
   - Có. Cả 4 Trigger đều viết theo chuẩn **set-based**, đọc tập dữ liệu từ bảng ảo `inserted` và `deleted`, dùng `GROUP BY` và `EXISTS`/`JOIN` thay vì dùng biến `@Id = SELECT TOP 1 ...` hay `CURSOR`. Nhờ vậy lệnh `INSERT` hạt giống 40 đơn mẫu hoặc cập nhật hàng loạt hoạt động chính xác cho mọi dòng.

6. **Hệ thống chặn quá số khách tối đa của phòng ở tầng nào?**
   - Cả 3 tầng: Frontend (`booking-form.html` hiển thị badge cảnh báo và chặn submit), Backend (`src/routes/bookings.js` cộng `SUM(rt.MaxGuests)` của các phòng trong đơn và trả HTTP 400 nếu `guestCount > totalCapacity`), và SQL Server qua cả `trg_BookingRooms_CheckOverlap` (`AFTER INSERT, UPDATE` trên `dbo.BookingRooms`) lẫn `trg_Bookings_UpdateDatesOrStatus` (`AFTER UPDATE` trên `dbo.Bookings`).
   - Hai chi tiết cần nắm khi bảo vệ: (a) `trg_BookingRooms_CheckOverlap` chỉ gắn `AFTER INSERT, UPDATE` (không gắn `DELETE`) để luồng `PUT /api/bookings/:id` xóa phòng cũ trước rồi mới chèn phòng mới trong transaction mà không bị chặn giữa chừng; (b) khi chèn tay trong SSMS một đơn nhiều phòng có `GuestCount` lớn hơn `MaxGuests` của 1 phòng, phải dùng 1 câu `INSERT` nhiều dòng (giống `insertBookingRoomsBatch` ở `src/routes/bookings.js`), nếu chèn lẻ từng dòng một thì dòng đầu sẽ bị Trigger rollback do chưa đủ sức chứa.

7. **Cách đồng bộ `TotalAmount` giữa chi tiết và bảng cha `Bookings` hoạt động thế nào?**
   - Ba Trigger (`trg_BookingItems_UpdateTotal` trên `dbo.BookingRooms`, `trg_BookingItems_UpdateTotal_Services` trên `dbo.BookingServices`, và `trg_Bookings_UpdateDatesOrStatus` trên `dbo.Bookings`) thực hiện `UPDATE` trực tiếp theo chuẩn set-based dựa trên bảng ảo `inserted`/`deleted` và hàm `dbo.fn_CalculateNights`, giúp xử lý đồng loạt nhiều đơn trong một lần chạy mà không phụ thuộc SP đơn dòng.
   - `dbo.sp_RecalculateBookingTotal` dùng cùng công thức `SUM(br.PricePerNight * fn_CalculateNights(b.CheckInDate, b.CheckOutDate)) + SUM(bs.Quantity * bs.UnitPrice)` cho một `@BookingID`, được Backend (`src/routes/bookings.js`) gọi sau khi cập nhật đơn để đối chiếu và lấy lại `TotalAmount` mới nhất.

8. **Câu truy vấn `Q08` ở `database/04_queries_minh.sql` thể hiện kỹ thuật SQL gì?**
   - `Q08` kết hợp `INNER JOIN` giữa `dbo.Rooms` và `dbo.RoomTypes`, gom nhóm theo tầng (`GROUP BY r.Floor ORDER BY r.Floor ASC`) và dùng các hàm tổng hợp có điều kiện: `COUNT(r.RoomID) AS TotalRooms`, `SUM(CASE WHEN r.Status = N'Available' THEN 1 ELSE 0 END) AS AvailableRooms`, `MIN(rt.BasePrice) AS MinBasePrice`, `MAX(rt.BasePrice) AS MaxBasePrice`, và `CAST(AVG(rt.BasePrice) AS DECIMAL(12,2)) AS AvgBasePrice` cho 4 tầng (tầng 1 đến tầng 4).

9. **Các câu `Q10`, `Q11`, `Q12` sử dụng những kỹ thuật SQL nào?**
   - `Q10` (`database/04_queries_dang.sql`): dùng `LEFT JOIN dbo.Bookings` với điều kiện `AND b.Status <> N'Cancelled'` đặt trong mệnh đề `ON` (không đặt ở `WHERE`) kết hợp `WHERE b.BookingID IS NULL`, tìm ra 3 khách hàng chưa có đơn hợp lệ (ID `23`, `24`, `25`).
   - `Q11` (`database/04_queries_minh.sql`): dùng `LEFT JOIN` với bảng dẫn xuất (`SELECT DISTINCT br.RoomID ... WHERE b.Status <> N'Cancelled'`) và lọc `WHERE ab.RoomID IS NULL`, tìm ra các phòng chưa từng có đơn đặt hợp lệ (`404`, `405`).
   - `Q12` (`database/04_queries_dang.sql`): dùng `LEFT JOIN dbo.BookingServices` với `WHERE bs.BookingServiceID IS NULL`, tìm ra 2 dịch vụ trong danh mục chưa từng được sử dụng (ID `17`, `18`).

10. **Backend chống SQL Injection ra sao khi `ORDER BY` và bộ lọc là động?**
    - Toàn bộ giá trị người dùng đưa vào `WHERE` đều bind qua `.input(name, sql.Type, value)` của driver `mssql`. Với `ORDER BY` và tên cột tìm kiếm không thể truyền bằng tham số SQL, API ánh xạ qua **allowlist** (`const SORT_MAP = { ... }`) và chỉ chọn chuỗi SQL hằng số đã định nghĩa sẵn.

11. **Điều gì xảy ra nếu `RESTORE DATABASE` chạy khi Express server vẫn giữ pool kết nối cũ?**
    - Nếu chỉ phục hồi rồi dùng lại `ConnectionPool` cũ, `mssql` có thể giữ socket đã bị `SET SINGLE_USER WITH ROLLBACK IMMEDIATE` ngắt. Vì vậy `src/config/db.js` cung cấp `resetPool()`, và `POST /api/backup/restore` gọi `await resetPool()` ngay sau khi đưa DB về `MULTI_USER` để lần query tiếp theo mở pool mới hoàn toàn.

12. **Bộ `npm.cmd test` kiểm tra những gì?**
    - Kiểm tra cú pháp 13 file JS (`node --check`) và biên dịch 11 khối script inline trên toàn bộ 11 trang HTML (`vm.Script`).
    - Kiểm toán cấu trúc CSDL sống (8 bảng, 9 cột mới, 4 Views, 2 SPs, 1 Scalar Function `fn_CalculateNights`, 4 Triggers), đối chiếu doanh thu 4 nguồn bằng nhau (`500,905,000 VNĐ`), kiểm tra `Q08`/`Q10`/`Q11`/`Q12` và thử vi phạm CHECK/Trigger trong `ROLLBACK`.
    - Khởi chạy server cô lập ở cổng `3099` để test HTTP `200`/`401`/`403`. Nhóm `3c` kiểm tra đăng nhập `admin` (`Admin`) và cả 4 tài khoản lễ tân `letan1`..`letan4` (`Staff`): xác nhận `Staff` truy cập các route nghiệp vụ trả `200` (gồm `GET /api/reports/invoice/:id`) và bị chặn `403` trên toàn bộ route quản trị (`POST/GET/PUT/PATCH /api/users*`, `/api/backup/*`, thêm/sửa/xóa `room-types`, `rooms`, `services`, `/api/reports/revenue|top|insights|export/csv`, `DELETE /api/bookings/:id?permanent=true`).
    - Kiểm tra chống SQLi, allowlist an toàn prototype, UTF-8 BOM CSV, CRUD Users + khóa tài khoản thu hồi session tức thì, luồng `Walk-in -> Cleaning -> Available`, chặn đổi trạng thái phòng đang lưu trú (`409`), chặn hạ `MaxGuests` vượt đơn hiện tại (`409`), chặn xóa FK `409` và vòng lặp `Backup -> Restore -> resetPool()` (`16/16` nhóm PASS).

13. **Vì sao tổng `SUM(TotalAmount)` của 40 đơn trong bảng `Bookings` là `508,055,000 VNĐ`, còn doanh thu trên báo cáo là `500,905,000 VNĐ`?**
    - Doanh thu báo cáo trên cả 4 nguồn (`dbo.Bookings` lọc `Status <> N'Cancelled'`, `dbo.vw_BookingInvoiceDetail` lọc `Status <> N'Cancelled'`, `dbo.vw_RevenueSummary`, và `dbo.sp_GetRevenueReport`) đều thống nhất ở mức `500,905,000 VNĐ`. Phần chênh lệch `7,150,000 VNĐ` đến từ 3 đơn đã hủy (`Cancelled`) bị loại khỏi doanh thu.
    - Trong `500,905,000 VNĐ` đơn hợp lệ có `393,685,000 VNĐ` đã thu (`CheckedOut` / `Paid`), `50,640,000 VNĐ` đang lưu trú (`CheckedIn` / `Unpaid`) và `56,580,000 VNĐ` đã xác nhận (`Confirmed` / `Unpaid`), được tách rõ ở Tab 3 của `/reports.html`.

## 3. Phụ lục tóm tắt 9 cột mở rộng và các ràng buộc chính (đối chiếu Báo cáo Word)

### Bảng 9 cột nghiệp vụ mới bổ sung (giữ nguyên 8 bảng 3NF)

| Bảng | Tên cột | Kiểu dữ liệu & Mặc định | Ràng buộc & Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `dbo.RoomTypes` | `AreaSqm` | `INT NOT NULL` | `CK_RoomTypes_AreaSqm (10..500)`: Diện tích phòng (m²). |
| `dbo.RoomTypes` | `BedSummary` | `NVARCHAR(60) NOT NULL` | Mô tả cấu hình giường (ví dụ: `1 giường King`). |
| `dbo.Customers` | `IdType` | `NVARCHAR(20) NOT NULL DEFAULT N'CCCD'` | `CK_Customers_IdType`: `CCCD`, `CMND` hoặc `Passport`. |
| `dbo.Customers` | `Nationality` | `NVARCHAR(60) NOT NULL DEFAULT N'Việt Nam'` | Quốc tịch hỗ trợ khách Việt Nam và khách quốc tế. |
| `dbo.Bookings` | `GuestCount` | `INT NOT NULL DEFAULT 1` | `CK_Bookings_GuestCount (1..100)` + Trigger `<= SUM(MaxGuests)`. |
| `dbo.Bookings` | `BookingSource` | `NVARCHAR(20) NOT NULL DEFAULT N'WalkIn'` | `CK_Bookings_BookingSource`: `WalkIn`, `Phone`, `Website`, `OTA`. |
| `dbo.Bookings` | `PaymentMethod` | `NVARCHAR(20) NULL` | `CK_Bookings_PaymentMethod` + `CK_Bookings_PaymentSync`: `Cash`, `Transfer`, `Card`. |
| `dbo.Bookings` | `CheckedInAt` | `DATETIME2 NULL` | Thời điểm nhận phòng thực tế tại quầy. |
| `dbo.Bookings` | `CheckedOutAt` | `DATETIME2 NULL` | `CK_Bookings_CheckOutTime`: `CheckedOutAt >= CheckedInAt`. |

### Ràng buộc & Tổ chức script SQL mới
1. Ràng buộc `CK_Customers_IdentityFormat`: Kiểm tra định dạng `IdentityNumber` tương ứng với `IdType` bằng `COLLATE Latin1_General_BIN2` (`CCCD` đúng 12 chữ số, `CMND` đúng 9 chữ số, `Passport` 6-15 ký tự chữ/số).
2. Hợp nhất 4 Views vào pha khởi tạo: Đưa `vw_CustomerServiceProfile` từ `database/04_queries_dang.sql` vào `database/02_views_reports.sql` để nhóm chạy 4 file cài đặt (`01_part1`, `01_part2`, `01_part3`, `02_views_reports`) trước khi chạy kiểm thử các file `04_queries_*.sql`.
3. Cập nhật `Q08` (`database/04_queries_minh.sql`): Thống kê phòng theo từng tầng (`GROUP BY r.Floor`) gồm tổng số phòng (`TotalRooms`), số phòng sẵn sàng (`AvailableRooms`), giá thấp nhất (`MinBasePrice`), giá cao nhất (`MaxBasePrice`) và giá trung bình (`AvgBasePrice`).
