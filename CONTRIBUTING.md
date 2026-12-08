# Quy trình làm việc nhóm trên GitHub

Mỗi người làm trên nhánh riêng và chỉ tạo hoặc sửa đúng các file thuộc phần của mình để tránh đụng code khi ghép vào `main`.

## 1. Chia nhánh Git và file phụ trách

| Thành viên (MSSV) | Nhánh Git | File SQL | File Backend (`src/`) | File Frontend (`public/`) và tài liệu |
| :--- | :--- | :--- | :--- | :--- |
| Nguyễn Ngọc Minh (`24080439`) | `feature/minh-auth-rooms` | `database/01_part1_master_rooms.sql`, `database/04_queries_minh.sql` | `src/app.js`, `src/config/db.js`, `src/middleware/auth.js`, `src/routes/auth.js`, `src/routes/users.js`, `src/routes/rooms.js`, `scripts/init-db.js`, `tests/run-tests.js` | `public/login.html`, `public/dashboard.html`, `public/rooms.html`, `public/users.html`, `public/js/layout.js`, `public/css/style.css`, `README.md`, `CONTRIBUTING.md` |
| Ngô Hải Đăng (`24080381`) | `feature/dang-cust-svc` | `database/01_part2_customers_services.sql`, `database/04_queries_dang.sql` | `src/routes/customers.js`, `src/routes/services.js` | `public/customers.html`, `public/services.html`, `docs/g2_data_dictionary.docx`, `docs/g2_report.docx`, `docs/g2_slide.pptx` |
| Nguyễn Tiến Anh (`24080377`) | `feature/tienanh-booking` | `database/01_part3_bookings.sql`, `database/04_queries_tienanh.sql` | `src/routes/bookings.js`, `src/routes/search.js` | `public/booking-form.html`, `public/bookings.html` |
| Quách Lê Việt Bách (`24080426`) | `feature/bach-report` | `database/02_views_reports.sql`, `database/04_queries_bach.sql` | `src/routes/reports.js`, `src/routes/backup.js` | `public/reports.html`, `public/invoice.html`, `public/backup.html`, `docs/g2_erd.png` |

Quy định về 2 file dùng chung (`src/app.js` và `public/js/layout.js`):
- Không tự ý sửa trực tiếp 2 file này trên nhánh riêng để tránh 4 người sửa trùng 1 chỗ.
- Khi có Pull Request mới, Nguyễn Ngọc Minh sẽ mở comment gắn route trong `src/app.js` và bật link menu trong `public/js/layout.js`.

## 2. File `.env` trên máy cá nhân

Quy ước cài SQL Server 2019 local của nhóm là tài khoản `sa` với mật khẩu `Hotel@2026`, cổng TCP/IP `1433`. Copy `.env.example` thành `.env` (file `.env` đã được `.gitignore` chặn, không đẩy lên GitHub); nếu máy cá nhân đặt mật khẩu khác thì sửa lại dòng `DB_PASSWORD`:

```env
PORT=3000
SESSION_SECRET=hoan-kiem-heritage-change-this-secret
DB_SERVER=localhost
DB_PORT=1433
DB_INSTANCE=
DB_DATABASE=HoanKiemHeritageHotel
DB_USER=sa
DB_PASSWORD=Hotel@2026
```

## 3. 5 bước Git cơ bản

### Bước 1: Clone repo (chỉ chạy lần đầu)
```bash
git clone https://github.com/phngociuem/Hoan-Kiem-Heritage-Hotel.git
cd Hoan-Kiem-Heritage-Hotel
copy .env.example .env
npm install
```
Trên macOS dùng `cp .env.example .env`. Nếu PowerShell trên Windows chặn lệnh `npm`, chạy `npm.cmd install`.

### Bước 2: Kéo bản mới nhất từ `main` trước khi làm
```bash
git checkout main
git pull origin main
```

### Bước 3: Chuyển sang nhánh riêng
```bash
git checkout -b feature/ten-phan-he
```
Ví dụ: `git checkout -b feature/dang-cust-svc`.

### Bước 4: Kiểm tra SQL và code trước khi commit
1. Chạy thử file `.sql` của bạn trên SSMS 19 (hoặc extension MSSQL trong VS Code trên macOS) sau khi đã chạy `01_part1_master_rooms.sql`.
2. Kiểm tra cú pháp file JavaScript mới viết:
   ```bash
   node --check src/routes/ten_file_cua_ban.js
   ```
3. Kiểm tra lại `git status` để chắc chắn không đưa nhầm `.env` hoặc `node_modules/` vào commit.

### Bước 5: Commit, push và mở Pull Request
```bash
git add .
git commit -m "feat(partX): mo ta ngan gon chuc nang vua lam"
git push -u origin feature/ten-phan-he
```
Lên GitHub bấm **Compare & pull request**, điền mẫu có sẵn rồi gửi vào `main`.
