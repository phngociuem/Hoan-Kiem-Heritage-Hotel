require('dotenv').config();

const path = require('path');
const express = require('express');
const session = require('express-session');

const { getPool } = require('./config/db');
const { initDatabase } = require('../scripts/init-db');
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

// Phan 1: Auth, Users & Rooms
app.use('/api/auth', authRoutes);
app.use('/api', require('./routes/users'));
app.use('/api', roomRoutes);

// Phan 2: Customers & Services
app.use('/api', require('./routes/customers'));
app.use('/api', require('./routes/services'));
// Phan 3: Bookings & Available Room Search
app.use('/api', require('./routes/bookings'));
app.use('/api', require('./routes/search'));
// Phan 4: Reports, Invoice & Backup/Restore
app.use('/api', require('./routes/reports'));
app.use('/api', require('./routes/backup'));

app.get('/', (req, res) => {
  if (req.session && req.session.user && req.session.user.userId) {
    return res.redirect('/dashboard.html');
  }
  return res.redirect('/login.html');
});

app.use('/api', (req, res) => {
  return res.status(404).json({ error: 'API endpoint không tồn tại.' });
});

async function startServer() {
  try {
    const initResult = await initDatabase({ onlyIfMissing: true });
    if (initResult.initialized) {
      console.log(`Tu dong khoi tao CSDL [${initResult.database}] thanh cong trong ${initResult.elapsedSec}s.`);
    }
    await getPool();
  } catch (err) {
    console.warn(`Canh bao: Khong the tu dong kiem tra/khoi tao SQL Server (${err.message}). Server van khoi dong.`);
  }

  const server = app.listen(PORT, () => {
    console.log(`Hoan Kiem Heritage Hotel server dang chay tai http://localhost:${PORT}`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`Cong ${PORT} dang duoc su dung boi mot cua so server khac. Hay mo http://localhost:${PORT} hoac dong cua so cu.`);
      process.exit(1);
    }
    throw err;
  });
}

startServer();
