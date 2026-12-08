# Tài liệu Ôn tập Bảo vệ: Nguyễn Tiến Anh (`24080377`)

Vai trò: Thành viên Phần 3 (Quy trình đặt phòng nhiều phòng và nhiều dịch vụ N-N, 4 Trigger tự kiểm tra trong SQL Server, Thủ tục tính tổng tiền, Tìm phòng trống, Lưu & Check-in ngay, Check-out sang Cleaning và kết thúc Demo).

---

## 1. Nhớ nhanh trong 30 giây

- **3 bảng giao dịch Tiến Anh phụ trách:** `Bookings` (bảng đơn tổng, 15 cột), `BookingRooms` (danh sách phòng trong đơn, khóa chính kép `(BookingID, RoomID)`), `BookingServices` (danh sách dịch vụ dùng kèm, khóa chính tự tăng `BookingServiceID`).
- **Dữ liệu mẫu 40 đơn:** Gồm 37 đơn hợp lệ (`32 CheckedOut/Paid`, `2 CheckedIn/Unpaid`, `3 Confirmed/Unpaid`, tổng `500.905.000 VNĐ`) và 3 đơn `Cancelled` (`7.150.000 VNĐ`), tổng cộng 59 dòng phòng đặt và 66 dòng dịch vụ.
- **Công thức vàng chống trùng lịch:** Hai khoảng ngày `[A1, A2)` và `[B1, B2)` chỉ trùng nhau khi `A1 < B2 AND A2 > B1`. Dùng `<` và `>` giúp khách mới vẫn nhận phòng được ngay trong ngày khách cũ vừa trả (`CheckOut = CheckIn`).
- **4 Trigger Set-Based:** Xử lý theo tập dòng `inserted` và `deleted`, giúp tạo/sửa đơn nhiều dòng an toàn mà không sai khi chèn hàng loạt.

---

## 2. Lời thuyết trình Slide của bạn (Song ngữ Anh - Việt để đọc thẳng)

Bạn phụ trách **3 slide: Slide 7, Slide 11 và Slide 14**.

### Slide 7: `6. Master-Detail Bookings & 4 Triggers`

**English Script (đọc to):**
In Part 3, I implemented the core booking workflow across Bookings, BookingRooms, and BookingServices. Every booking runs inside an atomic sql.Transaction so partial failures roll back completely. Inside SQL Server, four set-based triggers block overlapping dates using A1 < B2 AND A2 > B1, enforce guest capacity against total MaxGuests, and automatically recalculate TotalAmount. Queries Q01, Q06, and Q07 cover 6-table joins, room availability checks, and high-value guests.

**Nghĩa tiếng Việt:**
Ở Phần 3, em xây dựng luồng đặt phòng trung tâm trên ba bảng `Bookings`, `BookingRooms` và `BookingServices`. Mọi thao tác tạo hoặc sửa đơn đều bọc trong `sql.Transaction` để nếu có một phòng lỗi thì hủy sạch toàn bộ giao dịch. Trong SQL Server, 4 Trigger xử lý theo tập hợp sẽ tự động chặn trùng lịch theo công thức `A1 < B2 AND A2 > B1`, chặn vượt sức chứa theo tổng `MaxGuests` và tự cộng lại `TotalAmount`. Ba câu truy vấn Q01, Q06 và Q07 thực hiện ghép 6 bảng, tìm phòng trống và tìm khách chi tiêu vượt mức trung bình.

**Chỉ tay trên slide:**
Chỉ ảnh giao diện đặt phòng Master-Detail bên trái (phần chọn nhiều phòng, nút `Lưu & Check-in ngay`) và danh sách đơn bên phải (nút `Check-out`, chọn thanh toán).

### Slide 11: `10. A4 VietQR Invoice & 5-Step Live Demo`

**English Script (đọc to):**
On the billing screen, unpaid bookings like HK2026-0040 automatically generate a dynamic VietQR code with the exact booking amount, while checked-out bookings display a Paid confirmation badge and payment method. On the right is our 5-step live demo plan covering login, customer filters, Walk-in booking, check-out with room cleaning reset, and revenue analytics.

**Nghĩa tiếng Việt:**
Trên màn hình hóa đơn A4, những đơn chưa thanh toán như `HK2026-0040` tự động tạo mã VietQR kèm đúng số tiền cần thu, còn đơn đã check-out sẽ ẩn mã QR và hiện nhãn `Đã thanh toán` cùng phương thức thanh toán. Bên phải là kịch bản demo trực tiếp 5 bước của nhóm gồm đăng nhập, lọc khách hàng, đặt phòng Walk-in, check-out kèm dọn phòng và xem báo cáo doanh thu kèm sao lưu.

**Chỉ tay trên slide:**
Chỉ ảnh hóa đơn VietQR bên trái (mã QR ngân hàng và tổng tiền `19.800.000đ`), rồi lướt qua 5 bước đánh số ở cột phải.

### Slide 14: `THANK YOU FOR LISTENING · READY FOR LIVE DEMO & Q&A`

**English Script (đọc to):**
To recap, our project highlights three technical strengths: set-based booking triggers with batch room inserts, Dual CTE revenue views preventing row inflation, and role-based security with safe database restore. Thank you very much for listening. Our team is ready for the live demonstration and your questions.

**Nghĩa tiếng Việt:**
Tóm tắt lại, hệ thống của nhóm có 3 điểm kỹ thuật nổi bật: Trigger kiểm tra đặt phòng theo tập dòng kết hợp chèn phòng theo lô, View Dual CTE tránh cộng trùng doanh thu, cùng phân quyền RBAC và phục hồi CSDL an toàn. Em xin chân thành cảm ơn quý thầy cô đã lắng nghe. Cả nhóm đã sẵn sàng phần demo trực tiếp và trả lời các câu hỏi vấn đáp.

**Chỉ tay trên slide:**
Chỉ qua 3 thẻ tóm tắt bên dưới (`Set-Based Triggers`, `Dual CTE Revenue`, `RBAC, BIN2 & Backup`) và đường link GitHub của nhóm.

---

## 3. Kiến thức cần học (Giải thích cho người chưa biết gì)

### Các khái niệm cốt lõi (hiểu đơn giản)

- **Mô hình Master - Detail (Đầu phiếu - Chi tiết):** `Bookings` là phần đầu phiếu (ai đặt, ngày nào đến/đi, tổng tiền bao nhiêu). `BookingRooms` và `BookingServices` là các dòng chi tiết gắn dưới đơn đó, giúp 1 đơn đặt được nhiều phòng và nhiều dịch vụ cùng lúc.
- **Vì sao khóa chính của `BookingRooms` và `BookingServices` khác nhau:**
  - Trong một đơn, một phòng `101` chỉ xuất hiện 1 lần nên `BookingRooms` dùng khóa chính kép `(BookingID, RoomID)`.
  - Nhưng khách có thể gọi cùng một dịch vụ (ví dụ nước uống hoặc giặt là) nhiều lần ở nhiều thời điểm khác nhau, nên `BookingServices` dùng cột tự tăng `BookingServiceID`.
- **Trigger là gì:** Hãy coi Trigger như người bảo vệ đứng trực sẵn trong SQL Server. Dù gọi từ Web hay gõ lệnh trực tiếp trong SSMS, hễ có ai thêm/sửa đơn thì bảo vệ tự kiểm tra:
  1. `trg_BookingRooms_CheckOverlap`: Kiểm tra trùng lịch ngày và kiểm tra số khách (`GuestCount`) có vượt quá tổng sức chứa (`SUM(MaxGuests)`) các phòng trong đơn không. Nếu vi phạm thì `ROLLBACK` hủy ngay.
  2. `trg_BookingItems_UpdateTotal` & `trg_BookingItems_UpdateTotal_Services`: Mỗi khi thêm/bớt phòng hoặc dịch vụ, tự động tính lại `TotalAmount` vào bảng `Bookings`.
  3. `trg_Bookings_UpdateDatesOrStatus`: Khi ai đó đổi ngày nhận/trả hoặc đổi `GuestCount` trên bảng `Bookings`, tự động kiểm tra lại trùng lịch, sức chứa và cập nhật tiền phòng. Dòng đầu kiểm tra `IF NOT (UPDATE(CheckInDate) ...)` để thoát ngay khi chỉ có `TotalAmount` đổi, tránh vòng lặp vô hạn.
- **Thủ tục `sp_RecalculateBookingTotal(@BookingID)`:** Tính `TotalAmount = Số đêm × Tổng giá phòng + Tổng tiền dịch vụ`. Luôn dùng `ISNULL(..., 0)` để đơn không có dịch vụ vẫn cộng được tiền thay vì bị `NULL`.
- **Transaction & Quy trình Walk-in / Check-out:**
  - `POST /api/bookings` bọc toàn bộ bước tạo đơn + chèn phòng + chèn dịch vụ vào `withTransaction`. Bấm `Lưu & Check-in ngay` sẽ tự gán giờ nhận phòng `CheckedInAt = SYSDATETIME()` và đổi các phòng trong đơn sang màu `Occupied`.
  - Khi bấm `Check-out`, lễ tân phải chọn phương thức thanh toán (`Cash`, `Transfer`, `Card`), hệ thống ghi `CheckedOutAt` và đổi phòng sang trạng thái `Cleaning` (Đang dọn) để buồng phòng dọn xong mới trả về `Available`.

### Bảng 3 câu truy vấn SQL bạn phụ trách (`database/04_queries_tienanh.sql`)

| Câu | Đề bài hỏi gì | Cách làm 1 dòng dễ nhớ | Kết quả thực tế |
| :--- | :--- | :--- | :--- |
| **`Q01`** | Xem chi tiết đơn đặt kèm khách, nhân viên, phòng và số đêm | `INNER JOIN` 6 bảng (`Bookings`, `Customers`, `Users`, `BookingRooms`, `Rooms`, `RoomTypes`) và gọi `fn_CalculateNights`. | Đủ 59 dòng phòng đã đặt trên 40 đơn. |
| **`Q06`** | Tìm phòng đang trống trong khoảng từ `09/12` đến `11/12/2026` | Lọc phòng không bảo trì (`Status <> 'Maintenance'`) và dùng `NOT EXISTS` loại bỏ phòng đang vướng đơn `Confirmed`/`CheckedIn` giao ngày. | Ra đúng 13 phòng trống. |
| **`Q07`** | Tìm khách có tổng chi tiêu cao hơn mức chi trung bình | Tính `SUM(TotalAmount)` từng khách rồi dùng `HAVING` so lớn hơn `AVG` của bảng tạm lồng bên trong (loại đơn `Cancelled`). | Ra 10 khách chi tiêu vượt mức trung bình. |

---

## 4. Kịch bản Demo trực tiếp (Phút 5:00 đến 7:30)

1. Từ `/rooms.html`, bấm **+ Đặt phòng** ở một ô phòng trống màu xanh để mở sẵn form `/booking-form.html?roomId=...`.
2. Trên form: thử nhập `GuestCount` lớn hơn tổng sức chứa `MaxGuests` để hiện cảnh báo quá khách, chọn nguồn `WalkIn`, thêm 1 dịch vụ và bấm **Lưu & Check-in ngay**.
3. Chuyển sang `/bookings.html`: bấm **Check-out** trên đơn vừa nhận, chọn phương thức `Transfer`, rồi mở `/rooms.html` cho hội đồng thấy phòng đã chuyển sang màu `Cleaning`, bấm **Đã dọn xong** để trả phòng về `Available`.

---

## 5. Bộ câu hỏi vấn đáp tủ (8 câu, Song ngữ Anh - Việt cực ngắn)

1. **Hỏi:** Tại sao kiểm tra trùng lịch dùng dấu `<` và `>` thay vì `<=` và `>=`? / *Why does overlap checking use `<` and `>` instead of `<=` and `>=`?*
   - **Hiểu nhanh:** Để khách mới vẫn có thể check-in đúng buổi chiều ngày khách cũ check-out (`CheckOut = CheckIn`).
   - **Trả lời ngắn:** Using strict `<` and `>` allows same-day turnaround, where a new guest checks in on the exact afternoon the previous guest checks out.

2. **Hỏi:** Vì sao `BookingRooms` dùng khóa chính kép còn `BookingServices` dùng khóa tự tăng? / *Why does `BookingRooms` use a composite PK while `BookingServices` uses an `IDENTITY` PK?*
   - **Hiểu nhanh:** Một phòng chỉ gắn 1 lần vào đơn, nhưng cùng một dịch vụ khách có thể gọi lại nhiều lần vào các giờ khác nhau.
   - **Trả lời ngắn:** A room appears at most once per booking, whereas a service like drinks or laundry can be ordered multiple times at different `UsedAt` timestamps.

3. **Hỏi:** Tại sao `trg_BookingRooms_CheckOverlap` chỉ gắn `INSERT, UPDATE` mà không gắn `DELETE`? / *Why doesn't `trg_BookingRooms_CheckOverlap` trigger on `DELETE`?*
   - **Hiểu nhanh:** Để lúc sửa đơn (`PUT`), API xóa phòng cũ trước rồi mới chèn phòng mới mà không bị Trigger báo lỗi giữa chừng.
   - **Trả lời ngắn:** During `PUT /api/bookings/:id`, old rooms are deleted before inserting new ones inside the transaction; omitting `DELETE` avoids false capacity failures mid-update.

4. **Hỏi:** Làm sao tránh vòng lặp vô hạn khi Trigger sửa `TotalAmount` trên bảng `Bookings`? / *How do you prevent recursive trigger loops when `TotalAmount` updates?*
   - **Hiểu nhanh:** Dòng đầu của `trg_Bookings_UpdateDatesOrStatus` thoát ngay nếu không có sự thay đổi ở ngày, trạng thái hoặc `GuestCount`.
   - **Trả lời ngắn:** The update trigger checks `IF NOT (UPDATE(CheckInDate) OR UPDATE(CheckOutDate) OR UPDATE(Status) OR UPDATE(GuestCount)) RETURN;` so `TotalAmount`-only writes exit immediately.

5. **Hỏi:** Nếu tạo đơn nhiều phòng mà phòng thứ hai bị trùng lịch thì dữ liệu đã lưu ở phòng một có bị thừa lại không? / *What happens if the second room in a multi-room booking has a date conflict?*
   - **Hiểu nhanh:** Không bị thừa vì toàn bộ đơn nằm trong `sql.Transaction`, Trigger sẽ `ROLLBACK` sạch sẽ và API trả `409`.
   - **Trả lời ngắn:** No orphan data remains because the trigger rolls back the SQL transaction and the API returns HTTP `409 Conflict`.

6. **Hỏi:** Khi check-out, có bắt buộc phải chọn phương thức thanh toán không? / *Is selecting a payment method mandatory during check-out?*
   - **Hiểu nhanh:** Có, ràng buộc `CK_Bookings_PaymentSync` ép đơn `Paid` bắt buộc phải có `Cash`, `Transfer` hoặc `Card`.
   - **Trả lời ngắn:** Yes, `CK_Bookings_PaymentSync` strictly requires a `PaymentMethod` (`Cash`, `Transfer`, or `Card`) whenever `PaymentStatus` becomes `Paid`.

7. **Hỏi chéo (Phần của Minh & Đăng):** Mật khẩu lưu ở đâu và làm sao kiểm tra số hộ chiếu nước ngoài không bị lỗi tiếng Việt? / *How are passwords protected and how are foreign passports validated?*
   - **Hiểu nhanh:** Mật khẩu băm bằng `bcryptjs` (kèm `session.regenerate` lúc đăng nhập), còn hộ chiếu kiểm tra 6-15 ký tự ASCII bằng `COLLATE Latin1_General_BIN2`.
   - **Trả lời ngắn:** Passwords are hashed with `bcryptjs` and sessions regenerate on login, while passports are validated using `COLLATE Latin1_General_BIN2` for 6 to 15 ASCII alphanumeric characters.

8. **Hỏi chéo (Phần của Bách):** Vì sao tổng doanh thu trên báo cáo không bị nhân sai lên khi 1 đơn có nhiều phòng và nhiều dịch vụ? / *Why doesn't the revenue report overcount bookings with multiple rooms and services?*
   - **Hiểu nhanh:** Do `vw_RevenueSummary` dùng 2 CTE tách riêng (`RoomAgg` và `ServiceAgg`) trước khi ghép vào `Bookings`.
   - **Trả lời ngắn:** `vw_RevenueSummary` aggregates rooms in `RoomAgg` and services in `ServiceAgg` inside two independent CTEs before joining with `Bookings`.
