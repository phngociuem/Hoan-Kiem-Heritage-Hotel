// Middleware kiem tra dang nhap va phan quyen Admin/Staff o tang Backend

function requireLogin(req, res, next) {
  if (!req.session || !req.session.user) {
    return res.status(401).json({ error: 'Vui lòng đăng nhập để tiếp tục.' });
  }
  return next();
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
