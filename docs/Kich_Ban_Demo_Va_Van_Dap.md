# Kịch bản Demo 10 phút và Bộ câu hỏi Vấn đáp

Tài liệu hỗ trợ 4 thành viên trình bày trực tiếp hệ thống **Quản lý Quầy Lễ tân Khách sạn Hoàn Kiếm Heritage** và đồng bộ phần cập nhật vào báo cáo Word.

---

## 1. Kịch bản Demo trực tiếp (10 phút · 4 thành viên)

### Chuẩn bị trước giờ bảo vệ (2 phút)
1. Bật SQL Server Service (Windows `MSSQLSERVER` hoặc macOS Docker container).
2. Bấm đúp `reset-db.bat` (hoặc chạy `npm.cmd run db:init`) để đưa CSDL về trạng thái sạch ban đầu, rồi chạy `npm.cmd test` kiểm tra nhanh.
3. Bấm đúp `start.bat` (hoặc chạy `npm.cmd run dev`) để mở giao diện tại `http://localhost:3000`.

### Phân công trình bày

#### Phút 0:00 - 2:30 — Nguyễn Ngọc Minh (Phần 1: Kiến trúc, Phân quyền, Phòng & Dashboard)
1. Mở `/login.html`: giải thích kiến trúc **8 bảng 3NF** trên SQL Server và cơ chế đăng nhập session + `bcryptjs` (không dùng ORM).
2. Bấm điền nhanh tài khoản `admin` / `Admin@123`, đăng nhập vào `/dashboard.html`:
   - Giới thiệu **Sơ đồ phòng 4 tầng (Tầng 1 đến Tầng 4)** hiển thị màu trạng thái trực quan (`Available`, `Occupied`, `Cleaning`, `Maintenance`), danh sách đơn cần xử lý trong ngày và biểu đồ doanh thu 6 tháng gần nhất.
3. Vào `/rooms.html`:
   - Chuyển đổi qua lại giữa **Sơ đồ tầng** và **Dạng bảng**.
   - Mở modal **Hạng phòng**, chỉ rõ hai cột thực tế `AreaSqm` (m²) và `BedSummary` (cấu hình giường).
4. Vào `/users.html` (chỉ Admin thấy trên menu):
   - Tạo nhanh 1 tài khoản thử nghiệm hoặc giới thiệu chức năng khóa/mở khóa (`IsActive`) và modal **Đổi mật khẩu** ở góc dưới Sidebar.

#### Phút 2:30 - 5:00 — Ngô Hải Đăng (Phần 2: Khách hàng quốc tế & Dịch vụ)
1. Mở `/customers.html`:
   - Tìm từ khóa `Nhật` hoặc `Hàn` để lọc khách du lịch quốc tế (`IdType = Passport`, `Nationality`).
   - Mở **Thêm khách hàng**, đổi loại giấy tờ giữa `CCCD` (12 số), `CMND` (9 số) và `Passport` (6–15 ký tự) để minh họa nhãn và ràng buộc `CK_Customers_IdentityFormat` đồng bộ từ giao diện đến SQL Server.
   - Bấm **Chi tiết** của một khách có nhiều đơn để xem huy hiệu **Khách thân thiết (VIP)**, tổng chi tiêu (tính từ `vw_CustomerServiceProfile` và bảng `Bookings`) và nút **+ Đặt phòng**.
2. Mở `/services.html`:
   - Bấm các chip lọc nhóm dịch vụ (`Ăn uống`, `Vận chuyển`, `Giặt là`, `Spa & Thư giãn`, `Tour`).

#### Phút 5:00 - 7:30 — Nguyễn Tiến Anh (Phần 3: Quy trình Đặt phòng, Walk-in & Housekeeping)
1. Từ `/rooms.html` (hoặc `/dashboard.html`), bấm **+ Đặt phòng** ngay trên một ô phòng `Available` để chuyển sang `/booking-form.html?roomId=...` (tự điền phòng).
2. Trên `/booking-form.html`:
   - Dùng ô **tìm nhanh khách hàng** hoặc bấm **+ Khách mới** ngay trong form.
   - Thử nhập `GuestCount` lớn hơn tổng `MaxGuests` của phòng đang chọn để thấy cảnh báo sức chứa (`Capacity`) và giải thích kiểm tra 2 lớp (API + `trg_Bookings_UpdateDatesOrStatus`).
   - Chọn nguồn `BookingSource` (`WalkIn` / `OTA`), bấm chip gắn nhanh yêu cầu đặc biệt, chọn thêm 1 dịch vụ và bấm **Lưu & Check-in ngay**.
   - Giải thích giao dịch (`sql.Transaction`) chèn `Bookings`, `BookingRooms` (đóng băng `PricePerNight`), `BookingServices` (đóng băng `UnitPrice`), set `CheckedInAt`, đổi phòng sang `Occupied` và Trigger tự tính `TotalAmount`.
3. Sang `/bookings.html`:
   - Bấm **Check-out** trên đơn `CheckedIn`, chọn hình thức thanh toán (`Cash` / `Transfer` / `Card`).
   - Mở lại `/rooms.html` chứng minh phòng vừa Check-out đã tự động chuyển sang **`Cleaning`** (Đang dọn), sau đó bấm **Đã dọn xong** để trả phòng về **`Available`**.

#### Phút 7:30 - 10:00 — Quách Lê Việt Bách (Phần 4: Báo cáo, Hóa đơn VietQR, Sao lưu & Test)
1. Mở `/reports.html`:
   - Chọn khoảng ngày và nhóm theo tháng để xem biểu đồ Chart.js, bảng doanh thu, Top phòng/dịch vụ hiệu quả và bấm **Xuất CSV** (có UTF-8 BOM nên mở Excel không lỗi font tiếng Việt).
2. Mở `/invoice.html` (từ nút **Hóa đơn** của đơn vừa Check-out):
   - Chỉ rõ đầy đủ thông tin mới (`IdType`, `Nationality`, `GuestCount`, `BookingSource`, `AreaSqm`, `BedSummary`, `CheckedInAt`, `CheckedOutAt`, `PaymentMethod`) và khối **VietQR** tự điền số tiền + mã đơn. Bấm **In / Lưu PDF** xem preview trang A4.
3. Mở `/backup.html`:
   - Tạo nhanh 1 bản `.bak` (`BACKUP DATABASE`), giải thích cơ chế `SINGLE_USER WITH ROLLBACK IMMEDIATE` + `resetPool()` khi phục hồi.
4. Chuyển sang terminal chạy `npm test` (hoặc trình bày kết quả test vừa chạy trước đó) cho thấy toàn bộ kiểm thử SQL, API, phân quyền và Backup/Restore đều đạt 100%.

---

## 2. Bộ 12 câu hỏi vấn đáp và gợi ý trả lời

1. **Vì sao nhóm giữ nguyên 8 bảng mà không tách thêm bảng `Payments` hay `HousekeepingLogs`?**
   - Hệ thống đã tách đạt **3NF** ở cả 8 bảng (tách `RoomTypes` khỏi `Rooms` bỏ phụ thuộc bắc cầu; tách `BookingRooms` và `BookingServices` cho hai quan hệ N-N và đóng băng giá lịch sử).
   - Ở quy mô quầy lễ tân 20 phòng thanh toán 1 lần khi Check-out, thêm `PaymentMethod`, `CheckedInAt`, `CheckedOutAt` ngay trên `Bookings` giải quyết trọn vẹn nghiệp vụ mà không gây phân mảnh truy vấn hoặc phá vỡ phạm vi 8 bảng đã chốt. Nếu mở rộng cho phép đặt cọc nhiều đợt, mới tách bảng `Payments`.

2. **Tại sao `BookingRooms` và `BookingServices` phải lưu lại `PricePerNight` và `UnitPrice` dù `RoomTypes` và `Services` đã có giá?**
   - Đó là giá tại thời điểm giao dịch (price snapshot). Khi quản trị viên tăng giá phòng hoặc giá buffet vào mùa cao điểm, các hóa đơn đã lập trước đó không bị đổi tổng tiền sai lệch.

3. **Tại sao `BookingRooms` dùng khóa chính kép `(BookingID, RoomID)` còn `BookingServices` dùng khóa chính tự tăng `BookingServiceID`?**
   - Trong một đơn đặt phòng, một phòng cụ thể (`302`) chỉ xuất hiện một lần. Ngược lại, khách có thể gọi cùng một dịch vụ nhiều lần ở các thời điểm khác nhau (ví dụ hai lần gọi nước suối vào ngày hôm trước và hôm sau), nên `BookingServices` cần khóa giả `BookingServiceID` để phân biệt từng lần phát sinh theo `UsedAt`.

4. **Ràng buộc `CK_Customers_IdentityFormat` dùng `COLLATE Latin1_General_BIN2` để làm gì?**
   - Trong collation tiếng Việt không phân biệt hoa thường (`CI_AS`), một số dải ký tự mở rộng hoặc khoảng kiểm tra `[^0-9A-Za-z]` có thể match theo thứ tự bảng chữ cái ngôn ngữ thay vì mã ASCII/Unicode nhị phân. Ép `Latin1_General_BIN2` giúp kiểm tra chính xác tuyệt đối từng ký tự số `0-9` và chữ cái `A-Z`, `a-z`.

5. **Trigger trong `01_part3_bookings.sql` có xử lý đúng khi `INSERT` hoặc `UPDATE` nhiều dòng cùng lúc không?**
   - Có. Cả 4 Trigger đều viết theo chuẩn **set-based**, đọc tập dữ liệu từ bảng ảo `inserted` và `deleted`, dùng `GROUP BY` và `EXISTS`/`JOIN` thay vì dùng biến `@Id = SELECT TOP 1 ...` hay `CURSOR`. Nhờ vậy lệnh `INSERT` hạt giống 40 đơn mẫu hoặc cập nhật hàng loạt hoạt động chính xác cho mọi dòng.

6. **Hệ thống chặn quá số khách tối đa của phòng ở tầng nào?**
   - Cả 3 tầng: Frontend (`booking-form.html` hiển thị badge cảnh báo và chặn submit), Backend (`src/routes/bookings.js` cộng `SUM(rt.MaxGuests)` của các phòng trong đơn và trả HTTP 400 nếu `guestCount > totalCapacity`), và SQL Server (`trg_Bookings_UpdateDatesOrStatus` chặn mọi thao tác sửa trực tiếp trong SSMS làm `GuestCount > SUM(MaxGuests)`).

7. **Cách đồng bộ `TotalAmount` giữa chi tiết và bảng cha `Bookings` hoạt động thế nào?**
   - `dbo.sp_RecalculateBookingTotal` tính tổng `SUM(br.PricePerNight * fn_CalculateNights(b.CheckInDate, b.CheckOutDate)) + SUM(bs.Quantity * bs.UnitPrice)` từ hai bảng con rồi cập nhật lại `Bookings.TotalAmount`. Ba Trigger trên `BookingRooms`, `BookingServices` và `Bookings` gọi đúng SP này mỗi khi thêm, sửa, xóa phòng/dịch vụ hoặc đổi ngày.

8. **Câu truy vấn `Q08` ở `04_queries_minh.sql` thể hiện kỹ thuật SQL gì?**
   - `Q08` gom nhóm theo tầng (`GROUP BY r.Floor`) để tính `COUNT(r.RoomID)`, `MIN(rt.BasePrice)`, `AVG(rt.BasePrice)`, `MAX(rt.BasePrice)`, `AVG(rt.AreaSqm)` và `SUM(rt.MaxGuests)`, kết hợp `HAVING COUNT(r.RoomID) >= 1` để phản ánh mặt bằng giá và sức chứa từng tầng (tầng 1 đến tầng 4).

9. **Các câu `Q10`, `Q11`, `Q12` sử dụng những kỹ thuật SQL nào?**
   - `Q10` dùng `LEFT JOIN` kèm điều kiện `b.BookingID IS NULL` để tìm khách hàng chưa từng đặt phòng.
   - `Q11` dùng Subquery lồng để tìm phòng đắt nhất (`BasePrice = (SELECT MAX(BasePrice) FROM dbo.RoomTypes)`).
   - `Q12` dùng CTE kết hợp `NOT EXISTS` để đối chiếu số lượt dịch vụ phát sinh và tìm các dịch vụ chưa được đặt trong khoảng thời gian báo cáo.

10. **Backend chống SQL Injection ra sao khi `ORDER BY` và bộ lọc là động?**
    - Toàn bộ giá trị người dùng đưa vào `WHERE` đều bind qua `.input(name, sql.Type, value)` của driver `mssql`. Với `ORDER BY` và tên cột tìm kiếm không thể truyền bằng tham số SQL, API ánh xạ qua **allowlist** (`const SORT_MAP = { ... }`) và chỉ chọn chuỗi SQL hằng số đã định nghĩa sẵn.

11. **Điều gì xảy ra nếu `RESTORE DATABASE` chạy khi Express server vẫn giữ pool kết nối cũ?**
    - Nếu chỉ phục hồi rồi dùng lại `ConnectionPool` cũ, `mssql` có thể giữ socket đã bị `SET SINGLE_USER WITH ROLLBACK IMMEDIATE` ngắt. Vì vậy `src/config/db.js` cung cấp `resetPool()`, và `POST /api/backup/restore` gọi `await resetPool()` ngay sau khi đưa DB về `MULTI_USER` để lần query tiếp theo mở pool mới hoàn toàn.

12. **Bộ `npm test` kiểm tra những gì?**
    - Kiểm tra cú pháp JS (`node --check`) và biên dịch script trên toàn bộ 11 trang HTML (`vm.Script`), kiểm toán cấu trúc CSDL sống (8 bảng, 9 cột mới, 4 Views, 2 SPs, 4 Triggers, đối chiếu doanh thu 4 nguồn bằng nhau, thử vi phạm CHECK/Trigger trong `ROLLBACK`), khởi chạy server cô lập ở cổng `3099` để test HTTP 200/401/403, SQLi, UTF-8 BOM CSV, CRUD Users, luồng `Walk-in -> Cleaning -> Available` và vòng lặp `Backup -> Restore`.

---

## 3. Phần bổ sung để copy-paste vào Báo cáo Word (18 trang)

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
1. **Ràng buộc `CK_Customers_IdentityFormat`:** Kiểm tra định dạng `IdentityNumber` tương ứng với `IdType` bằng `COLLATE Latin1_General_BIN2` (`CCCD` đúng 12 chữ số, `CMND` đúng 9 chữ số, `Passport` 6–15 ký tự chữ/số).
2. **Hợp nhất 4 Views vào pha khởi tạo:** Đưa `vw_CustomerServiceProfile` từ `database/04_queries_dang.sql` vào `database/02_views_reports.sql` để nhóm chỉ cần chạy 4 file cài đặt (`01_part1`, `01_part2`, `01_part3`, `02_views_reports`) trước khi chạy kiểm thử các file `04_queries_*.sql`.
3. **Cập nhật `Q08` (`database/04_queries_minh.sql`):** Thống kê phòng theo từng tầng (`GROUP BY r.Floor`) gồm giá thấp nhất, giá trung bình, giá cao nhất, diện tích trung bình và tổng sức chứa tối đa của mỗi tầng.
