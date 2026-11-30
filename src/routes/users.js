const express = require('express');
const bcrypt = require('bcryptjs');
const { sql, getPool } = require('../config/db');
const { requireLogin, requireAdmin } = require('../middleware/auth');

const router = express.Router();

const MAX_SQL_INT = 2147483647;
const USER_ROLES = ['Admin', 'Staff'];

function parsePositiveInt(value) {
  const num = Number(value);
  return Number.isInteger(num) && num > 0 && num <= MAX_SQL_INT ? num : null;
}

function parseBoolBit(value, defaultVal = true) {
  if (value === undefined || value === null || value === '') return defaultVal;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  if (typeof value === 'string') {
    const s = value.trim().toLowerCase();
    if (s === 'false' || s === '0' || s === 'no') return false;
    if (s === 'true' || s === '1' || s === 'yes') return true;
  }
  return Boolean(value);
}

// GET /api/users - Danh sach tai khoan nhan vien (chi Admin, khong tra PasswordHash)
router.get('/users', requireLogin, requireAdmin, async (req, res) => {
  try {
    const pool = await getPool();
    const listRes = await pool.request().query(`
      SELECT
        UserID,
        Username,
        FullName,
        Role,
        IsActive,
        CONVERT(NVARCHAR(19), CreatedAt, 120) AS CreatedAt
      FROM dbo.Users
      ORDER BY
        CASE WHEN Role = N'Admin' THEN 0 ELSE 1 END ASC,
        UserID ASC
    `);

    const items = listRes.recordset || [];
    const totalUsers = items.length;
    const activeUsers = items.filter((u) => u.IsActive).length;
    const inactiveUsers = totalUsers - activeUsers;
    const adminCount = items.filter((u) => u.Role === 'Admin').length;

    return res.json({
      items,
      summary: { totalUsers, activeUsers, inactiveUsers, adminCount },
    });
  } catch (err) {
    console.error('List users error:', err);
    return res.status(500).json({ error: 'Không thể tải danh sách tài khoản nhân viên.' });
  }
});

// POST /api/users - Tao tai khoan nhan vien moi (chi Admin)
router.post('/users', requireLogin, requireAdmin, async (req, res) => {
  try {
    const username = typeof req.body.username === 'string' ? req.body.username.trim().toLowerCase() : '';
    const fullName = typeof req.body.fullName === 'string' ? req.body.fullName.trim() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    const role = typeof req.body.role === 'string' ? req.body.role.trim() : 'Staff';
    const isActive = parseBoolBit(req.body.isActive, true);

    if (!/^[a-z0-9_.-]{3,50}$/.test(username)) {
      return res.status(400).json({
        field: 'username',
        error: 'Tên đăng nhập dài 3 đến 50 ký tự (chữ thường, số, dấu chấm, gạch dưới hoặc gạch ngang).',
      });
    }
    if (!fullName || fullName.length > 100) {
      return res.status(400).json({ field: 'fullName', error: 'Họ và tên phải từ 1 đến 100 ký tự.' });
    }
    if (!password || password.length < 6 || password.length > 100) {
      return res.status(400).json({ field: 'password', error: 'Mật khẩu phải từ 6 đến 100 ký tự.' });
    }
    if (!USER_ROLES.includes(role)) {
      return res.status(400).json({ field: 'role', error: 'Vai trò chỉ nhận Admin hoặc Staff.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const pool = await getPool();
    const result = await pool
      .request()
      .input('Username', sql.NVarChar(50), username)
      .input('PasswordHash', sql.NVarChar(255), passwordHash)
      .input('FullName', sql.NVarChar(100), fullName)
      .input('Role', sql.NVarChar(20), role)
      .input('IsActive', sql.Bit, isActive ? 1 : 0)
      .query(`
        INSERT INTO dbo.Users (Username, PasswordHash, FullName, Role, IsActive)
        OUTPUT
          INSERTED.UserID,
          INSERTED.Username,
          INSERTED.FullName,
          INSERTED.Role,
          INSERTED.IsActive,
          CONVERT(NVARCHAR(19), INSERTED.CreatedAt, 120) AS CreatedAt
        VALUES (@Username, @PasswordHash, @FullName, @Role, @IsActive)
      `);

    return res.status(201).json({ item: result.recordset[0] });
  } catch (err) {
    if (err && (err.number === 2627 || err.number === 2601)) {
      return res.status(409).json({ field: 'username', error: 'Tên đăng nhập này đã tồn tại.' });
    }
    console.error('Create user error:', err);
    return res.status(500).json({ error: 'Không thể tạo tài khoản nhân viên.' });
  }
});

// PUT /api/users/:id - Cap nhat ho ten, vai tro hoac dat lai mat khau (chi Admin)
router.put('/users/:id(\\d+)', requireLogin, requireAdmin, async (req, res) => {
  try {
    const userId = parsePositiveInt(req.params.id);
    if (!userId) {
      return res.status(400).json({ error: 'Mã tài khoản không hợp lệ.' });
    }

    const fullName = typeof req.body.fullName === 'string' ? req.body.fullName.trim() : '';
    const role = typeof req.body.role === 'string' ? req.body.role.trim() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!fullName || fullName.length > 100) {
      return res.status(400).json({ field: 'fullName', error: 'Họ và tên phải từ 1 đến 100 ký tự.' });
    }
    if (!USER_ROLES.includes(role)) {
      return res.status(400).json({ field: 'role', error: 'Vai trò chỉ nhận Admin hoặc Staff.' });
    }
    if (password && (password.length < 6 || password.length > 100)) {
      return res.status(400).json({ field: 'password', error: 'Mật khẩu mới phải từ 6 đến 100 ký tự.' });
    }
    if (userId === req.session.user.userId && role !== 'Admin') {
      return res.status(409).json({ error: 'Không thể tự hạ quyền tài khoản Admin đang đăng nhập.' });
    }

    const pool = await getPool();
    const request = pool
      .request()
      .input('UserID', sql.Int, userId)
      .input('FullName', sql.NVarChar(100), fullName)
      .input('Role', sql.NVarChar(20), role);

    let passwordSql = '';
    if (password) {
      const passwordHash = await bcrypt.hash(password, 10);
      request.input('PasswordHash', sql.NVarChar(255), passwordHash);
      passwordSql = ', PasswordHash = @PasswordHash';
    }

    const result = await request.query(`
      UPDATE dbo.Users
      SET FullName = @FullName,
          Role = @Role${passwordSql}
      OUTPUT
        INSERTED.UserID,
        INSERTED.Username,
        INSERTED.FullName,
        INSERTED.Role,
        INSERTED.IsActive,
        CONVERT(NVARCHAR(19), INSERTED.CreatedAt, 120) AS CreatedAt
      WHERE UserID = @UserID
    `);

    if (!result.recordset[0]) {
      return res.status(404).json({ error: 'Không tìm thấy tài khoản cần cập nhật.' });
    }

    return res.json({ item: result.recordset[0] });
  } catch (err) {
    console.error('Update user error:', err);
    return res.status(500).json({ error: 'Không thể cập nhật tài khoản.' });
  }
});

// PATCH /api/users/:id/active - Khoa hoac mo khoa tai khoan (chi Admin)
router.patch('/users/:id(\\d+)/active', requireLogin, requireAdmin, async (req, res) => {
  try {
    const userId = parsePositiveInt(req.params.id);
    if (!userId) {
      return res.status(400).json({ error: 'Mã tài khoản không hợp lệ.' });
    }
    if (req.body.isActive === undefined) {
      return res.status(400).json({ error: 'Thiếu trạng thái isActive.' });
    }
    const isActive = parseBoolBit(req.body.isActive, true);
    if (userId === req.session.user.userId && !isActive) {
      return res.status(409).json({ error: 'Không thể tự khóa tài khoản đang đăng nhập.' });
    }

    const pool = await getPool();
    const result = await pool
      .request()
      .input('UserID', sql.Int, userId)
      .input('IsActive', sql.Bit, isActive ? 1 : 0)
      .query(`
        UPDATE dbo.Users
        SET IsActive = @IsActive
        OUTPUT
          INSERTED.UserID,
          INSERTED.Username,
          INSERTED.FullName,
          INSERTED.Role,
          INSERTED.IsActive,
          CONVERT(NVARCHAR(19), INSERTED.CreatedAt, 120) AS CreatedAt
        WHERE UserID = @UserID
      `);

    if (!result.recordset[0]) {
      return res.status(404).json({ error: 'Không tìm thấy tài khoản.' });
    }

    return res.json({
      item: result.recordset[0],
      message: isActive ? 'Đã mở khóa tài khoản.' : 'Đã khóa tài khoản.',
    });
  } catch (err) {
    console.error('Toggle user active error:', err);
    return res.status(500).json({ error: 'Không thể đổi trạng thái tài khoản.' });
  }
});

module.exports = router;
