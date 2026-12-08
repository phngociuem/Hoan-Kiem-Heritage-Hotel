# Hướng dẫn Ôn tập SQL cho 4 Thành viên (Chuẩn bị Vấn đáp)

Tổng hợp cấu trúc 4 script khởi tạo CSDL, tác dụng các lệnh T-SQL hay dùng và cách giải 12 câu truy vấn (`Q01` đến `Q12`). Toàn bộ hồ sơ khách hàng, đơn đặt phòng và giao dịch mẫu đều là dữ liệu mô phỏng học thuật.

## Phần 0: Kiến thức chung cả 4 người phải nắm

### 1. Thứ tự chạy 4 file SQL khởi tạo
Chạy lần lượt từ trên xuống dưới (hoặc chạy `npm.cmd run db:init`):
1. `database/01_part1_master_rooms.sql`: Tạo DB, bảng `Users`, `RoomTypes`, `Rooms`, hàm `fn_CalculateNights`, view `vw_RoomOverview`.
2. `database/01_part2_customers_services.sql`: Tạo bảng `Customers`, `Services` và nạp 25 khách, 18 dịch vụ.
3. `database/01_part3_bookings.sql`: Tạo bảng `Bookings`, `BookingRooms`, `BookingServices`, `sp_RecalculateBookingTotal`, 4 Triggers và nạp 40 đơn mẫu.
4. `database/02_views_reports.sql`: Tạo 3 View (`vw_BookingInvoiceDetail`, `vw_CustomerServiceProfile`, `vw_RevenueSummary`) và `sp_GetRevenueReport`.

Lý do không đảo thứ tự: `Bookings` có khóa ngoại trỏ về `Users` và `Customers`; `BookingRooms` trỏ về `Rooms`; `02_views_reports.sql` đọc các bảng ở 3 file trước.

### 2. Bảng tra cứu nhanh các lệnh T-SQL hay bị hỏi

| Lệnh / Từ khóa | Tác dụng thực tế trong đồ án |
| :--- | :--- |
| `SET NOCOUNT ON` | Tắt thông báo `(N rows affected)` sau mỗi lệnh để tránh nhiễu kết quả trả về cho Node.js. |
| `SET XACT_ABORT ON` | Gặp lỗi runtime trong transaction thì tự động rollback toàn bộ giao dịch, không để lại dữ liệu dở dang. |
| `GO` | Ngắt batch trong SSMS/SQL Server; `CREATE VIEW`, `CREATE PROCEDURE`, `CREATE TRIGGER` bắt buộc đứng đầu một batch riêng. |
| `OBJECT_ID(N'...', N'U/V/P/FN')` | Kiểm tra bảng (`U`), view (`V`), procedure (`P`), function (`FN`) đã tồn tại chưa trước khi `DROP`. |
| `IDENTITY(1,1)` | Tự động tăng khóa chính từ 1, bước nhảy 1. |
| `NVARCHAR` + `N'...'` | Lưu Unicode tiếng Việt có dấu; thiếu tiền tố `N` sẽ lỗi font thành dấu `?`. |
| `PK_`, `FK_`, `UQ_`, `CK_`, `DF_` | Tên tường minh cho Khóa chính, Khóa ngoại, Duy nhất, Kiểm tra giá trị, Giá trị mặc định; giúp đọc lỗi dễ và bắt mã `2627`/`547` ở Backend. |
| `COLLATE Latin1_General_BIN2` | So sánh nhị phân chính xác ký tự `0-9`, `A-Z`, `a-z` trong `CK_Customers_IdentityFormat`, tránh sai lệch của collation tiếng Việt không phân biệt hoa thường. |
| Filtered Unique Index (`WHERE Email IS NOT NULL`) | Ép `Email` không trùng khi có giá trị, nhưng vẫn cho phép nhiều khách cùng để `Email = NULL`. |
| `ISNULL(x, 0)` | Đổi `NULL` thành `0` khi đơn chưa có phòng hoặc chưa có dịch vụ, tránh `TotalAmount` bị `NULL`. |
| `CAST(... AS DECIMAL(14,2))` | Ép kiểu số thập phân cố định khi nhân/chia tiền, tránh tràn số hoặc mất phần lẻ. |
| `ROW_NUMBER() OVER (ORDER BY ...)` | Đánh số thứ tự tạm thời (1..25 cho khách, 1..18 cho dịch vụ) để ghép đúng ID khi seed dữ liệu mẫu. |
| `WITH ... AS` (CTE) | Tạo bảng tạm trong 1 câu truy vấn để gom nhóm riêng từng nhánh trước khi `JOIN`. |
| `inserted` / `deleted` | 2 bảng ảo trong Trigger chứa các dòng vừa thêm/sửa (`inserted`) hoặc vừa sửa/xóa (`deleted`). |
| `UPDATE(TenCot)` | Kiểm tra trong Trigger xem cột đó có vừa bị sửa không; giúp bỏ qua khi Trigger khác chỉ cập nhật `TotalAmount`, tránh lặp vô hạn. |
| `RAISERROR(..., 16, 1)` + `ROLLBACK` | Báo lỗi nghiệp vụ mức 16 (lỗi người dùng) và hủy giao dịch ngay tại SQL Server. |
| `BEGIN TRAN ... COMMIT` | Bọc khối lệnh seed 40 đơn hoặc đặt phòng nhiều dòng: thành công hết mới lưu, lỗi 1 dòng thì hủy cả khối. |
| `LEFT JOIN ... ON` vs `WHERE` | Điều kiện lọc bảng bên phải (như `Status <> 'Cancelled'`) phải đặt ở `ON`; đặt ở `WHERE` sẽ biến `LEFT JOIN` thành `INNER JOIN` và làm mất dòng chưa có giao dịch. |
| `NOT EXISTS` | Kiểm tra không tồn tại bản ghi trùng lịch/điều kiện; an toàn với `NULL` hơn `NOT IN`. |
| `COUNT(DISTINCT col)` | Đếm số mã đơn không trùng khi `JOIN` với nhiều phòng. |
| `GROUP BY ... HAVING` | `WHERE` lọc từng dòng trước khi gom nhóm; `HAVING` lọc kết quả tổng hợp (`COUNT`, `SUM`) sau khi gom nhóm. |

### 3. Con số đối chiếu cần nhớ khi vấn đáp
- Schema: 8 bảng chuẩn 3NF, 59 cột (gồm 9 cột vận hành mở rộng), 56 ràng buộc đặt tên (`PK_`, `FK_`, `UQ_`, `CK_`, `DF_`), 1 Filtered Unique Index (`UQ_Customers_Email`), 4 Views, 2 Stored Procedures, 1 Scalar Function, 4 Triggers.
- Dữ liệu mẫu (mô phỏng học thuật): 5 `Users` (`admin`, `letan1`..`letan4`), 5 `RoomTypes`, 20 `Rooms` (tầng 1 đến 4; `Available=14`, `Occupied=3`, `Cleaning=2`, `Maintenance=1`; phòng `404`, `405` chưa đặt), 25 `Customers` (21 `CCCD` Việt Nam, 4 `Passport` quốc tế; ID `23..25` chưa đặt), 18 `Services` (ID `17..18` chưa dùng), 40 `Bookings` (37 đơn hợp lệ, 3 đơn `Cancelled`; 59 `BookingRooms`; 66 `BookingServices`).
- Doanh thu 2026: 37 đơn hợp lệ (`Status <> N'Cancelled'`) đạt `500.905.000 VNĐ` (tiền phòng `418.050.000 VNĐ` + dịch vụ `82.855.000 VNĐ`; đã thu `393.685.000 VNĐ`, chưa thu `107.220.000 VNĐ` gồm 2 đơn `CheckedIn` `50.640.000 VNĐ` và 3 đơn `Confirmed` `56.580.000 VNĐ`). Loại 3 đơn `Cancelled` (`7.150.000 VNĐ`).

## Phần 1: Nguyễn Ngọc Minh (`24080439`)

### 1. File khởi tạo `database/01_part1_master_rooms.sql`
- Bảo vệ chống xóa nhầm (`01_part1` dòng 26-33, `01_part2` dòng 11-17): Nếu các bảng giao dịch đã tồn tại thì dùng `RAISERROR` + `SET NOEXEC ON` (và `SET NOEXEC OFF` ở cuối file) để chặn toàn bộ các batch phía sau khi chạy nhầm lại trong SSMS.
- 3 bảng gốc:
  - `dbo.Users`: Lưu tài khoản `Admin`/`Staff`, mật khẩu đã băm bằng `bcryptjs`, cờ `IsActive` (`BIT`, mặc định `1`) để khóa tài khoản thay vì xóa.
  - `dbo.RoomTypes`: Lưu `BasePrice > 0`, `MaxGuests` (`1..20`), `AreaSqm` (`10..500`), `BedSummary` (mô tả giường).
  - `dbo.Rooms`: Lưu 20 phòng (`101..405`), `FK_Rooms_RoomTypes`, trạng thái `CHECK IN ('Available', 'Occupied', 'Cleaning', 'Maintenance')`.
- Nạp 20 phòng bằng `VALUES` + `INNER JOIN`: Bảng ảo `v` gõ tên hạng phòng (`N'Deluxe View Hồ'`), sau đó `JOIN` với `dbo.RoomTypes` để tự lấy đúng `RoomTypeID` mà không phải đoán ID cứng.
- Hàm `dbo.fn_CalculateNights(@CheckInDate, @CheckOutDate)`: Dùng `DATEDIFF(DAY, ...)`, nếu `< 1` hoặc `NULL` thì ép về `1` đêm để tính tiền phòng tối thiểu 1 đêm.
- View `dbo.vw_RoomOverview`: Ghép sẵn `Rooms` và `RoomTypes` để Frontend/API lấy đủ số phòng, tầng, giá gốc, diện tích, giường, sức chứa trong 1 lần `SELECT`.

### 2. Cách giải 3 câu truy vấn (`database/04_queries_minh.sql`)
- `Q08` (Thống kê theo tầng): `INNER JOIN Rooms` với `RoomTypes`, `GROUP BY r.Floor`. Đếm tổng phòng bằng `COUNT(r.RoomID)`, đếm phòng sẵn sàng bằng tổng có điều kiện `SUM(CASE WHEN r.Status = N'Available' THEN 1 ELSE 0 END)`, lấy `MIN`, `MAX`, `AVG` giá niêm yết. Kết quả: 4 tầng (Tầng 1 đến 4).
- `Q03` (Đếm đơn hợp lệ theo từng phòng): Bắt đầu từ `Rooms` dùng `LEFT JOIN BookingRooms` rồi `LEFT JOIN Bookings` với điều kiện `AND b.Status <> N'Cancelled'` đặt ngay trong `ON` (để phòng chưa có đơn vẫn hiện `0` thay vì mất khỏi bảng). Đếm bằng `COUNT(DISTINCT b.BookingID)`. Kết quả: 20 phòng (`403` cao nhất với 7 đơn, `404` và `405` là `0`).
- `Q11` (Tìm phòng chưa có đơn hợp lệ): Tạo subquery `ab` lấy `DISTINCT RoomID` từ các đơn `Status <> N'Cancelled'`, `LEFT JOIN` từ `Rooms` sang `ab`, rồi lọc `WHERE ab.RoomID IS NULL`. Kết quả: 2 phòng `404` và `405`.

### 3. Câu hỏi vấn đáp thường gặp cho Minh
1. Vì sao `Rooms` không lưu thẳng `BasePrice` và `TypeName`?
   Tránh lặp lại dữ liệu ở 20 dòng và tránh phụ thuộc bắc cầu `RoomID -> RoomTypeID -> BasePrice`, đạt chuẩn 3NF.
2. Tại sao `Q03` phải dùng `COUNT(DISTINCT b.BookingID)`?
   Để đếm chính xác số đơn theo phòng, tránh đếm nhầm dòng `NULL` hoặc bản ghi trùng nếu mở rộng join thêm bảng khác.
3. Tại sao `fn_CalculateNights` ép tối thiểu bằng 1?
   Nghiệp vụ khách sạn tính tối thiểu 1 đêm kể cả khi dữ liệu biên có chênh lệch giờ, đồng thời tránh nhân tiền phòng với `0`.

## Phần 2: Ngô Hải Đăng (`24080381`)

### 1. File khởi tạo `database/01_part2_customers_services.sql` & View hồ sơ
- Bảng `dbo.Customers`:
  - Hỗ trợ 3 loại giấy tờ qua `IdType` (`CCCD`, `CMND`, `Passport`) và `Nationality` (mặc định `N'Việt Nam'`).
  - `CK_Customers_IdentityFormat`: Dùng `COLLATE Latin1_General_BIN2` để ép `CCCD` đúng 12 chữ số (`NOT LIKE N'%[^0-9]%'`), `CMND` đúng 9 chữ số, `Passport` 6 đến 15 ký tự chữ/số không dấu.
  - Filtered Unique Index `UQ_Customers_Email`: `CREATE UNIQUE NONCLUSTERED INDEX ... WHERE Email IS NOT NULL` giúp không trùng email nhưng nhiều khách không có email (`NULL`) vẫn lưu được bình thường.
- Bảng `dbo.Services`: Lưu 18 dịch vụ thuộc 5 nhóm, có `UnitPrice >= 0` và `IsActive` (`BIT`) để ngưng phục vụ mà không cần xóa mất lịch sử hóa đơn.
- Dữ liệu mẫu cố ý: 25 khách (khách ID `23..25` chưa có đơn để kiểm tra `Q10`; 4 khách quốc tế Pháp/Nhật/Hàn/Anh dùng `Passport`), 18 dịch vụ (dịch vụ ID `17..18` chưa dùng để kiểm tra `Q12`).
- View `dbo.vw_CustomerServiceProfile` (trong `database/02_views_reports.sql`): Không `JOIN` thẳng `Customers -> Bookings -> BookingServices` vì 1 khách có nhiều đơn và nhiều dịch vụ sẽ làm `SUM(b.TotalAmount)` bị nhân lên nhiều lần. View tách 2 subquery `ba` (tổng đơn + tổng chi tiêu theo khách) và `sa` (tổng số lần/số lượng/tiền dịch vụ theo khách), sau đó `LEFT JOIN` vào `Customers` để giữ đủ 25 khách.

### 2. Cách giải 3 câu truy vấn (`database/04_queries_dang.sql`)
- `Q02` (Lịch sử dùng dịch vụ): `INNER JOIN` 4 bảng `BookingServices -> Bookings -> Customers -> Services`. Dùng `bs.UnitPrice` (giá lịch sử tại lúc dùng) nhân `bs.Quantity` để ra `ServiceLineTotal`, sắp xếp mới nhất theo `bs.UsedAt DESC`. Kết quả: 66 dòng.
- `Q10` (Khách chưa có đơn hợp lệ): `Customers LEFT JOIN Bookings` với điều kiện `AND b.Status <> N'Cancelled'` đặt trong `ON`, sau đó lọc `WHERE b.BookingID IS NULL`. Nếu đặt `Status <> N'Cancelled'` trong `WHERE`, SQL sẽ loại luôn các dòng `NULL` (biến thành `INNER JOIN`) và trả về 0 khách. Kết quả: 3 khách (ID `23`, `24`, `25`).
- `Q12` (Dịch vụ chưa từng dùng): `Services LEFT JOIN BookingServices` theo `ServiceID`, lọc `WHERE bs.BookingServiceID IS NULL`. Kết quả: 2 dịch vụ (ID `17`, `18`).

### 3. Câu hỏi vấn đáp thường gặp cho Đăng
1. Vì sao `UQ_Customers_Email` phải dùng Filtered Index thay vì `UNIQUE` thường?
   Trong SQL Server, ràng buộc `UNIQUE` thường chỉ cho phép tối đa 1 dòng `NULL`; `WHERE Email IS NOT NULL` cho phép nhiều khách bỏ trống email mà không báo lỗi trùng.
2. Vì sao `Q02` lấy `bs.UnitPrice` thay vì `s.UnitPrice`?
   `bs.UnitPrice` là đơn giá chốt tại thời điểm khách gọi dịch vụ; nếu sau này khách sạn tăng giá trong bảng `Services`, lịch sử hóa đơn cũ không bị đổi sai.
3. Nếu khách từng đặt 1 đơn nhưng đã `Cancelled`, `Q10` có liệt kê không?
   Có, vì điều kiện `b.Status <> N'Cancelled'` nằm trong `ON` nên đơn hủy không được ghép vào, `b.BookingID` vẫn là `NULL`.

## Phần 3: Nguyễn Tiến Anh (`24080377`)

### 1. File khởi tạo `database/01_part3_bookings.sql`
- Cơ chế dừng an toàn khi thiếu bảng: Nếu thiếu bảng của Phần 1/2 hoặc chưa đủ 25 khách / 18 dịch vụ, script bật `SET NOEXEC ON` để SQL Server chỉ kiểm tra cú pháp mà không thực thi các batch phía dưới, đến cuối file mới `SET NOEXEC OFF`.
- 3 bảng giao dịch:
  - `dbo.Bookings` (Master): Lưu khách hàng, nhân viên tạo, ngày nhận/trả (`CK_Bookings_Dates`: `CheckOutDate > CheckInDate`), `GuestCount`, `BookingSource`, `Status`, `PaymentStatus`, `PaymentMethod`, `TotalAmount`, `CheckedInAt`, `CheckedOutAt`.
  - `CK_Bookings_PaymentSync`: Ép `Unpaid` thì `PaymentMethod IS NULL`, còn `Paid` thì `PaymentMethod IS NOT NULL`.
  - `dbo.BookingRooms` (Detail N-N): Khóa chính kép `(BookingID, RoomID)` để 1 phòng không xuất hiện 2 lần trong cùng đơn; lưu `PricePerNight`.
  - `dbo.BookingServices` (Detail N-N): Dùng khóa chính tự tăng `BookingServiceID` vì 1 đơn có thể gọi cùng 1 dịch vụ nhiều lần ở các thời điểm `UsedAt` khác nhau.
- 3 Index (`IX_BookingRooms_RoomID`, `IX_BookingServices_BookingID`, `IX_Bookings_Dates`): Tăng tốc kiểm tra phòng trống và tính tổng dịch vụ theo đơn.
- Stored Procedure `dbo.sp_RecalculateBookingTotal(@BookingID)`: Tính `TotalAmount = fn_CalculateNights * SUM(PricePerNight) + SUM(Quantity * UnitPrice)` cho 1 đơn, bọc `ISNULL(..., 0)` để đơn không có dịch vụ không bị `NULL`.
- 4 Triggers viết theo tập hợp (Set-Based, xử lý nhiều dòng cùng lúc):
  - `trg_BookingRooms_CheckOverlap` (`AFTER INSERT, UPDATE` trên `BookingRooms`): Kiểm tra 2 việc: (1) Trùng lịch với đơn `Confirmed`/`CheckedIn` khác theo công thức `newB.CheckInDate < otherB.CheckOutDate AND newB.CheckOutDate > otherB.CheckInDate` (cho phép khách mới nhận đúng ngày khách cũ trả); (2) Tổng `GuestCount` của đơn không vượt quá `SUM(rt.MaxGuests)` của các phòng trong đơn. Nếu vi phạm thì `RAISERROR` và `ROLLBACK TRANSACTION`.
  - `trg_BookingItems_UpdateTotal` (`AFTER INSERT, UPDATE, DELETE` trên `BookingRooms`) và `trg_BookingItems_UpdateTotal_Services` (`AFTER INSERT, UPDATE, DELETE` trên `BookingServices`): Gom các `BookingID` từ `inserted UNION deleted` rồi `UPDATE` lại `Bookings.TotalAmount` trực tiếp cho tất cả đơn bị ảnh hưởng.
  - `trg_Bookings_UpdateDatesOrStatus` (`AFTER UPDATE` trên `Bookings`): Dòng đầu kiểm tra `IF NOT (UPDATE(CheckInDate) OR UPDATE(CheckOutDate) OR UPDATE(Status) OR UPDATE(GuestCount)) RETURN;` để không chạy lại khi Trigger khác cập nhật `TotalAmount`. Khi đổi ngày/trạng thái thì kiểm tra lại trùng lịch và sức chứa, nếu đổi ngày thì tính lại `TotalAmount`.
- Nạp 40 đơn mẫu trong `BEGIN TRANSACTION ... COMMIT`: Dùng biến bảng `@B`, nối với `ROW_NUMBER()` của `Customers` và `Users` để tạo 40 đơn (`HK2026-0001` đến `HK2026-0040`), rồi chèn `BookingRooms` (lấy `BasePrice` làm `PricePerNight`) và `BookingServices` (lấy `UnitPrice`). Trigger tự tính `TotalAmount` cho cả 40 đơn.

### 2. Cách giải 3 câu truy vấn (`database/04_queries_tienanh.sql`)
- `Q01` (Chi tiết đơn đặt 6 bảng): `INNER JOIN` 6 bảng `Bookings -> Customers -> Users -> BookingRooms -> Rooms -> RoomTypes`, gọi `dbo.fn_CalculateNights` tính số đêm. Kết quả: 59 dòng phòng đặt.
- `Q06` (Tìm phòng trống theo khoảng ngày): Lọc phòng không `Maintenance` (`r.Status <> N'Maintenance'`) và dùng `NOT EXISTS` loại các phòng đang nằm trong đơn `Confirmed`/`CheckedIn` có ngày giao với `[@From, @To)` theo đúng công thức `b.CheckInDate < @To AND b.CheckOutDate > @From`. Với `09/12` đến `11/12/2026`, kết quả: 13 phòng trống.
- `Q07` (Khách chi vượt mức trung bình): Trong `HAVING SUM(b.TotalAmount) > (...)`, subquery bên trong (`t`) tính tổng chi tiêu của từng khách (`GROUP BY b2.CustomerID`, loại đơn `Cancelled`), subquery bên ngoài lấy `AVG(t.CustomerTotal)` làm ngưỡng trung bình toàn khách sạn. Kết quả: 10 khách hàng.

### 3. Câu hỏi vấn đáp thường gặp cho Tiến Anh
1. Vì sao điều kiện chống trùng lịch dùng `<` và `>` chứ không dùng `<=` và `>=`?
   Vì khách A trả phòng sáng ngày 10/12 và khách B nhận phòng chiều ngày 10/12 là hợp lệ (`CheckOut = CheckIn`), nếu dùng `<=` sẽ chặn nhầm.
2. Vì sao `trg_BookingRooms_CheckOverlap` chỉ gắn `AFTER INSERT, UPDATE` mà không gắn `DELETE`?
   Để API `PUT /api/bookings/:id` xóa danh sách phòng cũ rồi chèn danh sách phòng mới trong cùng transaction mà không bị chặn sức chứa giữa chừng.
3. Khi chèn đơn nhiều phòng có `GuestCount` lớn hơn `MaxGuests` của 1 phòng, vì sao phải chèn trong 1 câu `INSERT` nhiều dòng?
   Vì Trigger chạy sau mỗi câu `INSERT`; nếu chèn từng phòng một, phòng đầu tiên chưa đủ tổng sức chứa sẽ bị rollback ngay.

## Phần 4: Quách Lê Việt Bách (`24080426`)

### 1. File báo cáo `database/02_views_reports.sql`
- `dbo.vw_BookingInvoiceDetail`: Nối `Bookings`, `Customers`, `Users` để trang in hóa đơn A4 (`/invoice.html`) đọc đủ thông tin khách (`IdType`, `IdentityNumber`, `Nationality`), nguồn đặt, phương thức thanh toán, giờ nhận/trả thực tế và số đêm.
- `dbo.vw_RevenueSummary` (Dual CTE chống nhân bản ghi):
  - Nếu nối thẳng `Bookings` với `BookingRooms` (2 phòng) và `BookingServices` (3 dịch vụ), mỗi đơn thành `2 × 3 = 6` dòng, khiến `SUM(TotalAmount)` bị nhân 6 lần.
  - Giải pháp: Tạo 2 CTE riêng `RoomAgg` (gom tiền phòng theo `BookingID`) và `ServiceAgg` (gom tiền dịch vụ theo `BookingID`), rồi `LEFT JOIN` cả 2 CTE này vào `Bookings`, lọc `WHERE b.Status <> N'Cancelled'`. Mỗi đơn giữ đúng 1 dòng.
- `dbo.sp_GetRevenueReport(@FromDate, @ToDate, @PeriodType, @RoomTypeID)`:
  - Chuẩn hóa `@PeriodType` (`day`, `month`, `quarter`, `year`), sai thì `RAISERROR`.
  - Lọc `@FromDate`/`@ToDate` theo `CheckInDate`; nếu truyền `@RoomTypeID` thì dùng `EXISTS` kiểm tra đơn có phòng thuộc hạng đó để không làm nhân dòng kết quả.
  - Dùng `CASE @NormalizedPeriod` tạo `PeriodKey` (để `ORDER BY` đúng thứ tự thời gian) và `PeriodLabel` (hiển thị như `Tháng 11/2026`), sau đó `GROUP BY` tính `COUNT(*) AS BookingCount`, `SUM(fb.RoomRevenue) AS RoomRevenue`, `SUM(fb.ServiceRevenue) AS ServiceRevenue`, `SUM(fb.TotalAmount) AS TotalRevenue`, `AVG(fb.TotalAmount) AS AvgBookingValue`.

### 2. Cách giải 3 câu truy vấn (`database/04_queries_bach.sql`)
- `Q04` (Khách thân thiết): `Customers INNER JOIN Bookings`, bỏ đơn `Cancelled` ở `WHERE`, `GROUP BY` theo khách và lọc `HAVING COUNT(b.BookingID) >= 2 AND SUM(b.TotalAmount) >= 5000000`. Kết quả: 11 khách.
- `Q05` (Các tháng doanh thu > 20 triệu): Đọc từ `dbo.vw_RevenueSummary`, `GROUP BY` theo năm/tháng (`CONVERT(VARCHAR(7), v.CheckInDate, 23)`), lọc `HAVING SUM(v.TotalAmount) > 20000000`. Kết quả: 8 tháng (cao nhất Tháng 11/2026: `95.250.000 VNĐ`).
- `Q09` (Tổng hợp 4 quý năm 2026): Đọc từ `dbo.vw_RevenueSummary`, dùng `DATEPART(QUARTER, v.CheckInDate)` gom thành 4 quý. Tổng cả 4 quý: 37 đơn, `500.905.000 VNĐ` (Quý IV cao nhất: `212.910.000 VNĐ`).

### 3. Câu hỏi vấn đáp thường gặp cho Bách
1. Doanh thu báo cáo (`500.905.000 VNĐ`) khác gì với `SUM(TotalAmount)` của cả 40 đơn (`508.055.000 VNĐ`)?
   Chênh `7.150.000 VNĐ` là 3 đơn `Cancelled` (đơn số 7, 15, 26 vào tháng 2, 5, 8) bị loại ở `vw_RevenueSummary`.
2. Vì sao `RESTORE DATABASE` phải kết nối vào `master` và gọi `resetPool()`?
   Không thể tự phục hồi một DB khi đang mở kết nối tới chính nó; Backend mở kết nối vào `master`, chạy `SET SINGLE_USER WITH ROLLBACK IMMEDIATE -> RESTORE WITH REPLACE -> SET MULTI_USER`, rồi gọi `resetPool()` để tạo lại pool mới thay cho các socket cũ đã bị ngắt.
3. Khi lọc `@RoomTypeID` trong `sp_GetRevenueReport`, đơn có 2 hạng phòng khác nhau xử lý thế nào?
   `EXISTS` trả về đơn đó khi có ít nhất 1 phòng thuộc `@RoomTypeID`, nên tổng doanh thu hiển thị là của cả đơn; giao diện `/reports.html` có ghi chú rõ quy ước này ngay dưới bộ lọc.
