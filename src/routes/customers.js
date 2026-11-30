const express = require('express');
const { sql, getPool } = require('../config/db');
const { requireLogin } = require('../middleware/auth');

const router = express.Router();

const MAX_SQL_INT = 2147483647;
const ID_TYPES = ['CCCD', 'CMND', 'Passport'];

// Bang anh xa cot sap xep an toan (Allowlist) de chong SQL Injection qua ORDER BY
const ALLOWED_CUSTOMER_SORTS = {
  createdAt_desc: 'c.CreatedAt DESC, c.CustomerID DESC',
  createdAt_asc: 'c.CreatedAt ASC, c.CustomerID ASC',
  name_asc: 'c.FullName ASC, c.CustomerID ASC',
  name_desc: 'c.FullName DESC, c.CustomerID DESC',
  id_asc: 'c.CustomerID ASC',
  id_desc: 'c.CustomerID DESC',
};

// Bang anh xa tieu chi tim kiem an toan (Allowlist), thoat ky tu dai dien LIKE
const ALLOWED_SEARCH_FIELDS = {
  all: "(c.FullName LIKE @Keyword ESCAPE '\\' OR c.Phone LIKE @Keyword ESCAPE '\\' OR c.IdentityNumber LIKE @Keyword ESCAPE '\\' OR c.Nationality LIKE @Keyword ESCAPE '\\')",
  name: "c.FullName LIKE @Keyword ESCAPE '\\'",
  phone: "c.Phone LIKE @Keyword ESCAPE '\\'",
  cccd: "c.IdentityNumber LIKE @Keyword ESCAPE '\\'",
  nationality: "c.Nationality LIKE @Keyword ESCAPE '\\'",
};

function parsePositiveInt(value) {
  const num = Number(value);
  return Number.isInteger(num) && num > 0 && num <= MAX_SQL_INT ? num : null;
}

// Thoat cac ky tu dac biet cua LIKE trong SQL Server (%, _, [, \)
function escapeLikePattern(value) {
  return value.replace(/[\\%_\[]/g, '\\$&');
}

// Kiem tra du lieu dau vao cho ca POST (them) va PUT (sua) khach hang
function validateCustomerPayload(body) {
  const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const rawIdType = typeof body.idType === 'string' ? body.idType.trim() : 'CCCD';
  const idType = rawIdType || 'CCCD';
  const rawIdentity = typeof body.identityNumber === 'string' ? body.identityNumber.trim() : '';
  const identityNumber = idType === 'Passport' ? rawIdentity.toUpperCase() : rawIdentity;
  const rawNationality = typeof body.nationality === 'string' ? body.nationality.trim() : '';
  const nationality = rawNationality || 'Việt Nam';
  const address = typeof body.address === 'string' ? body.address.trim() : '';

  if (!fullName || fullName.length > 100) {
    return { field: 'fullName', error: 'Họ và tên phải từ 1 đến 100 ký tự.' };
  }
  if (!/^0\d{9}$/.test(phone)) {
    return { field: 'phone', error: 'Số điện thoại phải gồm đúng 10 chữ số và bắt đầu bằng số 0.' };
  }
  if (!ID_TYPES.includes(idType)) {
    return { field: 'idType', error: 'Loại giấy tờ chỉ nhận CCCD, CMND hoặc Passport.' };
  }
  if (idType === 'CCCD' && !/^\d{12}$/.test(identityNumber)) {
    return { field: 'identityNumber', error: 'Số CCCD phải gồm đúng 12 chữ số.' };
  }
  if (idType === 'CMND' && !/^\d{9}$/.test(identityNumber)) {
    return { field: 'identityNumber', error: 'Số CMND phải gồm đúng 9 chữ số.' };
  }
  if (idType === 'Passport' && !/^[A-Z0-9]{6,15}$/.test(identityNumber)) {
    return { field: 'identityNumber', error: 'Số hộ chiếu (Passport) phải gồm 6 đến 15 ký tự chữ hoặc số.' };
  }
  if (nationality.length > 60) {
    return { field: 'nationality', error: 'Quốc tịch tối đa 60 ký tự.' };
  }
  if (email && (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    return { field: 'email', error: 'Địa chỉ Email không hợp lệ (tối đa 120 ký tự).' };
  }
  if (address.length > 255) {
    return { field: 'address', error: 'Địa chỉ tối đa 255 ký tự.' };
  }

  return {
    data: {
      fullName,
      phone,
      email: email || null,
      idType,
      identityNumber,
      nationality,
      address: address || null,
    },
  };
}

// Bat loi trung lap (2627/2601) va loi khoa ngoai (547) tu SQL Server
function handleCustomerSqlError(res, err) {
  if (err && (err.number === 2627 || err.number === 2601)) {
    const msg = String(err.message || '');
    if (msg.includes('UQ_Customers_Phone')) {
      return res.status(409).json({
        field: 'phone',
        error: 'Số điện thoại này đã tồn tại trong hệ thống.',
      });
    }
    if (msg.includes('UQ_Customers_Email')) {
      return res.status(409).json({
        field: 'email',
        error: 'Địa chỉ Email này đã tồn tại trong hệ thống.',
      });
    }
    if (msg.includes('UQ_Customers_IdentityNumber')) {
      return res.status(409).json({
        field: 'identityNumber',
        error: 'Số giấy tờ (CCCD/CMND/Passport) này đã tồn tại trong hệ thống.',
      });
    }
    return res.status(409).json({ error: 'Số điện thoại, Email hoặc giấy tờ tùy thân đã tồn tại.' });
  }

  if (err && err.number === 547) {
    return res.status(409).json({ error: 'Khách hàng đã có đơn đặt phòng, không thể xóa.' });
  }

  console.error('Customer SQL error:', err);
  return res.status(500).json({ error: 'Lỗi xử lý cơ sở dữ liệu.' });
}

// GET /api/customers - Danh sach khach hang (tim kiem, sap xep allowlist, phan trang OFFSET/FETCH, thong ke that)
router.get('/customers', requireLogin, async (req, res) => {
  try {
    const keyword = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const searchFieldKey = typeof req.query.searchField === 'string' ? req.query.searchField.trim() : 'all';
    const searchSql = Object.prototype.hasOwnProperty.call(ALLOWED_SEARCH_FIELDS, searchFieldKey)
      ? ALLOWED_SEARCH_FIELDS[searchFieldKey]
      : ALLOWED_SEARCH_FIELDS.all;

    const sortKey = typeof req.query.sort === 'string' ? req.query.sort.trim() : 'createdAt_desc';
    const orderBySql = Object.prototype.hasOwnProperty.call(ALLOWED_CUSTOMER_SORTS, sortKey)
      ? ALLOWED_CUSTOMER_SORTS[sortKey]
      : ALLOWED_CUSTOMER_SORTS.createdAt_desc;

    const segment = typeof req.query.segment === 'string' ? req.query.segment.trim() : 'all';
    const page = parsePositiveInt(req.query.page) || 1;
    const rawPageSize = parsePositiveInt(req.query.pageSize) || 10;
    const pageSize = Math.min(rawPageSize, 50);

    const pool = await getPool();

    // Thong ke thuc te tu SQL Server truoc de biet bang Bookings da ton tai chua
    const statsResult = await pool.request().query(`
      SELECT
        COUNT(*) AS TotalCustomers,
        SUM(CASE WHEN CreatedAt >= DATEADD(DAY, -30, SYSDATETIME()) THEN 1 ELSE 0 END) AS NewCustomers30d,
        SUM(CASE WHEN IdType = N'Passport' OR Nationality <> N'Việt Nam' THEN 1 ELSE 0 END) AS IntlCustomers,
        CASE WHEN OBJECT_ID(N'dbo.Bookings', N'U') IS NOT NULL THEN 1 ELSE 0 END AS HasBookingsTable
      FROM dbo.Customers
    `);

    const baseStats = statsResult.recordset[0] || {
      TotalCustomers: 0,
      NewCustomers30d: 0,
      IntlCustomers: 0,
      HasBookingsTable: 0,
    };
    const hasBookingsTable = baseStats.HasBookingsTable === 1;

    const countReq = pool.request();
    const listReq = pool.request();
    const conditions = ['1 = 1'];

    if (keyword) {
      const escapedKeyword = escapeLikePattern(keyword.slice(0, 100));
      const likeValue = `%${escapedKeyword}%`;
      conditions.push(searchSql);
      countReq.input('Keyword', sql.NVarChar(255), likeValue);
      listReq.input('Keyword', sql.NVarChar(255), likeValue);
    }

    if (segment === 'intl') {
      conditions.push("(c.IdType = N'Passport' OR c.Nationality <> N'Việt Nam')");
    } else if (segment === 'domestic') {
      conditions.push("(c.IdType <> N'Passport' AND c.Nationality = N'Việt Nam')");
    } else if (segment === 'vip' && hasBookingsTable) {
      conditions.push(`(
        (SELECT COUNT(*) FROM dbo.Bookings AS bv WHERE bv.CustomerID = c.CustomerID AND bv.Status <> N'Cancelled') >= 3
        OR (SELECT ISNULL(SUM(bv.TotalAmount), 0) FROM dbo.Bookings AS bv WHERE bv.CustomerID = c.CustomerID AND bv.Status <> N'Cancelled') >= 10000000
      )`);
    } else if (segment === 'noBooking' && hasBookingsTable) {
      conditions.push(`NOT EXISTS (
        SELECT 1 FROM dbo.Bookings AS bn
        WHERE bn.CustomerID = c.CustomerID AND bn.Status <> N'Cancelled'
      )`);
    }

    const whereClause = conditions.join(' AND ');

    const countResult = await countReq.query(`
      SELECT COUNT(*) AS Total
      FROM dbo.Customers AS c
      WHERE ${whereClause}
    `);

    const total = countResult.recordset[0] ? countResult.recordset[0].Total : 0;
    const totalPages = total === 0 ? 1 : Math.ceil(total / pageSize);
    const safePage = Math.min(page, totalPages);
    const offset = (safePage - 1) * pageSize;

    listReq.input('Offset', sql.Int, offset);
    listReq.input('PageSize', sql.Int, pageSize);

    const listResult = await listReq.query(`
      SELECT
        c.CustomerID,
        c.FullName,
        c.Phone,
        c.Email,
        c.IdType,
        c.IdentityNumber,
        c.Nationality,
        c.Address,
        CONVERT(NVARCHAR(19), c.CreatedAt, 120) AS CreatedAt
      FROM dbo.Customers AS c
      WHERE ${whereClause}
      ORDER BY ${orderBySql}
      OFFSET @Offset ROWS
      FETCH NEXT @PageSize ROWS ONLY
    `);

    let withBookingsCount = null;
    let withoutBookingsCount = null;
    let vipCustomersCount = null;

    if (hasBookingsTable) {
      const bookingStatsResult = await pool.request().query(`
        SELECT
          SUM(CASE WHEN bStats.ValidBookings > 0 THEN 1 ELSE 0 END) AS WithBookingsCount,
          SUM(CASE WHEN bStats.ValidBookings = 0 THEN 1 ELSE 0 END) AS WithoutBookingsCount,
          SUM(CASE WHEN bStats.ValidBookings >= 3 OR bStats.ValidSpent >= 10000000 THEN 1 ELSE 0 END) AS VipCustomersCount
        FROM (
          SELECT
            c.CustomerID,
            COUNT(b.BookingID) AS ValidBookings,
            ISNULL(SUM(b.TotalAmount), 0) AS ValidSpent
          FROM dbo.Customers AS c
          LEFT JOIN dbo.Bookings AS b
            ON c.CustomerID = b.CustomerID
            AND b.Status <> N'Cancelled'
          GROUP BY c.CustomerID
        ) AS bStats
      `);
      const bs = bookingStatsResult.recordset[0];
      withBookingsCount = bs ? bs.WithBookingsCount || 0 : 0;
      withoutBookingsCount = bs ? bs.WithoutBookingsCount || 0 : 0;
      vipCustomersCount = bs ? bs.VipCustomersCount || 0 : 0;
    }

    return res.json({
      items: listResult.recordset,
      total,
      page: safePage,
      pageSize,
      totalPages,
      summary: {
        totalCustomers: baseStats.TotalCustomers || 0,
        newCustomers30d: baseStats.NewCustomers30d || 0,
        intlCustomers: baseStats.IntlCustomers || 0,
        hasBookingsTable,
        withBookingsCount,
        withoutBookingsCount,
        vipCustomersCount,
      },
    });
  } catch (err) {
    console.error('List customers error:', err);
    return res.status(500).json({ error: 'Không thể tải danh sách khách hàng.' });
  }
});

// GET /api/customers/:id - Xem chi tiet khach hang va lich su dat phong (neu bang Bookings da ton tai)
router.get('/customers/:id', requireLogin, async (req, res) => {
  try {
    const customerId = parsePositiveInt(req.params.id);
    if (!customerId) {
      return res.status(400).json({ error: 'Mã khách hàng không hợp lệ.' });
    }

    const pool = await getPool();
    const customerResult = await pool
      .request()
      .input('CustomerID', sql.Int, customerId)
      .query(`
        SELECT
          CustomerID,
          FullName,
          Phone,
          Email,
          IdType,
          IdentityNumber,
          Nationality,
          Address,
          CONVERT(NVARCHAR(19), CreatedAt, 120) AS CreatedAt
        FROM dbo.Customers
        WHERE CustomerID = @CustomerID
      `);

    const customer = customerResult.recordset[0];
    if (!customer) {
      return res.status(404).json({ error: 'Không tìm thấy khách hàng.' });
    }

    // Kiem tra bang Bookings va BookingServices (Phan 3) da ton tai trong CSDL hay chua
    const checkTables = await pool.request().query(`
      SELECT
        CASE WHEN OBJECT_ID(N'dbo.Bookings', N'U') IS NOT NULL THEN 1 ELSE 0 END AS HasBookings,
        CASE WHEN OBJECT_ID(N'dbo.BookingServices', N'U') IS NOT NULL THEN 1 ELSE 0 END AS HasBookingServices
    `);
    const flags = checkTables.recordset[0] || {};
    const hasBookingsTable = flags.HasBookings === 1;
    const hasBookingServicesTable = flags.HasBookingServices === 1;

    let bookings = [];
    let spendingSummary = null;

    if (hasBookingsTable) {
      const bookingResult = await pool
        .request()
        .input('CustomerID', sql.Int, customerId)
        .query(`
          SELECT
            b.BookingID,
            b.BookingCode,
            CONVERT(CHAR(10), b.CheckInDate, 23) AS CheckInDate,
            CONVERT(CHAR(10), b.CheckOutDate, 23) AS CheckOutDate,
            b.GuestCount,
            b.BookingSource,
            b.Status,
            b.PaymentStatus,
            b.PaymentMethod,
            b.TotalAmount,
            b.Note,
            (SELECT STRING_AGG(r.RoomNumber, N', ') WITHIN GROUP (ORDER BY r.RoomNumber)
             FROM dbo.BookingRooms AS br
             INNER JOIN dbo.Rooms AS r ON br.RoomID = r.RoomID
             WHERE br.BookingID = b.BookingID) AS RoomNumbers
          FROM dbo.Bookings AS b
          WHERE b.CustomerID = @CustomerID
          ORDER BY b.CheckInDate DESC, b.BookingID DESC
        `);
      bookings = bookingResult.recordset;

      const validBookings = bookings.filter((b) => b.Status !== 'Cancelled');
      const totalSpent = validBookings.reduce((sum, b) => sum + (Number(b.TotalAmount) || 0), 0);

      let totalServiceUsages = 0;
      let totalServiceAmount = 0;
      if (hasBookingServicesTable) {
        const svcRes = await pool
          .request()
          .input('CustomerID', sql.Int, customerId)
          .query(`
            SELECT
              COUNT(bs.BookingServiceID) AS TotalServiceUsages,
              CAST(ISNULL(SUM(CAST(bs.Quantity AS DECIMAL(14,2)) * bs.UnitPrice), 0) AS DECIMAL(14,2)) AS TotalServiceAmount
            FROM dbo.BookingServices AS bs
            INNER JOIN dbo.Bookings AS b
              ON bs.BookingID = b.BookingID
            WHERE b.CustomerID = @CustomerID
              AND b.Status <> N'Cancelled'
          `);
        if (svcRes.recordset[0]) {
          totalServiceUsages = svcRes.recordset[0].TotalServiceUsages || 0;
          totalServiceAmount = Number(svcRes.recordset[0].TotalServiceAmount) || 0;
        }
      }

      spendingSummary = {
        totalBookings: validBookings.length,
        cancelledBookings: bookings.length - validBookings.length,
        totalSpent,
        totalServiceUsages,
        totalServiceAmount,
      };
    }

    return res.json({
      item: customer,
      hasBookingsTable,
      bookings,
      spendingSummary,
    });
  } catch (err) {
    console.error('Customer detail error:', err);
    return res.status(500).json({ error: 'Không thể tải chi tiết khách hàng.' });
  }
});

// POST /api/customers - Them moi khach hang
router.post('/customers', requireLogin, async (req, res) => {
  try {
    const validation = validateCustomerPayload(req.body || {});
    if (validation.error) {
      return res.status(400).json({ field: validation.field, error: validation.error });
    }

    const { fullName, phone, email, idType, identityNumber, nationality, address } = validation.data;
    const pool = await getPool();
    const result = await pool
      .request()
      .input('FullName', sql.NVarChar(100), fullName)
      .input('Phone', sql.NVarChar(20), phone)
      .input('Email', sql.NVarChar(120), email)
      .input('IdType', sql.NVarChar(20), idType)
      .input('IdentityNumber', sql.NVarChar(20), identityNumber)
      .input('Nationality', sql.NVarChar(60), nationality)
      .input('Address', sql.NVarChar(255), address)
      .query(`
        INSERT INTO dbo.Customers (FullName, Phone, Email, IdType, IdentityNumber, Nationality, Address)
        OUTPUT
          INSERTED.CustomerID,
          INSERTED.FullName,
          INSERTED.Phone,
          INSERTED.Email,
          INSERTED.IdType,
          INSERTED.IdentityNumber,
          INSERTED.Nationality,
          INSERTED.Address,
          CONVERT(NVARCHAR(19), INSERTED.CreatedAt, 120) AS CreatedAt
        VALUES (@FullName, @Phone, @Email, @IdType, @IdentityNumber, @Nationality, @Address)
      `);

    return res.status(201).json({ item: result.recordset[0] });
  } catch (err) {
    return handleCustomerSqlError(res, err);
  }
});

// PUT /api/customers/:id - Cap nhat thong tin khach hang
router.put('/customers/:id', requireLogin, async (req, res) => {
  try {
    const customerId = parsePositiveInt(req.params.id);
    if (!customerId) {
      return res.status(400).json({ error: 'Mã khách hàng không hợp lệ.' });
    }

    const validation = validateCustomerPayload(req.body || {});
    if (validation.error) {
      return res.status(400).json({ field: validation.field, error: validation.error });
    }

    const { fullName, phone, email, idType, identityNumber, nationality, address } = validation.data;
    const pool = await getPool();
    const result = await pool
      .request()
      .input('CustomerID', sql.Int, customerId)
      .input('FullName', sql.NVarChar(100), fullName)
      .input('Phone', sql.NVarChar(20), phone)
      .input('Email', sql.NVarChar(120), email)
      .input('IdType', sql.NVarChar(20), idType)
      .input('IdentityNumber', sql.NVarChar(20), identityNumber)
      .input('Nationality', sql.NVarChar(60), nationality)
      .input('Address', sql.NVarChar(255), address)
      .query(`
        UPDATE dbo.Customers
        SET FullName = @FullName,
            Phone = @Phone,
            Email = @Email,
            IdType = @IdType,
            IdentityNumber = @IdentityNumber,
            Nationality = @Nationality,
            Address = @Address
        OUTPUT
          INSERTED.CustomerID,
          INSERTED.FullName,
          INSERTED.Phone,
          INSERTED.Email,
          INSERTED.IdType,
          INSERTED.IdentityNumber,
          INSERTED.Nationality,
          INSERTED.Address,
          CONVERT(NVARCHAR(19), INSERTED.CreatedAt, 120) AS CreatedAt
        WHERE CustomerID = @CustomerID
      `);

    if (!result.recordset[0]) {
      return res.status(404).json({ error: 'Không tìm thấy khách hàng cần cập nhật.' });
    }

    return res.json({ item: result.recordset[0] });
  } catch (err) {
    return handleCustomerSqlError(res, err);
  }
});

// DELETE /api/customers/:id - Xoa khach hang (chan neu da co don dat phong qua loi SQL 547)
router.delete('/customers/:id', requireLogin, async (req, res) => {
  try {
    const customerId = parsePositiveInt(req.params.id);
    if (!customerId) {
      return res.status(400).json({ error: 'Mã khách hàng không hợp lệ.' });
    }

    const pool = await getPool();
    const result = await pool
      .request()
      .input('CustomerID', sql.Int, customerId)
      .query('DELETE FROM dbo.Customers WHERE CustomerID = @CustomerID');

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ error: 'Không tìm thấy khách hàng cần xóa.' });
    }

    return res.json({ message: 'Đã xóa khách hàng thành công.' });
  } catch (err) {
    return handleCustomerSqlError(res, err);
  }
});

module.exports = router;
