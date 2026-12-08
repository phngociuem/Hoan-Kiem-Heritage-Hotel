const express = require('express');
const bcrypt = require('bcryptjs');
const { sql, getPool } = require('../config/db');
const { requireLogin } = require('../middleware/auth');

const router = express.Router();

// POST /api/auth/login - Xac thuc tai khoan le tan / quan tri vien
router.post('/login', async (req, res) => {
  try {
    const username = typeof req.body.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!username || username.length > 50 || !password || password.length > 100) {
      return res.status(400).json({ error: 'Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu hợp lệ.' });
    }

    const pool = await getPool();
    const result = await pool
      .request()
      .input('Username', sql.NVarChar(50), username)
      .query(`
        SELECT
          UserID,
          Username,
          PasswordHash,
          FullName,
          Role,
          IsActive
        FROM dbo.Users
        WHERE Username = @Username
      `);

    const user = result.recordset[0];
    if (!user || !user.IsActive) {
      return res.status(401).json({ error: 'Tên đăng nhập hoặc mật khẩu không đúng, hoặc tài khoản đã bị khóa.' });
    }

    const isMatch = await bcrypt.compare(password, user.PasswordHash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Tên đăng nhập hoặc mật khẩu không đúng.' });
    }

    const sessionUser = {
      userId: user.UserID,
      username: user.Username,
      fullName: user.FullName,
      role: user.Role,
    };

    // Cap lai session ID moi sau khi dang nhap de chong tan cong co dinh phien (Session Fixation)
    return req.session.regenerate((regenErr) => {
      if (regenErr) {
        console.error('Session regenerate error:', regenErr);
        return res.status(500).json({ error: 'Không thể khởi tạo phiên đăng nhập.' });
      }
      req.session.user = sessionUser;
      return req.session.save((saveErr) => {
        if (saveErr) {
          console.error('Session save error:', saveErr);
          return res.status(500).json({ error: 'Không thể lưu phiên đăng nhập.' });
        }
        return res.json({ user: sessionUser });
      });
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Không thể đăng nhập lúc này. Kiểm tra kết nối SQL Server.' });
  }
});

// POST /api/auth/logout - Xoa session dang nhap hien tai
router.post('/logout', (req, res) => {
  if (!req.session) {
    return res.json({ message: 'Đã đăng xuất.' });
  }
  return req.session.destroy((err) => {
    if (err) {
      console.error('Logout error:', err);
      return res.status(500).json({ error: 'Không thể đăng xuất.' });
    }
    res.clearCookie('connect.sid');
    return res.json({ message: 'Đã đăng xuất thành công.' });
  });
});

// GET /api/auth/me - Tra ve thong tin nguoi dung dang dang nhap
router.get('/me', requireLogin, (req, res) => {
  return res.json({ user: req.session.user });
});

// POST /api/auth/change-password - Nguoi dung tu doi mat khau ca nhan
router.post('/change-password', requireLogin, async (req, res) => {
  try {
    const currentPassword = typeof req.body.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Vui lòng nhập mật khẩu hiện tại và mật khẩu mới.' });
    }
    if (newPassword.length < 6 || newPassword.length > 100) {
      return res.status(400).json({ error: 'Mật khẩu mới phải từ 6 đến 100 ký tự.' });
    }
    if (newPassword === currentPassword) {
      return res.status(400).json({ error: 'Mật khẩu mới phải khác mật khẩu hiện tại.' });
    }

    const pool = await getPool();
    const userRes = await pool
      .request()
      .input('UserID', sql.Int, req.session.user.userId)
      .query('SELECT UserID, PasswordHash, IsActive FROM dbo.Users WHERE UserID = @UserID');

    const account = userRes.recordset[0];
    if (!account || !account.IsActive) {
      return res.status(401).json({ error: 'Tài khoản không tồn tại hoặc đã bị khóa.' });
    }

    const isMatch = await bcrypt.compare(currentPassword, account.PasswordHash);
    if (!isMatch) {
      return res.status(400).json({ error: 'Mật khẩu hiện tại không đúng.' });
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await pool
      .request()
      .input('UserID', sql.Int, req.session.user.userId)
      .input('PasswordHash', sql.NVarChar(255), newHash)
      .query('UPDATE dbo.Users SET PasswordHash = @PasswordHash WHERE UserID = @UserID');

    return res.json({ message: 'Đã đổi mật khẩu thành công.' });
  } catch (err) {
    console.error('Change password error:', err);
    return res.status(500).json({ error: 'Không thể đổi mật khẩu lúc này.' });
  }
});

module.exports = router;
