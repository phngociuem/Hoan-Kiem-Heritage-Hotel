// Middleware kiem tra dang nhap va phan quyen Admin/Staff o tang Backend

const { sql, getPool } = require('../config/db');

async function requireLogin(req, res, next) {
  if (!req.session || !req.session.user || !req.session.user.userId) {
    return res.status(401).json({ error: 'Vui lòng đăng nhập để tiếp tục.' });
  }

  try {
    const pool = await getPool();
    const result = await pool
      .request()
      .input('UserID', sql.Int, req.session.user.userId)
      .query(`
        SELECT UserID, Username, FullName, Role, IsActive
        FROM dbo.Users
        WHERE UserID = @UserID
      `);
    const account = result.recordset[0];
    if (!account || !account.IsActive) {
      req.session.destroy(() => {});
      res.clearCookie('connect.sid');
      return res.status(401).json({ error: 'Phiên đăng nhập không còn hiệu lực hoặc tài khoản đã bị khóa.' });
    }

    req.session.user = {
      userId: account.UserID,
      username: account.Username,
      fullName: account.FullName,
      role: account.Role,
    };
    return next();
  } catch (err) {
    console.error('Session verify error:', err);
    return res.status(500).json({ error: 'Không thể xác thực phiên làm việc.' });
  }
}

function requireAdmin(req, res, next) {
  if (!req.session || !req.session.user) {
    return res.status(401).json({ error: 'Vui lòng đăng nhập để tiếp tục.' });
  }
  if (req.session.user.role !== 'Admin') {
    return res.status(403).json({ error: 'Chức năng này chỉ dành cho tài khoản Admin.' });
  }
  return next();
}

module.exports = {
  requireLogin,
  requireAdmin,
};
