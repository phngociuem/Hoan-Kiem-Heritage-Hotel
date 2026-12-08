const express = require('express');
const { sql, getPool } = require('../config/db');
const { requireLogin, requireAdmin } = require('../middleware/auth');

const router = express.Router();

const ROOM_STATUSES = ['Available', 'Occupied', 'Cleaning', 'Maintenance'];
const MAX_SQL_INT = 2147483647;
const MAX_BASE_PRICE = 9999999999.99;

const ALLOWED_ROOM_SORTS = {
  roomNumber_asc: 'r.RoomNumber ASC, r.RoomID ASC',
  roomNumber_desc: 'r.RoomNumber DESC, r.RoomID ASC',
  floor_asc: 'r.Floor ASC, r.RoomNumber ASC, r.RoomID ASC',
  floor_desc: 'r.Floor DESC, r.RoomNumber ASC, r.RoomID ASC',
  price_asc: 'rt.BasePrice ASC, r.RoomNumber ASC, r.RoomID ASC',
  price_desc: 'rt.BasePrice DESC, r.RoomNumber ASC, r.RoomID ASC',
  status_asc: 'r.Status ASC, r.RoomNumber ASC, r.RoomID ASC',
};

function parsePositiveInt(value) {
  const num = Number(value);
  return Number.isInteger(num) && num > 0 && num <= MAX_SQL_INT ? num : null;
}

function escapeLikePattern(value) {
  return value.replace(/[\\%_\[]/g, '\\$&');
}

function handleSqlError(res, err, duplicateMsg, fkMsg) {
  if (err && (err.number === 2627 || err.number === 2601)) {
    return res.status(409).json({ error: duplicateMsg });
  }
  if (err && err.number === 547) {
    return res.status(409).json({ error: fkMsg });
  }
  console.error('SQL error:', err);
  return res.status(500).json({ error: 'Lỗi xử lý cơ sở dữ liệu.' });
}

// Kiem tra phong co dang gan voi don CheckedIn hay khong de tranh doi trang thai tay sai nghiep vu
async function findActiveCheckedInBookingForRoom(pool, roomId) {
  const tableCheck = await pool.request().query(`
    SELECT CASE WHEN OBJECT_ID(N'dbo.Bookings', N'U') IS NOT NULL
                 AND OBJECT_ID(N'dbo.BookingRooms', N'U') IS NOT NULL
                THEN 1 ELSE 0 END AS HasTables
  `);
  if (!tableCheck.recordset[0] || tableCheck.recordset[0].HasTables !== 1) {
    return null;
  }

  const activeRes = await pool
    .request()
    .input('RoomID', sql.Int, roomId)
    .query(`
      SELECT TOP (1) b.BookingID, b.BookingCode
      FROM dbo.BookingRooms AS br
      INNER JOIN dbo.Bookings AS b
        ON br.BookingID = b.BookingID
      WHERE br.RoomID = @RoomID
        AND b.Status = N'CheckedIn'
      ORDER BY b.CheckInDate DESC, b.BookingID DESC
    `);

  return activeRes.recordset[0] || null;
}

// Dashboard Summary (chi tra ve so lieu that tu DB)
router.get('/dashboard/summary', requireLogin, async (req, res) => {
  try {
    const pool = await getPool();

    const roomStatsResult = await pool.request().query(`
      SELECT
        COUNT(*) AS TotalRooms,
        SUM(CASE WHEN Status = N'Available' THEN 1 ELSE 0 END) AS AvailableCount,
        SUM(CASE WHEN Status = N'Occupied' THEN 1 ELSE 0 END) AS OccupiedCount,
        SUM(CASE WHEN Status = N'Cleaning' THEN 1 ELSE 0 END) AS CleaningCount,
        SUM(CASE WHEN Status = N'Maintenance' THEN 1 ELSE 0 END) AS MaintenanceCount
      FROM dbo.Rooms
    `);

    const byTypeResult = await pool.request().query(`
      SELECT
        rt.RoomTypeID,
        rt.TypeName,
        rt.BasePrice,
        COUNT(r.RoomID) AS TotalRooms,
        SUM(CASE WHEN r.Status = N'Available' THEN 1 ELSE 0 END) AS AvailableRooms,
        SUM(CASE WHEN r.Status = N'Occupied' THEN 1 ELSE 0 END) AS OccupiedRooms
      FROM dbo.RoomTypes AS rt
      LEFT JOIN dbo.Rooms AS r
        ON rt.RoomTypeID = r.RoomTypeID
      GROUP BY rt.RoomTypeID, rt.TypeName, rt.BasePrice
      ORDER BY rt.BasePrice ASC, rt.RoomTypeID ASC
    `);

    const moduleCheckResult = await pool.request().query(`
      SELECT
        CASE WHEN OBJECT_ID(N'dbo.Customers', N'U') IS NOT NULL THEN 1 ELSE 0 END AS HasCustomers,
        CASE WHEN OBJECT_ID(N'dbo.Services', N'U') IS NOT NULL THEN 1 ELSE 0 END AS HasServices,
        CASE WHEN OBJECT_ID(N'dbo.Bookings', N'U') IS NOT NULL THEN 1 ELSE 0 END AS HasBookings,
        CASE WHEN OBJECT_ID(N'dbo.vw_RevenueSummary', N'V') IS NOT NULL THEN 1 ELSE 0 END AS HasReports
    `);

    const stats = roomStatsResult.recordset[0] || {
      TotalRooms: 0,
      AvailableCount: 0,
      OccupiedCount: 0,
      CleaningCount: 0,
      MaintenanceCount: 0,
    };

    const flags = moduleCheckResult.recordset[0] || {};
    let bookingsSummary = null;

    if (flags.HasBookings === 1) {
      const bookingResult = await pool.request().query(`
        SELECT
          ISNULL(SUM(CASE WHEN Status = N'Confirmed' THEN 1 ELSE 0 END), 0) AS ConfirmedCount,
          ISNULL(SUM(CASE WHEN Status = N'CheckedIn' THEN 1 ELSE 0 END), 0) AS CheckedInCount
        FROM dbo.Bookings
      `);
      bookingsSummary = bookingResult.recordset[0];
    }

    return res.json({
      roomsSummary: stats,
      roomTypesBreakdown: byTypeResult.recordset,
      modulesReady: {
        customers: flags.HasCustomers === 1,
        services: flags.HasServices === 1,
        bookings: flags.HasBookings === 1,
        reports: flags.HasReports === 1,
      },
      bookingsSummary,
    });
  } catch (err) {
    console.error('Dashboard summary error:', err);
    return res.status(500).json({ error: 'Không thể tải dữ liệu tổng quan.' });
  }
});

// API Hang phong (RoomTypes)
router.get('/room-types', requireLogin, async (req, res) => {
  try {
    const pool = await getPool();
    const result = await pool.request().query(`
      SELECT
        rt.RoomTypeID,
        rt.TypeName,
        rt.BasePrice,
        rt.MaxGuests,
        rt.AreaSqm,
        rt.BedSummary,
        rt.Description,
        COUNT(r.RoomID) AS RoomCount
      FROM dbo.RoomTypes AS rt
      LEFT JOIN dbo.Rooms AS r
        ON rt.RoomTypeID = r.RoomTypeID
      GROUP BY rt.RoomTypeID, rt.TypeName, rt.BasePrice, rt.MaxGuests, rt.AreaSqm, rt.BedSummary, rt.Description
      ORDER BY rt.BasePrice ASC, rt.RoomTypeID ASC
    `);
    return res.json({ items: result.recordset });
  } catch (err) {
    console.error('List room types error:', err);
    return res.status(500).json({ error: 'Không thể tải danh sách hạng phòng.' });
  }
});

router.post('/room-types', requireLogin, requireAdmin, async (req, res) => {
  try {
    const typeName = typeof req.body.typeName === 'string' ? req.body.typeName.trim() : '';
    const basePrice = Number(req.body.basePrice);
    const roundedBasePrice = Math.round(basePrice * 100) / 100;
    const maxGuests = parsePositiveInt(req.body.maxGuests);
    const areaSqm = parsePositiveInt(req.body.areaSqm);
    const bedSummary = typeof req.body.bedSummary === 'string' ? req.body.bedSummary.trim() : '';
    const description = typeof req.body.description === 'string' ? req.body.description.trim() : '';

    if (!typeName || typeName.length > 60) {
      return res.status(400).json({ error: 'Tên hạng phòng phải từ 1 đến 60 ký tự.' });
    }
    if (!Number.isFinite(basePrice) || roundedBasePrice <= 0 || roundedBasePrice > MAX_BASE_PRICE) {
      return res.status(400).json({
        error: 'Giá cơ bản mỗi đêm phải lớn hơn 0 và không vượt quá 9.999.999.999,99 VNĐ.',
      });
    }
    if (!maxGuests || maxGuests > 20) {
      return res.status(400).json({ error: 'Số khách tối đa phải là số nguyên từ 1 đến 20.' });
    }
    if (!areaSqm || areaSqm < 10 || areaSqm > 500) {
      return res.status(400).json({ error: 'Diện tích phòng phải là số nguyên từ 10 đến 500 m².' });
    }
    if (!bedSummary || bedSummary.length > 60) {
      return res.status(400).json({ error: 'Cấu hình giường phải từ 1 đến 60 ký tự.' });
    }
    if (description.length > 255) {
      return res.status(400).json({ error: 'Mô tả tối đa 255 ký tự.' });
    }

    const pool = await getPool();
    const result = await pool
      .request()
      .input('TypeName', sql.NVarChar(60), typeName)
      .input('BasePrice', sql.Decimal(12, 2), roundedBasePrice)
      .input('MaxGuests', sql.Int, maxGuests)
      .input('AreaSqm', sql.Int, areaSqm)
      .input('BedSummary', sql.NVarChar(60), bedSummary)
      .input('Description', sql.NVarChar(255), description || null)
      .query(`
        INSERT INTO dbo.RoomTypes (TypeName, BasePrice, MaxGuests, AreaSqm, BedSummary, Description)
        OUTPUT INSERTED.RoomTypeID, INSERTED.TypeName, INSERTED.BasePrice, INSERTED.MaxGuests, INSERTED.AreaSqm, INSERTED.BedSummary, INSERTED.Description
        VALUES (@TypeName, @BasePrice, @MaxGuests, @AreaSqm, @BedSummary, @Description)
      `);

    return res.status(201).json({ item: result.recordset[0] });
  } catch (err) {
    return handleSqlError(
      res,
      err,
      'Tên hạng phòng này đã tồn tại.',
      'Dữ liệu hạng phòng không hợp lệ.'
    );
  }
});

router.put('/room-types/:id', requireLogin, requireAdmin, async (req, res) => {
  try {
    const roomTypeId = parsePositiveInt(req.params.id);
    if (!roomTypeId) {
      return res.status(400).json({ error: 'Mã hạng phòng không hợp lệ.' });
    }

    const typeName = typeof req.body.typeName === 'string' ? req.body.typeName.trim() : '';
    const basePrice = Number(req.body.basePrice);
    const roundedBasePrice = Math.round(basePrice * 100) / 100;
    const maxGuests = parsePositiveInt(req.body.maxGuests);
    const areaSqm = parsePositiveInt(req.body.areaSqm);
    const bedSummary = typeof req.body.bedSummary === 'string' ? req.body.bedSummary.trim() : '';
    const description = typeof req.body.description === 'string' ? req.body.description.trim() : '';

    if (!typeName || typeName.length > 60) {
      return res.status(400).json({ error: 'Tên hạng phòng phải từ 1 đến 60 ký tự.' });
    }
    if (!Number.isFinite(basePrice) || roundedBasePrice <= 0 || roundedBasePrice > MAX_BASE_PRICE) {
      return res.status(400).json({
        error: 'Giá cơ bản mỗi đêm phải lớn hơn 0 và không vượt quá 9.999.999.999,99 VNĐ.',
      });
    }
    if (!maxGuests || maxGuests > 20) {
      return res.status(400).json({ error: 'Số khách tối đa phải là số nguyên từ 1 đến 20.' });
    }
    if (!areaSqm || areaSqm < 10 || areaSqm > 500) {
      return res.status(400).json({ error: 'Diện tích phòng phải là số nguyên từ 10 đến 500 m².' });
    }
    if (!bedSummary || bedSummary.length > 60) {
      return res.status(400).json({ error: 'Cấu hình giường phải từ 1 đến 60 ký tự.' });
    }
    if (description.length > 255) {
      return res.status(400).json({ error: 'Mô tả tối đa 255 ký tự.' });
    }

    const pool = await getPool();
    // Chan ha MaxGuests neu lam don Confirmed/CheckedIn hien tai vuot tong suc chua
    const capacityConflict = await pool
      .request()
      .input('RoomTypeID', sql.Int, roomTypeId)
      .input('NewMaxGuests', sql.Int, maxGuests)
      .query(`
        IF OBJECT_ID(N'dbo.Bookings', N'U') IS NOT NULL AND OBJECT_ID(N'dbo.BookingRooms', N'U') IS NOT NULL
        BEGIN
          SELECT TOP (1)
            b.BookingID,
            b.BookingCode,
            b.GuestCount,
            SUM(CASE WHEN r.RoomTypeID = @RoomTypeID THEN @NewMaxGuests ELSE rt.MaxGuests END) AS NewCapacity
          FROM dbo.Bookings AS b
          INNER JOIN dbo.BookingRooms AS br
            ON b.BookingID = br.BookingID
          INNER JOIN dbo.Rooms AS r
            ON br.RoomID = r.RoomID
          INNER JOIN dbo.RoomTypes AS rt
            ON r.RoomTypeID = rt.RoomTypeID
          WHERE b.Status IN (N'Confirmed', N'CheckedIn')
            AND EXISTS (
              SELECT 1
              FROM dbo.BookingRooms AS br2
              INNER JOIN dbo.Rooms AS r2
                ON br2.RoomID = r2.RoomID
              WHERE br2.BookingID = b.BookingID
                AND r2.RoomTypeID = @RoomTypeID
            )
          GROUP BY b.BookingID, b.BookingCode, b.GuestCount
          HAVING b.GuestCount > SUM(CASE WHEN r.RoomTypeID = @RoomTypeID THEN @NewMaxGuests ELSE rt.MaxGuests END)
          ORDER BY b.BookingID ASC;
        END
      `);

    const overBooking = capacityConflict.recordset && capacityConflict.recordset[0];
    if (overBooking) {
      return res.status(409).json({
        error: `Không thể giảm sức chứa xuống ${maxGuests} khách vì đơn ${overBooking.BookingCode} đang có ${overBooking.GuestCount} khách (vượt tổng sức chứa mới ${overBooking.NewCapacity} khách).`,
      });
    }

    const result = await pool
      .request()
      .input('RoomTypeID', sql.Int, roomTypeId)
      .input('TypeName', sql.NVarChar(60), typeName)
      .input('BasePrice', sql.Decimal(12, 2), roundedBasePrice)
      .input('MaxGuests', sql.Int, maxGuests)
      .input('AreaSqm', sql.Int, areaSqm)
      .input('BedSummary', sql.NVarChar(60), bedSummary)
      .input('Description', sql.NVarChar(255), description || null)
      .query(`
        UPDATE dbo.RoomTypes
        SET TypeName = @TypeName,
            BasePrice = @BasePrice,
            MaxGuests = @MaxGuests,
            AreaSqm = @AreaSqm,
            BedSummary = @BedSummary,
            Description = @Description
        OUTPUT INSERTED.RoomTypeID, INSERTED.TypeName, INSERTED.BasePrice, INSERTED.MaxGuests, INSERTED.AreaSqm, INSERTED.BedSummary, INSERTED.Description
        WHERE RoomTypeID = @RoomTypeID
      `);

    if (!result.recordset[0]) {
      return res.status(404).json({ error: 'Không tìm thấy hạng phòng cần cập nhật.' });
    }

    return res.json({ item: result.recordset[0] });
  } catch (err) {
    return handleSqlError(
      res,
      err,
      'Tên hạng phòng này đã tồn tại.',
      'Dữ liệu hạng phòng không hợp lệ.'
    );
  }
});

router.delete('/room-types/:id', requireLogin, requireAdmin, async (req, res) => {
  try {
    const roomTypeId = parsePositiveInt(req.params.id);
    if (!roomTypeId) {
      return res.status(400).json({ error: 'Mã hạng phòng không hợp lệ.' });
    }

    const pool = await getPool();
    const result = await pool
      .request()
      .input('RoomTypeID', sql.Int, roomTypeId)
      .query('DELETE FROM dbo.RoomTypes WHERE RoomTypeID = @RoomTypeID');

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ error: 'Không tìm thấy hạng phòng cần xóa.' });
    }

    return res.json({ message: 'Đã xóa hạng phòng thành công.' });
  } catch (err) {
    return handleSqlError(
      res,
      err,
      'Trùng dữ liệu hạng phòng.',
      'Không thể xóa hạng phòng này vì vẫn còn phòng thuộc hạng này.'
    );
  }
});

// API Phong (tim kiem da tieu chi, loc, sap xep an toan, phan trang, CRUD)
router.get('/rooms', requireLogin, async (req, res) => {
  try {
    const keyword = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const roomTypeId = req.query.roomTypeId ? parsePositiveInt(req.query.roomTypeId) : null;
    const floor = req.query.floor ? parsePositiveInt(req.query.floor) : null;

    if (req.query.roomTypeId && !roomTypeId) {
      return res.status(400).json({ error: 'Mã hạng phòng lọc không hợp lệ.' });
    }
    if (req.query.floor && !floor) {
      return res.status(400).json({ error: 'Số tầng lọc không hợp lệ.' });
    }
    if (status && !ROOM_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Trạng thái phòng lọc không hợp lệ.' });
    }

    const sortKey = typeof req.query.sort === 'string' ? req.query.sort.trim() : 'roomNumber_asc';
    const orderBySql = Object.prototype.hasOwnProperty.call(ALLOWED_ROOM_SORTS, sortKey)
      ? ALLOWED_ROOM_SORTS[sortKey]
      : ALLOWED_ROOM_SORTS.roomNumber_asc;

    const page = parsePositiveInt(req.query.page) || 1;
    const rawPageSize = parsePositiveInt(req.query.pageSize) || 10;
    const pageSize = Math.min(rawPageSize, 50);

    const conditions = ['1 = 1'];
    const pool = await getPool();
    const countReq = pool.request();
    const listReq = pool.request();

    if (keyword) {
      const likeValue = `%${escapeLikePattern(keyword.slice(0, 100))}%`;
      conditions.push("(r.RoomNumber LIKE @Keyword ESCAPE '\\' OR rt.TypeName LIKE @Keyword ESCAPE '\\' OR ISNULL(r.Note, N'') LIKE @Keyword ESCAPE '\\')");
      countReq.input('Keyword', sql.NVarChar(255), likeValue);
      listReq.input('Keyword', sql.NVarChar(255), likeValue);
    }

    if (roomTypeId) {
      conditions.push('r.RoomTypeID = @RoomTypeID');
      countReq.input('RoomTypeID', sql.Int, roomTypeId);
      listReq.input('RoomTypeID', sql.Int, roomTypeId);
    }

    if (status) {
      conditions.push('r.Status = @Status');
      countReq.input('Status', sql.NVarChar(20), status);
      listReq.input('Status', sql.NVarChar(20), status);
    }

    if (floor) {
      conditions.push('r.Floor = @Floor');
      countReq.input('Floor', sql.Int, floor);
      listReq.input('Floor', sql.Int, floor);
    }

    const whereClause = conditions.join(' AND ');

    const countResult = await countReq.query(`
      SELECT COUNT(*) AS Total
      FROM dbo.Rooms AS r
      INNER JOIN dbo.RoomTypes AS rt
        ON r.RoomTypeID = rt.RoomTypeID
      WHERE ${whereClause}
    `);

    const total = countResult.recordset[0] ? countResult.recordset[0].Total : 0;
    const totalPages = total === 0 ? 1 : Math.ceil(total / pageSize);
    const safePage = Math.min(page, totalPages);
    const offset = (safePage - 1) * pageSize;

    listReq.input('Offset', sql.Int, offset);
    listReq.input('PageSize', sql.Int, pageSize);

    const bookingFlagResult = await pool.request().query(`
      SELECT CASE WHEN OBJECT_ID(N'dbo.Bookings', N'U') IS NOT NULL
                   AND OBJECT_ID(N'dbo.BookingRooms', N'U') IS NOT NULL
                   AND OBJECT_ID(N'dbo.Customers', N'U') IS NOT NULL
                  THEN 1 ELSE 0 END AS HasBookings
    `);
    const hasBookings = Boolean(bookingFlagResult.recordset[0] && bookingFlagResult.recordset[0].HasBookings === 1);

    const activeBookingSelectSql = hasBookings
      ? `,
        ab.BookingID AS ActiveBookingID,
        ab.BookingCode AS ActiveBookingCode,
        ab.ActiveCustomerName,
        ab.ActiveCheckOutDate`
      : `,
        NULL AS ActiveBookingID,
        NULL AS ActiveBookingCode,
        NULL AS ActiveCustomerName,
        NULL AS ActiveCheckOutDate`;

    const activeBookingApplySql = hasBookings
      ? `
      OUTER APPLY (
        SELECT TOP (1)
          b.BookingID,
          b.BookingCode,
          c.FullName AS ActiveCustomerName,
          CONVERT(CHAR(10), b.CheckOutDate, 23) AS ActiveCheckOutDate
        FROM dbo.BookingRooms AS br
        INNER JOIN dbo.Bookings AS b
          ON br.BookingID = b.BookingID
        INNER JOIN dbo.Customers AS c
          ON b.CustomerID = c.CustomerID
        WHERE br.RoomID = r.RoomID
          AND b.Status = N'CheckedIn'
        ORDER BY b.CheckInDate DESC, b.BookingID DESC
      ) AS ab`
      : '';

    const listResult = await listReq.query(`
      SELECT
        r.RoomID,
        r.RoomNumber,
        r.Floor,
        r.RoomTypeID,
        rt.TypeName,
        rt.BasePrice,
        rt.MaxGuests,
        rt.AreaSqm,
        rt.BedSummary,
        rt.Description,
        r.Status,
        r.Note${activeBookingSelectSql}
      FROM dbo.Rooms AS r
      INNER JOIN dbo.RoomTypes AS rt
        ON r.RoomTypeID = rt.RoomTypeID${activeBookingApplySql}
      WHERE ${whereClause}
      ORDER BY ${orderBySql}
      OFFSET @Offset ROWS
      FETCH NEXT @PageSize ROWS ONLY
    `);

    return res.json({
      items: listResult.recordset,
      total,
      page: safePage,
      pageSize,
      totalPages,
    });
  } catch (err) {
    console.error('List rooms error:', err);
    return res.status(500).json({ error: 'Không thể tải danh sách phòng.' });
  }
});

router.post('/rooms', requireLogin, requireAdmin, async (req, res) => {
  try {
    const roomNumber = typeof req.body.roomNumber === 'string' ? req.body.roomNumber.trim() : '';
    const floor = parsePositiveInt(req.body.floor);
    const roomTypeId = parsePositiveInt(req.body.roomTypeId);
    const status = typeof req.body.status === 'string' ? req.body.status.trim() : 'Available';
    const note = typeof req.body.note === 'string' ? req.body.note.trim() : '';

    if (!roomNumber || roomNumber.length > 10) {
      return res.status(400).json({ error: 'Số phòng phải từ 1 đến 10 ký tự.' });
    }
    if (!floor || floor > 50) {
      return res.status(400).json({ error: 'Tầng phải là số nguyên từ 1 đến 50.' });
    }
    if (!roomTypeId) {
      return res.status(400).json({ error: 'Vui lòng chọn hạng phòng hợp lệ.' });
    }
    if (!ROOM_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Trạng thái phòng không hợp lệ.' });
    }
    if (note.length > 255) {
      return res.status(400).json({ error: 'Ghi chú tối đa 255 ký tự.' });
    }

    const pool = await getPool();
    const typeCheck = await pool
      .request()
      .input('RoomTypeID', sql.Int, roomTypeId)
      .query('SELECT RoomTypeID FROM dbo.RoomTypes WHERE RoomTypeID = @RoomTypeID');

    if (!typeCheck.recordset[0]) {
      return res.status(400).json({ error: 'Hạng phòng được chọn không tồn tại.' });
    }

    const insertResult = await pool
      .request()
      .input('RoomNumber', sql.NVarChar(10), roomNumber)
      .input('Floor', sql.Int, floor)
      .input('RoomTypeID', sql.Int, roomTypeId)
      .input('Status', sql.NVarChar(20), status)
      .input('Note', sql.NVarChar(255), note || null)
      .query(`
        INSERT INTO dbo.Rooms (RoomNumber, Floor, RoomTypeID, Status, Note)
        OUTPUT INSERTED.RoomID
        VALUES (@RoomNumber, @Floor, @RoomTypeID, @Status, @Note)
      `);

    const newRoomId = insertResult.recordset[0].RoomID;
    const detailResult = await pool
      .request()
      .input('RoomID', sql.Int, newRoomId)
      .query(`
        SELECT
          r.RoomID,
          r.RoomNumber,
          r.Floor,
          r.RoomTypeID,
          rt.TypeName,
          rt.BasePrice,
          rt.MaxGuests,
          rt.AreaSqm,
          rt.BedSummary,
          rt.Description,
          r.Status,
          r.Note
        FROM dbo.Rooms AS r
        INNER JOIN dbo.RoomTypes AS rt
          ON r.RoomTypeID = rt.RoomTypeID
        WHERE r.RoomID = @RoomID
      `);

    return res.status(201).json({ item: detailResult.recordset[0] });
  } catch (err) {
    return handleSqlError(
      res,
      err,
      'Số phòng này đã tồn tại trong khách sạn.',
      'Hạng phòng không hợp lệ.'
    );
  }
});

router.put('/rooms/:id', requireLogin, requireAdmin, async (req, res) => {
  try {
    const roomId = parsePositiveInt(req.params.id);
    if (!roomId) {
      return res.status(400).json({ error: 'Mã phòng không hợp lệ.' });
    }

    const roomNumber = typeof req.body.roomNumber === 'string' ? req.body.roomNumber.trim() : '';
    const floor = parsePositiveInt(req.body.floor);
    const roomTypeId = parsePositiveInt(req.body.roomTypeId);
    const status = typeof req.body.status === 'string' ? req.body.status.trim() : '';
    const note = typeof req.body.note === 'string' ? req.body.note.trim() : '';

    if (!roomNumber || roomNumber.length > 10) {
      return res.status(400).json({ error: 'Số phòng phải từ 1 đến 10 ký tự.' });
    }
    if (!floor || floor > 50) {
      return res.status(400).json({ error: 'Tầng phải là số nguyên từ 1 đến 50.' });
    }
    if (!roomTypeId) {
      return res.status(400).json({ error: 'Vui lòng chọn hạng phòng hợp lệ.' });
    }
    if (!ROOM_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Trạng thái phòng không hợp lệ.' });
    }
    if (note.length > 255) {
      return res.status(400).json({ error: 'Ghi chú tối đa 255 ký tự.' });
    }

    const pool = await getPool();
    if (status !== 'Occupied') {
      const activeBooking = await findActiveCheckedInBookingForRoom(pool, roomId);
      if (activeBooking) {
        return res.status(409).json({
          error: `Phòng đang có khách lưu trú (${activeBooking.BookingCode}). Vui lòng Check-out hoặc đổi phòng trên đơn trước khi đổi trạng thái phòng.`,
        });
      }
    }

    const typeCheck = await pool
      .request()
      .input('RoomTypeID', sql.Int, roomTypeId)
      .query('SELECT RoomTypeID FROM dbo.RoomTypes WHERE RoomTypeID = @RoomTypeID');

    if (!typeCheck.recordset[0]) {
      return res.status(400).json({ error: 'Hạng phòng được chọn không tồn tại.' });
    }

    const updateResult = await pool
      .request()
      .input('RoomID', sql.Int, roomId)
      .input('RoomNumber', sql.NVarChar(10), roomNumber)
      .input('Floor', sql.Int, floor)
      .input('RoomTypeID', sql.Int, roomTypeId)
      .input('Status', sql.NVarChar(20), status)
      .input('Note', sql.NVarChar(255), note || null)
      .query(`
        UPDATE dbo.Rooms
        SET RoomNumber = @RoomNumber,
            Floor = @Floor,
            RoomTypeID = @RoomTypeID,
            Status = @Status,
            Note = @Note
        WHERE RoomID = @RoomID
      `);

    if (updateResult.rowsAffected[0] === 0) {
      return res.status(404).json({ error: 'Không tìm thấy phòng cần cập nhật.' });
    }

    const detailResult = await pool
      .request()
      .input('RoomID', sql.Int, roomId)
      .query(`
        SELECT
          r.RoomID,
          r.RoomNumber,
          r.Floor,
          r.RoomTypeID,
          rt.TypeName,
          rt.BasePrice,
          rt.MaxGuests,
          rt.AreaSqm,
          rt.BedSummary,
          rt.Description,
          r.Status,
          r.Note
        FROM dbo.Rooms AS r
        INNER JOIN dbo.RoomTypes AS rt
          ON r.RoomTypeID = rt.RoomTypeID
        WHERE r.RoomID = @RoomID
      `);

    return res.json({ item: detailResult.recordset[0] });
  } catch (err) {
    return handleSqlError(
      res,
      err,
      'Số phòng này đã tồn tại trong khách sạn.',
      'Hạng phòng không hợp lệ.'
    );
  }
});

// PATCH /api/rooms/:id/status - Cho phep Le tan (Staff) va Admin cap nhat trang thai / ghi chu phong
router.patch('/rooms/:id/status', requireLogin, async (req, res) => {
  try {
    const roomId = parsePositiveInt(req.params.id);
    if (!roomId) {
      return res.status(400).json({ error: 'Mã phòng không hợp lệ.' });
    }

    const status = typeof req.body.status === 'string' ? req.body.status.trim() : '';
    const note = typeof req.body.note === 'string' ? req.body.note.trim() : null;

    if (!ROOM_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Trạng thái phòng không hợp lệ.' });
    }
    if (note !== null && note.length > 255) {
      return res.status(400).json({ error: 'Ghi chú tối đa 255 ký tự.' });
    }

    const pool = await getPool();
    if (status !== 'Occupied') {
      const activeBooking = await findActiveCheckedInBookingForRoom(pool, roomId);
      if (activeBooking) {
        return res.status(409).json({
          error: `Phòng đang có khách lưu trú (${activeBooking.BookingCode}). Vui lòng Check-out hoặc đổi phòng trên đơn trước khi đổi trạng thái phòng.`,
        });
      }
    }

    const request = pool
      .request()
      .input('RoomID', sql.Int, roomId)
      .input('Status', sql.NVarChar(20), status);

    let setSql = 'Status = @Status';
    if (note !== null) {
      request.input('Note', sql.NVarChar(255), note || null);
      setSql += ', Note = @Note';
    }

    const updateResult = await request.query(`
      UPDATE dbo.Rooms
      SET ${setSql}
      WHERE RoomID = @RoomID
    `);

    if (updateResult.rowsAffected[0] === 0) {
      return res.status(404).json({ error: 'Không tìm thấy phòng cần cập nhật trạng thái.' });
    }

    return res.json({ message: 'Đã cập nhật trạng thái phòng.' });
  } catch (err) {
    console.error('Patch room status error:', err);
    return res.status(500).json({ error: 'Không thể cập nhật trạng thái phòng.' });
  }
});

router.delete('/rooms/:id', requireLogin, requireAdmin, async (req, res) => {
  try {
    const roomId = parsePositiveInt(req.params.id);
    if (!roomId) {
      return res.status(400).json({ error: 'Mã phòng không hợp lệ.' });
    }

    const pool = await getPool();
    const result = await pool
      .request()
      .input('RoomID', sql.Int, roomId)
      .query('DELETE FROM dbo.Rooms WHERE RoomID = @RoomID');

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ error: 'Không tìm thấy phòng cần xóa.' });
    }

    return res.json({ message: 'Đã xóa phòng thành công.' });
  } catch (err) {
    return handleSqlError(
      res,
      err,
      'Trùng dữ liệu phòng.',
      'Không thể xóa phòng này vì đã có dữ liệu đặt phòng liên quan.'
    );
  }
});

module.exports = router;
