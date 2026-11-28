# Hướng dẫn làm việc nhóm trên GitHub — Khách sạn Hoàn Kiếm Heritage

Tài liệu này giúp cả 4 thành viên **commit, push và ghép code vào `main` mà không bị conflict**.

---

## 1. Phân chia nhánh Git và File sở hữu (4 thành viên)

Mỗi người **chỉ tạo và sửa các file trong đúng hàng của mình**:

| Thành viên (MSSV) | Nhánh Git (`branch`) | File SQL | File Backend (`src/`) | File Frontend (`public/`) & Tài liệu |
| :--- | :--- | :--- | :--- | :--- |
| **Nguyễn Ngọc Minh** (`24080439`) | `feature/minh-auth-rooms` | `database/01_part1_master_rooms.sql`, `database/04_queries_minh.sql` | `src/app.js`, `src/config/db.js`, `src/middleware/auth.js`, `src/routes/auth.js`, `src/routes/rooms.js` | `public/login.html`, `public/dashboard.html`, `public/rooms.html`, `public/js/layout.js`, `public/css/style.css`, `README.md`, `CONTRIBUTING.md` |
| **Ngô Hải Đăng** (`24080381`) | `feature/dang-cust-svc` | `database/01_part2_customers_services.sql`, `database/04_queries_dang.sql` | `src/routes/customers.js`, `src/routes/services.js` | `public/customers.html`, `public/services.html`, `docs/Tu_Dien_Du_Lieu.docx` |
| **Nguyễn Tiến Anh** (`24080377`) | `feature/tienanh-booking` | `database/01_part3_bookings.sql`, `database/04_queries_tienanh.sql` | `src/routes/bookings.js`, `src/routes/search.js` | `public/booking-form.html`, `public/bookings.html` |
| **Quách Lê Việt Bách** (`24080426`) | `feature/bach-report` | `database/02_views_reports.sql`, `database/04_queries_bach.sql` | `src/routes/reports.js`, `src/routes/backup.js` | `public/reports.html`, `public/invoice.html`, `public/backup.html`, `docs/ERD.png` |

> **Quy tắc 2 file dùng chung (`src/app.js` và `public/js/layout.js`):**
> - Không tự ý sửa 2 file này trực tiếp nếu không báo nhóm, để tránh 4 người cùng sửa 1 dòng gây conflict.
> - Khi mở Pull Request (PR), **Nguyễn Ngọc Minh** sẽ mở comment dòng gắn route trong `src/app.js` và bật link menu trong `public/js/layout.js`.

---

## 2. Quy ước file `.env` cá nhân (KHÔNG đẩy lên GitHub)

Quy ước chung khi cài SQL Server 2019 local của cả 4 máy là tài khoản `sa` với mật khẩu **`Hotel@2026`** (cổng TCP/IP `1433`). Mỗi người copy `.env.example` thành `.env` (file `.env` đã nằm trong `.gitignore`); nếu máy cá nhân đặt mật khẩu khác thì sửa lại dòng `DB_PASSWORD` trong file `.env` của riêng máy mình:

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

---

## 3. Quy trình 5 bước Git (copy-paste chạy lần lượt)

**Bước 1 — Clone repo (làm 1 lần đầu):**
```bash
git clone https://github.com/phngociuem/Hoan-Kiem-Heritage-Hotel.git
cd Hoan-Kiem-Heritage-Hotel
copy .env.example .env
npm install
```
*(Nếu PowerShell báo chặn `npm`, chạy `npm.cmd install`.)*

**Bước 2 — Kéo code mới nhất trên `main` trước khi bắt đầu:**
```bash
git checkout main
git pull origin main
```

**Bước 3 — Tạo hoặc chuyển sang nhánh riêng của mình:**
```bash
git checkout -b feature/ten-phan-he
```
Ví dụ: `git checkout -b feature/dang-cust-svc`.

**Bước 4 — Chạy SQL & Kiểm tra code trước khi commit:**
1. Chạy file `.sql` phần mình trên SSMS 19 (đảm bảo đã chạy `01_part1_master_rooms.sql` trước).
2. Kiểm tra cú pháp file JS vừa viết:
   ```bash
   node --check src/routes/ten_file_cua_ban.js
   ```
3. Kiểm tra không đưa nhầm `.env` hoặc `node_modules/` vào commit:
   ```bash
   git status
   ```

**Bước 5 — Commit & Push lên GitHub rồi tạo Pull Request (PR):**
```bash
git add .
git commit -m "feat(partX): mo ta ngan gon chuc nang vua lam"
git push -u origin feature/ten-phan-he
```
Sau đó lên GitHub -> bấm **Compare & pull request** -> điền theo mẫu có sẵn -> gửi vào `main` và nhắn nhóm kiểm tra.
