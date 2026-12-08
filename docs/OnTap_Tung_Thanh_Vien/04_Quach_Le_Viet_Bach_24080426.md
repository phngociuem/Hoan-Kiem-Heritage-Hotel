# Tài liệu Ôn tập Bảo vệ: Quách Lê Việt Bách (`24080426`)

Vai trò: Thành viên Phần 4 (Sơ đồ ERD 8 bảng, Views và Stored Procedure báo cáo doanh thu, Biểu đồ Chart.js, Xuất CSV mở được tiếng Việt trên Excel, Hóa đơn A4 VietQR, Sao lưu & Khôi phục `.bak` và Báo cáo kiểm thử tự động).

---

## 1. Nhớ nhanh trong 30 giây

- **Bức tranh CSDL:** 8 bảng chuẩn 3NF, 59 cột, 7 khóa ngoại (bảng `Bookings` nằm ở trung tâm nối với `Users`, `Customers`, `BookingRooms` và `BookingServices`).
- **Con số doanh thu chuẩn (bắt buộc nhớ để đối soát):**
  - Tổng 40 đơn trong bảng `Bookings`: `508.055.000 VNĐ`, trong đó có **3 đơn hủy (`Cancelled`)** trị giá `7.150.000 VNĐ`.
  - **Doanh thu hợp lệ báo cáo (37 đơn):** **`500.905.000 VNĐ`** (tiền phòng `418.050.000 VNĐ` chiếm `83,5%` + tiền dịch vụ `82.855.000 VNĐ` chiếm `16,5%`).
  - Trong đó: Đã thu `393.685.000 VNĐ` (32 đơn), chưa thu `107.220.000 VNĐ` (5 đơn đang ở / đã xác nhận). Quý IV/2026 cao nhất (`212.910.000 VNĐ`), Tháng 11/2026 cao nhất (`95.250.000 VNĐ`).
- **Phần Bách phụ trách:** Sơ đồ `docs/ERD.png`, file `database/02_views_reports.sql` (`vw_BookingInvoiceDetail`, `vw_RevenueSummary`, `sp_GetRevenueReport`), 3 câu truy vấn (`Q04`, `Q05`, `Q09`), trang `/reports.html`, `/invoice.html`, `/backup.html` và báo cáo kết quả `npm test`.

---

## 2. Lời thuyết trình Slide của bạn (Song ngữ Anh - Việt để đọc thẳng)

Bạn phụ trách **3 slide: Slide 4, Slide 8 và Slide 12**.

### Slide 4: `3. 8-Table ERD (docs/ERD.png)`

**English Script (đọc to):**
This is our 8-table Entity-Relationship Diagram with 59 columns and 7 foreign keys. The Bookings table sits at the center, connecting Users, Customers, BookingRooms, and BookingServices. Every primary key, foreign key, and the 9 operational columns marked with a star match our Data Dictionary and live SQL Server schema 100%.

**Nghĩa tiếng Việt:**
Đây là sơ đồ Thực thể - Liên kết gồm 8 bảng, 59 cột và 7 khóa ngoại của hệ thống. Bảng `Bookings` nằm ở vị trí trung tâm, kết nối tới `Users`, `Customers` và hai bảng chi tiết `BookingRooms`, `BookingServices`. Toàn bộ khóa chính, khóa ngoại cùng 9 cột mở rộng đánh dấu sao khớp 100% với Từ điển Dữ liệu và CSDL đang chạy trên SQL Server.

**Chỉ tay trên slide:**
Chỉ vào bảng `Bookings` ở chính giữa hình ERD, rồi trỏ ra các đường nối tới `Customers`, `Users`, `BookingRooms -> Rooms -> RoomTypes` và `BookingServices -> Services`.

### Slide 8: `7. Dual CTE Revenue Reports & .bak Backup`

**English Script (đọc to):**
For Part 4, I built the revenue views, stored procedure, A4 invoice, and backup module. In vw_RevenueSummary, I aggregate rooms and services inside two separate CTEs before joining with Bookings so multi-room bookings are never double-counted. Across 37 valid bookings, total revenue matches exactly at 500.905 million VND. CSV exports prepend a UTF-8 BOM for clean Excel display, and database restore connects to master with SINGLE_USER before resetting the Node.js connection pool.

**Nghĩa tiếng Việt:**
Ở Phần 4, em phụ trách hệ thống báo cáo doanh thu, hóa đơn A4 và sao lưu phục hồi dữ liệu. Trong `vw_RevenueSummary`, em tách riêng phòng và dịch vụ thành hai bảng tạm CTE trước khi nối với `Bookings` để các đơn có nhiều phòng và nhiều dịch vụ không bao giờ bị nhân đôi tiền. Trên 37 đơn hợp lệ, doanh thu khớp tuyệt đối `500,905` triệu đồng. File CSV xuất ra có thêm mã UTF-8 BOM để mở Excel không lỗi font, còn chức năng khôi phục `.bak` chạy qua `master` với chế độ `SINGLE_USER` rồi gọi `resetPool()` làm mới kết nối cho Node.js.

**Chỉ tay trên slide:**
Chỉ ảnh trang `/reports.html` bên trái (4 thẻ KPI và biểu đồ cột 12 tháng), sau đó chỉ ảnh `/backup.html` bên phải (khối tạo và phục hồi file `.bak`).

### Slide 12: `11. Automated Testing (npm test)`

**English Script (đọc to):**
To verify quality automatically before defense, running npm test executes 16 test groups on a live SQL Server instance and an isolated server port. All 16 groups pass 100%, verifying JS and HTML syntax, 4-source revenue reconciliation at 500.905 million VND, SQL triggers, RBAC access blocks on 21 Admin endpoints, offline vendor bundles, HTTP 409 guards, and full Backup/Restore cycles.

**Nghĩa tiếng Việt:**
Để kiểm tra chất lượng tự động trước khi bảo vệ, lệnh `npm test` chạy 16 nhóm kiểm thử trên SQL Server thật và cổng kiểm thử riêng. Toàn bộ 16 nhóm đều đạt 100%, kiểm tra từ cú pháp code, đối soát doanh thu 4 nguồn khớp `500,905` triệu đồng, hoạt động của Trigger, phân quyền chặn `403` trên toàn bộ 21 route Admin, tài nguyên offline đến vòng lặp Sao lưu và Khôi phục dữ liệu.

**Chỉ tay trên slide:**
Chỉ vào thanh xanh `16 / 16 TEST GROUPS PASSED` ở phía trên và lướt qua 4 hàng của bảng tóm tắt kết quả.

---

## 3. Kiến thức cần học (Giải thích cho người chưa biết gì)

### Các khái niệm cốt lõi (hiểu đơn giản)

- **Bẫy nhân bản ghi (Fan-out) và cách giải Dual CTE trong `vw_RevenueSummary`:**
  - Nếu bạn nối thẳng `Bookings` với 2 phòng và 3 dịch vụ trong cùng 1 câu `JOIN`, SQL sẽ ghép chéo thành `2 × 3 = 6` dòng. Nếu đem cộng `SUM(TotalAmount)`, tiền đơn đó bị nhân lên 6 lần.
  - Cách làm chuẩn: Dùng 2 bảng tạm CTE riêng: `RoomAgg` cộng riêng tiền phòng theo `BookingID`, `ServiceAgg` cộng riêng tiền dịch vụ theo `BookingID`. Sau đó mới ghép vào `Bookings` và loại các đơn hủy (`Status <> N'Cancelled'`). Kết quả bảo đảm 1 đơn chỉ ra đúng 1 dòng.
- **Thủ tục `sp_GetRevenueReport(@FromDate, @ToDate, @PeriodType, @RoomTypeID)`:**
  - Chia doanh thu theo ngày (`day`), tháng (`month`), quý (`quarter`) hoặc năm (`year`).
  - Khi lọc theo hạng phòng `@RoomTypeID`, thủ tục dùng `EXISTS` để kiểm tra đơn có chứa phòng thuộc hạng đó thay vì `JOIN` trực tiếp, nhờ vậy không làm nhân đôi dòng tổng hợp.
- **Biểu đồ trung thực (`beginAtZero: true`) & Xuất CSV mở Excel không lỗi font:**
  - Tất cả biểu đồ cột đều bắt trục tung từ số `0` để không bóp méo tỷ lệ chênh lệch giữa các tháng.
  - File CSV chèn ký tự `\uFEFF` (UTF-8 BOM) ở đầu file để Excel trên Windows tự nhận tiếng Việt có dấu, đồng thời chặn công thức độc hại bắt đầu bằng `=`, `+`, `-`, `@`.
- **Hóa đơn A4 VietQR (`/invoice.html`):** Đọc từ `vw_BookingInvoiceDetail` (không lấy `PasswordHash`). Đơn chưa trả tiền tự sinh mã QR Vietcombank đúng số tiền và mã đơn (ví dụ `HK2026-0040`, `19.800.000 VNĐ`), còn đơn đã `Paid` thì ẩn QR và hiện nhãn `Đã thanh toán`.
- **Sao lưu & Khôi phục `.bak` (`src/routes/backup.js`):**
  - Chỉ Admin mới dùng được; tên file `.bak` phải khớp `^[a-zA-Z0-9_-]+\.bak$` (chặn tên chứa `../` trả ngay `400`).
  - Khi khôi phục: Mở kết nối riêng vào database hệ thống `master`, chạy `SET SINGLE_USER WITH ROLLBACK IMMEDIATE` để ngắt các kết nối cũ đang giữ DB, chạy `RESTORE DATABASE ... WITH REPLACE`, trả về `SET MULTI_USER` (đặt trong `finally` để không bao giờ bị kẹt khóa DB), cuối cùng gọi `resetPool()` để Node.js tạo kết nối mới hoàn toàn.

### Bảng 3 câu truy vấn SQL bạn phụ trách (`database/04_queries_bach.sql`)

| Câu | Đề bài hỏi gì | Cách làm 1 dòng dễ nhớ | Kết quả thực tế |
| :--- | :--- | :--- | :--- |
| **`Q04`** | Tìm khách hàng thân thiết (từ 2 đơn và chi từ 5 triệu trở lên) | Nối `Customers` với `Bookings` (loại `Cancelled`), `GROUP BY` theo khách và lọc `HAVING COUNT >= 2 AND SUM >= 5000000`. | Ra 11 khách hàng; chị Phạm Thị Hương Giang đứng đầu với `65.000.000 VNĐ`. |
| **`Q05`** | Tìm các tháng có tổng doanh thu trên 20 triệu đồng | Đọc từ `vw_RevenueSummary`, gom nhóm theo tháng và năm, lọc `HAVING SUM(TotalAmount) > 20000000`. | Ra 8 tháng; Tháng 11/2026 cao nhất đạt `95.250.000 VNĐ`. |
| **`Q09`** | Tổng hợp doanh thu theo 4 quý trong năm 2026 | Đọc từ `vw_RevenueSummary`, dùng `DATEPART(QUARTER, CheckInDate)` để gom theo Quý 1 đến Quý 4. | Tổng 4 quý là 37 đơn, `500.905.000 VNĐ` (Quý IV cao nhất `212.910.000 VNĐ`). |

---

## 4. Kịch bản Demo trực tiếp (Phút 7:30 đến 10:00)

1. Mở `/reports.html`: Chọn lọc theo khoảng ngày và nhóm theo tháng để hiện biểu đồ cột Chart.js, xem bảng Top phòng/khách hàng, lướt sang Tab 3 Insights rồi bấm **Xuất CSV**.
2. Mở `/invoice.html`: Mở trước đơn chưa thanh toán `HK2026-0040` để chỉ mã QR tự động sinh theo số tiền, rồi mở một đơn đã thanh toán để cho thấy nhãn xác nhận và nút **In / Lưu PDF**.
3. Mở `/backup.html`: Tạo thử một bản sao lưu `.bak`, giải thích cơ chế `master` + `SINGLE_USER` + `resetPool()`; kết thúc bằng lệnh `npm.cmd test` trên terminal cho thấy 16/16 nhóm đều đạt.

---

## 5. Bộ câu hỏi vấn đáp tủ (8 câu, Song ngữ Anh - Việt cực ngắn)

1. **Hỏi:** Vì sao `vw_RevenueSummary` phải tách thành 2 CTE `RoomAgg` và `ServiceAgg`? / *Why does `vw_RevenueSummary` split into `RoomAgg` and `ServiceAgg` CTEs?*
   - **Hiểu nhanh:** Để tránh ghép chéo nhiều phòng với nhiều dịch vụ làm `SUM(TotalAmount)` bị nhân sai lên nhiều lần.
   - **Trả lời ngắn:** Joining both detail tables directly multiplies rows (`M × N`) and inflates totals; splitting `RoomAgg` and `ServiceAgg` into separate CTEs keeps every booking as one row.

2. **Hỏi:** Vì sao cộng hết cột `TotalAmount` của 40 đơn trong bảng `Bookings` lại ra `508.055.000` mà báo cáo chỉ báo `500.905.000 VNĐ`? / *Why is the reported revenue `500.905M VND` instead of the `508.055M VND` sum in `Bookings`?*
   - **Hiểu nhanh:** Do báo cáo chỉ tính 37 đơn hợp lệ, trừ ra 3 đơn đã hủy `Cancelled` trị giá `7.150.000 VNĐ`.
   - **Trả lời ngắn:** The report excludes the 3 `Cancelled` bookings worth `7.150M VND`, summing only the 37 valid bookings at `500.905M VND`.

3. **Hỏi:** Khi lọc theo một hạng phòng cụ thể trong `sp_GetRevenueReport`, đơn đặt ghép nhiều hạng phòng tính thế nào? / *How does `sp_GetRevenueReport` handle a booking with two different room types when filtering by `@RoomTypeID`?*
   - **Hiểu nhanh:** Dùng `EXISTS` để lấy đơn có ít nhất 1 phòng thuộc hạng đó và cộng trọn giá trị đơn (vì dịch vụ nằm ở cấp đơn).
   - **Trả lời ngắn:** It uses `EXISTS` to include bookings containing at least one room of that type without duplicating rows, noting that shared booking services stay at booking level.

4. **Hỏi:** Tại sao biểu đồ doanh thu trên Web luôn đặt trục Y bắt đầu từ 0? / *Why do all revenue bar charts configure `beginAtZero: true`?*
   - **Hiểu nhanh:** Để không bóp méo hoặc phóng đại mức chênh lệch doanh thu giữa các tháng.
   - **Trả lời ngắn:** Starting the Y-axis at zero preserves visual proportions and avoids exaggerating month-to-month revenue differences.

5. **Hỏi:** Nếu khôi phục xong CSDL mà quên không gọi `resetPool()` thì sao? / *What happens if you skip calling `resetPool()` right after `RESTORE DATABASE`?*
   - **Hiểu nhanh:** Các kết nối cũ trong pool đã bị `SINGLE_USER` ngắt, mọi API sau đó sẽ bị lỗi ngắt kết nối cho tới khi khởi tạo lại pool mới.
   - **Trả lời ngắn:** `SET SINGLE_USER WITH ROLLBACK IMMEDIATE` drops existing connections, so Node.js APIs would fail with closed-socket errors until `resetPool()` creates fresh connections.

6. **Hỏi:** Nếu nhân viên `Staff` tự gõ link `/reports.html` hoặc `/backup.html` vào trình duyệt thì hệ thống chặn thế nào? / *How does the system stop a `Staff` user who types `/reports.html` or `/backup.html` directly?*
   - **Hiểu nhanh:** Giao diện báo từ chối truy cập ngay, còn tầng API bên dưới kiểm tra quyền bằng `requireAdmin` và trả `403 Forbidden`.
   - **Trả lời ngắn:** The page blocks access in the UI, and every reporting and backup API endpoint enforces `requireAdmin` on the server, returning HTTP `403 Forbidden`.

7. **Hỏi chéo (Phần của Minh & Đăng):** Hệ thống làm thế nào để hỗ trợ cả CCCD Việt Nam lẫn hộ chiếu quốc tế và khóa tài khoản nhân viên ngay lập tức? / *How does the system validate both local IDs and passports, and revoke deactivated staff sessions?*
   - **Hiểu nhanh:** Hộ chiếu/CCCD dùng `CK_Customers_IdentityFormat` với `COLLATE Latin1_General_BIN2`; khóa tài khoản dùng `requireLogin` kiểm tra lại `IsActive` trong DB ở mỗi request.
   - **Trả lời ngắn:** ID formats use `COLLATE Latin1_General_BIN2` binary rules in SQL Server, while `requireLogin` checks `IsActive` on every API call so deactivated staff are logged out immediately.

8. **Hỏi chéo (Phần của Tiến Anh):** Nếu tạo đơn đặt 2 phòng (mỗi phòng 2 khách, tổng 4 khách) trực tiếp bằng SQL, vì sao phải chèn cả 2 phòng trong 1 câu `INSERT`? / *Why must a 2-room booking for 4 guests (`MaxGuests = 2` each) insert both rows in one `INSERT` statement?*
   - **Hiểu nhanh:** Vì Trigger kiểm tra sức chứa ngay sau mỗi câu `INSERT`; nếu chèn 1 phòng đầu tiên thì tổng sức chứa mới là `2 < 4`, Trigger sẽ `ROLLBACK` ngay.
   - **Trả lời ngắn:** Because `trg_BookingRooms_CheckOverlap` validates total `MaxGuests` at the end of each `INSERT` statement, inserting one room at a time fails capacity `4 > 2` on the first insert.
