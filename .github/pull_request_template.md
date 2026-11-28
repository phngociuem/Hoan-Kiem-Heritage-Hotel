## Phân hệ thực hiện
<!-- Đánh dấu [x] vào đúng phần của bạn -->
- [ ] Phần 1: Minh (`24080439`), Auth, Phòng và Hạng phòng
- [ ] Phần 2: Đăng (`24080381`), Khách hàng và Dịch vụ
- [ ] Phần 3: Tiến Anh (`24080377`), Đặt phòng Master-Detail, Trigger và Tra cứu
- [ ] Phần 4: Bách (`24080426`), Báo cáo, Biểu đồ, Hóa đơn và Backup/Restore

## Danh sách file mới hoặc đã sửa
- SQL:
- Backend (`src/routes/...`):
- Frontend (`public/...`):

## Kiểm tra trước khi gửi PR
- [ ] Đã chạy F5 toàn bộ file `.sql` trên SSMS 19 không lỗi, dữ liệu tiếng Việt hiển thị bình thường.
- [ ] Đã kiểm tra cú pháp Node.js (`node --check ...`), test các API CRUD, validate và bắt lỗi SQL (`2627`, `547` trả `409 Conflict`).
- [ ] Không commit file `.env`, `node_modules/`, file `.bak` hoặc đường dẫn cá nhân.
- [ ] Không sửa nhầm file thuộc phần của thành viên khác.
