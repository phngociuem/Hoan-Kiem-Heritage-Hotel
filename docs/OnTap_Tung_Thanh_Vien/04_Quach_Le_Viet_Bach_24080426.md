# Tài liệu Ôn tập Bảo vệ: Quách Lê Việt Bách (`24080426`)

Vai trò: Thành viên Phần 4 (`docs/g2_erd.png`, `02_views_reports.sql`, `Q04`/`Q05`/`Q09`, `/reports.html`, `/invoice.html`, `/backup.html` và báo cáo kiểm thử `16/16`).

---

## 1. Nhớ nhanh 30 giây & Checklist 5 phút trước khi vào phòng

- **Sơ đồ ERD (`docs/g2_erd.png`):** `8 bảng chuẩn 3NF` · `59 cột` · `7 khóa ngoại` · `9 cột mở rộng (★)`. Bảng `Bookings` nằm ở trung tâm nối với `Users`, `Customers`, `BookingRooms` và `BookingServices`.
- **Con số doanh thu chuẩn (bắt buộc nhớ để đối soát):**
  - Tổng thô 40 đơn trong bảng `Bookings`: `508.055.000 VNĐ`, trong đó có **3 đơn hủy `Cancelled` = `7.150.000 VNĐ`**.
  - **Doanh thu hợp lệ báo cáo (37 đơn):** **`500.905.000 VNĐ`** (`418.050.000 VNĐ` tiền phòng chiếm `83,5%` + `82.855.000 VNĐ` dịch vụ chiếm `16,5%`).
  - Trong `500.905.000`: Đã thu **`393.685.000 VNĐ`** (32 đơn), chưa thu **`107.220.000 VNĐ`** (5 đơn). Quý IV/2026 cao nhất (`212.910.000 VNĐ`), Tháng 11/2026 cao nhất (`95.250.000 VNĐ`).
- **Kiểm thử tự động:** `npm.cmd test` chạy **16/16 nhóm PASS (100%)** trên SQL Server thật và server thử nghiệm cổng `3099`.

**Checklist 5 phút trước giờ G:**
1. Xác nhận `reset-db.bat` + `npm.cmd test` đạt xanh `16/16` (đặc biệt nhớ hai mã đơn demo hóa đơn: `HK2026-0040` chưa thanh toán và `HK2026-0035` đã thanh toán).
2. Mở sẵn terminal ở thư mục dự án để cuối buổi demo bấm hiện kết quả `npm.cmd test`.

---

## 2. Nội dung thuyết trình Slide của bạn (Dạng BẢNG Song ngữ Anh - Việt)

Bạn phụ trách **3 slide: Slide 4, Slide 8 và Slide 12**.

| Slide | Tiếng Anh (Đọc to) | Nghĩa tiếng Việt | Chỉ tay & Chuyển mic (EN) |
| :--- | :--- | :--- | :--- |
| **Slide 4**<br>*(3. 8-Table ERD)*<br>**Nói sau Slide 3 của Đăng** | This is our 8-table Entity-Relationship Diagram with 59 columns and 7 foreign keys. The Bookings table sits in the center, linking Users, Customers, BookingRooms, and BookingServices. Every table, key, and the 9 starred operational columns match our Data Dictionary and SQL Server 100%. | Đây là sơ đồ Thực thể - Liên kết gồm 8 bảng, 59 cột và 7 khóa ngoại của nhóm. Bảng `Bookings` ở chính giữa kết nối `Users`, `Customers` và hai bảng chi tiết `BookingRooms`, `BookingServices`. Toàn bộ bảng, khóa và 9 cột mở rộng dấu sao khớp 100% với Từ điển Dữ liệu và SQL Server. | Chỉ vào bảng `Bookings` giữa hình `g2_erd.png`, rồi trỏ sang 2 nhánh bảng phòng và dịch vụ.<br>**Chuyển:** *"Back to Minh for Part 1: Dashboard and Rooms on Slide 5."* |
| **Slide 8**<br>*(7. Dual CTE Revenue Reports & .bak Backup)*<br>**Nói sau Slide 7 của Tiến Anh** | For Part 4, I built revenue views, stored procedures, A4 invoices, and database backup. In vw_RevenueSummary, RoomAgg and ServiceAgg run in separate CTEs before joining Bookings so multi-room bookings never double-count. Total revenue across 37 valid bookings matches 500.905 million VND. CSV exports add a UTF-8 BOM header, and restore connects to master with SINGLE_USER before resetting the pool. | Ở Phần 4, em xây dựng các View, Thủ tục báo cáo doanh thu, hóa đơn A4 và sao lưu dữ liệu. Trong `vw_RevenueSummary`, em tách riêng `RoomAgg` và `ServiceAgg` thành 2 CTE trước khi nối với `Bookings` để không nhân đôi tiền đơn nhiều phòng. Tổng doanh thu 37 đơn hợp lệ khớp `500,905` triệu đồng. File CSV xuất có UTF-8 BOM cho Excel, còn khôi phục chạy qua `master` với `SINGLE_USER` rồi gọi `resetPool()`. | Chỉ biểu đồ `/reports.html` bên trái (`500,905` triệu) và màn hình `/backup.html` bên phải.<br>**Chuyển:** *"Minh will now summarize user security and upgrades on Slide 9."* |
| **Slide 12**<br>*(11. Automated Testing - npm test)*<br>**Nói sau Slide 11 của Tiến Anh** | To verify system quality automatically before defense, npm test runs 16 test groups against live SQL Server and an isolated Express server. All 16 groups pass 100%, checking code syntax, 4-source revenue reconciliation at 500.905M VND, SQL triggers, 403 RBAC blocks across 21 Admin routes, offline vendor files, HTTP 409 guards, and full Backup/Restore. | Để kiểm tra chất lượng tự động trước bảo vệ, lệnh `npm test` chạy 16 nhóm kiểm thử trên SQL Server thật và server cô lập. Cả 16 nhóm đều đạt 100%, kiểm tra cú pháp code, đối soát doanh thu 4 nguồn tại `500,905` triệu, Trigger, chặn `403` toàn bộ 21 route Admin, thư viện offline, chặn `409` và chu trình Backup/Restore. | Chỉ thanh xanh `16 / 16 TEST GROUPS PASSED` phía trên và 4 dòng bảng kết quả.<br>**Chuyển:** *"Dang will summarize team contributions and extensions on Slide 13."* |

---

## 3. Nền tảng vỡ lòng cho người mới tinh (Ai cũng phải thuộc)

### 6 quy tắc nhập môn nhớ trong 1 câu
1. **Chuẩn 3NF là gì:** Mỗi bảng tách riêng 1 chủ thể để không lặp thông tin; trong báo cáo luôn lấy giá lịch sử đã chốt ở bảng chi tiết.
2. **Quan hệ `1-N` vs `N-N`:** `1-N` nối trực tiếp khóa ngoại; `N-N` tách qua bảng trung gian (`BookingRooms`, `BookingServices`).
3. **`View` vs `Stored Procedure` vs `Trigger`:** `View` (`vw_RevenueSummary`) là bảng ảo cộng sẵn doanh thu; `Stored Procedure` (`sp_GetRevenueReport`) là thủ tục nhận tham số ngày/kỳ để lọc báo cáo; `Trigger` tự kiểm tra ngầm lúc ghi đơn.
4. **Chống SQL Injection ở Backend:** Mọi tham số ngày (`@FromDate`, `@ToDate`), kỳ (`@PeriodType`) và mã hóa đơn đều bind qua `.input(...)`; còn phần sort dùng danh sách trắng cố định.
5. **Thứ tự chạy 4 file SQL (`1 -> 2 -> 3 -> 4`):** File `02_views_reports.sql` phải chạy cuối cùng (bước 4) vì nó đọc dữ liệu từ tất cả các bảng đã tạo ở 3 file đầu.
6. **Vì sao giữ 8 bảng mà không tách thêm `Payments` / `HousekeepingLogs`:** Ở quy mô 20 phòng thanh toán 1 lần khi Check-out, gắn `PaymentMethod` trên `Bookings` tránh làm phức tạp các View báo cáo; khi nào cần đặt cọc nhiều lần mới tách thêm bảng `Payments`.

### Từ điển 12 từ tiếng Anh hay gặp khi bảo vệ

| Thuật ngữ | Nghĩa dễ hiểu | Thuật ngữ | Nghĩa dễ hiểu |
| :--- | :--- | :--- | :--- |
| **ERD** | Sơ đồ vẽ các bảng và đường nối khóa ngoại | **Cartesian Fan-out** | Lỗi nhân chéo `M × N` dòng khi join 2 bảng con |
| **Dual CTE (`WITH`)** | Tách 2 bảng tạm gom riêng rồi mới ghép lại | **UTF-8 BOM (`\uFEFF`)** | Ký tự đầu file CSV giúp Excel mở đúng tiếng Việt |
| **EXISTS** | Kiểm tra "có tồn tại ít nhất 1 dòng" không nhân dòng | **SINGLE_USER** | Đá các kết nối cũ ra để khôi phục DB an toàn |
| **Reconciliation** | Đối soát số liệu từ nhiều nguồn phải khớp nhau 100% | **resetPool()** | Tạo lại nhóm kết nối mới sau khi Restore SQL Server |
| **Path Traversal** | Chiêu gửi `../` vào tên file để đọc trộm thư mục | **beginAtZero** | Bắt trục tung biểu đồ xuất phát từ `0` để không bóp méo |
| **Group By / Having** | Gom nhóm rồi lọc trên kết quả tổng hợp (`SUM`/`COUNT`) | **RBAC (`403`)** | Chặn nhân viên `Staff` xem báo cáo tổng hay Backup |

---

## 4. Kiến thức chuyên sâu Phần 4 của Bách

- **View `vw_RevenueSummary` & Thủ tục `sp_GetRevenueReport` (`database/02_views_reports.sql`):**
  - **Bẫy nhân dòng (`M × N`):** Nếu nối thẳng `Bookings` với 2 phòng và 3 dịch vụ, 1 đơn bị biến thành `6` dòng, làm `SUM(TotalAmount)` bị nhân lên 6 lần.
  - **Cách giải Dual CTE:** CTE `RoomAgg` gom tổng phòng theo `BookingID`; CTE `ServiceAgg` gom tổng dịch vụ theo `BookingID`; rồi `LEFT JOIN` cả hai vào `Bookings` kèm `WHERE b.Status <> N'Cancelled'`.
  - Khi `sp_GetRevenueReport` lọc theo `@RoomTypeID`, dùng **`EXISTS`** (không `JOIN` thẳng `BookingRooms`) để không nhân dòng kết quả.
- **View `vw_BookingInvoiceDetail` & Hóa đơn A4 VietQR (`/invoice.html`):**
  - Liệt kê tường minh 25 cột (bỏ qua `PasswordHash` của nhân viên). Đơn `Unpaid` như `HK2026-0040` tự sinh mã QR Vietcombank đúng số tiền; đơn `Paid` ẩn mã QR và hiện nhãn `Đã thanh toán` kèm `PaymentMethod`, `CheckedOutAt`.
- **Xuất CSV (`reports.js`) & Backup/Restore (`backup.js`, `db.js`):**
  - File CSV chèn `\uFEFF` (UTF-8 BOM) ở đầu và thêm dấu nháy tránh công thức Excel (`=`, `+`, `-`, `@`).
  - Restore kiểm tra tên file khớp `^[a-zA-Z0-9_-]+\.bak$` (chặn `../` trả `400`), mở pool tới `master`, chuyển `SINGLE_USER WITH ROLLBACK IMMEDIATE` -> `RESTORE WITH REPLACE` -> `MULTI_USER` (đặt trong `try/finally`), và cuối cùng gọi `await resetPool()`.

---

## 5. Làm chủ 12 câu truy vấn SQL (`Q01`-`Q12`)

### 5.1 Bảng tra nhanh 12 câu Q theo 5 kỹ thuật barem (4 thành viên dùng chung)

| Câu | Người làm | Kỹ thuật chính theo barem | Tóm tắt mục đích | Kết quả mẫu |
| :--- | :--- | :--- | :--- | :--- |
| **`Q01`** | Tiến Anh | **JOIN >= 3 bảng** (6 bảng) | Chi tiết đơn + khách + nhân viên + phòng + hạng phòng + số đêm | 59 dòng phòng đặt |
| **`Q02`** | Đăng | **JOIN >= 3 bảng** (4 bảng) | Lịch sử dùng dịch vụ + giá lịch sử `bs.UnitPrice` | 66 lượt dịch vụ |
| **`Q03`** | Minh | **JOIN >= 3 bảng** + Lọc trong `ON` | Đếm số đơn hợp lệ theo từng phòng (hiện cả phòng 0 đơn) | 20 phòng (P.403: 7 đơn) |
| **`Q04`** | **Bách** | **GROUP BY + HAVING** | Khách thân thiết có `>= 2` đơn và tổng chi `>= 5.000.000` | 11 khách VIP |
| **`Q05`** | **Bách** | **GROUP BY + HAVING** (trên View) | Các tháng trong năm 2026 có doanh thu `> 20.000.000` | 8 tháng (Tháng 11 đỉnh) |
| **`Q06`** | Tiến Anh | **Subquery** (`NOT EXISTS`) | Tìm phòng trống trong khoảng ngày `09/12 - 11/12/2026` | 13 phòng trống |
| **`Q07`** | Tiến Anh | **Subquery** (lồng 2 tầng `HAVING`) | Khách có tổng chi vượt mức chi tiêu trung bình 1 khách | 10 khách hàng |
| **`Q08`** | Minh | **SUM, COUNT, AVG, MAX, MIN** | Thống kê tổng phòng, phòng sẵn sàng và giá theo 4 tầng | 4 tầng, 20 phòng, 14 trống |
| **`Q09`** | **Bách** | **SUM, COUNT, AVG** (theo Quý) | Tổng hợp doanh thu 4 quý năm 2026 | 37 đơn / `500.905.000 VNĐ` |
| **`Q10`** | Đăng | **LEFT JOIN chưa hoạt động** | Khách hàng chưa có đơn hợp lệ (lọc `Cancelled` trong `ON`) | 3 khách (ID `23, 24, 25`) |
| **`Q11`** | Minh | **LEFT JOIN chưa hoạt động** | Phòng chưa từng có đơn đặt hợp lệ | 2 phòng (`404`, `405`) |
| **`Q12`** | Đăng | **LEFT JOIN chưa hoạt động** | Dịch vụ trong danh mục chưa từng được sử dụng | 2 dịch vụ (ID `17`, `18`) |

### 5.2 Giải chi tiết 3 câu SQL của Bách (`database/04_queries_bach.sql`)

- **`Q04` - Khách đặt từ 2 đơn hợp lệ & tổng chi từ 5 triệu VNĐ:**
  ```sql
  SELECT c.CustomerID, c.FullName, COUNT(b.BookingID) AS BookingCount,
         CAST(SUM(b.TotalAmount) AS DECIMAL(14,2)) AS TotalSpending
  FROM dbo.Customers c INNER JOIN dbo.Bookings b ON c.CustomerID = b.CustomerID
  WHERE b.Status <> N'Cancelled'
  GROUP BY c.CustomerID, c.FullName, c.Phone, c.Email
  HAVING COUNT(b.BookingID) >= 2 AND SUM(b.TotalAmount) >= 5000000
  ORDER BY TotalSpending DESC;
  ```
  - **Hiểu dễ:** Lọc bỏ đơn hủy trước (`WHERE`), gom theo từng khách hàng (`GROUP BY`), rồi giữ lại nhóm đạt cả 2 điều kiện trong `HAVING`. Kết quả: 11 khách, chị Phạm Thị Hương Giang đứng đầu `65.000.000 VNĐ`.
  - **Câu bẫy hay hỏi:** *Khác gì giữa `WHERE` và `HAVING`, và vì sao `GROUP BY` liệt kê cả `Phone`, `Email`?* -> `WHERE` lọc từng dòng đơn trước khi cộng, còn `HAVING` lọc sau khi đã cộng `COUNT`/`SUM`; mọi cột không nằm trong hàm tổng hợp ở `SELECT` đều bắt buộc phải có mặt ở `GROUP BY`.

- **`Q05` - Các tháng có tổng doanh thu trên 20 triệu VNĐ:**
  ```sql
  SELECT YEAR(v.CheckInDate) AS ReportYear, MONTH(v.CheckInDate) AS ReportMonth,
         CONVERT(VARCHAR(7), v.CheckInDate, 23) AS MonthKey,
         SUM(v.RoomRevenue), SUM(v.ServiceRevenue), SUM(v.TotalAmount)
  FROM dbo.vw_RevenueSummary v
  GROUP BY YEAR(v.CheckInDate), MONTH(v.CheckInDate), CONVERT(VARCHAR(7), v.CheckInDate, 23)
  HAVING SUM(v.TotalAmount) > 20000000
  ORDER BY ReportYear ASC, ReportMonth ASC;
  ```
  - **Hiểu dễ:** Đọc sẵn từ `vw_RevenueSummary` (đã loại đơn hủy và tách CTE), gom theo năm + tháng, lọc `HAVING SUM > 20.000.000` (ra 8 tháng, Tháng 11 đỉnh `95.250.000 VNĐ`).
  - **Câu bẫy hay hỏi:** *`CONVERT(VARCHAR(7), v.CheckInDate, 23)` làm gì và sao phải `ORDER BY ReportYear, ReportMonth` thay vì sắp theo `MonthLabel`?* -> Format `23` lấy chuẩn `yyyy-mm` (`2026-11`), còn sắp xếp theo 2 số năm/tháng tránh việc chữ `'Tháng 10/2026'` bị xếp sai trước `'Tháng 02/2026'` nếu sort dạng chữ.

- **`Q09` - Tổng hợp doanh thu 4 quý năm 2026:**
  ```sql
  SELECT YEAR(v.CheckInDate) AS ReportYear, DATEPART(QUARTER, v.CheckInDate) AS ReportQuarter,
         COUNT(v.BookingID) AS BookingCount, SUM(v.RoomRevenue), SUM(v.ServiceRevenue),
         SUM(v.TotalAmount), AVG(v.TotalAmount)
  FROM dbo.vw_RevenueSummary v
  GROUP BY YEAR(v.CheckInDate), DATEPART(QUARTER, v.CheckInDate)
  ORDER BY ReportYear ASC, ReportQuarter ASC;
  ```
  - **Hiểu dễ:** Dùng hàm `DATEPART(QUARTER, CheckInDate)` chia 37 đơn hợp lệ vào 4 quý năm 2026, cộng tổng bằng `500.905.000 VNĐ` (Quý IV cao nhất `212.910.000 VNĐ` / 12 đơn).
  - **Câu bẫy hay hỏi:** *Nếu `Q09` query trực tiếp bảng `Bookings JOIN BookingRooms` thay vì đọc `vw_RevenueSummary` thì sao?* -> Tiền phòng và tổng đơn sẽ bị nhân đôi ở các đơn đặt từ 2 phòng trở lên.

---

## 6. Kịch bản Demo trực tiếp (Phút 8:30 - 10:00, đồng bộ kịch bản nhóm)

1. Mở `/reports.html`: Chỉ biểu đồ Chart.js (`beginAtZero: true`), tổng `500.905.000 VNĐ` trên 37 đơn, bảng Top N; chuyển sang Tab 3 Insights rồi bấm **Xuất CSV** (giải thích UTF-8 BOM cho Excel).
2. Mở `/invoice.html`: Mở trước đơn chưa thanh toán `HK2026-0040` (`19.800.000đ`) để thấy mã VietQR tự sinh, sau đó mở đơn đã thanh toán `HK2026-0035` để thấy QR ẩn và hiện nhãn `Đã thanh toán`, bấm **In / Lưu PDF**.
3. Mở `/backup.html`: Tạo nhanh 1 bản `.bak`, nhắc lại `master` + `SINGLE_USER` + `resetPool()`, rồi chuyển sang terminal chỉ kết quả `npm.cmd test` xanh `16/16` nhóm PASS.

---

## 7. Bộ 10 câu hỏi vấn đáp tủ (Dạng BẢNG Song ngữ Anh - Việt)

| # | Câu hỏi (VI / EN) | Hiểu nhanh (Tiếng Việt) | Trả lời ngắn bằng tiếng Anh (Đọc thẳng) |
| :--- | :--- | :--- | :--- |
| 1 | Vì sao `vw_RevenueSummary` tách 2 CTE `RoomAgg` và `ServiceAgg`?<br>*Why split `RoomAgg` and `ServiceAgg` inside `vw_RevenueSummary`?* | Tránh tích Descartes `M × N` khi nối cả phòng và dịch vụ. | Joining both detail tables directly creates `M x N` row multiplication; splitting `RoomAgg` and `ServiceAgg` keeps one exact row per booking. |
| 2 | Vì sao tổng 40 đơn là `508.055.000` còn báo cáo là `500.905.000`?<br>*Why is reported revenue `500.905M` while raw table sum is `508.055M`?* | Loại 3 đơn `Cancelled` trị giá `7.150.000 VNĐ` khỏi báo cáo. | Reports exclude the 3 `Cancelled` bookings totaling `7.150M VND`, reporting only the 37 valid bookings (`500.905M VND`). |
| 3 | Khi lọc `@RoomTypeID` trong `sp_GetRevenueReport`, đơn 2 hạng phòng xử lý sao?<br>*How does `@RoomTypeID` filter work without inflating rows?* | Dùng `EXISTS` kiểm tra đơn có ít nhất 1 phòng thuộc hạng đó. | `EXISTS` selects bookings with at least one matching room without duplicating rows, while booking-level services stay on the booking. |
| 4 | Vì sao trong `Q04` vừa có `WHERE` vừa có `HAVING`?<br>*What is the difference between `WHERE` and `HAVING` in `Q04`?* | `WHERE` bỏ đơn hủy trước khi gom nhóm; `HAVING` lọc tổng sau khi gom. | `WHERE` removes cancelled rows before grouping, whereas `HAVING` filters each customer's aggregated `COUNT` and `SUM`. |
| 5 | Nếu khôi phục DB mà quên `resetPool()` thì sao?<br>*What happens if `resetPool()` is omitted after `RESTORE DATABASE`?* | Pool cũ bị `SINGLE_USER` ngắt socket nên API báo lỗi kết nối. | `SET SINGLE_USER WITH ROLLBACK IMMEDIATE` drops active sockets, so Node.js needs `resetPool()` to open clean database connections. |
| 6 | Nếu `Staff` gõ thẳng URL `/reports.html` hoặc `/backup.html` thì sao?<br>*What happens if `Staff` visits `/reports.html` or `/backup.html`?* | Giao diện từ chối ngay và API Backend chặn bằng `403 Forbidden`. | The page denies access in UI, and every report and backup API endpoint checks `requireAdmin` and returns HTTP `403 Forbidden`. |
| 7 | Hệ thống chống SQL Injection và Path Traversal thế nào?<br>*How do you block SQL Injection and malicious `.bak` paths?* | SQL bind qua `.input()`, còn Restore kiểm tra tên file bằng Regex trả `400`. | Queries bind inputs via `mssql` `.input()` and allowlists, while `.bak` restore enforces `^[a-zA-Z0-9_-]+\\.bak$` and rejects `../` with `400`. |
| 8 | Vì sao giữ nguyên 8 bảng mà không tách thêm bảng `Payments`?<br>*Why keep 8 tables instead of adding a `Payments` table?* | Khách sạn 20 phòng thu 1 lần lúc Check-out nên gắn trên `Bookings` tránh phân mảnh. | Single-checkout settlement fits cleanly on `Bookings`; a `Payments` table is scoped as an extension if split deposits are needed later. |
| 9 | **Hỏi chéo (Minh/Đăng):** Hệ thống khóa tài khoản và kiểm tra hộ chiếu ra sao?<br>*How are staff accounts locked and passports validated?* | `requireLogin` check lại `IsActive` mỗi request; hộ chiếu check `Latin1_General_BIN2`. | `requireLogin` re-verifies `IsActive` per request for instant lockouts, while `CK_Customers_IdentityFormat` enforces `Latin1_General_BIN2` ASCII checks. |
| 10 | **Hỏi chéo (Tiến Anh):** Vì sao phải chèn 2 phòng cùng lúc và vì sao `NOT EXISTS` tốt hơn `NOT IN`?<br>*Why batch-insert booking rooms and prefer `NOT EXISTS`?* | Chèn lô để Trigger cộng đủ tổng `MaxGuests`; `NOT EXISTS` không bị sập khi gặp `NULL`. | Batch inserts pass the Trigger's combined `MaxGuests` check, and `NOT EXISTS` stays safe against `NULL` rows unlike `NOT IN`. |

**3 câu "chữa cháy" bằng tiếng Anh khi bị bí:**
- *Khi quên chi tiết phần bạn khác:* `"My teammate implemented that module; on the reporting side our views read from the validated Bookings records."`
- *Khi muốn mở file SQL hay báo cáo xem lại:* `"May I open `02_views_reports.sql` or `/reports.html` on screen to show the exact formula?"`
- *Khi nghe chưa rõ:* `"Could you repeat that question, please? Are you asking about the Dual CTE view or the database restore flow?"`
