# Kịch bản Demo 10 phút và Bộ câu hỏi Vấn đáp

Kịch bản trình bày trực tiếp hệ thống Quản lý Quầy Lễ tân Khách sạn Hoàn Kiếm Heritage và đối chiếu với báo cáo Word/Slide. Dữ liệu khách hàng, đặt phòng và giao dịch mẫu đều là dữ liệu mô phỏng học thuật.

## 1. Kịch bản Demo trực tiếp (10 phút, 4 thành viên)

### Chuẩn bị trước giờ bảo vệ (2 phút)
1. Bật SQL Server Service (Windows `MSSQLSERVER` hoặc `SQLEXPRESS`, hoặc macOS Docker container).
2. Bấm đúp `reset-db.bat` (hoặc chạy `npm.cmd run db:init`) để đưa CSDL về trạng thái sạch ban đầu, rồi chạy `npm.cmd test` kiểm tra nhanh (`16/16` nhóm PASS).
3. Bấm đúp `start.bat` (hoặc chạy `npm.cmd run dev`) để mở giao diện tại `http://localhost:3000`.

### Phân công trình bày

#### Phút 0:00 - 2:30: Nguyễn Ngọc Minh (Phần 1: Kiến trúc, Phân quyền, Phòng & Dashboard)
1. Mở `/login.html`: giải thích kiến trúc 8 bảng 3NF trên SQL Server, cơ chế đăng nhập `bcryptjs` + `session.regenerate` (không dùng ORM) và bộ thư viện Bootstrap/Chart.js chạy offline hoàn toàn trong `public/vendor/`.
2. Bấm điền nhanh tài khoản `admin` / `Admin@123`, đăng nhập vào `/dashboard.html`:
   - Giới thiệu Sơ đồ phòng 4 tầng (Tầng 1 đến Tầng 4) hiển thị 4 màu trạng thái (`Available`, `Occupied`, `Cleaning`, `Maintenance`). Trên ô phòng `Occupied` hiển thị tên khách, mã đơn, ngày trả và 2 nút thao tác nhanh (`Đơn / DV`, `Hóa đơn`).
   - Giới thiệu danh sách đơn cần xử lý trong ngày (gắn nhãn `Nhận hôm nay`, `Trả hôm nay`) và biểu đồ doanh thu 6 tháng gần nhất.
3. Vào `/rooms.html`:
   - Chuyển đổi qua lại giữa Sơ đồ tầng và Dạng bảng.
   - Mở modal Hạng phòng, chỉ rõ hai cột thực tế `AreaSqm` (m²) và `BedSummary` (cấu hình giường).
4. Vào `/users.html` (chỉ Admin thấy trên menu):
   - Tạo nhanh 1 tài khoản thử nghiệm hoặc giới thiệu chức năng khóa/mở khóa (`IsActive`) và modal Đổi mật khẩu ở góc dưới Sidebar. Có thể đăng nhập thử tài khoản `Staff` (`letan1`..`letan4` / `Staff@123`) để chứng minh các trang `/reports.html`, `/users.html`, `/backup.html` bị ẩn khỏi menu và chặn truy cập.

#### Phút 2:30 - 5:00: Ngô Hải Đăng (Phần 2: Khách hàng quốc tế & Dịch vụ)
1. Mở `/customers.html`:
   - Bấm 5 chip lọc phân khúc kèm số lượng (`Tất cả khách`, `Khách quốc tế`, `Khách Việt Nam`, `Khách thân thiết VIP`, `Chưa đặt phòng`), hoặc tìm từ khóa `Nhật` / `Hàn` để lọc khách du lịch quốc tế (`IdType = Passport`, `Nationality`).
   - Mở Thêm khách hàng, đổi loại giấy tờ giữa `CCCD` (12 số), `CMND` (9 số) và `Passport` (6-15 ký tự) để minh họa nhãn và ràng buộc `CK_Customers_IdentityFormat` đồng bộ từ giao diện đến SQL Server.
   - Bấm `Chi tiết` của một khách có nhiều đơn để xem huy hiệu `Khách thân thiết (VIP)`, tổng chi tiêu + tiền dịch vụ (tính từ `vw_CustomerServiceProfile` và bảng `Bookings`), lịch sử đặt phòng kèm số phòng, nguồn đặt, hình thức thanh toán và nút `+ Đặt phòng cho khách này`.
2. Mở `/services.html`:
   - Bấm các chip lọc nhóm dịch vụ (`Ăn uống`, `Vận chuyển`, `Giặt là`, `Spa & Thư giãn`, `Tour & Tiện ích`).

#### Phút 5:00 - 7:30: Nguyễn Tiến Anh (Phần 3: Quy trình Đặt phòng, Walk-in & Housekeeping)
1. Từ `/rooms.html` (hoặc `/dashboard.html`), bấm `+ Đặt phòng` ngay trên một ô phòng `Available` để chuyển sang `/booking-form.html?roomId=...` (tự điền phòng).
2. Trên `/booking-form.html`:
   - Dùng ô tìm nhanh khách hàng hoặc bấm `+ Thêm khách mới` ngay trong form.
   - Thử nhập `GuestCount` lớn hơn tổng `MaxGuests` của phòng đang chọn để thấy cảnh báo sức chứa (`Capacity`) và giải thích kiểm tra 3 tầng (Frontend, Backend `src/routes/bookings.js`, và SQL Server `trg_BookingRooms_CheckOverlap` + `trg_Bookings_UpdateDatesOrStatus`).
   - Chọn nguồn `BookingSource` (`WalkIn` / `OTA`), bấm chip gắn nhanh yêu cầu đặc biệt, chọn thêm 1 dịch vụ và bấm `Lưu & Check-in ngay`.
   - Giải thích giao dịch (`sql.Transaction`) chèn `Bookings`, `BookingRooms` (đóng băng `PricePerNight`), `BookingServices` (đóng băng `UnitPrice`), gán `CheckedInAt`, đổi phòng sang `Occupied` và Trigger tự tính `TotalAmount`.
3. Sang `/bookings.html`:
   - Bấm `Check-out` trên đơn `CheckedIn`, chọn hình thức thanh toán (`Cash` / `Transfer` / `Card`).
   - Mở lại `/rooms.html` chứng minh phòng vừa Check-out đã tự động chuyển sang `Cleaning` (Đang dọn), sau đó bấm `Đã dọn xong` (hoặc `Đã dọn` ở Dạng bảng) để trả phòng về `Available`.

#### Phút 7:30 - 10:00: Quách Lê Việt Bách (Phần 4: Báo cáo, Hóa đơn VietQR, Sao lưu & Test)
1. Mở `/reports.html`:
   - Chọn khoảng ngày và nhóm theo tháng để xem biểu đồ Chart.js, bảng doanh thu, Top phòng/khách hàng hiệu quả.
   - Mở Tab `3. Kênh đặt, Thanh toán & Dịch vụ` (`GET /api/reports/insights`) để xem phân tích kênh đặt (`WalkIn`, `Phone`, `Website`, `OTA`), phương thức thanh toán, thị trường nội địa/quốc tế và Top dịch vụ bán chạy, rồi bấm `Xuất CSV` (có UTF-8 BOM nên mở Excel không lỗi font tiếng Việt).
2. Mở `/invoice.html`:
   - Mở trước một đơn chưa thanh toán (`CheckedIn` hoặc `Confirmed`, trước khi Check-out) để chỉ rõ khối VietQR động tự điền số tiền và mã đơn, cùng đầy đủ thông tin mới (`IdType`, `Nationality`, `GuestCount`, `BookingSource`, `AreaSqm`, `BedSummary`, `CheckedInAt`).
   - Mở tiếp một đơn đã Check-out (`Paid`) để chứng minh mã VietQR tự động ẩn và chuyển sang khối xác nhận `Đã thanh toán` kèm `CheckedOutAt`, `PaymentMethod` (thông tin đối soát chuyển khoản hoặc thanh toán tại quầy). Bấm `In / Lưu PDF` xem preview trang A4.
3. Mở `/backup.html`:
   - Tạo nhanh 1 bản `.bak` (`BACKUP DATABASE`), giải thích cơ chế `SINGLE_USER WITH ROLLBACK IMMEDIATE` + `resetPool()` khi phục hồi.
4. Chuyển sang terminal chạy `npm.cmd test` (hoặc trình bày kết quả vừa chạy) cho thấy `16/16` nhóm kiểm thử SQL, API, RBAC và Backup/Restore đều PASS.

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
