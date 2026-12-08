# Tài liệu Ôn tập Bảo vệ: Nguyễn Tiến Anh (`24080377`)

Vai trò: Thành viên Phần 3 (`01_part3_bookings.sql`, 4 Set-Based Triggers, `sp_RecalculateBookingTotal`, `/booking-form.html`, `/bookings.html`, `Q01`/`Q06`/`Q07`, và Slide chốt demo).

---

## 1. Nhớ nhanh 30 giây & Checklist 5 phút trước khi vào phòng

- **Con số vàng của đồ án:** `8 bảng chuẩn 3NF` · `59 cột` · `20 phòng` / `4 tầng` · `25 khách` · `18 dịch vụ` · **`40 đơn` (37 đơn hợp lệ = `500.905.000 VNĐ`, 3 đơn `Cancelled` = `7.150.000 VNĐ`; `59` dòng `BookingRooms` và `66` dòng `BookingServices`)** · `16/16` test PASS.
- **Công thức vàng chống trùng phòng:** `[A1, A2)` trùng với `[B1, B2)` khi `A1 < B2 AND A2 > B1`. Dùng `<` và `>` (không dùng `<=` / `>=`) để khách mới vẫn nhận phòng được buổi chiều ngày khách cũ vừa trả sáng đó (`CheckOut = CheckIn`).
- **Quy trình Check-in / Check-out:** Bấm `Lưu & Check-in ngay` ghi `CheckedInAt = SYSDATETIME()` và đổi phòng sang `Occupied`; bấm `Check-out` bắt buộc chọn `Cash`/`Transfer`/`Card`, ghi `CheckedOutAt` và chuyển phòng sang `Cleaning`.

**Checklist 5 phút trước giờ G:**
1. Phối hợp cả nhóm bật SQL Server, chạy `reset-db.bat` và xác nhận `npm.cmd test` đạt `16/16` PASS.
2. Mở sẵn Chrome tại `http://localhost:3000` (đã login `admin`) và `docs/g2_slide.pdf` toàn màn hình.
3. Chú ý lúc Đăng demo xong tại menu **`Dịch vụ`** (`/services.html`), Tiến Anh nhận máy bấm menu trái **`Phòng & Hạng phòng`** (`/rooms.html`) và bấm **`+ Đặt phòng`** ngay trên **Phòng `101`**.

---

## 2. Nội dung thuyết trình Slide của bạn (Dạng BẢNG Song ngữ Anh - Việt)

Bạn phụ trách **3 slide: Slide 7, Slide 11 và Slide 14** (tổng thời gian đọc gọn khoảng 30 giây).

| Slide | Tiếng Anh (Đọc to, ~10s/slide) | Nghĩa tiếng Việt | Chỉ tay & Chuyển mic (EN) |
| :--- | :--- | :--- | :--- |
| **Slide 7**<br>*(6. Master-Detail Bookings & 4 Triggers)*<br>**Nói sau Slide 6 của Đăng** | In Part 3, four triggers stop double booking, check guest limits, and update totals. My queries are Q01, Q06, and Q07. | Ở Phần 3, 4 Trigger chặn đặt trùng, kiểm tra giới hạn khách và tự cộng tổng tiền. Em phụ trách Q01, Q06 và Q07. | Chỉ form đặt phòng trái và bảng đơn phải.<br>**Chuyển:** *"Next, Bach will cover Slide 8."* |
| **Slide 11**<br>*(10. A4 VietQR Invoice & 5-Step Live Demo)*<br>**Nói sau Slide 10 của Đăng** | Unpaid invoices show a VietQR code, then change to Paid after check-out. On the right are 5 demo steps. | Hóa đơn chưa thu tiền hiện mã VietQR, sau check-out đổi thành Đã thanh toán. Bên phải là 5 bước demo. | Chỉ hóa đơn VietQR trái và 5 bước phải.<br>**Chuyển:** *"Next, Bach will show Slide 12."* |
| **Slide 14**<br>*(Thank You & Ready for Live Demo)*<br>**Nói sau Slide 13 của Đăng (kết Slide)** | In short, our system is clean, safe, and tested on SQL Server. Thank you. Minh will now start our live demo. | Tóm lại, hệ thống gọn, an toàn và đã test trên SQL Server. Cảm ơn thầy cô. Minh sẽ bắt đầu phần demo. | Trỏ 3 thẻ dưới (`Set-Based Triggers`, `Dual CTE Revenue`, `RBAC, BIN2 & Backup`).<br>**Chuyển:** Mời Minh mở Chrome bắt đầu Demo Bước 1. |

---

## 3. Nền tảng vỡ lòng cho người mới tinh (Ai cũng phải thuộc)

### 6 ý vỡ lòng (nhớ trong 1 dòng)
1. **Chuẩn 3NF:** Mỗi bảng chỉ lưu 1 chủ đề riêng, tránh ghi lặp (như tách `RoomTypes` khỏi `Rooms` để đổi giá 1 lần là xong).
2. **`1-N` vs `N-N`:** `1-N` nối trực tiếp bằng 1 cột mã (`Users -> Bookings`); `N-N` phải thêm bảng giữa (`BookingRooms`, `BookingServices`).
3. **`View` / `SP` / `Trigger`:** `View` là bảng ảo để đọc cho gọn; `SP` (`sp_RecalculateBookingTotal`) là hàm gọi tính lại tiền; `Trigger` tự chạy ngầm chặn lỗi.
4. **Chống SQL Injection:** Mọi dữ liệu người dùng nhập trong `bookings.js` đều truyền qua `.input(...)`, còn `ORDER BY` chọn từ danh sách cố định (`ALLOWED_BOOKING_SORTS`).
5. **Thứ tự 4 file SQL (`1 -> 2 -> 3 -> 4`):** Phần 3 (`01_part3_bookings.sql`) chạy thứ 3 sau Phần 1 và 2; có khóa `SET NOEXEC` chặn chạy nhầm đè dữ liệu.
6. **Vì sao giữ 8 bảng:** Khách sạn 20 phòng thu tiền 1 lần khi Check-out nên lưu luôn trên `Bookings` cho gọn; khi nào có đặt cọc nhiều đợt mới thêm bảng `Payments`.

### Từ điển 12 từ tiếng Anh hay gặp khi bảo vệ

| Thuật ngữ | Nghĩa dễ hiểu | Thuật ngữ | Nghĩa dễ hiểu |
| :--- | :--- | :--- | :--- |
| **Primary Key (PK)** | Mã riêng của từng dòng | **Rollback** | Hủy hết thao tác dở dang khi có lỗi |
| **Foreign Key (FK)** | Cột móc nối sang mã PK bảng khác | **Set-Based Trigger** | Trigger xử lý nhiều dòng cùng lúc (không dùng vòng lặp) |
| **3NF** | Tách bảng để không lặp dữ liệu | **Stored Procedure** | Hàm SQL lưu sẵn, gọi chạy bằng `EXEC` |
| **Junction Table** | Bảng giữa tách quan hệ nhiều-nhiều (`BookingRooms`) | **View** | Bảng ảo gom sẵn nhiều bảng để đọc nhanh |
| **Snapshot Price** | Chốt cứng giá lúc đặt để hóa đơn cũ không đổi | **Subquery** | Câu `SELECT` lồng bên trong câu khác |
| **Transaction** | Gộp nhiều lệnh: xong hết hoặc hủy hết | **Same-Day Turnover** | Khách cũ trả phòng sáng, khách mới vào buổi chiều |

---

## 4. Phần Tiến Anh làm (Nhớ gọn 3 ý)

- **3 bảng đặt phòng (`01_part3_bookings.sql`):**
  - `Bookings` (đơn chính): kiểm tra ngày trả > ngày nhận, giờ trả >= giờ nhận, và **`CK_Bookings_PaymentSync`** (`Unpaid` thì để trống cách thanh toán, `Paid` thì bắt buộc có `Cash`/`Transfer`/`Card`).
  - `BookingRooms`: khóa chính kép `(BookingID, RoomID)` để 1 phòng chỉ vào đơn 1 lần, chốt cứng `PricePerNight`.
  - `BookingServices`: khóa tự tăng `BookingServiceID` vì khách có thể gọi 1 dịch vụ nhiều lần theo giờ `UsedAt`, chốt cứng `UnitPrice`.
- **4 Trigger chạy ngầm (xử lý được nhiều dòng cùng lúc):**
  1. `trg_BookingRooms_CheckOverlap`: chặn đặt trùng lịch (`A1 < B2 AND A2 > B1`) và chặn quá số khách (`GuestCount > SUM(MaxGuests)`). Không gắn lên `DELETE` để lúc sửa đơn xóa phòng cũ rồi thêm phòng mới không bị chặn giữa chừng.
  2. `trg_BookingItems_UpdateTotal` & 3. `trg_BookingItems_UpdateTotal_Services`: tự cộng lại `TotalAmount` mỗi khi đổi phòng hoặc dịch vụ.
  4. `trg_Bookings_UpdateDatesOrStatus`: chỉ chạy khi đổi ngày, trạng thái hoặc số khách; nếu chỉ đổi `TotalAmount` thì thoát ngay để không tự gọi lại mình mãi.
- **Giao dịch an toàn (`sql.Transaction`):** Đặt nhiều phòng và dịch vụ được bọc trong 1 `Transaction`; nếu phòng thứ 2 bị trùng lịch, SQL `ROLLBACK` hủy sạch cả đơn (không lưu dở dang) và trả lỗi `409 Conflict`.

---

## 5. Làm chủ 12 câu truy vấn SQL (`Q01`-`Q12`)

### 5.1 Bảng tra nhanh 12 câu Q theo 5 kỹ thuật barem (4 thành viên dùng chung)

| Câu | Người làm | Kỹ thuật chính theo barem | Tóm tắt mục đích | Kết quả mẫu |
| :--- | :--- | :--- | :--- | :--- |
| **`Q01`** | **Tiến Anh** | **JOIN >= 3 bảng** (6 bảng) | Chi tiết đơn + khách + nhân viên + phòng + hạng phòng + số đêm | 59 dòng phòng đặt |
| **`Q02`** | Đăng | **JOIN >= 3 bảng** (4 bảng) | Lịch sử dùng dịch vụ + giá lịch sử `bs.UnitPrice` | 66 lượt dịch vụ |
| **`Q03`** | Minh | **JOIN >= 3 bảng** + Lọc trong `ON` | Đếm số đơn hợp lệ theo từng phòng (hiện cả phòng 0 đơn) | 20 phòng (P.403: 7 đơn) |
| **`Q04`** | Bách | **GROUP BY + HAVING** | Khách thân thiết có `>= 2` đơn và tổng chi `>= 5.000.000` | 11 khách VIP |
| **`Q05`** | Bách | **GROUP BY + HAVING** (trên View) | Các tháng trong năm 2026 có doanh thu `> 20.000.000` | 8 tháng (Tháng 11 đỉnh) |
| **`Q06`** | **Tiến Anh** | **Subquery** (`NOT EXISTS`) | Tìm phòng trống trong khoảng ngày `09/12 - 11/12/2026` | 13 phòng trống |
| **`Q07`** | **Tiến Anh** | **Subquery** (lồng 2 tầng `HAVING`) | Khách có tổng chi vượt mức chi tiêu trung bình 1 khách | 10 khách hàng |
| **`Q08`** | Minh | **SUM, COUNT, AVG, MAX, MIN** | Thống kê tổng phòng, phòng sẵn sàng và giá theo 4 tầng | 4 tầng, 20 phòng, 14 trống |
| **`Q09`** | Bách | **SUM, COUNT, AVG** (theo Quý) | Tổng hợp doanh thu 4 quý năm 2026 | 37 đơn / `500.905.000 VNĐ` |
| **`Q10`** | Đăng | **LEFT JOIN chưa hoạt động** | Khách hàng chưa có đơn hợp lệ (lọc `Cancelled` trong `ON`) | 3 khách (ID `23, 24, 25`) |
| **`Q11`** | Minh | **LEFT JOIN chưa hoạt động** | Phòng chưa từng có đơn đặt hợp lệ | 2 phòng (`404`, `405`) |
| **`Q12`** | Đăng | **LEFT JOIN chưa hoạt động** | Dịch vụ trong danh mục chưa từng được sử dụng | 2 dịch vụ (ID `17`, `18`) |

### 5.2 Giải chi tiết 3 câu SQL của Tiến Anh (`database/04_queries_tienanh.sql`)

- **`Q01` - JOIN 6 bảng xem chi tiết đơn đặt phòng:**
  ```sql
  SELECT b.BookingCode, c.FullName, u.FullName AS CreatedByName, r.RoomNumber,
         rt.TypeName, dbo.fn_CalculateNights(b.CheckInDate, b.CheckOutDate) AS Nights, br.PricePerNight
  FROM dbo.Bookings b
  INNER JOIN dbo.Customers c ON b.CustomerID = c.CustomerID
  INNER JOIN dbo.Users u ON b.CreatedByUserID = u.UserID
  INNER JOIN dbo.BookingRooms br ON b.BookingID = br.BookingID
  INNER JOIN dbo.Rooms r ON br.RoomID = r.RoomID
  INNER JOIN dbo.RoomTypes rt ON r.RoomTypeID = rt.RoomTypeID;
  ```
  - **Hiểu dễ:** Nối 6 bảng để in đầy đủ thông tin đơn, khách, nhân viên, phòng và giá chốt `br.PricePerNight`.
  - **Bẫy hay hỏi:** *Sao lấy `br.PricePerNight` chứ không lấy `rt.BasePrice`?* -> Vì `br.PricePerNight` là giá chốt lúc đặt, đổi giá phòng mới không làm sai đơn cũ.

- **`Q06` - Subquery `NOT EXISTS` tìm phòng trống (`09/12 - 11/12/2026`):**
  ```sql
  SELECT r.RoomNumber, r.Floor, rt.TypeName, rt.BasePrice, rt.MaxGuests
  FROM dbo.Rooms r INNER JOIN dbo.RoomTypes rt ON r.RoomTypeID = rt.RoomTypeID
  WHERE r.Status <> N'Maintenance'
    AND (@RoomTypeID IS NULL OR r.RoomTypeID = @RoomTypeID)
    AND NOT EXISTS (
        SELECT 1 FROM dbo.BookingRooms br INNER JOIN dbo.Bookings b ON br.BookingID = b.BookingID
        WHERE br.RoomID = r.RoomID AND b.Status IN (N'Confirmed', N'CheckedIn')
          AND b.CheckInDate < @To AND b.CheckOutDate > @From
    );
  ```
  - **Hiểu dễ:** Lấy mọi phòng không bảo trì, rồi loại những phòng đang vướng đơn `Confirmed`/`CheckedIn` trùng ngày.
  - **Bẫy hay hỏi:** *Sao dùng `NOT EXISTS` thay cho `NOT IN`?* -> Nếu tập con có dù chỉ 1 ô trống `NULL`, `NOT IN` sẽ trả về rỗng; `NOT EXISTS` luôn an toàn và nhanh hơn.

- **`Q07` - Subquery lồng 2 tầng trong `HAVING`:**
  ```sql
  SELECT c.CustomerID, c.FullName, COUNT(b.BookingID) AS BookingCount, SUM(b.TotalAmount) AS TotalSpent
  FROM dbo.Customers c INNER JOIN dbo.Bookings b ON c.CustomerID = b.CustomerID
  WHERE b.Status <> N'Cancelled'
  GROUP BY c.CustomerID, c.FullName, c.Phone
  HAVING SUM(b.TotalAmount) > (
      SELECT AVG(t.CustomerTotal) FROM (
          SELECT SUM(b2.TotalAmount) AS CustomerTotal FROM dbo.Bookings b2
          WHERE b2.Status <> N'Cancelled' GROUP BY b2.CustomerID
      ) AS t
  );
  ```
  - **Hiểu dễ:** Bước 1 tính tổng tiền từng khách (`t`), bước 2 lấy trung bình `AVG`, bước 3 chọn 10 khách chi cao hơn mức trung bình đó.
  - **Bẫy hay hỏi:** *Sao không viết thẳng `AVG(SUM(...))`?* -> SQL Server cấm lồng 2 hàm tổng hợp trực tiếp, bắt buộc phải tách qua bảng con `t`.

---

## 6. Kịch bản Demo trực tiếp (Phút 7:00 - 8:30, đồng bộ kịch bản nhóm)

1. Từ menu trái **`Phòng & Hạng phòng`** (`/rooms.html`), bấm **`+ Đặt phòng`** ngay trên **Phòng `101`** (góc trên trái, `Available`, `MaxGuests = 2`; tránh `303`, `305`, `401` vì đã có đơn đặt trước `HK2026-0038`/`0039` trong tháng 12, và tránh `404`/`405` để giữ sạch cho `Q11`) để sang `/booking-form.html?roomId=...`.
2. Trên `/booking-form.html`: Giữ nguyên `Ngày nhận phòng` là hôm nay để nút **`Lưu & Check-in ngay`** sáng; chỉ ô tìm nhanh khách hàng hoặc nút **`+ Thêm khách mới`**, rồi chọn 1 khách. Thử nhập `Số lượng khách` = `3` (vượt `MaxGuests = 2`) để badge góc trên phải chuyển đỏ **`3 khách / 2 sức chứa tối đa`** minh họa chặn sức chứa 3 tầng, rồi hạ lại về `2`. Giữ `Nguồn đặt phòng` là **`Trực tiếp (Walk-in)`**, bấm **`+ Thêm dịch vụ`** chọn 1 dịch vụ và bấm **`Lưu & Check-in ngay`** (giải thích `sql.Transaction`, `CheckedInAt`, `Occupied`, Trigger cộng tiền).
3. Sang menu trái **`Đặt phòng & Check-in`** (`/bookings.html`): Bấm **`Check-out`** trên đơn vừa nhận, chọn **`Chuyển khoản / VietQR`** (`Transfer`) rồi bấm **`Xác nhận Check-out`**. Quay lại **`Phòng & Hạng phòng`** (`/rooms.html`) thấy Phòng `101` đã sang màu **`Đang dọn`** (`Cleaning`), bấm **`Đã dọn xong`** trả về `Available`. *(Xong chuyển mic sang Bách mở **`Báo cáo doanh thu`** `/reports.html`).*

---

## 7. Bộ 10 câu hỏi vấn đáp tủ (Dạng BẢNG Song ngữ Anh - Việt)

| # | Câu hỏi (VI / EN) | Hiểu nhanh (1 câu tiếng Việt) | Trả lời tiếng Anh ngắn, dễ đọc |
| :--- | :--- | :--- | :--- |
| 1 | Vì sao trùng lịch dùng `<` và `>` thay vì `<=` và `>=`?<br>*Why check overlap with `<` and `>` instead of `<=` and `>=`?* | Để khách cũ trả phòng sáng, khách mới vẫn nhận phòng đó vào buổi chiều cùng ngày. | Using < and > allows one guest to check out in the morning and another to check in that afternoon. |
| 2 | Vì sao `BookingRooms` PK kép còn `BookingServices` PK tự tăng?<br>*Why composite PK for `BookingRooms` vs `IDENTITY` for `BookingServices`?* | 1 phòng chỉ gắn 1 lần trong đơn, còn 1 dịch vụ khách có thể gọi nhiều lần. | One room joins a booking once, while a guest can order the same service many times. |
| 3 | Vì sao `trg_BookingRooms_CheckOverlap` không gắn `DELETE`?<br>*Why omit `DELETE` from `trg_BookingRooms_CheckOverlap`?* | Để lúc sửa đơn xóa phòng cũ rồi thêm phòng mới không bị Trigger chặn giữa chừng. | Updating a booking deletes old rooms before adding new ones, so skipping DELETE avoids false errors. |
| 4 | Vì sao `Q07` phải viết subquery lồng 2 tầng?<br>*Why does `Q07` nest two `SELECT` layers inside `HAVING`?* | SQL Server cấm viết `AVG(SUM(...))` nên phải tính tổng từng khách trước rồi mới lấy trung bình. | SQL Server cannot run AVG(SUM(...)) directly, so we sum each guest first, then take the average. |
| 5 | Làm sao `trg_Bookings_UpdateDatesOrStatus` không chạy lặp mãi?<br>*How does the update trigger prevent infinite loops?* | Dòng đầu kiểm tra chỉ chạy khi đổi ngày/trạng thái/số khách; đổi `TotalAmount` thì thoát ngay. | Its first line exits right away when only TotalAmount changes, stopping any loop. |
| 6 | Nếu đơn nhiều phòng bị trùng ở phòng thứ 2 thì phòng 1 có bị lưu nhầm không?<br>*If room 2 conflicts in a multi-room booking, is room 1 saved?* | Không lưu dở dang, `sql.Transaction` và Trigger `ROLLBACK` hủy sạch cả đơn và trả `409`. | No. The trigger rolls back the whole sql.Transaction and returns 409 Conflict with nothing saved. |
| 7 | Hệ thống chống SQL Injection thế nào?<br>*How does the backend prevent SQL Injection?* | Dữ liệu lọc truyền qua `.input(...)`, còn `ORDER BY` chọn từ danh sách trắng. | All user values bind through .input(), and ORDER BY only picks fixed safe columns. |
| 8 | Vì sao giữ nguyên 8 bảng mà không tách thêm bảng `Payments`?<br>*Why keep 8 tables instead of adding a `Payments` table?* | Khách sạn 20 phòng thu tiền 1 lần lúc Check-out nên lưu trên `Bookings` cho gọn. | Guests pay once at check-out, so storing payment on Bookings keeps our 8 tables simple. |
| 9 | **Hỏi chéo (Minh/Đăng):** Làm sao chặn hộ chiếu sai và khóa tài khoản nhân viên?<br>*How do you validate passports and lock staff accounts?* | Hộ chiếu kiểm tra không dấu bằng `BIN2`; khóa tài khoản kiểm tra lại `IsActive` ở mọi request. | Passports use BIN2 checks, and requireLogin re-checks IsActive on every API call. |
| 10 | **Hỏi chéo (Bách):** Vì sao báo cáo dùng 2 CTE và làm sao khôi phục `.bak`?<br>*Why use two CTEs for revenue and how does DB restore work?* | Tách 2 CTE để không cộng đúp tiền; Restore đứng ở `master`, bật `SINGLE_USER` rồi gọi `resetPool()`. | Two CTEs avoid double counting, and restore uses master, SINGLE_USER, and resetPool(). |

**3 câu "chữa cháy" bằng tiếng Anh khi bị bí:**
- *Khi quên chi tiết của bạn khác:* `"My teammate built that rule. In bookings, we rely on it inside our transaction."`
- *Khi muốn nhìn lại file SQL:* `"May I open 01_part3_bookings.sql or 04_queries_tienanh.sql to check the lines?"`
- *Khi nghe chưa rõ:* `"Sorry, could you repeat that? Are you asking about the trigger or query Q06?"`
