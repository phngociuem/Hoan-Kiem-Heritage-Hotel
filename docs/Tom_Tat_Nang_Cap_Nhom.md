# Tóm tắt Nâng cấp Hệ thống cho 4 Thành viên (Chốt trước Bảo vệ)

Tài liệu tóm tắt nhanh toàn bộ điểm mới so với phiên bản ban đầu để 4 thành viên nắm chắc khi ghép nhánh, chạy demo và trả lời vấn đáp.

---

## 1. Cấu trúc CSDL: Giữ nguyên 8 bảng 3NF + Bổ sung 9 cột thực tế

| Bảng | Cột mới | Ràng buộc & Ý nghĩa | Phụ trách kiểm tra |
|---|---|---|---|
| `dbo.RoomTypes` | `AreaSqm`, `BedSummary` | Diện tích (m², `CHECK 10..500`) và cấu hình giường thực tế (`1 giường Queen`, `1 giường King`, ...). | Minh (Phần 1) |
| `dbo.Customers` | `IdType`, `Nationality` | Loại giấy tờ (`CCCD` 12 số, `CMND` 9 số, `Passport` 6–15 ký tự chữ/số qua `CK_Customers_IdentityFormat` dùng `COLLATE Latin1_General_BIN2`) và Quốc tịch (hỗ trợ khách quốc tế Pháp, Nhật, Hàn, Anh). | Đăng (Phần 2) |
| `dbo.Bookings` | `GuestCount`, `BookingSource`, `PaymentMethod`, `CheckedInAt`, `CheckedOutAt` | Số khách (chặn vượt tổng `MaxGuests` bởi cả Backend và Trigger), Kênh đặt (`WalkIn`, `Phone`, `Website`, `OTA`), Hình thức thanh toán (`Cash`, `Transfer`, `Card` ràng buộc `CK_Bookings_PaymentSync`), và dấu thời gian nhận/trả thực tế. | Tiến Anh (Phần 3) |

### Nâng cấp mới ở tầng Trigger & View
- **`dbo.trg_BookingRooms_CheckOverlap`** (`database/01_part3_bookings.sql`): Ngoài kiểm tra trùng lịch ngày `[CheckInDate, CheckOutDate)`, Trigger đã kiểm tra thêm sức chứa `b.GuestCount > SUM(rt.MaxGuests)` theo tập dòng (`inserted`), giúp chặn vi phạm ngay cả khi thao tác trực tiếp trong SSMS.
  - *Lưu ý vấn đáp 1:* Trigger chỉ gắn `AFTER INSERT, UPDATE` (không gắn `DELETE`) để luồng `PUT /api/bookings/:id` có thể xóa phòng cũ trước rồi mới chèn phòng mới mà không bị chặn giữa chừng; cả nhóm cần nắm rõ chi tiết này nếu giảng viên hỏi về thao tác `DELETE` trực tiếp trên `BookingRooms` trong SSMS.
  - *Lưu ý vấn đáp 2:* Khi thao tác tay trên SSMS cho đơn nhiều phòng có `GuestCount` lớn hơn `MaxGuests` của 1 phòng, phải chèn tất cả phòng của đơn trong **1 câu `INSERT` nhiều dòng** (nếu chèn lẻ từng dòng một, dòng đầu sẽ bị Trigger rollback do chưa đủ sức chứa).
- **Set-Based Insert ở Backend (`src/routes/bookings.js`)**: `POST /api/bookings` và `PUT /api/bookings/:id` dùng `insertBookingRoomsBatch` chèn nhiều phòng trong 1 câu `INSERT`, bảo đảm đơn nhiều phòng (ví dụ 2 phòng × 2 khách = 4 khách) vượt qua kiểm tra Trigger chính xác.
- **`dbo.vw_CustomerServiceProfile`** được đưa vào `database/02_views_reports.sql` để đủ cả 4 View ngay sau 4 script khởi tạo chuẩn (`01_part1` → `01_part2` → `01_part3` → `02_views_reports`).

---

## 2. Tính năng Web PMS 4 sao mới theo từng phân hệ

1. **Phần 1 — Minh (`dashboard.html`, `rooms.html`, `users.html`, `login.html`):**
   - Giao diện Indochine (Navy & Gold), Sidebar có icon SVG & mobile drawer, nút **Đổi mật khẩu** dùng chung mọi trang (`POST /api/auth/change-password`).
   - Trang `/users.html` (`src/routes/users.js`) cho Admin tạo/sửa/đặt lại mật khẩu/khóa tài khoản (`IsActive = 0` thu hồi phiên tức thì).
   - **Sơ đồ phòng 4 tầng (`dashboard.html` & `rooms.html`):** Hiển thị ô màu trực quan 4 trạng thái; phòng `Occupied` hiển thị luôn **Tên khách, Mã đơn, Ngày trả** và 2 nút thao tác nhanh **Đơn / DV** (thêm dịch vụ ngay) & **Hóa đơn**.
   - Bảng Dashboard gắn nhãn nổi bật **`Nhận hôm nay`** / **`Trả hôm nay`** cho đơn cần xử lý trong ngày.

2. **Phần 2 — Đăng (`customers.html`, `services.html`, `src/routes/customers.js`):**
   - Hỗ trợ đầy đủ `IdType` (`CCCD`, `CMND`, `Passport`) + gợi ý Quốc tịch (`<datalist>`) + tìm theo hộ chiếu/quốc tịch.
   - **Thanh chip lọc phân khúc khách hàng (`segment`)**: `Tất cả khách` · `Khách quốc tế (Passport)` · `Khách Việt Nam` · `Khách thân thiết (VIP)` · `Chưa đặt phòng (Q10)`.
   - Modal Chi tiết khách hiển thị hạng VIP, tổng chi tiêu + tiền dịch vụ, và lịch sử đặt phòng kèm **Số phòng, Nguồn đặt, Hình thức thanh toán**.

3. **Phần 3 — Tiến Anh (`bookings.html`, `booking-form.html`, `src/routes/bookings.js`):**
   - Tạo đơn hỗ trợ tìm nhanh khách, **`+ Thêm khách mới`** ngay tại form, đối chiếu sức chứa `GuestCount <= SUM(MaxGuests)`, chip yêu cầu đặc biệt, và **`Lưu & Check-in ngay`** (Walk-in).
   - Check-out chọn hình thức thanh toán (`Cash` / `Transfer` / `Card`), tự động chuyển phòng sang `Cleaning`.

4. **Phần 4 — Bách (`reports.html`, `invoice.html`, `backup.html`, `src/routes/reports.js`):**
   - Trang `/reports.html` bổ sung **Tab 3: Kênh đặt, Thanh toán & Dịch vụ** (`GET /api/reports/insights`) phân tích nguồn `WalkIn/Phone/Website/OTA`, phương thức thanh toán, thị trường nội địa/quốc tế và Top dịch vụ bán chạy.
   - Hóa đơn A4 `/invoice.html` có **VietQR động** cho đơn chưa thu tiền và tự động chuyển sang nhãn xác nhận **"Đã thanh toán"** khi đơn đã chốt `Paid` (hoặc ẩn mã QR khi `Cancelled`).

---

## 3. Lệnh chạy & Kiểm tra nhanh

```bash
npm run db:init   # Nạp sạch lại 4 script SQL (~2 giây)
npm test          # Chạy toàn bộ bộ kiểm thử tự động (SQL, API, RBAC, Trigger, Backup/Restore)
npm run dev       # Chạy server tại http://localhost:3000
```
