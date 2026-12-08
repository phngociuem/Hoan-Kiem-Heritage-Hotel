# Tài liệu Ôn tập Bảo vệ: Nguyễn Ngọc Minh (`24080439`)

Vai trò: Trưởng nhóm, phụ trách Phần 1 (CSDL gốc, Đăng nhập & Phân quyền, Quản lý nhân viên, Phòng 4 tầng, Trang chủ Dashboard, ghép nhánh và kiểm thử tự động).

---

## 1. Nhớ nhanh trong 30 giây

- **Cấu trúc CSDL:** 8 bảng chuẩn 3NF với 59 cột, chạy trên SQL Server 2019 (viết T-SQL thuần qua thư viện `mssql`, không dùng ORM).
- **Quy mô dữ liệu mẫu:** 5 tài khoản nhân viên (`admin` và `letan1`..`letan4`), 5 hạng phòng, 20 phòng chia đều 4 tầng (`101` đến `405`), 25 khách hàng, 18 dịch vụ, 40 đơn đặt phòng (37 đơn hợp lệ thu `500.905.000 VNĐ`, loại 3 đơn hủy `7.150.000 VNĐ`).
- **Phần Minh trực tiếp phụ trách:** 3 bảng gốc (`Users`, `RoomTypes`, `Rooms`), hàm `fn_CalculateNights`, view `vw_RoomOverview`, 3 câu truy vấn (`Q08`, `Q03`, `Q11`), hệ thống đăng nhập, trang `/users.html`, `/dashboard.html`, `/rooms.html` và bộ test `16/16` nhóm PASS.
- **Khởi động & Demo offline:** Thư viện giao diện `Bootstrap 5.3.3` và `Chart.js 4.4.7` đã lưu sẵn trong thư mục `public/vendor/`, chạy ổn định kể cả khi phòng bảo vệ không có mạng.

---

## 2. Lời thuyết trình Slide của bạn (Song ngữ Anh - Việt để đọc thẳng)

Bạn phụ trách **4 slide: Slide 1, Slide 2, Slide 5 và Slide 9**.

### Slide 1: Cover Slide (`HOAN KIEM HERITAGE HOTEL`)

**English Script (đọc to):**
Good morning, respected Committee Members. We are Group VNU-HSB, including Minh, Dang, Tien Anh, and Bach. Today we present our Database Final Project: the Front Desk Booking, Stay, and Billing Management System for Hoan Kiem Heritage Hotel. The system runs on SQL Server 2019 with raw T-SQL and Node.js Express, covers 8 tables in Third Normal Form, and passes all 16 automated test groups.

**Nghĩa tiếng Việt:**
Em xin chào quý thầy cô trong Hội đồng. Nhóm chúng em gồm Minh, Đăng, Tiến Anh và Bách. Hôm nay nhóm trình bày đồ án môn Cơ sở Dữ liệu: Hệ thống Quản lý Đặt phòng, Lưu trú và Hóa đơn Quầy Lễ tân cho Khách sạn Hoàn Kiếm Heritage. Hệ thống dùng SQL Server 2019 với T-SQL thuần và Node.js Express, gồm 8 bảng đạt chuẩn 3NF và vượt qua toàn bộ 16 nhóm kiểm thử tự động.

**Chỉ tay trên slide:**
Trỏ vào dòng tên 2 giảng viên hướng dẫn (`Dr. Ngo Trung Kien`, `Dr. Vuong Thi Nhung`), khung số liệu bên phải (`20 Rooms · 4 Floors`, `500.905M VND`) và 4 ô phân công ở phía dưới.

### Slide 2: `1. Front Desk Scope & 3-Tier Architecture`

**English Script (đọc to):**
Our system models a 4-floor boutique hotel at 28 Hang Trong, Hanoi with 20 rooms and 40 synthetic bookings. We built a 3-tier architecture: the Presentation tier has 11 HTML pages using offline Bootstrap and Chart.js; the Application tier uses Node.js Express with bcryptjs and database transactions; and the Database tier uses SQL Server with 8 normalized tables, 4 Views, 2 Stored Procedures, 1 Function, and 4 Triggers.

**Nghĩa tiếng Việt:**
Hệ thống mô phỏng khách sạn 4 tầng tại 28 Hàng Trống, Hà Nội với 20 phòng và 40 đơn đặt phòng mẫu. Chúng em thiết kế kiến trúc 3 tầng: tầng Giao diện gồm 11 trang HTML dùng Bootstrap và Chart.js bản offline; tầng Ứng dụng dùng Node.js Express kết hợp mã hóa bcryptjs và giao dịch SQL; tầng CSDL dùng SQL Server với 8 bảng chuẩn hóa, 4 View, 2 Stored Procedure, 1 Function và 4 Trigger.

**Chỉ tay trên slide:**
Chỉ theo thứ tự 3 khối ở cột trái từ trên xuống dưới (`Presentation`, `Application`, `Database`) và ảnh sơ đồ kiến trúc bên phải.

### Slide 5: `4. Dashboard & 4-Floor Room Management`

**English Script (đọc to):**
For Part 1, I built the master room tables, login security, the Dashboard, and the 4-floor room map. Each room tile shows live status colors and the current CheckedIn guest using SQL OUTER APPLY, with one-click buttons for booking, adding services, or printing invoices. I also wrote three SQL queries: Q08 summarizes prices across 4 floors, Q03 counts valid bookings per room led by room 403, and Q11 finds inactive rooms 404 and 405.

**Nghĩa tiếng Việt:**
Ở Phần 1, em phụ trách các bảng danh mục phòng gốc, bảo mật đăng nhập, trang Tổng quan Dashboard và sơ đồ phòng 4 tầng. Mỗi ô phòng hiển thị màu trạng thái trực tiếp cùng tên khách đang ở nhờ truy vấn `OUTER APPLY`, kèm nút bấm nhanh vào đơn, thêm dịch vụ hoặc in hóa đơn. Em cũng viết 3 câu truy vấn SQL: Q08 thống kê giá theo 4 tầng, Q03 đếm số đơn hợp lệ theo phòng (phòng 403 nhiều nhất), và Q11 tìm ra 2 phòng 404 và 405 chưa từng có đơn đặt.

**Chỉ tay trên slide:**
Chỉ ảnh Dashboard bên trái (biểu đồ 6 tháng và danh sách nhận/trả hôm nay), rồi chỉ ảnh Sơ đồ phòng 4 tầng bên phải và 2 phòng `404`, `405` chưa có đơn.

### Slide 9: `8. User Management & 4 Operational Upgrades`

**English Script (đọc to):**
I also built the Admin User Management page and coordinated four key system upgrades across our team. When an Admin deactivates a staff account, active sessions are revoked immediately on the next request. We also added batch guest-capacity checks, live guest names on the room map, 5 customer segment filters, and HTTP 409 conflict guards so nobody can overwrite an occupied room or shrink room capacity below active bookings.

**Nghĩa tiếng Việt:**
Em cũng xây dựng trang Quản lý nhân viên cho Admin và phối hợp triển khai 4 nâng cấp vận hành cho cả nhóm. Khi Admin khóa một tài khoản lễ tân, phiên đăng nhập của người đó bị thu hồi ngay ở lần gọi tiếp theo. Hệ thống đồng thời bổ sung kiểm tra sức chứa theo lô, hiện tên khách đang ở ngay trên ô phòng, 5 chip lọc phân khúc khách hàng và cơ chế chặn lỗi HTTP 409 để không ai đổi trạng thái phòng đang có khách ở hay hạ số khách tối đa vượt đơn đang chạy.

**Chỉ tay trên slide:**
Chỉ ảnh màn hình `/users.html` bên trái (nút khóa tài khoản), rồi lướt qua 4 thẻ nâng cấp đánh số 1 đến 4 ở cột bên phải.

---

## 3. Kiến thức cần học (Giải thích cho người chưa biết gì)

### Các khái niệm cốt lõi (hiểu đơn giản)

- **Primary Key (Khóa chính) và Foreign Key (Khóa ngoại):** Hãy coi `Primary Key` giống như số CCCD duy nhất để phân biệt từng dòng trong bảng (ví dụ `UserID`, `RoomID`). `Foreign Key` giống như sợi dây nối từ bảng này sang bảng khác để dữ liệu không bị nhập sai (ví dụ `Rooms.RoomTypeID` bắt buộc phải khớp một `RoomTypeID` đang có trong `RoomTypes`).
- **Chuẩn 3NF trên bảng phòng:** Không nhét tên hạng phòng hay giá niêm yết (`BasePrice`) thẳng vào từng phòng ở bảng `Rooms`. Nếu làm vậy, sửa giá hạng Deluxe sẽ phải đi sửa nhiều phòng cùng lúc. Nhóm tách thành `RoomTypes` riêng rồi nối sang `Rooms` để hết lặp dữ liệu.
- **Bảo vệ khi chạy lại script SQL (`SET NOEXEC ON/OFF`):** Đầu file `01_part1_master_rooms.sql`, nếu phát hiện bảng đặt phòng ở Phần 3 đang tồn tại thì SQL Server bật `SET NOEXEC ON` để ngừng chạy các lệnh bên dưới, tránh xóa nhầm dữ liệu đang liên kết. Cuối file mới bật lại `SET NOEXEC OFF`.
- **Hàm `fn_CalculateNights`:** Tính số đêm bằng `DATEDIFF(DAY, CheckInDate, CheckOutDate)`. Nếu kết quả nhỏ hơn 1 (ví dụ khách vào và trả trong cùng ngày) thì hàm tự nâng lên `1` đêm để không bao giờ nhân tiền phòng với `0`.
- **View `vw_RoomOverview`:** Là bảng ảo ghép sẵn bảng `Rooms` và `RoomTypes` (kèm diện tích `AreaSqm` và giường `BedSummary`) để web chỉ cần đọc 1 lần thay vì viết lại câu `JOIN` nhiều nơi.
- **Xác thực & Phân quyền (`Auth` & `RBAC`):**
  - Khi đăng nhập, mật khẩu không lưu thô mà so khớp bản mã hóa qua `bcrypt.compare`. Server gọi `req.session.regenerate` để tạo mã phiên mới hoàn toàn, tránh bị đánh cắp phiên cũ.
  - `requireLogin` kiểm tra mỗi lần bấm API xem tài khoản còn `IsActive = 1` hay không. Nếu Admin vừa khóa nhân viên (`IsActive = 0`), nhân viên đó bị đẩy ra trang đăng nhập ngay lập tức (`401`).
  - `requireAdmin` chặn tài khoản Lễ tân (`Staff`) với mã lỗi `403 Forbidden` nếu họ cố truy cập API của Admin như xem báo cáo doanh thu, sửa giá phòng hay quản lý nhân viên.
- **Chặn sửa sai trạng thái phòng (`409 Conflict`):** Nếu một phòng đang có đơn `CheckedIn` (khách đang ở), server trả lỗi `409` nếu có ai cố đổi phòng đó sang `Available` hoặc `Maintenance`. Tương tự, Admin không được hạ `MaxGuests` của hạng phòng nếu làm đơn hiện tại bị vượt quá sức chứa.

### Bảng 3 câu truy vấn SQL bạn phụ trách (`database/04_queries_minh.sql`)

| Câu | Đề bài hỏi gì | Cách làm 1 dòng dễ nhớ | Kết quả thực tế |
| :--- | :--- | :--- | :--- |
| **`Q08`** | Thống kê số phòng và giá phòng theo từng tầng | Nối `Rooms` với `RoomTypes`, `GROUP BY r.Floor`, dùng `COUNT`, `SUM(CASE WHEN Available THEN 1 ELSE 0 END)`, `MIN`, `MAX`, `AVG`. | 4 tầng (Tầng 1 đến 4), tổng 20 phòng, 14 phòng `Available`. |
| **`Q03`** | Đếm mỗi phòng đã có bao nhiêu đơn đặt hợp lệ | Đi từ `Rooms` `LEFT JOIN` sang đơn đặt, đặt điều kiện `b.Status <> N'Cancelled'` trong `ON` (không đặt ở `WHERE`) và đếm bằng `COUNT(DISTINCT b.BookingID)`. | Đủ 20 phòng: phòng `403` cao nhất 7 đơn; phòng `404`, `405` hiện 0 đơn. |
| **`Q11`** | Tìm những phòng chưa từng có đơn đặt hợp lệ nào | Lấy danh sách `RoomID` đã có đơn không hủy, rồi `LEFT JOIN` từ `Rooms` sang danh sách đó và lọc dòng `IS NULL`. | Ra đúng 2 phòng: `404` và `405`. |

---

## 4. Kịch bản Demo trực tiếp (Phút 0:00 đến 2:30)

1. Mở `/login.html`: Nhắc nhanh hệ thống chạy trực tiếp SQL Server 2019 (không ORM) và đã đóng gói sẵn Bootstrap/Chart.js offline. Bấm nút điền nhanh `admin` / `Admin@123` để vào hệ thống.
2. Tại `/dashboard.html`: Chỉ vào sơ đồ phòng 4 tầng (các ô `Occupied` hiện sẵn tên khách và nút `Đơn / DV`, `Hóa đơn`), danh sách đơn `Nhận hôm nay` / `Trả hôm nay` và biểu đồ doanh thu 6 tháng.
3. Vào `/rooms.html`: Bấm chuyển giữa **Sơ đồ tầng** và **Dạng bảng**, mở modal **Hạng phòng** để chỉ rõ hai cột `AreaSqm` (m²) và `BedSummary` (loại giường).
4. Vào `/users.html`: Giới thiệu quyền Admin tạo/khóa nhân viên (`IsActive`), có thể nhắc nút **Đổi mật khẩu** ở góc dưới thanh menu trái.

---

## 5. Bộ câu hỏi vấn đáp tủ (8 câu, Song ngữ Anh - Việt cực ngắn)

1. **Hỏi:** Vì sao bảng `Rooms` không lưu thẳng giá và tên hạng phòng? / *Why doesn't the `Rooms` table store `TypeName` and `BasePrice` directly?*
   - **Hiểu nhanh:** Để tránh lặp lại tên và giá ở cả 20 phòng và bỏ phụ thuộc bắc cầu, đúng chuẩn 3NF.
   - **Trả lời ngắn:** Keeping them in `RoomTypes` avoids repeating names and prices across 20 rooms and removes transitive dependencies for 3NF compliance.

2. **Hỏi:** Tại sao trong `Q03` phải đặt `b.Status <> N'Cancelled'` ở mệnh đề `ON` thay vì `WHERE`? / *Why put `b.Status <> N'Cancelled'` inside `ON` instead of `WHERE` in `Q03`?*
   - **Hiểu nhanh:** Đặt ở `WHERE` sẽ làm mất 2 phòng chưa có đơn (`404`, `405`) vì `b.Status` của chúng là `NULL`.
   - **Trả lời ngắn:** Putting that filter in `WHERE` turns the `LEFT JOIN` into an `INNER JOIN`, which would drop rooms `404` and `405` that have zero bookings.

3. **Hỏi:** Hàm `fn_CalculateNights` trả về mấy đêm nếu khách nhận và trả phòng cùng một ngày? / *What does `fn_CalculateNights` return for a same-day stay?*
   - **Hiểu nhanh:** Trả về tối thiểu `1` đêm để tiền phòng không bị nhân với `0`.
   - **Trả lời ngắn:** It enforces a minimum of `1` night whenever `DATEDIFF` is under 1 or NULL, matching hotel billing rules.

4. **Hỏi:** Nếu Admin khóa tài khoản nhân viên đang đăng nhập thì chuyện gì xảy ra? / *What happens if an Admin deactivates an active staff member?*
   - **Hiểu nhanh:** Nhân viên đó bị đá văng khỏi phiên ở lần bấm API kế tiếp vì `requireLogin` luôn kiểm tra lại DB.
   - **Trả lời ngắn:** `requireLogin` checks `IsActive` in SQL Server on every request, so the server immediately destroys their session and returns HTTP `401`.

5. **Hỏi:** Nhân viên Lễ tân (`Staff`) tự gõ thẳng đường dẫn API của Admin bằng Postman thì sao? / *What if a `Staff` user calls an Admin API directly via Postman?*
   - **Hiểu nhanh:** Bị chặn ngay ở tầng Server với lỗi `403 Forbidden`, không chỉ ẩn mỗi nút trên giao diện.
   - **Trả lời ngắn:** The `requireAdmin` middleware validates the session role on the backend and blocks the request with HTTP `403 Forbidden`.

6. **Hỏi:** Nút khóa phòng đang lưu trú hoạt động thế nào khi ai đó cố đổi trạng thái sang `Available`? / *How do you prevent changing the status of a currently occupied room?*
   - **Hiểu nhanh:** API kiểm tra đơn `CheckedIn` đang gắn với phòng đó và trả lỗi `409 Conflict`.
   - **Trả lời ngắn:** The backend checks for any active `CheckedIn` booking linked to that room and rejects conflicting status edits with HTTP `409 Conflict`.

7. **Hỏi chéo (Phần của Đăng & Tiến Anh):** Làm sao hệ thống chặn được việc nhập sai số hộ chiếu hoặc đặt vượt quá số khách tối đa của phòng? / *How do you validate passport numbers and prevent over-capacity bookings?*
   - **Hiểu nhanh:** Số giấy tờ bị chặn bằng `CK_Customers_IdentityFormat` (`COLLATE Latin1_General_BIN2`), còn quá khách bị chặn bởi Backend và Trigger kiểm tra `GuestCount > SUM(MaxGuests)`.
   - **Trả lời ngắn:** Passport format is enforced in SQL using `Latin1_General_BIN2` collation, and both the API and the booking trigger reject bookings when `GuestCount` exceeds total `MaxGuests`.

8. **Hỏi chéo (Phần của Bách):** Vì sao báo cáo doanh thu tính ra `500.905.000 VNĐ` mà không bị nhân đôi tiền khi đơn có nhiều phòng và nhiều dịch vụ? / *How do revenue reports avoid double-counting when a booking has multiple rooms and services?*
   - **Hiểu nhanh:** Vì View `vw_RevenueSummary` dùng 2 CTE tách riêng (`RoomAgg` và `ServiceAgg`) trước khi ghép lại, và loại 3 đơn `Cancelled`.
   - **Trả lời ngắn:** `vw_RevenueSummary` aggregates rooms and services in two separate CTEs before joining with `Bookings`, and filters out `Cancelled` bookings.
