## Phân hệ thực hiện
<!-- Đánh dấu [x] vào đúng phần của bạn -->
- [ ] Phần 1 — Minh (`24080439`): Auth, Phòng & Hạng phòng
- [ ] Phần 2 — Đăng (`24080381`): Khách hàng & Dịch vụ
- [ ] Phần 3 — Tiến Anh (`24080377`): Đặt phòng Master–Detail, Trigger & Tra cứu
- [ ] Phần 4 — Bách (`24080426`): Báo cáo, Biểu đồ, Hóa đơn & Backup/Restore

## Danh sách file mới / đã sửa
- SQL:
- Backend (`src/routes/...`):
- Frontend (`public/...`):

## Kiểm tra trước khi gửi PR
- [ ] Đã chạy F5 toàn bộ script `.sql` trên SSMS 19 không lỗi (dữ liệu tiếng Việt hiển thị đúng).
- [ ] Đã kiểm tra cú pháp Node.js (`node --check ...`) và test các API CRUD / validate / lỗi SQL (`2627`, `547` -> `409 Conflict`).
- [ ] Không commit file `.env`, `node_modules/`, file `.bak` hoặc đường dẫn cá nhân.
- [ ] Không sửa file của thành viên khác ngoài phạm vi phân công.
