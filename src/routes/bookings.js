// Phan 3 - Nguyen Tien Anh (24080377)
// Tra cuu da tieu chi, dat phong Master-Detail (Transaction), Check-in / Check-out, Huy va Xoa don

const express = require('express');
const { sql, getPool } = require('../config/db');
const { requireLogin } = require('../middleware/auth');

const router = express.Router();

const MAX_INT = 2147483647;
const MAX_ROOMS_PER_BOOKING = 20;
const MAX_SERVICE_LINES = 100;
const BOOKING_STATUSES = ['Confirmed', 'CheckedIn', 'CheckedOut', 'Cancelled'];
const BOOKING_SOURCES = ['WalkIn', 'Phone', 'Website', 'OTA'];
const PAYMENT_METHODS = ['Cash', 'Transfer', 'Card'];

// Allowlist sap xep: khong ghep chuoi nguoi dung vao ORDER BY
const ALLOWED_BOOKING_SORTS = {
  checkIn_desc: 'b.CheckInDate DESC, b.BookingID DESC',
  checkIn_asc: 'b.CheckInDate ASC, b.BookingID ASC',
  total_desc: 'b.TotalAmount DESC, b.BookingID DESC',
  total_asc: 'b.TotalAmount ASC, b.BookingID ASC',
  customer_asc: 'c.FullName ASC, b.CheckInDate DESC, b.BookingID DESC',
  code_desc: 'b.BookingID DESC',
};

// Loi nghiep vu co kem ma HTTP, nem ra trong transaction de rollback
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function parsePositiveInt(value) {
  const num = Number(value);
  return Number.isInteger(num) && num > 0 && num <= MAX_INT ? num : null;
}

// Nhan chuoi YYYY-MM-DD, loai ngay khong ton tai (vi du 2026-02-30)
function parseDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return null;
  return value;
}

function toSqlDate(value) {
  return new Date(`${value}T00:00:00Z`);
}

function queryText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

// Bo y nghia ky tu dai dien cua LIKE trong tu khoa
function escapeLike(value) {
  return value.replace(/[[%_]/g, '[$&]');
}

// Kiem tra du lieu form dat phong (dung chung cho them va sua)
function readBookingPayload(body = {}) {
  const customerId = parsePositiveInt(body.customerId);
  const checkIn = parseDate(body.checkInDate);
  const checkOut = parseDate(body.checkOutDate);
  const rawGuests = body.guestCount === undefined || body.guestCount === null || body.guestCount === '' ? 1 : body.guestCount;
  const guestCount = parsePositiveInt(rawGuests);
  const rawSource = typeof body.bookingSource === 'string' ? body.bookingSource.trim() : 'WalkIn';
  const bookingSource = rawSource || 'WalkIn';
  const checkInNow = Boolean(body.checkInNow);
  const note = typeof body.note === 'string' ? body.note.trim() : '';

  if (!customerId) throw new HttpError(400, 'Vui lòng chọn khách hàng.');
  if (!checkIn || !checkOut) throw new HttpError(400, 'Ngày nhận phòng hoặc ngày trả phòng không hợp lệ.');
  if (checkOut <= checkIn) throw new HttpError(400, 'Ngày trả phòng phải sau ngày nhận phòng (tối thiểu 1 đêm).');
  if (!guestCount || guestCount > 100) {
    throw new HttpError(400, 'Số khách lưu trú phải là số nguyên từ 1 đến 100.');
  }
  if (!BOOKING_SOURCES.includes(bookingSource)) {
    throw new HttpError(400, 'Kênh đặt phòng không hợp lệ.');
  }
  if (note.length > 255) throw new HttpError(400, 'Ghi chú tối đa 255 ký tự.');

  if (!Array.isArray(body.roomIds) || body.roomIds.length === 0) {
    throw new HttpError(400, 'Đơn đặt phải có ít nhất 1 phòng.');
  }
  if (body.roomIds.length > MAX_ROOMS_PER_BOOKING) {
    throw new HttpError(400, `Một đơn đặt tối đa ${MAX_ROOMS_PER_BOOKING} phòng.`);
  }
  const roomIds = body.roomIds.map(parsePositiveInt);
  if (roomIds.some((id) => !id)) throw new HttpError(400, 'Danh sách phòng không hợp lệ.');
  if (new Set(roomIds).size !== roomIds.length) {
    throw new HttpError(400, 'Một phòng không được chọn 2 lần trong cùng đơn.');
  }

  const rawServices = body.services === undefined ? [] : body.services;
  if (!Array.isArray(rawServices) || rawServices.length > MAX_SERVICE_LINES) {
    throw new HttpError(400, 'Danh sách dịch vụ không hợp lệ.');
  }
  const services = rawServices.map((line) => {
    const serviceId = parsePositiveInt(line && line.serviceId);
    const quantity = parsePositiveInt(line && line.quantity);
    const hasLineId = Boolean(line && line.bookingServiceId);
    const bookingServiceId = hasLineId ? parsePositiveInt(line.bookingServiceId) : null;
    if (!serviceId || (hasLineId && !bookingServiceId)) {
      throw new HttpError(400, 'Dòng dịch vụ không hợp lệ.');
    }
    if (!quantity || quantity > 1000) {
      throw new HttpError(400, 'Số lượng dịch vụ phải là số nguyên từ 1 đến 1000.');
    }
    return { bookingServiceId, serviceId, quantity };
  });
  const lineIds = services.map((s) => s.bookingServiceId).filter(Boolean);
  if (new Set(lineIds).size !== lineIds.length) {
    throw new HttpError(400, 'Dòng dịch vụ bị lặp.');
  }

  return { customerId, checkIn, checkOut, guestCount, bookingSource, checkInNow, note, roomIds, services };
}

// Chay nhieu lenh SQL trong 1 transaction: thanh cong thi commit, loi thi rollback
async function withTransaction(work) {
  const pool = await getPool();
  const transaction = new sql.Transaction(pool);
  await transaction.begin();
  try {
    const result = await work(transaction);
    await transaction.commit();
    return result;
  } catch (err) {
    try {
      await transaction.rollback();
    } catch {
      // Trigger da ROLLBACK trong SQL Server thi transaction da huy san
    }
    throw err;
  }
}

function sendError(res, err, fallbackMessage) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message });
  }
  // Khi trigger rollback, loi RAISERROR (50000) co the nam trong precedingErrors
  const errors = [...((err && err.precedingErrors) || []), err];
  const raised = errors.find((e) => e && e.number === 50000);
  if (raised) {
    return res.status(409).json({ error: raised.message });
  }
  if (errors.some((e) => e && (e.number === 2627 || e.number === 2601))) {
    return res.status(409).json({ error: 'Dữ liệu bị trùng (mã đơn hoặc phòng đã có trong đơn).' });
  }
  if (errors.some((e) => e && e.number === 547)) {
    return res.status(409).json({ error: 'Dữ liệu vi phạm ràng buộc khóa ngoại hoặc điều kiện kiểm tra.' });
  }
  if (errors.some((e) => e && e.number === 1205)) {
    return res.status(409).json({ error: 'Có người khác đang thao tác cùng dữ liệu, vui lòng thử lại.' });
  }
  if (errors.some((e) => e && e.number === 8115)) {
    return res.status(400).json({ error: 'Tổng tiền vượt quá giới hạn cho phép, hãy giảm số đêm hoặc số lượng.' });
  }
  console.error('Booking error:', err);
  return res.status(500).json({ error: fallbackMessage });
}

// Lay ngay hom nay theo dong ho SQL Server
async function getToday(transaction) {
  const result = await new sql.Request(transaction).query(
    'SELECT CONVERT(CHAR(10), GETDATE(), 23) AS Today'
  );
  return result.recordset[0].Today;
}

// Doc va khoa don dat de 2 le tan khong sua cung luc
async function lockBooking(transaction, bookingId) {
  const result = await new sql.Request(transaction)
    .input('BookingID', sql.Int, bookingId)
    .query(`
      SELECT
        BookingID,
        BookingCode,
        CustomerID,
        CONVERT(CHAR(10), CheckInDate, 23) AS CheckInDate,
        CONVERT(CHAR(10), CheckOutDate, 23) AS CheckOutDate,
        GuestCount,
        Status
      FROM dbo.Bookings WITH (UPDLOCK, HOLDLOCK)
      WHERE BookingID = @BookingID
    `);
  const booking = result.recordset[0];
  if (!booking) throw new HttpError(404, 'Không tìm thấy đơn đặt phòng.');
  return booking;
}

async function ensureCustomerExists(transaction, customerId) {
  const result = await new sql.Request(transaction)
    .input('CustomerID', sql.Int, customerId)
    .query('SELECT CustomerID FROM dbo.Customers WHERE CustomerID = @CustomerID');
  if (!result.recordset[0]) throw new HttpError(400, 'Khách hàng được chọn không tồn tại.');
}

// Khoa cac dong phong truoc khi dat, tra ve Map(RoomID -> thong tin phong)
async function lockRooms(transaction, roomIds) {
  const request = new sql.Request(transaction);
  const params = roomIds.map((id, index) => {
    request.input(`Room${index}`, sql.Int, id);
    return `@Room${index}`;
  });
  const result = await request.query(`
    SELECT r.RoomID, r.RoomNumber, r.Status, rt.BasePrice, rt.MaxGuests
    FROM dbo.Rooms AS r WITH (UPDLOCK, HOLDLOCK)
    INNER JOIN dbo.RoomTypes AS rt
      ON r.RoomTypeID = rt.RoomTypeID
    WHERE r.RoomID IN (${params.join(', ')})
  `);
  const rooms = new Map(result.recordset.map((r) => [r.RoomID, r]));
  if (roomIds.some((id) => !rooms.has(id))) {
    throw new HttpError(400, 'Có phòng được chọn không tồn tại.');
  }
  return rooms;
}

async function getService(transaction, serviceId) {
  const result = await new sql.Request(transaction)
    .input('ServiceID', sql.Int, serviceId)
    .query('SELECT ServiceID, ServiceName, UnitPrice, IsActive FROM dbo.Services WHERE ServiceID = @ServiceID');
  const service = result.recordset[0];
  if (!service) throw new HttpError(400, 'Có dịch vụ được chọn không tồn tại.');
  if (!service.IsActive) throw new HttpError(409, `Dịch vụ "${service.ServiceName}" đã ngừng cung cấp.`);
  return service;
}

// Chen nhieu phong trong 1 lenh SQL Set-Based de Trigger 1 kiem tra du tong suc chua ca don
async function insertBookingRoomsBatch(transaction, bookingId, roomIds, roomsMap) {
  if (!roomIds || roomIds.length === 0) return;
  const request = new sql.Request(transaction).input('BookingID', sql.Int, bookingId);
  const valuesSql = roomIds.map((roomId, index) => {
    request.input(`RoomID_${index}`, sql.Int, roomId);
    request.input(`Price_${index}`, sql.Decimal(12, 2), roomsMap.get(roomId).BasePrice);
    return `(@BookingID, @RoomID_${index}, @Price_${index})`;
  });
  await request.query(`
    INSERT INTO dbo.BookingRooms (BookingID, RoomID, PricePerNight)
    VALUES ${valuesSql.join(', ')}
  `);
}

// Don gia dich vu lay tu danh muc tai thoi diem ghi nhan (dong bang gia)
async function insertBookingService(transaction, bookingId, line) {
  const service = await getService(transaction, line.serviceId);
  await new sql.Request(transaction)
    .input('BookingID', sql.Int, bookingId)
    .input('ServiceID', sql.Int, line.serviceId)
    .input('Quantity', sql.Int, line.quantity)
    .input('UnitPrice', sql.Decimal(12, 2), service.UnitPrice)
    .query(`
      INSERT INTO dbo.BookingServices (BookingID, ServiceID, Quantity, UnitPrice)
      VALUES (@BookingID, @ServiceID, @Quantity, @UnitPrice)
    `);
}

async function recalculateTotal(transaction, bookingId) {
  await new sql.Request(transaction)
    .input('BookingID', sql.Int, bookingId)
    .query('EXEC dbo.sp_RecalculateBookingTotal @BookingID = @BookingID');
  const result = await new sql.Request(transaction)
    .input('BookingID', sql.Int, bookingId)
    .query('SELECT TotalAmount FROM dbo.Bookings WHERE BookingID = @BookingID');
  return result.recordset[0].TotalAmount;
}

async function setRoomStatus(transaction, roomId, status) {
  await new sql.Request(transaction)
    .input('RoomID', sql.Int, roomId)
    .input('Status', sql.NVarChar(20), status)
    .query('UPDATE dbo.Rooms SET Status = @Status WHERE RoomID = @RoomID');
}

async function getBookingRoomRows(transaction, bookingId) {
  const result = await new sql.Request(transaction)
    .input('BookingID', sql.Int, bookingId)
    .query(`
      SELECT br.RoomID, r.RoomNumber, r.Status
      FROM dbo.BookingRooms AS br
      INNER JOIN dbo.Rooms AS r WITH (UPDLOCK, HOLDLOCK)
        ON br.RoomID = r.RoomID
      WHERE br.BookingID = @BookingID
      ORDER BY r.RoomNumber ASC
    `);
  return result.recordset;
}

// GET /api/bookings/search - Tra cuu theo tu khoa, khoang ngay nhan phong, trang thai, hang phong
router.get('/bookings/search', requireLogin, async (req, res) => {
  try {
    const keyword = queryText(req.query.keyword);
    const status = queryText(req.query.status);
    const bookingSource = queryText(req.query.bookingSource);
    const fromRaw = queryText(req.query.fromDate);
    const toRaw = queryText(req.query.toDate);
    const fromDate = fromRaw ? parseDate(fromRaw) : null;
    const toDate = toRaw ? parseDate(toRaw) : null;
    const roomTypeId = req.query.roomTypeId ? parsePositiveInt(req.query.roomTypeId) : null;

    if (keyword.length > 100) {
      return res.status(400).json({ error: 'Từ khóa tối đa 100 ký tự.' });
    }
    if (status && !BOOKING_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Trạng thái đơn không hợp lệ.' });
    }
    if (bookingSource && !BOOKING_SOURCES.includes(bookingSource)) {
      return res.status(400).json({ error: 'Kênh đặt phòng không hợp lệ.' });
    }
    if ((fromRaw && !fromDate) || (toRaw && !toDate)) {
      return res.status(400).json({ error: 'Ngày lọc không hợp lệ.' });
    }
    if (fromDate && toDate && toDate < fromDate) {
      return res.status(400).json({ error: '"Đến ngày" phải bằng hoặc sau "Từ ngày".' });
    }
    if (req.query.roomTypeId && !roomTypeId) {
      return res.status(400).json({ error: 'Mã hạng phòng không hợp lệ.' });
    }

    const sortKey = queryText(req.query.sort);
    const orderBySql = Object.prototype.hasOwnProperty.call(ALLOWED_BOOKING_SORTS, sortKey)
      ? ALLOWED_BOOKING_SORTS[sortKey]
      : ALLOWED_BOOKING_SORTS.checkIn_desc;

    const page = parsePositiveInt(req.query.page) || 1;
    const pageSize = Math.min(parsePositiveInt(req.query.pageSize) || 10, 50);

    const conditions = ['1 = 1'];
    const params = [];

    if (keyword) {
      conditions.push(`(
        b.BookingCode LIKE @Keyword
        OR c.FullName LIKE @Keyword
        OR c.Phone LIKE @Keyword
        OR EXISTS (SELECT 1
                   FROM dbo.BookingRooms AS kbr
                   INNER JOIN dbo.Rooms AS kr ON kbr.RoomID = kr.RoomID
                   WHERE kbr.BookingID = b.BookingID AND kr.RoomNumber LIKE @Keyword)
      )`);
      params.push(['Keyword', sql.NVarChar(310), `%${escapeLike(keyword)}%`]);
    }
    if (fromDate) {
      conditions.push('b.CheckInDate >= @FromDate');
      params.push(['FromDate', sql.Date, toSqlDate(fromDate)]);
    }
    if (toDate) {
      conditions.push('b.CheckInDate <= @ToDate');
      params.push(['ToDate', sql.Date, toSqlDate(toDate)]);
    }
    if (status) {
      conditions.push('b.Status = @Status');
      params.push(['Status', sql.NVarChar(20), status]);
    }
    if (bookingSource) {
      conditions.push('b.BookingSource = @BookingSource');
      params.push(['BookingSource', sql.NVarChar(20), bookingSource]);
    }
    if (roomTypeId) {
      conditions.push(`EXISTS (SELECT 1
        FROM dbo.BookingRooms AS tbr
        INNER JOIN dbo.Rooms AS tr ON tbr.RoomID = tr.RoomID
        WHERE tbr.BookingID = b.BookingID AND tr.RoomTypeID = @RoomTypeID)`);
      params.push(['RoomTypeID', sql.Int, roomTypeId]);
    }

    const whereClause = conditions.join(' AND ');
    const pool = await getPool();
    const buildRequest = () => {
      const request = pool.request();
      params.forEach(([name, type, value]) => request.input(name, type, value));
      return request;
    };

    const countResult = await buildRequest().query(`
      SELECT COUNT(*) AS Total
      FROM dbo.Bookings AS b
      INNER JOIN dbo.Customers AS c
        ON b.CustomerID = c.CustomerID
      WHERE ${whereClause}
    `);
    const total = countResult.recordset[0].Total;
    const totalPages = total === 0 ? 1 : Math.ceil(total / pageSize);
    const currentPage = Math.min(page, totalPages);

    const listResult = await buildRequest()
      .input('Offset', sql.Int, (currentPage - 1) * pageSize)
      .input('PageSize', sql.Int, pageSize)
      .query(`
        SELECT
          b.BookingID,
          b.BookingCode,
          c.FullName AS CustomerName,
          c.Phone AS CustomerPhone,
          CONVERT(CHAR(10), b.CheckInDate, 23) AS CheckInDate,
          CONVERT(CHAR(10), b.CheckOutDate, 23) AS CheckOutDate,
          dbo.fn_CalculateNights(b.CheckInDate, b.CheckOutDate) AS Nights,
          b.GuestCount,
          b.BookingSource,
          b.Status,
          b.PaymentStatus,
          b.PaymentMethod,
          b.TotalAmount,
          (SELECT STRING_AGG(r.RoomNumber, N', ') WITHIN GROUP (ORDER BY r.RoomNumber)
           FROM dbo.BookingRooms AS br
           INNER JOIN dbo.Rooms AS r ON br.RoomID = r.RoomID
           WHERE br.BookingID = b.BookingID) AS RoomNumbers
        FROM dbo.Bookings AS b
        INNER JOIN dbo.Customers AS c
          ON b.CustomerID = c.CustomerID
        WHERE ${whereClause}
        ORDER BY ${orderBySql}
        OFFSET @Offset ROWS
        FETCH NEXT @PageSize ROWS ONLY
      `);

    return res.json({
      items: listResult.recordset,
      total,
      page: currentPage,
      pageSize,
      totalPages,
    });
  } catch (err) {
    console.error('Search bookings error:', err);
    return res.status(500).json({ error: 'Không thể tra cứu đơn đặt phòng.' });
  }
});

// GET /api/bookings/:id - Chi tiet 1 don (Master + 2 Detail)
router.get('/bookings/:id(\\d+)', requireLogin, async (req, res) => {
  try {
    const bookingId = parsePositiveInt(req.params.id);
    if (!bookingId) return res.status(400).json({ error: 'Mã đơn không hợp lệ.' });

    const pool = await getPool();
    const master = await pool
      .request()
      .input('BookingID', sql.Int, bookingId)
      .query(`
        SELECT
          b.BookingID,
          b.BookingCode,
          b.CustomerID,
          c.FullName AS CustomerName,
          c.Phone AS CustomerPhone,
          u.FullName AS CreatedByName,
          CONVERT(CHAR(10), b.CheckInDate, 23) AS CheckInDate,
          CONVERT(CHAR(10), b.CheckOutDate, 23) AS CheckOutDate,
          dbo.fn_CalculateNights(b.CheckInDate, b.CheckOutDate) AS Nights,
          b.GuestCount,
          b.BookingSource,
          b.Status,
          b.PaymentStatus,
          b.PaymentMethod,
          CONVERT(NVARCHAR(19), b.CheckedInAt, 120) AS CheckedInAt,
          CONVERT(NVARCHAR(19), b.CheckedOutAt, 120) AS CheckedOutAt,
          b.TotalAmount,
          b.Note
        FROM dbo.Bookings AS b
        INNER JOIN dbo.Customers AS c
          ON b.CustomerID = c.CustomerID
        INNER JOIN dbo.Users AS u
          ON b.CreatedByUserID = u.UserID
        WHERE b.BookingID = @BookingID
      `);

    if (!master.recordset[0]) {
      return res.status(404).json({ error: 'Không tìm thấy đơn đặt phòng.' });
    }

    const rooms = await pool
      .request()
      .input('BookingID', sql.Int, bookingId)
      .query(`
        SELECT br.RoomID, r.RoomNumber, rt.TypeName, rt.MaxGuests, rt.AreaSqm, rt.BedSummary, br.PricePerNight
        FROM dbo.BookingRooms AS br
        INNER JOIN dbo.Rooms AS r
          ON br.RoomID = r.RoomID
        INNER JOIN dbo.RoomTypes AS rt
          ON r.RoomTypeID = rt.RoomTypeID
        WHERE br.BookingID = @BookingID
        ORDER BY r.RoomNumber ASC
      `);

    const services = await pool
      .request()
      .input('BookingID', sql.Int, bookingId)
      .query(`
        SELECT
          bs.BookingServiceID,
          bs.ServiceID,
          s.ServiceName,
          s.Unit,
          bs.Quantity,
          bs.UnitPrice,
          CONVERT(NVARCHAR(16), bs.UsedAt, 120) AS UsedAt
        FROM dbo.BookingServices AS bs
        INNER JOIN dbo.Services AS s
          ON bs.ServiceID = s.ServiceID
        WHERE bs.BookingID = @BookingID
        ORDER BY bs.UsedAt ASC, bs.BookingServiceID ASC
      `);

    return res.json({
      item: master.recordset[0],
      rooms: rooms.recordset,
      services: services.recordset,
    });
  } catch (err) {
    return sendError(res, err, 'Không thể tải chi tiết đơn đặt phòng.');
  }
});

// POST /api/bookings - Tao don: Bookings -> BookingRooms -> BookingServices trong 1 transaction
router.post('/bookings', requireLogin, async (req, res) => {
  try {
    const data = readBookingPayload(req.body);

    const created = await withTransaction(async (tx) => {
      const today = await getToday(tx);
      if (data.checkIn < today) {
        throw new HttpError(400, 'Ngày nhận phòng không được ở trong quá khứ.');
      }
      if (data.checkInNow && data.checkIn !== today) {
        throw new HttpError(409, `Chỉ "Lưu & Check-in ngay" được khi ngày nhận phòng là hôm nay (${today}).`);
      }
      await ensureCustomerExists(tx, data.customerId);

      const rooms = await lockRooms(tx, data.roomIds);
      let totalCapacity = 0;
      for (const roomId of data.roomIds) {
        const room = rooms.get(roomId);
        if (room.Status === 'Maintenance') {
          throw new HttpError(409, `Phòng ${room.RoomNumber} đang bảo trì, không thể đặt.`);
        }
        if (data.checkInNow && room.Status !== 'Available') {
          throw new HttpError(409, `Phòng ${room.RoomNumber} chưa sẵn sàng (${room.Status}) để Check-in ngay.`);
        }
        totalCapacity += Number(room.MaxGuests) || 0;
      }
      if (data.guestCount > totalCapacity) {
        throw new HttpError(
          400,
          `Số khách (${data.guestCount}) vượt quá sức chứa tối đa (${totalCapacity} khách) của các phòng đã chọn.`
        );
      }

      const initialStatus = data.checkInNow ? 'CheckedIn' : 'Confirmed';

      // Chen voi ma tam, sau do sinh ma chinh thuc tu BookingID de khong bao gio trung
      const inserted = await new sql.Request(tx)
        .input('CustomerID', sql.Int, data.customerId)
        .input('CreatedByUserID', sql.Int, req.session.user.userId)
        .input('CheckInDate', sql.Date, toSqlDate(data.checkIn))
        .input('CheckOutDate', sql.Date, toSqlDate(data.checkOut))
        .input('GuestCount', sql.Int, data.guestCount)
        .input('BookingSource', sql.NVarChar(20), data.bookingSource)
        .input('Status', sql.NVarChar(20), initialStatus)
        .input('Note', sql.NVarChar(255), data.note || null)
        .query(`
          INSERT INTO dbo.Bookings (
            BookingCode, CustomerID, CreatedByUserID, CheckInDate, CheckOutDate,
            GuestCount, BookingSource, Status, CheckedInAt, Note
          )
          OUTPUT INSERTED.BookingID
          VALUES (
            LEFT(CONVERT(NVARCHAR(36), NEWID()), 20), @CustomerID, @CreatedByUserID, @CheckInDate, @CheckOutDate,
            @GuestCount, @BookingSource, @Status,
            CASE WHEN @Status = N'CheckedIn' THEN SYSDATETIME() ELSE NULL END,
            @Note
          )
        `);

      const bookingId = inserted.recordset[0].BookingID;
      const bookingCode = `HK${data.checkIn.slice(0, 4)}-${String(bookingId).padStart(4, '0')}`;
      await new sql.Request(tx)
        .input('BookingID', sql.Int, bookingId)
        .input('BookingCode', sql.NVarChar(20), bookingCode)
        .query('UPDATE dbo.Bookings SET BookingCode = @BookingCode WHERE BookingID = @BookingID');

      await insertBookingRoomsBatch(tx, bookingId, data.roomIds, rooms);
      if (data.checkInNow) {
        for (const roomId of data.roomIds) {
          await setRoomStatus(tx, roomId, 'Occupied');
        }
      }
      for (const line of data.services) {
        await insertBookingService(tx, bookingId, line);
      }

      const totalAmount = await recalculateTotal(tx, bookingId);
      return { bookingId, bookingCode, status: initialStatus, totalAmount };
    });

    return res.status(201).json(created);
  } catch (err) {
    return sendError(res, err, 'Không thể tạo đơn đặt phòng.');
  }
});

// PUT /api/bookings/:id - Sua don Confirmed hoac CheckedIn (giu nguyen gia da dong bang)
router.put('/bookings/:id(\\d+)', requireLogin, async (req, res) => {
  try {
    const bookingId = parsePositiveInt(req.params.id);
    if (!bookingId) return res.status(400).json({ error: 'Mã đơn không hợp lệ.' });
    const data = readBookingPayload(req.body);

    const updated = await withTransaction(async (tx) => {
      const booking = await lockBooking(tx, bookingId);
      const isStaying = booking.Status === 'CheckedIn';

      if (booking.Status !== 'Confirmed' && !isStaying) {
        throw new HttpError(409, 'Đơn đã trả phòng hoặc đã hủy nên không thể sửa.');
      }
      if (isStaying && (data.customerId !== booking.CustomerID || data.checkIn !== booking.CheckInDate)) {
        throw new HttpError(400, 'Khách đã nhận phòng: không được đổi khách hàng hoặc ngày nhận phòng.');
      }
      if (!isStaying && data.checkIn !== booking.CheckInDate && data.checkIn < (await getToday(tx))) {
        throw new HttpError(400, 'Ngày nhận phòng mới không được ở trong quá khứ.');
      }
      await ensureCustomerExists(tx, data.customerId);

      const oldRoomIds = (await getBookingRoomRows(tx, bookingId)).map((r) => r.RoomID);
      const addedIds = data.roomIds.filter((id) => !oldRoomIds.includes(id));
      const removedIds = oldRoomIds.filter((id) => !data.roomIds.includes(id));
      const rooms = await lockRooms(tx, [...data.roomIds, ...removedIds]);

      for (const roomId of addedIds) {
        const room = rooms.get(roomId);
        if (room.Status === 'Maintenance') {
          throw new HttpError(409, `Phòng ${room.RoomNumber} đang bảo trì, không thể đặt.`);
        }
        if (isStaying && room.Status !== 'Available') {
          throw new HttpError(409, `Phòng ${room.RoomNumber} chưa sẵn sàng để khách chuyển vào.`);
        }
      }

      let totalCapacity = 0;
      for (const roomId of data.roomIds) {
        totalCapacity += Number(rooms.get(roomId).MaxGuests) || 0;
      }
      if (data.guestCount > totalCapacity) {
        throw new HttpError(
          400,
          `Số khách (${data.guestCount}) vượt quá sức chứa tối đa (${totalCapacity} khách) của các phòng đã chọn.`
        );
      }

      const previousGuestCount = Number(booking.GuestCount) || 1;
      // Neu giam so khach (vd: ha hang phong), giam GuestCount truoc khi xoa phong cu de Trigger khong chan tam thoi
      if (data.guestCount < previousGuestCount) {
        await new sql.Request(tx)
          .input('BookingID', sql.Int, bookingId)
          .input('GuestCount', sql.Int, data.guestCount)
          .query('UPDATE dbo.Bookings SET GuestCount = @GuestCount WHERE BookingID = @BookingID');
      }

      // 1) Bo phong khong con chon truoc khi doi ngay tren Bookings de tranh trigger bao trung phong cu
      for (const roomId of removedIds) {
        await new sql.Request(tx)
          .input('BookingID', sql.Int, bookingId)
          .input('RoomID', sql.Int, roomId)
          .query('DELETE FROM dbo.BookingRooms WHERE BookingID = @BookingID AND RoomID = @RoomID');
      }

      // 2) Cap nhat ngay/khach hang/nguon/ghi chu truoc de Trigger 1 & 3 kiem tra trung lich tren khoang ngay moi
      await new sql.Request(tx)
        .input('BookingID', sql.Int, bookingId)
        .input('CustomerID', sql.Int, data.customerId)
        .input('CheckInDate', sql.Date, toSqlDate(data.checkIn))
        .input('CheckOutDate', sql.Date, toSqlDate(data.checkOut))
        .input('BookingSource', sql.NVarChar(20), data.bookingSource)
        .input('Note', sql.NVarChar(255), data.note || null)
        .query(`
          UPDATE dbo.Bookings
          SET CustomerID = @CustomerID,
              CheckInDate = @CheckInDate,
              CheckOutDate = @CheckOutDate,
              BookingSource = @BookingSource,
              Note = @Note
          WHERE BookingID = @BookingID
        `);

      // 3) Chen tat ca phong moi theo lo Set-Based va cham lai cac phong giu nguyen
      await insertBookingRoomsBatch(tx, bookingId, addedIds, rooms);

      if (oldRoomIds.length > removedIds.length) {
        await new sql.Request(tx)
          .input('BookingID', sql.Int, bookingId)
          .query('UPDATE dbo.BookingRooms SET PricePerNight = PricePerNight WHERE BookingID = @BookingID');
      }

      // 4) Neu tang so khach, cap nhat GuestCount sau khi du danh sach phong moi de Trigger 3 kiem tra dung suc chua
      if (data.guestCount > previousGuestCount) {
        await new sql.Request(tx)
          .input('BookingID', sql.Int, bookingId)
          .input('GuestCount', sql.Int, data.guestCount)
          .query('UPDATE dbo.Bookings SET GuestCount = @GuestCount WHERE BookingID = @BookingID');
      }

      // 5) Khach dang o: chi chuyen phong tra ra sang Cleaning va phong them moi sang Occupied
      if (isStaying) {
        for (const roomId of removedIds) {
          if (rooms.get(roomId).Status === 'Occupied') await setRoomStatus(tx, roomId, 'Cleaning');
        }
        for (const roomId of addedIds) {
          await setRoomStatus(tx, roomId, 'Occupied');
        }
      }

      // 5) Dich vu: xoa dong bi bo, sua so luong dong cu, them dong moi
      const oldLinesResult = await new sql.Request(tx)
        .input('BookingID', sql.Int, bookingId)
        .query('SELECT BookingServiceID, ServiceID FROM dbo.BookingServices WHERE BookingID = @BookingID');
      const oldLines = new Map(oldLinesResult.recordset.map((l) => [l.BookingServiceID, l.ServiceID]));

      for (const line of data.services) {
        if (line.bookingServiceId && oldLines.get(line.bookingServiceId) !== line.serviceId) {
          throw new HttpError(400, 'Dòng dịch vụ không thuộc đơn này, hãy tải lại trang.');
        }
      }

      const keptIds = new Set(data.services.map((l) => l.bookingServiceId).filter(Boolean));
      for (const lineId of oldLines.keys()) {
        if (!keptIds.has(lineId)) {
          await new sql.Request(tx)
            .input('BookingServiceID', sql.Int, lineId)
            .query('DELETE FROM dbo.BookingServices WHERE BookingServiceID = @BookingServiceID');
        }
      }
      for (const line of data.services) {
        if (line.bookingServiceId) {
          await new sql.Request(tx)
            .input('BookingServiceID', sql.Int, line.bookingServiceId)
            .input('Quantity', sql.Int, line.quantity)
            .query(`
              UPDATE dbo.BookingServices
              SET Quantity = @Quantity
              WHERE BookingServiceID = @BookingServiceID AND Quantity <> @Quantity
            `);
        } else {
          await insertBookingService(tx, bookingId, line);
        }
      }

      const totalAmount = await recalculateTotal(tx, bookingId);
      return { bookingId, bookingCode: booking.BookingCode, totalAmount };
    });

    return res.json(updated);
  } catch (err) {
    return sendError(res, err, 'Không thể cập nhật đơn đặt phòng.');
  }
});

// Chuyen trang thai: Confirmed -> CheckedIn -> CheckedOut, hoac Confirmed -> Cancelled
async function changeStatus(bookingId, nextStatus, options = {}) {
  return withTransaction(async (tx) => {
    const booking = await lockBooking(tx, bookingId);

    if (nextStatus === 'CheckedIn') {
      if (booking.Status !== 'Confirmed') {
        throw new HttpError(409, 'Chỉ đơn đã đặt (Confirmed) mới được Check-in.');
      }
      const today = await getToday(tx);
      if (today < booking.CheckInDate || today >= booking.CheckOutDate) {
        throw new HttpError(
          409,
          `Chỉ Check-in được từ ngày ${booking.CheckInDate} đến trước ngày ${booking.CheckOutDate} (hôm nay ${today}).`
        );
      }
      const rooms = await getBookingRoomRows(tx, bookingId);
      const notReady = rooms.filter((r) => r.Status !== 'Available');
      if (notReady.length > 0) {
        const list = notReady.map((r) => `${r.RoomNumber} (${r.Status})`).join(', ');
        throw new HttpError(409, `Phòng chưa sẵn sàng: ${list}. Hãy cập nhật trạng thái phòng trước.`);
      }
      await new sql.Request(tx)
        .input('BookingID', sql.Int, bookingId)
        .query("UPDATE dbo.Bookings SET Status = N'CheckedIn', CheckedInAt = SYSDATETIME() WHERE BookingID = @BookingID");
      for (const room of rooms) await setRoomStatus(tx, room.RoomID, 'Occupied');
    } else if (nextStatus === 'CheckedOut') {
      if (booking.Status !== 'CheckedIn') {
        throw new HttpError(409, 'Chỉ đơn đang ở (CheckedIn) mới được Check-out.');
      }
      const paymentMethod = typeof options.paymentMethod === 'string' && options.paymentMethod.trim()
        ? options.paymentMethod.trim()
        : 'Cash';
      if (!PAYMENT_METHODS.includes(paymentMethod)) {
        throw new HttpError(400, 'Hình thức thanh toán không hợp lệ (chỉ nhận Cash, Transfer, Card).');
      }
      const rooms = await getBookingRoomRows(tx, bookingId);
      await recalculateTotal(tx, bookingId);
      await new sql.Request(tx)
        .input('BookingID', sql.Int, bookingId)
        .input('PaymentMethod', sql.NVarChar(20), paymentMethod)
        .query(`
          UPDATE dbo.Bookings
          SET Status = N'CheckedOut',
              PaymentStatus = N'Paid',
              PaymentMethod = @PaymentMethod,
              CheckedOutAt = CASE
                WHEN CheckedInAt IS NOT NULL AND SYSDATETIME() < CheckedInAt THEN CheckedInAt
                ELSE SYSDATETIME()
              END
          WHERE BookingID = @BookingID
        `);
      // Sau khi khach tra phong, chuyen phong sang trang thai Cleaning de buong phong don dep
      for (const room of rooms) await setRoomStatus(tx, room.RoomID, 'Cleaning');
      return { bookingId, bookingCode: booking.BookingCode, status: nextStatus, paymentMethod };
    } else {
      if (booking.Status !== 'Confirmed') {
        throw new HttpError(409, 'Chỉ đơn chưa nhận phòng (Confirmed) mới được hủy.');
      }
      await new sql.Request(tx)
        .input('BookingID', sql.Int, bookingId)
        .query("UPDATE dbo.Bookings SET Status = N'Cancelled' WHERE BookingID = @BookingID");
    }

    return { bookingId, bookingCode: booking.BookingCode, status: nextStatus };
  });
}

// PATCH /api/bookings/:id/status - body: { status: 'CheckedIn' | 'CheckedOut' | 'Cancelled', paymentMethod? }
router.patch('/bookings/:id(\\d+)/status', requireLogin, async (req, res) => {
  try {
    const bookingId = parsePositiveInt(req.params.id);
    const status = req.body && req.body.status;
    const paymentMethod = req.body && req.body.paymentMethod;
    if (!bookingId) return res.status(400).json({ error: 'Mã đơn không hợp lệ.' });
    if (!['CheckedIn', 'CheckedOut', 'Cancelled'].includes(status)) {
      return res.status(400).json({ error: 'Trạng thái mới không hợp lệ.' });
    }
    return res.json(await changeStatus(bookingId, status, { paymentMethod }));
  } catch (err) {
    return sendError(res, err, 'Không thể đổi trạng thái đơn.');
  }
});

// DELETE /api/bookings/:id                  -> Huy don (doi sang Cancelled)
// DELETE /api/bookings/:id?permanent=true   -> Admin xoa han don da huy
router.delete('/bookings/:id(\\d+)', requireLogin, async (req, res) => {
  try {
    const bookingId = parsePositiveInt(req.params.id);
    if (!bookingId) return res.status(400).json({ error: 'Mã đơn không hợp lệ.' });

    if (req.query.permanent !== 'true') {
      const result = await changeStatus(bookingId, 'Cancelled');
      return res.json({ ...result, message: 'Đã hủy đơn đặt phòng.' });
    }

    if (req.session.user.role !== 'Admin') {
      return res.status(403).json({ error: 'Chỉ tài khoản Admin được xóa hẳn đơn.' });
    }

    await withTransaction(async (tx) => {
      const booking = await lockBooking(tx, bookingId);
      if (booking.Status !== 'Cancelled') {
        throw new HttpError(409, 'Chỉ xóa hẳn được đơn đã hủy (Cancelled).');
      }
      // Xoa bang con truoc, bang cha sau de khong vi pham khoa ngoai
      for (const table of ['dbo.BookingServices', 'dbo.BookingRooms', 'dbo.Bookings']) {
        await new sql.Request(tx)
          .input('BookingID', sql.Int, bookingId)
          .query(`DELETE FROM ${table} WHERE BookingID = @BookingID`);
      }
    });

    return res.json({ message: 'Đã xóa đơn đặt phòng.' });
  } catch (err) {
    return sendError(res, err, 'Không thể hủy hoặc xóa đơn đặt phòng.');
  }
});

module.exports = router;