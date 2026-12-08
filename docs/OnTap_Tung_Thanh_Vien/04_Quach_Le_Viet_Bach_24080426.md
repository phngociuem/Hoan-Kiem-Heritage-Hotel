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

Bạn phụ trách **3 slide: Slide 4, Slide 8 và Slide 12** (tổng thời gian đọc gọn khoảng 30 giây).

| Slide | Tiếng Anh (Đọc to, ~10s/slide) | Nghĩa tiếng Việt | Chỉ tay & Chuyển mic (EN) |
| :--- | :--- | :--- | :--- |
| **Slide 4**<br>*(3. 8-Table ERD)*<br>**Nói sau Slide 3 của Đăng** | This ERD shows 8 tables and 7 foreign keys. The Bookings table sits in the center and links everything. | Sơ đồ ERD có 8 bảng và 7 khóa ngoại. Bảng Bookings ở trung tâm nối với toàn bộ hệ thống. | Chỉ bảng `Bookings` giữa hình `g2_erd.png`.<br>**Chuyển:** *"Back to Minh for Slide 5."* |
| **Slide 8**<br>*(7. Dual CTE Revenue Reports & .bak Backup)*<br>**Nói sau Slide 7 của Tiến Anh** | In Part 4, two CTEs compute 500.9 million VND without double counting. We also export CSV and back up data. | Ở Phần 4, 2 CTE tính ra 500,9 triệu đồng không bị cộng lặp. Hệ thống cũng xuất CSV và sao lưu dữ liệu. | Chỉ biểu đồ `/reports.html` trái và `/backup.html` phải.<br>**Chuyển:** *"Next, Minh will cover Slide 9."* |
| **Slide 12**<br>*(11. Automated Testing - npm test)*<br>**Nói sau Slide 11 của Tiến Anh** | We run 16 automated tests on live SQL Server. All 16 pass, checking revenue, triggers, user roles, and backup. | Nhóm chạy 16 bài test tự động trên SQL Server thật. Cả 16 bài đạt, kiểm tra doanh thu, Trigger, phân quyền và sao lưu. | Chỉ thanh xanh `16 / 16` phía trên và 4 dòng bảng.<br>**Chuyển:** *"Next, Dang will present Slide 13."* |

---

## 3. Nền tảng vỡ lòng cho người mới tinh (Ai cũng phải thuộc)

### 6 ý vỡ lòng (nhớ trong 1 dòng)
1. **Chuẩn 3NF:** Mỗi bảng chỉ lưu 1 chủ đề riêng để không lặp thông tin; báo cáo luôn lấy giá chốt ở bảng chi tiết (`PricePerNight`, `UnitPrice`).
2. **`1-N` vs `N-N`:** `1-N` nối trực tiếp bằng 1 cột mã; `N-N` phải thêm bảng giữa (`BookingRooms`, `BookingServices`).
3. **`View` / `SP` / `Trigger`:** `View` (`vw_RevenueSummary`) là bảng ảo tính sẵn doanh thu; `SP` (`sp_GetRevenueReport`) là hàm lọc báo cáo theo ngày; `Trigger` tự chặn lỗi ngầm khi ghi đơn.
4. **Chống SQL Injection:** Mọi tham số ngày, kỳ và mã hóa đơn đều truyền qua `.input(...)`; phần sắp xếp dùng danh sách cố định.
5. **Thứ tự 4 file SQL (`1 -> 2 -> 3 -> 4`):** File `02_views_reports.sql` phải chạy cuối (bước 4) vì nó đọc dữ liệu từ 3 file bảng ở trên.
6. **Vì sao giữ 8 bảng:** Khách sạn 20 phòng thu tiền 1 lần khi Check-out nên lưu luôn trên `Bookings` cho gọn; khi nào có đặt cọc nhiều đợt mới thêm bảng `Payments`.

### Từ điển 12 từ tiếng Anh hay gặp khi bảo vệ

| Thuật ngữ | Nghĩa dễ hiểu | Thuật ngữ | Nghĩa dễ hiểu |
| :--- | :--- | :--- | :--- |
| **ERD** | Sơ đồ vẽ các bảng và đường nối khóa ngoại | **Row Multiplication** | Lỗi nhân dòng khi nối thẳng 2 bảng con cùng lúc |
| **Dual CTE (`WITH`)** | Tách 2 bảng tạm gom riêng rồi mới ghép lại | **UTF-8 BOM (`\uFEFF`)** | Ký tự đầu file CSV để Excel mở đúng tiếng Việt |
| **EXISTS** | Kiểm tra "có ít nhất 1 dòng" mà không nhân dòng | **SINGLE_USER** | Tạm ngắt các kết nối cũ để khôi phục DB an toàn |
| **Reconciliation** | Đối soát số liệu nhiều nguồn phải bằng nhau 100% | **resetPool()** | Tạo lại kết nối mới cho web sau khi Restore DB |
| **Path Traversal** | Gửi `../` vào tên file để đọc trộm thư mục khác | **beginAtZero** | Bắt trục dọc biểu đồ từ `0` để không méo tỷ lệ |
| **Group By / Having** | Gom nhóm rồi lọc trên kết quả đã cộng (`SUM`/`COUNT`) | **RBAC (`403`)** | Chặn nhân viên `Staff` xem báo cáo tổng hay Backup |

---

## 4. Phần Bách làm (Nhớ gọn 3 ý)

- **Báo cáo không cộng đúp (`vw_RevenueSummary`, `sp_GetRevenueReport`):**
  - Nếu nối thẳng `Bookings` với 2 phòng và 3 dịch vụ sẽ đẻ ra `2 × 3 = 6` dòng, làm cộng tiền bị gấp mấy lần.
  - Giải pháp: tách 2 bảng tạm (`Dual CTE`) `RoomAgg` (tiền phòng) và `ServiceAgg` (tiền dịch vụ), rồi mới ghép vào `Bookings` và bỏ 3 đơn hủy `Cancelled` -> khớp `500.905.000 VNĐ` trên `37` đơn. Khi lọc theo hạng phòng, dùng `EXISTS` để không nhân dòng.
- **Hóa đơn A4 & VietQR (`vw_BookingInvoiceDetail`, `/invoice.html`):** View chỉ chọn 25 cột cần in (không lộ `PasswordHash`). Đơn chưa trả tiền (`HK2026-0040`) tự tạo mã VietQR đúng số tiền; đơn đã trả (`HK2026-0035`) ẩn QR và hiện nhãn `Đã thanh toán`.
- **Xuất CSV & Sao lưu/Khôi phục (`reports.js`, `backup.js`, `db.js`):**
  - Xuất CSV thêm ký tự `\uFEFF` (UTF-8 BOM) ở đầu để Excel mở đúng dấu tiếng Việt, đồng thời chặn ký tự công thức (`=`, `+`, `-`, `@`).
  - Khôi phục `.bak` kiểm tra tên file bằng Regex (chặn `../` trả `400`), đứng ở DB `master` -> chuyển `SINGLE_USER` ngắt kết nối cũ -> `RESTORE` -> trả `MULTI_USER` -> gọi `resetPool()` mở kết nối mới cho Node.js.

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
  - **Hiểu dễ:** Bỏ đơn hủy trước (`WHERE`), gom theo từng khách (`GROUP BY`), rồi giữ lại 11 khách có `>= 2` đơn và tổng chi `>= 5` triệu (`HAVING`).
  - **Bẫy hay hỏi:** *`WHERE` khác gì `HAVING`?* -> `WHERE` lọc từng dòng đơn trước khi cộng, còn `HAVING` lọc kết quả sau khi đã cộng `COUNT`/`SUM`.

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
  - **Hiểu dễ:** Đọc sẵn từ `vw_RevenueSummary`, gom theo năm/tháng, giữ lại 8 tháng vượt `20` triệu (Tháng 11 cao nhất `95,25` triệu).
  - **Bẫy hay hỏi:** *Sao sắp theo số `ReportYear, ReportMonth` thay vì chữ?* -> Để chữ `'Tháng 10'` không bị xếp sai lên trước `'Tháng 02'`.

- **`Q09` - Tổng hợp doanh thu 4 quý năm 2026:**
  ```sql
  SELECT YEAR(v.CheckInDate) AS ReportYear, DATEPART(QUARTER, v.CheckInDate) AS ReportQuarter,
         COUNT(v.BookingID) AS BookingCount, SUM(v.RoomRevenue), SUM(v.ServiceRevenue),
         SUM(v.TotalAmount), AVG(v.TotalAmount)
  FROM dbo.vw_RevenueSummary v
  GROUP BY YEAR(v.CheckInDate), DATEPART(QUARTER, v.CheckInDate)
  ORDER BY ReportYear ASC, ReportQuarter ASC;
  ```
  - **Hiểu dễ:** Dùng `DATEPART(QUARTER, ...)` chia 37 đơn vào 4 quý năm 2026, cộng tổng bằng `500.905.000 VNĐ` (Quý IV cao nhất).
  - **Bẫy hay hỏi:** *Sao đọc `vw_RevenueSummary` mà không join thẳng `Bookings` với `BookingRooms`?* -> Join thẳng sẽ cộng đôi tổng đơn ở những đơn đặt 2 phòng trở lên.

---

## 6. Kịch bản Demo trực tiếp (Phút 8:30 - 10:00, đồng bộ kịch bản nhóm)

1. Mở menu trái **`Báo cáo doanh thu`** (`/reports.html`): Trên Tab **`1. Báo cáo doanh thu & Biểu đồ`**, chỉ biểu đồ Chart.js (`beginAtZero: true`) và tổng `38` đơn (`37` đơn gốc = `500.905.000 VNĐ` cộng đúng `1` đơn Tiến Anh vừa Check-out trực tiếp, chứng minh báo cáo cập nhật thời gian thực từ SQL Server). Lướt nhanh Tab **`2. Top hạng phòng & Khách hàng`**, mở Tab **`3. Kênh đặt, Thanh toán & Dịch vụ`** (`GET /api/reports/insights`), rồi bấm nút góc trên phải **`Xuất CSV (Excel)`** (giải thích UTF-8 BOM cho Excel).
2. Mở menu trái **`Hóa đơn khách`** (`/invoice.html`): Dùng ô **`Chọn đơn:`** trên thanh tiêu đề (vì `HK2026-0040` ở trạng thái `Confirmed` nên không có nút `Hóa đơn` bên `/bookings.html`), chọn **`HK2026-0040`** (`19.800.000 VNĐ`) để thấy mã VietQR tự sinh (nếu phòng mất Wi-Fi sẽ tự hiện khung `VietQR Offline`), sau đó đổi ô **`Chọn đơn:`** sang **`HK2026-0035`** để thấy mã QR tự ẩn và hiện nhãn **`Đã thanh toán (Chuyển khoản VietQR)`** kèm `CheckedOutAt`, bấm **`In / Lưu PDF`**.
3. Mở menu trái **`Sao lưu & Khôi phục`** (`/backup.html`): Bấm **`+ Tạo bản sao lưu`**, nhắc lại `master` + `SINGLE_USER` + `resetPool()` (nút **`Khôi phục`** có hộp thoại xác nhận 2 bước), rồi chuyển sang terminal chỉ kết quả `npm.cmd test` xanh `16/16` nhóm PASS.

---

## 7. Bộ 10 câu hỏi vấn đáp tủ (Dạng BẢNG Song ngữ Anh - Việt)

| # | Câu hỏi (VI / EN) | Hiểu nhanh (1 câu tiếng Việt) | Trả lời tiếng Anh ngắn, dễ đọc |
| :--- | :--- | :--- | :--- |
| 1 | Vì sao `vw_RevenueSummary` tách 2 CTE `RoomAgg` và `ServiceAgg`?<br>*Why split `RoomAgg` and `ServiceAgg` inside `vw_RevenueSummary`?* | Nối thẳng 2 bảng con sẽ nhân dòng (`M × N`); tách `RoomAgg` và `ServiceAgg` để mỗi đơn chỉ có đúng 1 dòng. | Two CTEs sum rooms and services separately, so total revenue is never counted twice. |
| 2 | Vì sao tổng 40 đơn là `508.055.000` còn báo cáo là `500.905.000`?<br>*Why is reported revenue `500.905M` while raw table sum is `508.055M`?* | Báo cáo đã loại 3 đơn hủy (`Cancelled`) trị giá `7.150.000 VNĐ`, chỉ tính 37 đơn hợp lệ. | Reports exclude 3 cancelled bookings worth 7.15 million VND, showing 37 valid bookings. |
| 3 | Khi lọc `@RoomTypeID`, đơn có 2 hạng phòng xử lý sao?<br>*How does the `@RoomTypeID` filter work without inflating rows?* | Dùng `EXISTS` chỉ kiểm tra đơn có phòng hạng đó không, tránh nhân dòng kết quả. | EXISTS checks if a booking has that room type without duplicating revenue rows. |
| 4 | Vì sao trong `Q04` vừa có `WHERE` vừa có `HAVING`?<br>*What is the difference between `WHERE` and `HAVING` in `Q04`?* | `WHERE` bỏ đơn hủy trước khi gom nhóm; `HAVING` lọc tổng `COUNT`/`SUM` sau khi gom. | WHERE removes cancelled rows first, and HAVING filters each guest's totals after grouping. |
| 5 | Nếu khôi phục DB mà quên `resetPool()` thì sao?<br>*What happens if `resetPool()` is omitted after restore?* | `SINGLE_USER` đã cắt các kết nối cũ, quên `resetPool()` sẽ làm web gọi API bị lỗi kết nối. | Restore closes old SQL connections, so resetPool() opens fresh ones for Node.js. |
| 6 | Nếu `Staff` gõ thẳng URL `/reports.html` hoặc `/backup.html` thì sao?<br>*What happens if `Staff` opens `/reports.html` or `/backup.html`?* | Giao diện chặn luôn và mọi API báo cáo/sao lưu đều trả lỗi `403 Forbidden`. | The page blocks access, and backend APIs check requireAdmin and return 403 Forbidden. |
| 7 | Hệ thống chống SQL Injection và Path Traversal thế nào?<br>*How do you block SQL Injection and unsafe `.bak` paths?* | SQL dùng `.input(...)` và danh sách trắng; Restore kiểm tra tên `.bak` bằng Regex, chặn `../` trả `400`. | SQL uses .input() parameters, and restore checks .bak filenames with regex to block ../ paths. |
| 8 | Vì sao giữ nguyên 8 bảng mà không tách thêm bảng `Payments`?<br>*Why keep 8 tables instead of adding a `Payments` table?* | Khách sạn 20 phòng thu tiền 1 lần khi Check-out nên gắn trên `Bookings` cho gọn. | Guests pay once at check-out, so keeping payment on Bookings keeps reports simple. |
| 9 | **Hỏi chéo (Minh/Đăng):** Khóa tài khoản nhân viên và kiểm tra hộ chiếu ra sao?<br>*How are staff accounts locked and passports checked?* | Khóa tài khoản kiểm tra `IsActive` mỗi lần gọi API; hộ chiếu kiểm tra không dấu bằng `BIN2`. | requireLogin checks IsActive on every request, and passports use BIN2 character checks. |
| 10 | **Hỏi chéo (Tiến Anh):** Sao phải chèn nhiều phòng 1 lần và dùng `NOT EXISTS`?<br>*Why batch-insert booking rooms and prefer `NOT EXISTS`?* | Chèn nhiều phòng cùng lúc để Trigger cộng đủ tổng `MaxGuests`; `NOT EXISTS` không bị hỏng khi gặp `NULL`. | Batch insert passes total MaxGuests triggers, and NOT EXISTS stays safe with NULL values. |

**3 câu "chữa cháy" bằng tiếng Anh khi bị bí:**
- *Khi quên chi tiết phần bạn khác:* `"My teammate built that module. Our report views read from the validated Bookings table."`
- *Khi muốn mở file SQL hay báo cáo xem lại:* `"May I open 02_views_reports.sql or /reports.html on screen to show the formula?"`
- *Khi nghe chưa rõ:* `"Sorry, could you repeat that? Are you asking about the two CTEs or the backup restore?"`
