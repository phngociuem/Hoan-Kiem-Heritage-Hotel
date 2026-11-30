require('dotenv').config();

const path = require('path');
const express = require('express');
const session = require('express-session');

const { getPool } = require('./config/db');
const authRoutes = require('./routes/auth');
const roomRoutes = require('./routes/rooms');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    secret: process.env.SESSION_SECRET || 'hoan-kiem-heritage-dev-secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 8 * 60 * 60 * 1000,
    },
  })
);

app.use(express.static(path.join(__dirname, '..', 'public')));

// Kiem tra trang thai may chu va ket noi SQL Server
app.get('/api/health', async (req, res) => {
  try {
    const pool = await getPool();
    await pool.request().query('SELECT 1 AS ok');
    return res.json({ ok: true, database: process.env.DB_DATABASE || 'HoanKiemHeritageHotel' });
  } catch (err) {
    console.error('Healthcheck error:', err.message);
    return res.status(503).json({ ok: false, error: 'Chưa kết nối được SQL Server.' });
  }
});

// Phan 1 (Nguyen Ngoc Minh): Auth & Rooms
app.use('/api/auth', authRoutes);
app.use('/api', roomRoutes);

// Diem ghep routes cho cac thanh vien tiep theo:
// Phan 2 (Ngo Hai Dang - 24080381): Customers & Services
app.use('/api', require('./routes/customers'));
app.use('/api', require('./routes/services'));
// Phan 3 (Nguyen Tien Anh - 24080377): Bookings & Available Room Search
app.use('/api', require('./routes/bookings'));
app.use('/api', require('./routes/search'));
// Phan 4 (Quach Le Viet Bach - 24080426): Reports, Invoice & Backup/Restore
app.use('/api', require('./routes/reports'));
app.use('/api', require('./routes/backup'));

app.get('/', (req, res) => {
  return res.redirect('/dashboard.html');
});

app.use('/api', (req, res) => {
  return res.status(404).json({ error: 'API endpoint không tồn tại.' });
});

app.listen(PORT, () => {
  console.log(`Hoan Kiem Heritage Hotel server dang chay tai http://localhost:${PORT}`);
});
