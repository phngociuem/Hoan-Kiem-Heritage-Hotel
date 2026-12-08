/*
 * Bo kiem thu tu dong toan he thong Hoan Kiem Heritage Hotel
 * Chay bang lenh: npm test (hoac npm.cmd test tren Windows)
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { execFileSync, spawn } = require('node:child_process');

require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });

const { sql, getPool, resetPool } = require('../src/config/db');

const ROOT_DIR = path.resolve(__dirname, '..');
const TEST_PORT = 3099;
const BASE_URL = `http://127.0.0.1:${TEST_PORT}`;

let passedCount = 0;

function pass(label, detail = '') {
  passedCount += 1;
  const suffix = detail ? ` (${detail})` : '';
  console.log(`  [PASS] ${label}${suffix}`);
}

function collectJsFiles(dirPath) {
  const out = [];
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectJsFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      out.push(full);
    }
  }
  return out;
}

class HttpClient {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
    this.cookies = new Map();
  }

  getCookieHeader() {
    if (this.cookies.size === 0) return '';
    return Array.from(this.cookies.entries())
      .map(([k, v]) => `${k}=${v}`)
      .join('; ');
  }

  storeSetCookies(res) {
    const rawList = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
    for (const raw of rawList) {
      const pair = String(raw).split(';')[0];
      const eqIdx = pair.indexOf('=');
      if (eqIdx > 0) {
        const key = pair.slice(0, eqIdx).trim();
        const val = pair.slice(eqIdx + 1).trim();
        if (val) {
          this.cookies.set(key, val);
        } else {
          this.cookies.delete(key);
        }
      }
    }
  }

  async request(urlPath, options = {}) {
    const headers = { ...(options.headers || {}) };
    const cookieHeader = this.getCookieHeader();
    if (cookieHeader) headers.Cookie = cookieHeader;
    if (options.body && typeof options.body === 'object' && !(options.body instanceof Buffer)) {
      headers['Content-Type'] = 'application/json';
    }

    const res = await fetch(`${this.baseUrl}${urlPath}`, {
      method: options.method || 'GET',
      headers,
      body: options.body && typeof options.body === 'object' ? JSON.stringify(options.body) : options.body,
      redirect: 'manual',
    });
    this.storeSetCookies(res);

    const contentType = res.headers.get('content-type') || '';
    const buf = Buffer.from(await res.arrayBuffer());
    let json = null;
    if (contentType.includes('application/json')) {
      json = JSON.parse(buf.toString('utf8'));
    }
    return { status: res.status, headers: res.headers, buffer: buf, text: buf.toString('utf8'), json };
  }
}

async function waitForServer(timeoutMs = 15000) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    try {
      const res = await fetch(`${BASE_URL}/api/health`);
      if (res.ok) return;
    } catch {
      // Cho server khoi dong
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Server test tren cong ${TEST_PORT} khong phan hoi sau ${timeoutMs}ms.`);
}

async function runStaticChecks() {
  console.log('\n1. Kiem tra cu phap JS & HTML inline script...');
  const jsFiles = [
    ...collectJsFiles(path.join(ROOT_DIR, 'src')),
    path.join(ROOT_DIR, 'public', 'js', 'layout.js'),
  ];
  for (const file of jsFiles) {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  }
  pass('node --check toan bo src/ va public/js/layout.js', `${jsFiles.length} files`);

  const htmlFiles = fs
    .readdirSync(path.join(ROOT_DIR, 'public'))
    .filter((f) => f.endsWith('.html'))
    .sort();
  assert.equal(htmlFiles.length, 11, `Ky vong 11 trang HTML, thuc te co ${htmlFiles.length}`);

  for (const vendorFile of ['bootstrap.min.css', 'bootstrap.bundle.min.js', 'chart.umd.min.js']) {
    const fullVendor = path.join(ROOT_DIR, 'public', 'vendor', vendorFile);
    assert.ok(fs.existsSync(fullVendor) && fs.statSync(fullVendor).size > 50000, `Thieu hoac hong thu vien offline public/vendor/${vendorFile}`);
  }
  const styleCss = fs.readFileSync(path.join(ROOT_DIR, 'public', 'css', 'style.css'), 'utf8');
  assert.ok(!styleCss.includes('fonts.googleapis.com'), 'style.css khong duoc @import font ngoai');
  for (const guardSql of ['01_part1_master_rooms.sql', '01_part2_customers_services.sql']) {
    const sqlText = fs.readFileSync(path.join(ROOT_DIR, 'database', guardSql), 'utf8');
    assert.ok(sqlText.includes('SET NOEXEC ON') && sqlText.includes('SET NOEXEC OFF'), `${guardSql} phai dung SET NOEXEC ON/OFF`);
  }

  let scriptCount = 0;
  for (const file of htmlFiles) {
    const content = fs.readFileSync(path.join(ROOT_DIR, 'public', file), 'utf8');
    assert.ok(!content.includes('cdn.jsdelivr.net'), `${file} van con link CDN ngoai`);
    const matches = [...content.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
    for (let i = 0; i < matches.length; i += 1) {
      const code = matches[i][1];
      if (code.trim()) {
        new vm.Script(code, { filename: `${file}#${i}` });
        scriptCount += 1;
      }
    }
  }
  pass('Bien dich vm.Script cho tat ca trang HTML', `${htmlFiles.length} HTML, ${scriptCount} inline blocks`);
}

async function runSqlAudit() {
  console.log('\n2. Kiem toan CSDL SQL Server (Schema, Views, Triggers, Seed, Doanh thu)...');
  const pool = await getPool();

  // 2a. Doi tuong CSDL
  const objRes = await pool.request().query(`
    SELECT
      (SELECT COUNT(*) FROM sys.tables WHERE schema_id = SCHEMA_ID('dbo') AND is_ms_shipped = 0) AS TableCount,
      (SELECT COUNT(*) FROM sys.views WHERE schema_id = SCHEMA_ID('dbo')) AS ViewCount,
      (SELECT COUNT(*) FROM sys.procedures WHERE schema_id = SCHEMA_ID('dbo') AND is_ms_shipped = 0) AS ProcCount,
      (SELECT COUNT(*) FROM sys.objects WHERE schema_id = SCHEMA_ID('dbo') AND type IN ('FN','IF','TF')) AS FuncCount,
      (SELECT COUNT(*) FROM sys.triggers WHERE parent_class = 1) AS TriggerCount
  `);
  const objs = objRes.recordset[0];
  assert.equal(objs.TableCount, 8, 'Phai co dung 8 bang 3NF');
  assert.equal(objs.ViewCount, 4, 'Phai co dung 4 Views');
  assert.equal(objs.ProcCount, 2, 'Phai co dung 2 Stored Procedures');
  assert.equal(objs.FuncCount, 1, 'Phai co dung 1 Scalar Function');
  assert.equal(objs.TriggerCount, 4, 'Phai co dung 4 Triggers');
  pass('So luong doi tuong SQL Server khop 100%', '8 tables, 4 views, 2 procs, 1 fn, 4 triggers');

  // 2b. 9 cot bo sung thuc te
  const colRes = await pool.request().query(`
    SELECT TABLE_NAME, COLUMN_NAME
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = 'dbo'
      AND (
        (TABLE_NAME = 'RoomTypes' AND COLUMN_NAME IN ('AreaSqm', 'BedSummary'))
        OR (TABLE_NAME = 'Customers' AND COLUMN_NAME IN ('IdType', 'Nationality'))
        OR (TABLE_NAME = 'Bookings' AND COLUMN_NAME IN ('GuestCount', 'BookingSource', 'PaymentMethod', 'CheckedInAt', 'CheckedOutAt'))
      )
  `);
  assert.equal(colRes.recordset.length, 9, `Thieu cot moi (tim thay ${colRes.recordset.length}/9)`);
  pass('Xac nhan 9 cot nghiep vu moi trong INFORMATION_SCHEMA.COLUMNS');

  // 2c. So luong hat giong & tinh toan ven du lieu
  const auditRes = await pool.request().query(`
    SELECT
      (SELECT COUNT(*) FROM dbo.Users) AS UsersCount,
      (SELECT COUNT(*) FROM dbo.RoomTypes) AS RoomTypesCount,
      (SELECT COUNT(*) FROM dbo.Rooms) AS RoomsCount,
      (SELECT COUNT(*) FROM dbo.Customers) AS CustomersCount,
      (SELECT COUNT(*) FROM dbo.Customers WHERE IdType = N'Passport') AS PassportCustomersCount,
      (SELECT COUNT(*) FROM dbo.Services) AS ServicesCount,
      (SELECT COUNT(*) FROM dbo.Bookings) AS BookingsCount,
      (SELECT COUNT(*) FROM dbo.BookingRooms) AS BookingRoomsCount,
      (SELECT COUNT(*) FROM dbo.BookingServices) AS BookingServicesCount,
      (
        SELECT COUNT(*)
        FROM dbo.Bookings AS b
        WHERE b.Status <> N'Cancelled'
          AND ABS(
            b.TotalAmount - (
              dbo.fn_CalculateNights(b.CheckInDate, b.CheckOutDate) * ISNULL((
                SELECT SUM(CAST(br.PricePerNight AS DECIMAL(14, 2)))
                FROM dbo.BookingRooms AS br WHERE br.BookingID = b.BookingID
              ), 0)
              + ISNULL((
                SELECT SUM(CAST(bs.Quantity AS DECIMAL(14, 2)) * CAST(bs.UnitPrice AS DECIMAL(14, 2)))
                FROM dbo.BookingServices AS bs WHERE bs.BookingID = b.BookingID
              ), 0)
            )
          ) > 0.01
      ) AS TotalMismatchCount,
      (
        SELECT COUNT(*)
        FROM dbo.Bookings AS b
        WHERE b.Status IN (N'Confirmed', N'CheckedIn')
          AND b.GuestCount > ISNULL((
            SELECT SUM(rt.MaxGuests)
            FROM dbo.BookingRooms AS br
            INNER JOIN dbo.Rooms AS r ON br.RoomID = r.RoomID
            INNER JOIN dbo.RoomTypes AS rt ON r.RoomTypeID = rt.RoomTypeID
            WHERE br.BookingID = b.BookingID
          ), 0)
      ) AS CapacityViolationCount,
      (
        SELECT COUNT(*)
        FROM dbo.BookingRooms AS br1
        INNER JOIN dbo.Bookings AS b1 ON br1.BookingID = b1.BookingID AND b1.Status IN (N'Confirmed', N'CheckedIn')
        INNER JOIN dbo.BookingRooms AS br2 ON br1.RoomID = br2.RoomID AND br1.BookingID < br2.BookingID
        INNER JOIN dbo.Bookings AS b2 ON br2.BookingID = b2.BookingID AND b2.Status IN (N'Confirmed', N'CheckedIn')
        WHERE b1.CheckInDate < b2.CheckOutDate AND b2.CheckInDate < b1.CheckOutDate
      ) AS OverlapCount
  `);
  const a = auditRes.recordset[0];
  assert.equal(a.UsersCount, 5, 'Users seed >= 5');
  assert.equal(a.RoomTypesCount, 5, 'RoomTypes = 5');
  assert.equal(a.RoomsCount, 20, 'Rooms = 20');
  assert.equal(a.CustomersCount, 25, 'Customers = 25');
  assert.equal(a.PassportCustomersCount, 4, 'PassportCustomers = 4');
  assert.equal(a.ServicesCount, 18, 'Services = 18');
  assert.equal(a.BookingsCount, 40, 'Bookings = 40');
  assert.equal(a.BookingRoomsCount, 59, 'BookingRooms = 59');
  assert.equal(a.BookingServicesCount, 66, 'BookingServices = 66');
  assert.equal(a.TotalMismatchCount, 0, 'TotalAmount mismatch phai bang 0');
  assert.equal(a.CapacityViolationCount, 0, 'Capacity violation phai bang 0');
  assert.equal(a.OverlapCount, 0, 'Date overlap phai bang 0');
  pass('Toan ven du lieu mau & khong co sai lech TotalAmount / Capacity / Overlap');

  // 2d. Doi chieu doanh thu 4 nguon (Bookings, vw_BookingInvoiceDetail, vw_RevenueSummary, sp_GetRevenueReport)
  const revDirect = Number((await pool.request().query(`SELECT SUM(TotalAmount) AS T FROM dbo.Bookings WHERE Status <> N'Cancelled'`)).recordset[0].T);
  const revInv = Number((await pool.request().query(`SELECT SUM(TotalAmount) AS T FROM dbo.vw_BookingInvoiceDetail WHERE Status <> N'Cancelled'`)).recordset[0].T);
  const revSummary = Number((await pool.request().query(`SELECT SUM(TotalAmount) AS T FROM dbo.vw_RevenueSummary`)).recordset[0].T);
  const spRes = await pool.request().input('PeriodType', sql.NVarChar(10), 'year').execute('dbo.sp_GetRevenueReport');
  const revSp = spRes.recordset.reduce((s, row) => s + Number(row.TotalRevenue || 0), 0);
  assert.equal(revDirect, revInv, 'Bookings vs vw_BookingInvoiceDetail khong khop');
  assert.equal(revDirect, revSummary, 'Bookings vs vw_RevenueSummary khong khop');
  assert.equal(revDirect, revSp, 'Bookings vs sp_GetRevenueReport khong khop');
  pass('Doi chieu doanh thu 4 nguon khop nhau tuyet doi', `${revDirect.toLocaleString('en-US')} VND`);

  // 2e. Q08 theo tang (MIN < AVG < MAX), Q10, Q11, Q12
  const q08 = await pool.request().query(`
    SELECT
      r.Floor,
      COUNT(r.RoomID) AS TotalRooms,
      SUM(CASE WHEN r.Status = N'Available' THEN 1 ELSE 0 END) AS AvailableRooms,
      MIN(rt.BasePrice) AS MinP,
      CAST(AVG(rt.BasePrice) AS DECIMAL(12,2)) AS AvgP,
      MAX(rt.BasePrice) AS MaxP
    FROM dbo.Rooms AS r
    INNER JOIN dbo.RoomTypes AS rt ON r.RoomTypeID = rt.RoomTypeID
    GROUP BY r.Floor
    ORDER BY r.Floor ASC
  `);
  assert.equal(q08.recordset.length, 4, 'Q08 phai tra ve du 4 tang');
  assert.ok(q08.recordset.some((row) => Number(row.MinP) < Number(row.AvgP) && Number(row.AvgP) < Number(row.MaxP)), 'Q08 phai co tang thoa MIN < AVG < MAX');

  const q10 = await pool.request().query(`
    SELECT c.CustomerID
    FROM dbo.Customers AS c
    LEFT JOIN dbo.Bookings AS b
      ON c.CustomerID = b.CustomerID
      AND b.Status <> N'Cancelled'
    WHERE b.BookingID IS NULL
    ORDER BY c.CustomerID ASC
  `);
  assert.equal(q10.recordset.length, 3, 'Q10 phai tim duoc dung 3 khach chua co don hop le');

  const q11 = await pool.request().query(`
    SELECT r.RoomID, r.RoomNumber
    FROM dbo.Rooms AS r
    INNER JOIN dbo.RoomTypes AS rt ON r.RoomTypeID = rt.RoomTypeID
    LEFT JOIN (
      SELECT DISTINCT br.RoomID
      FROM dbo.BookingRooms AS br
      INNER JOIN dbo.Bookings AS b ON br.BookingID = b.BookingID
      WHERE b.Status <> N'Cancelled'
    ) AS ab ON r.RoomID = ab.RoomID
    WHERE ab.RoomID IS NULL
    ORDER BY r.RoomNumber ASC
  `);
  assert.deepEqual(
    q11.recordset.map((row) => row.RoomNumber),
    ['404', '405'],
    'Q11 phai tim dung 2 phong chua co don hop le (404, 405)'
  );

  const q12 = await pool.request().query(`
    SELECT s.ServiceID, s.ServiceName
    FROM dbo.Services AS s
    LEFT JOIN dbo.BookingServices AS bs ON s.ServiceID = bs.ServiceID
    WHERE bs.BookingServiceID IS NULL
    ORDER BY s.ServiceID ASC
  `);
  assert.equal(q12.recordset.length, 2, 'Q12 phai tim dung 2 dich vu chua tung duoc su dung');
  assert.deepEqual(
    q12.recordset.map((row) => row.ServiceID),
    [17, 18],
    'Q12 phai tra ve dung 2 dich vu ID 17, 18'
  );
  pass('Cac truy van Q08 (4 tang), Q10, Q11, Q12 hoat dong dung');

  // 2f. Kiem thu CHECK constraints & Trigger capacity trong TRANSACTION + ROLLBACK
  const runExpectingReject = async (label, queryFn) => {
    const tx = new sql.Transaction(pool);
    await tx.begin();
    let rejected = false;
    try {
      await queryFn(new sql.Request(tx));
    } catch {
      rejected = true;
    } finally {
      try {
        await tx.rollback();
      } catch {
        // Neu trigger da ROLLBACK TRANSACTION truoc do thi bo qua
      }
    }
    assert.equal(rejected, true, label);
  };

  await runExpectingReject('CK_Customers_IdentityFormat phai chan CCCD 5 so', (req) =>
    req.query(`
      INSERT INTO dbo.Customers (FullName, Phone, IdType, IdentityNumber, Nationality)
      VALUES (N'Test Loi CCCD', N'0999888777', N'CCCD', N'12345', N'Việt Nam');
    `)
  );

  await runExpectingReject('CK_Bookings_PaymentSync phai chan Paid khi PaymentMethod IS NULL', (req) =>
    req.query(`
      INSERT INTO dbo.Bookings (BookingCode, CustomerID, CreatedByUserID, CheckInDate, CheckOutDate, Status, PaymentStatus, PaymentMethod)
      VALUES (N'HK-TEST-ERR', 1, 1, '2026-12-20', '2026-12-21', N'CheckedOut', N'Paid', NULL);
    `)
  );

  const activeBk = (await pool.request().query(`SELECT TOP (1) BookingID FROM dbo.Bookings WHERE Status IN (N'Confirmed', N'CheckedIn') ORDER BY BookingID`)).recordset[0];
  assert.ok(activeBk, 'Phai co it nhat 1 don Confirmed/CheckedIn trong du lieu mau');
  await runExpectingReject('trg_Bookings_UpdateDatesOrStatus phai chan GuestCount vuot MaxGuests', (req) =>
    req.input('BID', sql.Int, activeBk.BookingID).query(`
      UPDATE dbo.Bookings SET GuestCount = 99 WHERE BookingID = @BID;
    `)
  );

  await runExpectingReject('trg_BookingRooms_CheckOverlap phai chan chen BookingRooms thieu suc chua', (req) =>
    req.query(`
      DECLARE @NewId INT;
      INSERT INTO dbo.Bookings (BookingCode, CustomerID, CreatedByUserID, CheckInDate, CheckOutDate, GuestCount, BookingSource, Status)
      VALUES (N'HK-CAP-ERR', 1, 1, '2027-01-10', '2027-01-12', 8, N'WalkIn', N'Confirmed');
      SET @NewId = SCOPE_IDENTITY();
      DECLARE @SmallRoom INT = (
        SELECT TOP (1) r.RoomID
        FROM dbo.Rooms AS r INNER JOIN dbo.RoomTypes AS rt ON r.RoomTypeID = rt.RoomTypeID
        WHERE rt.MaxGuests <= 2
      );
      INSERT INTO dbo.BookingRooms (BookingID, RoomID, PricePerNight) VALUES (@NewId, @SmallRoom, 950000);
    `)
  );

  // Kiem thu Trigger chong trung lich (overlap bi chan) va ngay lien ke (CheckOut == CheckIn thanh cong) + tu tang TotalAmount khi keo dai dem
  await runExpectingReject('trg_BookingRooms_CheckOverlap phai chan dat trung phong cung khoang ngay', (req) =>
    req.query(`
      DECLARE @B1 INT, @B2 INT, @R INT = (SELECT TOP (1) RoomID FROM dbo.Rooms ORDER BY RoomID);
      INSERT INTO dbo.Bookings (BookingCode, CustomerID, CreatedByUserID, CheckInDate, CheckOutDate, GuestCount, BookingSource, Status)
      VALUES (N'HK-OVL-1', 1, 1, '2027-03-01', '2027-03-04', 1, N'WalkIn', N'Confirmed');
      SET @B1 = SCOPE_IDENTITY();
      INSERT INTO dbo.BookingRooms (BookingID, RoomID, PricePerNight) VALUES (@B1, @R, 1000000);

      INSERT INTO dbo.Bookings (BookingCode, CustomerID, CreatedByUserID, CheckInDate, CheckOutDate, GuestCount, BookingSource, Status)
      VALUES (N'HK-OVL-2', 2, 1, '2027-03-03', '2027-03-05', 1, N'WalkIn', N'Confirmed');
      SET @B2 = SCOPE_IDENTITY();
      INSERT INTO dbo.BookingRooms (BookingID, RoomID, PricePerNight) VALUES (@B2, @R, 1000000);
    `)
  );

  const boundaryTx = new sql.Transaction(pool);
  await boundaryTx.begin();
  try {
    const bReq = new sql.Request(boundaryTx);
    const adjRes = await bReq.query(`
      DECLARE @B1 INT, @B2 INT, @R INT = (SELECT TOP (1) RoomID FROM dbo.Rooms ORDER BY RoomID);
      INSERT INTO dbo.Bookings (BookingCode, CustomerID, CreatedByUserID, CheckInDate, CheckOutDate, GuestCount, BookingSource, Status)
      VALUES (N'HK-ADJ-1', 1, 1, '2027-04-01', '2027-04-03', 1, N'WalkIn', N'Confirmed');
      SET @B1 = SCOPE_IDENTITY();
      INSERT INTO dbo.BookingRooms (BookingID, RoomID, PricePerNight) VALUES (@B1, @R, 1000000);

      -- Don lien ke: nhan 03/04 dung ngay tra cua don truoc -> hop le
      INSERT INTO dbo.Bookings (BookingCode, CustomerID, CreatedByUserID, CheckInDate, CheckOutDate, GuestCount, BookingSource, Status)
      VALUES (N'HK-ADJ-2', 2, 1, '2027-04-03', '2027-04-05', 1, N'WalkIn', N'Confirmed');
      SET @B2 = SCOPE_IDENTITY();
      INSERT INTO dbo.BookingRooms (BookingID, RoomID, PricePerNight) VALUES (@B2, @R, 1000000);

      -- Keo dai don 2 them 2 dem (tu 2 dem -> 4 dem): Trigger phai tu cap nhat TotalAmount tu 2.000.000 len 4.000.000
      DECLARE @BeforeTotal DECIMAL(12,2) = (SELECT TotalAmount FROM dbo.Bookings WHERE BookingID = @B2);
      UPDATE dbo.Bookings SET CheckOutDate = '2027-04-07' WHERE BookingID = @B2;
      DECLARE @AfterTotal DECIMAL(12,2) = (SELECT TotalAmount FROM dbo.Bookings WHERE BookingID = @B2);
      SELECT @BeforeTotal AS BeforeTotal, @AfterTotal AS AfterTotal;
    `);
    assert.equal(Number(adjRes.recordset[0].BeforeTotal), 2000000, 'Don 2 dem gia 1.000.000 phai co TotalAmount = 2.000.000');
    assert.equal(Number(adjRes.recordset[0].AfterTotal), 4000000, 'Trigger phai tu tang TotalAmount len 4.000.000 khi keo dai them 2 dem');
  } finally {
    await boundaryTx.rollback();
  }

  // Kiem thu trg_Bookings_UpdateDatesOrStatus chan UPDATE ngay don lam trung lich phong khac
  await runExpectingReject('trg_Bookings_UpdateDatesOrStatus phai chan sua ngay don gay trung lich phong', (req) =>
    req.query(`
      DECLARE @B1 INT, @B2 INT, @R INT = (SELECT TOP (1) RoomID FROM dbo.Rooms ORDER BY RoomID);
      INSERT INTO dbo.Bookings (BookingCode, CustomerID, CreatedByUserID, CheckInDate, CheckOutDate, GuestCount, BookingSource, Status)
      VALUES (N'HK-UPD-1', 1, 1, '2027-05-01', '2027-05-03', 1, N'WalkIn', N'Confirmed');
      SET @B1 = SCOPE_IDENTITY();
      INSERT INTO dbo.BookingRooms (BookingID, RoomID, PricePerNight) VALUES (@B1, @R, 1000000);

      INSERT INTO dbo.Bookings (BookingCode, CustomerID, CreatedByUserID, CheckInDate, CheckOutDate, GuestCount, BookingSource, Status)
      VALUES (N'HK-UPD-2', 2, 1, '2027-05-03', '2027-05-05', 1, N'WalkIn', N'Confirmed');
      SET @B2 = SCOPE_IDENTITY();
      INSERT INTO dbo.BookingRooms (BookingID, RoomID, PricePerNight) VALUES (@B2, @R, 1000000);

      -- Sua ngay tra don 1 thanh 2027-05-04 -> giao don 2 -> phai bi rollback
      UPDATE dbo.Bookings SET CheckOutDate = '2027-05-04' WHERE BookingID = @B1;
    `)
  );
  pass('CK_Customers_IdentityFormat, CK_Bookings_PaymentSync & Trigger trung lich / bien ngay / suc chua / tinh tien');
}

async function runHttpAndLifecycleTests() {
  console.log(`\n3. Khoi chay server co lap tren cong ${TEST_PORT} va kiem thu HTTP/RBAC/Backup-Restore...`);
  const serverProc = spawn(process.execPath, [path.join(ROOT_DIR, 'src', 'app.js')], {
    cwd: ROOT_DIR,
    env: { ...process.env, PORT: String(TEST_PORT) },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let serverLogs = '';
  serverProc.stdout.on('data', (chunk) => { serverLogs += chunk.toString(); });
  serverProc.stderr.on('data', (chunk) => { serverLogs += chunk.toString(); });

  const pool = await getPool();
  const createdTempSql = { userId: null, bookingId: null, customerId: null };
  let tempBackupPath = null;

  try {
    await waitForServer();
    pass(`Server test san sang tai ${BASE_URL}`);

    const anon = new HttpClient(BASE_URL);
    const staff = new HttpClient(BASE_URL);
    const admin = new HttpClient(BASE_URL);

    // 3a. Tat ca 11 trang HTML & static assets tra 200
    const pages = [
      '/login.html', '/dashboard.html', '/rooms.html', '/users.html',
      '/customers.html', '/services.html', '/bookings.html', '/booking-form.html',
      '/reports.html', '/invoice.html', '/backup.html',
      '/css/style.css', '/js/layout.js',
      '/vendor/bootstrap.min.css', '/vendor/bootstrap.bundle.min.js', '/vendor/chart.umd.min.js',
    ];
    for (const p of pages) {
      const res = await anon.request(p);
      assert.equal(res.status, 200, `GET ${p} phai tra 200 (thuc te ${res.status})`);
    }
    pass('Toan bo 11 trang HTML & CSS/JS static assets tra 200 OK');

    // 3b. Chua dang nhap bi chan 401
    for (const p of ['/api/rooms', '/api/users', '/api/bookings/search', '/api/backup/list']) {
      const res = await anon.request(p);
      assert.equal(res.status, 401, `Chua login goi ${p} phai tra 401`);
    }
    pass('API chan truy cap chua dang nhap (401)');

    // 3c. Dang nhap Admin & toan bo 4 tai khoan Staff (letan1..letan4), kiem tra /api/auth/me va RBAC 200 vs 403
    const adminCheckClient = new HttpClient(BASE_URL);
    const adminCheckLogin = await adminCheckClient.request('/api/auth/login', {
      method: 'POST',
      body: { username: 'admin', password: 'Admin@123' },
    });
    assert.equal(adminCheckLogin.status, 200, 'Admin dang nhap phai thanh cong');
    const adminMe = await adminCheckClient.request('/api/auth/me');
    assert.equal(adminMe.status, 200, 'Admin /api/auth/me phai tra 200');
    assert.equal(adminMe.json.user.role, 'Admin', 'Role cua admin phai la Admin');

    const staffClients = [];
    for (const uname of ['letan1', 'letan2', 'letan3', 'letan4']) {
      const client = uname === 'letan1' ? staff : new HttpClient(BASE_URL);
      const loginRes = await client.request('/api/auth/login', {
        method: 'POST',
        body: { username: uname, password: 'Staff@123' },
      });
      assert.equal(loginRes.status, 200, `Staff ${uname} dang nhap phai thanh cong`);
      const meRes = await client.request('/api/auth/me');
      assert.equal(meRes.status, 200, `Staff ${uname} /api/auth/me phai tra 200`);
      assert.equal(meRes.json.user.username, uname, `Username tra ve phai la ${uname}`);
      assert.equal(meRes.json.user.role, 'Staff', `Role cua ${uname} phai la Staff`);
      staffClients.push({ uname, client });
    }

    for (const url of [
      '/api/dashboard/summary',
      '/api/room-types',
      '/api/rooms',
      '/api/customers',
      '/api/services',
      '/api/rooms/available?checkIn=2027-06-01&checkOut=2027-06-02',
      '/api/bookings/search',
      '/api/reports/invoice/1',
    ]) {
      const res = await staff.request(url);
      assert.equal(res.status, 200, `Staff goi GET ${url} phai tra 200 (nhan ${res.status})`);
    }

    const cancelledRow = (await pool.request().query(`SELECT TOP (1) BookingID FROM dbo.Bookings WHERE Status = N'Cancelled' ORDER BY BookingID`)).recordset[0];
    const cancelledBkId = cancelledRow ? cancelledRow.BookingID : 1;

    // Kiem tra tat ca 4 tai khoan Staff (letan1..letan4) bi chan 403 tren cac nhom route Admin cot loi
    for (const { uname, client } of staffClients) {
      for (const [method, url, body] of [
        ['GET', '/api/users'],
        ['GET', '/api/backup/list'],
        ['GET', '/api/reports/revenue'],
        ['POST', '/api/room-types', { typeName: 'X', basePrice: 100000, maxGuests: 2, areaSqm: 20, bedSummary: '1 giuong' }],
        ['POST', '/api/services', { serviceName: 'X', category: 'Khác', unitPrice: 10000, unit: 'Lượt' }],
        ['DELETE', `/api/bookings/${cancelledBkId}?permanent=true`],
      ]) {
        const res = await client.request(url, { method, body });
        assert.equal(res.status, 403, `Staff (${uname}) goi ${method} ${url} phai bi chan 403 (nhan ${res.status})`);
      }
    }

    // Kiem tra day du toan bo endpoint Admin bi chan 403 voi Staff (letan1)
    for (const [method, url, body] of [
      ['GET', '/api/users'],
      ['POST', '/api/users', { username: 'staff_x', fullName: 'Staff X', role: 'Staff', password: 'Password@123' }],
      ['PUT', '/api/users/1', { fullName: 'Admin X', role: 'Admin' }],
      ['PATCH', '/api/users/1/active', { isActive: false }],
      ['GET', '/api/backup/list'],
      ['POST', '/api/backup/create', {}],
      ['POST', '/api/backup/restore', { fileName: 'hotel_nonexistent.bak' }],
      ['POST', '/api/room-types', { typeName: 'X', basePrice: 100000, maxGuests: 2, areaSqm: 20, bedSummary: '1 giuong' }],
      ['PUT', '/api/room-types/1', { typeName: 'X', basePrice: 100000, maxGuests: 2, areaSqm: 20, bedSummary: '1 giuong' }],
      ['DELETE', '/api/room-types/1'],
      ['POST', '/api/rooms', { roomNumber: '999', floor: 4, roomTypeId: 1, status: 'Available' }],
      ['PUT', '/api/rooms/1', { roomNumber: '101', floor: 1, roomTypeId: 1, status: 'Available' }],
      ['DELETE', '/api/rooms/1'],
      ['POST', '/api/services', { serviceName: 'X', category: 'Khác', unitPrice: 10000, unit: 'Lượt' }],
      ['PUT', '/api/services/1', { serviceName: 'X', category: 'Khác', unitPrice: 10000, unit: 'Lượt' }],
      ['DELETE', '/api/services/1'],
      ['GET', '/api/reports/revenue'],
      ['GET', '/api/reports/top'],
      ['GET', '/api/reports/insights'],
      ['GET', '/api/reports/export/csv'],
      ['DELETE', `/api/bookings/${cancelledBkId}?permanent=true`],
    ]) {
      const res = await staff.request(url, { method, body });
      assert.equal(res.status, 403, `Staff goi ${method} ${url} phai bi chan 403 (nhan ${res.status})`);
    }
    pass('Phan quyen Admin & Staff RBAC (admin + letan1..letan4): nghiep vu 200, chan 403 toan bo route Admin');

    // 3d. Dang nhap Admin + kiem chung session.regenerate cap session ID moi khi login lai
    const adminLogin = await admin.request('/api/auth/login', {
      method: 'POST',
      body: { username: 'admin', password: 'Admin@123' },
    });
    assert.equal(adminLogin.status, 200, 'Admin dang nhap phai thanh cong');
    const firstSid = admin.cookies.get('connect.sid');
    const adminRelogin = await admin.request('/api/auth/login', {
      method: 'POST',
      body: { username: 'admin', password: 'Admin@123' },
    });
    assert.equal(adminRelogin.status, 200, 'Admin dang nhap lai phai thanh cong');
    const secondSid = admin.cookies.get('connect.sid');
    assert.ok(firstSid && secondSid && firstSid !== secondSid, 'POST /api/auth/login phai goi session.regenerate de doi connect.sid moi');

    // 3e. SQL Injection & UTF-8 BOM CSV
    const sqliPayload = encodeURIComponent("' OR 1=1; DROP TABLE dbo.Users; --");
    const sqliBk = await admin.request(`/api/bookings/search?keyword=${sqliPayload}`);
    const sqliCust = await admin.request(`/api/customers?q=${sqliPayload}`);
    assert.equal(sqliBk.status, 200, 'SQLi tren bookings search phai an toan');
    assert.equal(sqliCust.status, 200, 'SQLi tren customers phai an toan');
    assert.equal((await pool.request().query('SELECT COUNT(*) AS C FROM dbo.Users')).recordset[0].C >= 5, true);

    const csvRes = await admin.request('/api/reports/export/csv?periodType=month');
    assert.equal(csvRes.status, 200, 'Export CSV phai tra 200');
    assert.equal(csvRes.buffer[0], 0xef, 'CSV byte 0 phai la UTF-8 BOM (0xEF)');
    assert.equal(csvRes.buffer[1], 0xbb, 'CSV byte 1 phai la UTF-8 BOM (0xBB)');
    assert.equal(csvRes.buffer[2], 0xbf, 'CSV byte 2 phai la UTF-8 BOM (0xBF)');

    // Kiem thu an toan prototype key, du lieu phong day du, tim theo quoc tich & gio dia phuong hoa don
    assert.equal((await admin.request('/api/rooms?sort=toString')).status, 200, 'Allowlist sort=toString khong duoc loi 500');
    assert.equal((await admin.request('/api/customers?q=a&searchField=toString')).status, 200, 'Allowlist searchField=toString khong duoc loi 500');
    assert.equal((await admin.request('/api/services?sort=constructor')).status, 200, 'Allowlist services sort=constructor khong duoc loi 500');
    assert.equal((await admin.request('/api/reports/revenue?fromDate=2026-12-10&toDate=2026-12-01')).status, 400, 'Tu ngay > Den ngay tren bao cao phai tra 400');
    assert.equal((await admin.request('/api/bookings/search?fromDate=2026-12-10&toDate=2026-12-01')).status, 400, 'Tu ngay > Den ngay tren tra cuu don phai tra 400');

    const roomsListRes = await admin.request('/api/rooms?page=1&pageSize=20');
    assert.equal(roomsListRes.status, 200);
    assert.ok(roomsListRes.json.items.every((r) => r.AreaSqm >= 10 && r.BedSummary && r.Description), 'GET /api/rooms phai tra du AreaSqm, BedSummary, Description');
    assert.ok(roomsListRes.json.items.some((r) => r.AreaSqm > 22), 'Phai co phong dien tich > 22m2');

    const natRes = await admin.request(`/api/customers?searchField=nationality&q=${encodeURIComponent('Anh')}`);
    assert.equal(natRes.status, 200);
    assert.ok(natRes.json.items.length >= 1 && natRes.json.items.every((c) => c.Nationality === 'Anh'), 'Tim theo Quoc tich Anh chi duoc tra khach quoc tich Anh');

    const intlSegRes = await admin.request('/api/customers?segment=intl&pageSize=20');
    assert.equal(intlSegRes.status, 200);
    assert.ok(intlSegRes.json.items.length >= 4 && intlSegRes.json.items.every((c) => c.IdType === 'Passport' || c.Nationality !== 'Việt Nam'), 'Segment intl chi tra khach quoc te');
    assert.ok(intlSegRes.json.summary.intlCustomers >= 4 && intlSegRes.json.summary.vipCustomersCount >= 1, 'Summary customers phai co intlCustomers & vipCustomersCount');
    const noBkSegRes = await admin.request('/api/customers?segment=noBooking&pageSize=20');
    assert.equal(noBkSegRes.status, 200);
    assert.ok(noBkSegRes.json.items.length >= 3, 'Segment noBooking phai khop Q10 (>= 3 khach)');
    const vipSegRes = await admin.request('/api/customers?segment=vip&pageSize=20');
    assert.equal(vipSegRes.status, 200);
    assert.ok(vipSegRes.json.items.length >= 1, 'Segment vip phai tra duoc khach VIP');

    const insightsRes = await admin.request('/api/reports/insights?limit=5');
    assert.equal(insightsRes.status, 200);
    assert.ok(Array.isArray(insightsRes.json.byBookingSource) && insightsRes.json.byBookingSource.length >= 1);
    assert.ok(Array.isArray(insightsRes.json.byPaymentMethod) && insightsRes.json.byPaymentMethod.length >= 1);
    assert.ok(Array.isArray(insightsRes.json.byNationality) && insightsRes.json.byNationality.length >= 1);
    const natNames = insightsRes.json.byNationality.map((r) => r.Nationality);
    assert.equal(new Set(natNames).size, natNames.length, 'byNationality khong duoc tach doi cung quoc tich thanh 2 dong');
    assert.ok(insightsRes.json.byNationality.every((r) => Number(r.CustomerCount) >= 1), 'byNationality phai co CustomerCount >= 1');
    assert.ok(Array.isArray(insightsRes.json.topServices) && insightsRes.json.topServices.length >= 1);
    const srcTotalRev = insightsRes.json.byBookingSource.reduce((s, r) => s + Number(r.TotalRevenue || 0), 0);
    const payTotalRev = insightsRes.json.byPaymentMethod.reduce((s, r) => s + Number(r.TotalAmount || 0), 0);
    assert.equal(srcTotalRev, payTotalRev, 'Tong doanh thu BookingSource vs PaymentMethod trong insights phai bang nhau');

    const invSeedRes = await admin.request('/api/reports/invoice/1');
    assert.equal(invSeedRes.status, 200);
    assert.ok(String(invSeedRes.json.booking.CheckedInAt).includes('14:00:00'), `CheckedInAt khong duoc lech +7h: ${invSeedRes.json.booking.CheckedInAt}`);
    assert.ok(String(invSeedRes.json.booking.CheckedOutAt).includes('11:30:00'), `CheckedOutAt khong duoc lech +7h: ${invSeedRes.json.booking.CheckedOutAt}`);
    pass('Chong SQLi, an toan prototype, spec phong/quoc tich/gio dia phuong & UTF-8 BOM CSV');

    // 3f. Users CRUD + Change Password + Lock IsActive=0
    const tempUsername = `autotest_${Date.now()}`;
    const createUserRes = await admin.request('/api/users', {
      method: 'POST',
      body: { username: tempUsername, fullName: 'Nhan Vien Test', role: 'Staff', password: 'InitUser@123' },
    });
    assert.equal(createUserRes.status, 201, `Tao user moi phai tra 201: ${createUserRes.text}`);
    createdTempSql.userId = createUserRes.json.item.UserID;
    assert.equal(createUserRes.json.item.PasswordHash, undefined, 'Khong duoc tra ve PasswordHash');

    const tempClient = new HttpClient(BASE_URL);
    assert.equal((await tempClient.request('/api/auth/login', {
      method: 'POST',
      body: { username: tempUsername, password: 'InitUser@123' },
    })).status, 200, 'User moi dang nhap duoc');

    const chgPwRes = await tempClient.request('/api/auth/change-password', {
      method: 'POST',
      body: { currentPassword: 'InitUser@123', newPassword: 'NewPass@123' },
    });
    assert.equal(chgPwRes.status, 200, 'Tu doi mat khau phai thanh cong');

    // Khoa tai khoan: phien da dang nhap truoc do (tempClient) phai bi thu hoi ngay lap tuc (401)
    const lockRes = await admin.request(`/api/users/${createdTempSql.userId}/active`, {
      method: 'PATCH',
      body: { isActive: false },
    });
    assert.equal(lockRes.status, 200, 'Khoa user phai 200');
    const staleSessionRes = await tempClient.request('/api/auth/me');
    assert.equal(staleSessionRes.status, 401, 'Session cua tai khoan vua bi khoa phai bi chan 401 ngay lap tuc');
    const lockedLogin = await (new HttpClient(BASE_URL)).request('/api/auth/login', {
      method: 'POST',
      body: { username: tempUsername, password: 'NewPass@123' },
    });
    assert.ok(lockedLogin.status === 401 || lockedLogin.status === 403, 'User bi khoa khong duoc dang nhap');
    await pool.request().input('UID', sql.Int, createdTempSql.userId).query('DELETE FROM dbo.Users WHERE UserID = @UID');
    createdTempSql.userId = null;
    pass('Users CRUD, doi mat khau & thu hoi session ngay khi khoa (IsActive=0)');

    // 3g. Tao khach Passport -> Walk-in Check-in ngay -> Invoice -> Check-out Transfer -> Cleaning -> Available
    const dateRow = (await pool.request().query(`
      SELECT CONVERT(VARCHAR(10), GETDATE(), 23) AS TodayStr,
             CONVERT(VARCHAR(10), DATEADD(DAY, 1, GETDATE()), 23) AS TomorrowStr
    `)).recordset[0];

    const custRes = await admin.request('/api/customers', {
      method: 'POST',
      body: {
        fullName: 'Kenji Sato Test',
        phone: '0989999888',
        idType: 'Passport',
        identityNumber: 'JP99887766',
        nationality: 'Nhật Bản',
        address: 'Tokyo, Japan',
      },
    });
    assert.equal(custRes.status, 201, `Tao khach Passport phai tra 201: ${custRes.text}`);
    createdTempSql.customerId = custRes.json.item.CustomerID;

    const availRes = await admin.request(`/api/rooms/available?checkIn=${dateRow.TodayStr}&checkOut=${dateRow.TomorrowStr}`);
    assert.equal(availRes.status, 200);
    const chosenRoom = availRes.json.items.find((r) => r.Status === 'Available' && r.MaxGuests >= 2);
    assert.ok(chosenRoom, 'Phai co it nhat 1 phong Available trong ngay hom nay de test Walk-in');

    // Test empty rooms & duplicate room IDs rejection (HTTP 400)
    const emptyRoomsRes = await admin.request('/api/bookings', {
      method: 'POST',
      body: {
        customerId: createdTempSql.customerId,
        checkInDate: dateRow.TodayStr,
        checkOutDate: dateRow.TomorrowStr,
        guestCount: 1,
        bookingSource: 'WalkIn',
        roomIds: [],
        services: [],
      },
    });
    assert.equal(emptyRoomsRes.status, 400, 'Dat don 0 phong phai tra 400');

    const dupRoomRes = await admin.request('/api/bookings', {
      method: 'POST',
      body: {
        customerId: createdTempSql.customerId,
        checkInDate: dateRow.TodayStr,
        checkOutDate: dateRow.TomorrowStr,
        guestCount: 1,
        bookingSource: 'WalkIn',
        roomIds: [chosenRoom.RoomID, chosenRoom.RoomID],
        services: [],
      },
    });
    assert.equal(dupRoomRes.status, 400, 'Chon trung 1 phong 2 lan phai tra 400');

    // Test capacity limit API rejection first
    const overCapRes = await admin.request('/api/bookings', {
      method: 'POST',
      body: {
        customerId: createdTempSql.customerId,
        checkInDate: dateRow.TodayStr,
        checkOutDate: dateRow.TomorrowStr,
        guestCount: chosenRoom.MaxGuests + 5,
        bookingSource: 'WalkIn',
        checkInNow: true,
        roomIds: [chosenRoom.RoomID],
        services: [],
      },
    });
    assert.equal(overCapRes.status, 400, 'API phai chan vuot suc chua phong');

    // Walk-in booking thanh cong
    const walkInRes = await admin.request('/api/bookings', {
      method: 'POST',
      body: {
        customerId: createdTempSql.customerId,
        checkInDate: dateRow.TodayStr,
        checkOutDate: dateRow.TomorrowStr,
        guestCount: 2,
        bookingSource: 'WalkIn',
        checkInNow: true,
        note: 'Walk-in test',
        roomIds: [chosenRoom.RoomID],
        services: [],
      },
    });
    assert.equal(walkInRes.status, 201, `Walk-in checkInNow phai tra 201: ${walkInRes.text}`);
    createdTempSql.bookingId = walkInRes.json.bookingId;

    const roomOccupied = (await pool.request().input('RID', sql.Int, chosenRoom.RoomID).query('SELECT Status FROM dbo.Rooms WHERE RoomID = @RID')).recordset[0].Status;
    assert.equal(roomOccupied, 'Occupied', 'Sau checkInNow, phong phai doi sang Occupied');

    // Chan doi trang thai phong khi dang co don CheckedIn (409) & chan ha MaxGuests gay qua suc chua (409)
    const blockedPatchStatus = await admin.request(`/api/rooms/${chosenRoom.RoomID}/status`, {
      method: 'PATCH',
      body: { status: 'Available' },
    });
    assert.equal(blockedPatchStatus.status, 409, 'PATCH status phong dang CheckedIn sang Available phai bi chan 409');

    const blockedPutRoom = await admin.request(`/api/rooms/${chosenRoom.RoomID}`, {
      method: 'PUT',
      body: {
        roomNumber: chosenRoom.RoomNumber,
        floor: chosenRoom.Floor,
        roomTypeId: chosenRoom.RoomTypeID,
        status: 'Maintenance',
        note: '',
      },
    });
    assert.equal(blockedPutRoom.status, 409, 'PUT doi trang thai phong dang CheckedIn sang Maintenance phai bi chan 409');

    const blockedShrinkCap = await admin.request(`/api/room-types/${chosenRoom.RoomTypeID}`, {
      method: 'PUT',
      body: {
        typeName: chosenRoom.TypeName,
        basePrice: chosenRoom.BasePrice,
        maxGuests: 1,
        areaSqm: chosenRoom.AreaSqm,
        bedSummary: chosenRoom.BedSummary,
        description: chosenRoom.Description || '',
      },
    });
    assert.equal(blockedShrinkCap.status, 409, 'PUT ha MaxGuests xuong thap hon GuestCount cua don CheckedIn phai bi chan 409');

    const activeRoomsRes = await admin.request('/api/rooms?page=1&pageSize=30');
    assert.equal(activeRoomsRes.status, 200);
    const occupiedTile = activeRoomsRes.json.items.find((r) => r.RoomID === chosenRoom.RoomID);
    assert.equal(occupiedTile.ActiveBookingID, createdTempSql.bookingId, 'GET /api/rooms phai tra ActiveBookingID cho phong Occupied');
    assert.equal(occupiedTile.ActiveCustomerName, 'Kenji Sato Test', 'GET /api/rooms phai tra ten khach dang o');
    assert.equal(occupiedTile.ActiveCustomerPhone, undefined, 'GET /api/rooms khong duoc tra thua ActiveCustomerPhone');
    assert.equal(occupiedTile.ActiveCheckInDate, undefined, 'GET /api/rooms khong duoc tra thua ActiveCheckInDate');
    assert.equal(occupiedTile.ActiveGuestCount, undefined, 'GET /api/rooms khong duoc tra thua ActiveGuestCount');

    const invRes = await admin.request(`/api/reports/invoice/${createdTempSql.bookingId}`);
    assert.equal(invRes.status, 200);
    assert.equal(invRes.json.booking.IdType, 'Passport');
    assert.equal(invRes.json.booking.Nationality, 'Nhật Bản');
    assert.equal(invRes.json.booking.GuestCount, 2);
    assert.equal(invRes.json.booking.BookingSource, 'WalkIn');
    assert.ok(invRes.json.rooms[0].AreaSqm >= 10 && invRes.json.rooms[0].BedSummary, 'Invoice room phai co AreaSqm & BedSummary');

    // Check-out voi Transfer -> phong sang Cleaning
    const outRes = await admin.request(`/api/bookings/${createdTempSql.bookingId}/status`, {
      method: 'PATCH',
      body: { status: 'CheckedOut', paymentMethod: 'Transfer' },
    });
    assert.equal(outRes.status, 200, `Check-out phai 200: ${outRes.text}`);

    const bkOut = (await pool.request().input('BID', sql.Int, createdTempSql.bookingId).query('SELECT Status, PaymentStatus, PaymentMethod, CheckedInAt, CheckedOutAt FROM dbo.Bookings WHERE BookingID = @BID')).recordset[0];
    assert.equal(bkOut.Status, 'CheckedOut');
    assert.equal(bkOut.PaymentStatus, 'Paid');
    assert.equal(bkOut.PaymentMethod, 'Transfer');
    assert.ok(bkOut.CheckedInAt && bkOut.CheckedOutAt, 'Phai luu du CheckedInAt va CheckedOutAt');

    const roomCleaning = (await pool.request().input('RID', sql.Int, chosenRoom.RoomID).query('SELECT Status FROM dbo.Rooms WHERE RoomID = @RID')).recordset[0].Status;
    assert.equal(roomCleaning, 'Cleaning', 'Sau Check-out, phong phai chuyen sang Cleaning');

    // Don xong -> Available
    const cleanDoneRes = await admin.request(`/api/rooms/${chosenRoom.RoomID}/status`, {
      method: 'PATCH',
      body: { status: 'Available' },
    });
    assert.equal(cleanDoneRes.status, 200);

    // Xoa don & khach tam
    await pool.request().input('BID', sql.Int, createdTempSql.bookingId).query(`
      DELETE FROM dbo.BookingServices WHERE BookingID = @BID;
      DELETE FROM dbo.BookingRooms WHERE BookingID = @BID;
      DELETE FROM dbo.Bookings WHERE BookingID = @BID;
    `);
    createdTempSql.bookingId = null;

    // Test hoi quy PUT /api/bookings/:id rut ngan ngay + doi sang phong ban tren khoang ngay cu
    const futureDates = (await pool.request().query(`
      SELECT CONVERT(VARCHAR(10), DATEADD(DAY, 30, GETDATE()), 23) AS D1,
             CONVERT(VARCHAR(10), DATEADD(DAY, 31, GETDATE()), 23) AS D2,
             CONVERT(VARCHAR(10), DATEADD(DAY, 32, GETDATE()), 23) AS D3,
             CONVERT(VARCHAR(10), DATEADD(DAY, 33, GETDATE()), 23) AS D4
    `)).recordset[0];
    const futAvail = await admin.request(`/api/rooms/available?checkIn=${futureDates.D1}&checkOut=${futureDates.D4}`);
    assert.ok(futAvail.json.items.length >= 2, 'Can it nhat 2 phong trong tuong lai de test doi ngay + doi phong');
    const [rA, rB] = futAvail.json.items;
    const b1Res = await admin.request('/api/bookings', {
      method: 'POST',
      body: {
        customerId: createdTempSql.customerId,
        checkInDate: futureDates.D1,
        checkOutDate: futureDates.D4,
        guestCount: Number(rA.MaxGuests || 2) + Number(rB.MaxGuests || 2),
        bookingSource: 'Website',
        roomIds: [rA.RoomID, rB.RoomID],
        services: [],
      },
    });
    assert.equal(b1Res.status, 201, `Dat nhieu phong dong thoi (Set-Based insert) phai 201: ${b1Res.text}`);

    // Ha so khach + bo b2 de chuan bi test hoi quy doi phong giua 2 don
    const downsizeRes = await admin.request(`/api/bookings/${b1Res.json.bookingId}`, {
      method: 'PUT',
      body: {
        customerId: createdTempSql.customerId,
        checkInDate: futureDates.D1,
        checkOutDate: futureDates.D4,
        guestCount: 1,
        bookingSource: 'Website',
        roomIds: [rA.RoomID],
        services: [],
      },
    });
    assert.equal(downsizeRes.status, 200, `PUT ha so khach + giam phong phai 200: ${downsizeRes.text}`);

    const b2Res = await admin.request('/api/bookings', {
      method: 'POST',
      body: {
        customerId: createdTempSql.customerId,
        checkInDate: futureDates.D3,
        checkOutDate: futureDates.D4,
        guestCount: 1,
        bookingSource: 'Phone',
        roomIds: [rB.RoomID],
        services: [],
      },
    });
    assert.equal(b2Res.status, 201);

    try {
      const swapRes = await admin.request(`/api/bookings/${b1Res.json.bookingId}`, {
        method: 'PUT',
        body: {
          customerId: createdTempSql.customerId,
          checkInDate: futureDates.D1,
          checkOutDate: futureDates.D2,
          guestCount: 1,
          bookingSource: 'Website',
          roomIds: [rB.RoomID],
          services: [],
        },
      });
      assert.equal(swapRes.status, 200, `PUT rut ngan ngay + doi sang phong B khong duoc loi 409 gia: ${swapRes.text}`);
    } finally {
      await pool.request()
        .input('B1', sql.Int, b1Res.json.bookingId)
        .input('B2', sql.Int, b2Res.json.bookingId)
        .query(`
          DELETE FROM dbo.BookingServices WHERE BookingID IN (@B1, @B2);
          DELETE FROM dbo.BookingRooms WHERE BookingID IN (@B1, @B2);
          DELETE FROM dbo.Bookings WHERE BookingID IN (@B1, @B2);
        `);
    }

    // Chan xoa khach hang da co don dat phong (FK 547 -> HTTP 409)
    const delBookedCustRes = await admin.request('/api/customers/1', { method: 'DELETE' });
    assert.equal(delBookedCustRes.status, 409, `Xoa khach da co don phai tra 409 Conflict (nhan ${delBookedCustRes.status})`);

    await pool.request().input('CID', sql.Int, createdTempSql.customerId).query('DELETE FROM dbo.Customers WHERE CustomerID = @CID;');
    createdTempSql.customerId = null;
    pass('Luong Walk-in (Passport), doi ngay + doi phong PUT, Invoice, Check-out -> Cleaning -> Available & chan FK 409');

    // 3h. Chan Path Traversal & Backup -> Mutate Room 101 Note -> Restore -> GET /api/rooms (verify resetPool())
    const traversalRes = await admin.request('/api/backup/restore', {
      method: 'POST',
      body: { fileName: '../evil.bak' },
    });
    assert.equal(traversalRes.status, 400, `Path Traversal tren restore phai tra 400 (nhan ${traversalRes.status})`);

    const origNote = (await pool.request().query(`SELECT Note FROM dbo.Rooms WHERE RoomNumber = N'101'`)).recordset[0].Note;
    const bakCreateRes = await admin.request('/api/backup/create', { method: 'POST', body: {} });
    assert.equal(bakCreateRes.status, 201, `Tao backup phai tra 201: ${bakCreateRes.text}`);
    const bakName = bakCreateRes.json.backup.fileName;
    if (bakCreateRes.json.backup.location === 'local') {
      const candidate = path.join(ROOT_DIR, 'backup', bakName);
      if (fs.existsSync(candidate)) tempBackupPath = candidate;
    }

    await pool.request().query(`UPDATE dbo.Rooms SET Note = N'__MUTATED_BY_TEST__' WHERE RoomNumber = N'101'`);
    const restoreRes = await admin.request('/api/backup/restore', {
      method: 'POST',
      body: { fileName: bakName },
    });
    assert.equal(restoreRes.status, 200, `Restore phai tra 200: ${restoreRes.text}`);

    const afterRoomsRes = await admin.request('/api/rooms?page=1&pageSize=20');
    assert.equal(afterRoomsRes.status, 200, 'GET /api/rooms ngay sau Restore phai tra 200 (chung minh resetPool() hoat dong)');
    const room101 = afterRoomsRes.json.items.find((r) => r.RoomNumber === '101');
    assert.equal(room101.Note, origNote, 'Note phong 101 phai quay ve trang thai truoc mutation sau Restore');
    pass('Vong lap Backup -> Thay doi du lieu -> Restore -> resetPool() GET /api/rooms thanh cong');
  } finally {
    // Don dep tat ca du lieu tam neu co loi giua chung
    try {
      if (createdTempSql.bookingId) {
        await pool.request().input('BID', sql.Int, createdTempSql.bookingId).query(`
          DELETE FROM dbo.BookingServices WHERE BookingID = @BID;
          DELETE FROM dbo.BookingRooms WHERE BookingID = @BID;
          DELETE FROM dbo.Bookings WHERE BookingID = @BID;
        `);
      }
      if (createdTempSql.customerId) {
        await pool.request().input('CID', sql.Int, createdTempSql.customerId).query('DELETE FROM dbo.Customers WHERE CustomerID = @CID;');
      }
      if (createdTempSql.userId) {
        await pool.request().input('UID', sql.Int, createdTempSql.userId).query('DELETE FROM dbo.Users WHERE UserID = @UID;');
      }
    } catch {
      // Bo qua loi don dep neu DB dang dong
    }
    if (tempBackupPath && fs.existsSync(tempBackupPath)) {
      try {
        fs.unlinkSync(tempBackupPath);
      } catch {
        // Bo qua neu khong xoa duoc file tam
      }
    }
    serverProc.kill('SIGTERM');
    setTimeout(() => {
      if (!serverProc.killed) serverProc.kill('SIGKILL');
    }, 1000).unref();
  }
}

async function main() {
  console.log('=== HOAN KIEM HERITAGE HOTEL - AUTOMATED TEST SUITE ===');
  try {
    await runStaticChecks();
    await runSqlAudit();
    await runHttpAndLifecycleTests();
    console.log(`\nTAT CA ${passedCount} NHOM KIEM THU DEU DAT (100% PASS)!`);
    await resetPool();
    process.exit(0);
  } catch (err) {
    console.error('\n[TEST FAILED]:', err && err.stack ? err.stack : err);
    await resetPool();
    process.exit(1);
  }
}

main();
