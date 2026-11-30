// Phan 4 - Quach Le Viet Bach (24080426)
// API Hoa don (invoice) va Bao cao doanh thu / Top N / Xuat CSV

const express = require('express');
const { sql, getPool } = require('../config/db');
const { requireLogin, requireAdmin } = require('../middleware/auth');

const router = express.Router();

const MAX_SQL_INT = 2147483647;
const ALLOWED_PERIOD_TYPES = new Set(['day', 'month', 'quarter', 'year']);

function parsePositiveInt(value) {
  const num = Number(value);
  return Number.isInteger(num) && num > 0 && num <= MAX_SQL_INT ? num : null;
}

function parseDateParam(raw, fieldLabel) {
  if (raw === undefined || raw === null || String(raw).trim() === '') {
    return { value: null };
  }
  const str = String(raw).trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    return { error: `${fieldLabel} không hợp lệ (định dạng YYYY-MM-DD).` };
  }
  const parsed = new Date(`${str}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== str) {
    return { error: `${fieldLabel} không phải ngày hợp lệ.` };
  }
  return { value: str };
}

function toSqlDate(yyyyMmDd) {
  return yyyyMmDd ? new Date(`${yyyyMmDd}T00:00:00Z`) : null;
}

function parseRevenueFilters(query) {
  const fromCheck = parseDateParam(query.fromDate ?? query.FromDate, 'Từ ngày');
  if (fromCheck.error) return { error: fromCheck.error };

  const toCheck = parseDateParam(query.toDate ?? query.ToDate, 'Đến ngày');
  if (toCheck.error) return { error: toCheck.error };

  if (fromCheck.value && toCheck.value && fromCheck.value > toCheck.value) {
    return { error: 'Từ ngày phải nhỏ hơn hoặc bằng Đến ngày.' };
  }

  const rawPeriod = query.periodType ?? query.PeriodType;
  const periodType =
    rawPeriod === undefined || rawPeriod === null || String(rawPeriod).trim() === ''
      ? 'month'
      : String(rawPeriod).trim().toLowerCase();

  if (!ALLOWED_PERIOD_TYPES.has(periodType)) {
    return { error: 'Loại kỳ báo cáo không hợp lệ (chỉ hỗ trợ day, month, quarter, year).' };
  }

  const rawRoomType = query.roomTypeId ?? query.RoomTypeID;
  let roomTypeId = null;
  if (rawRoomType !== undefined && rawRoomType !== null && String(rawRoomType).trim() !== '') {
    roomTypeId = parsePositiveInt(rawRoomType);
    if (!roomTypeId) {
      return { error: 'Mã hạng phòng không hợp lệ.' };
    }
  }

  return {
    filters: {
      fromDate: fromCheck.value,
      toDate: toCheck.value,
      periodType,
      roomTypeId,
    },
  };
}

async function fetchRevenueReport(pool, filters) {
  const result = await pool
    .request()
    .input('FromDate', sql.Date, toSqlDate(filters.fromDate))
    .input('ToDate', sql.Date, toSqlDate(filters.toDate))
    .input('PeriodType', sql.NVarChar(10), filters.periodType)
    .input('RoomTypeID', sql.Int, filters.roomTypeId)
    .execute('dbo.sp_GetRevenueReport');

  const items = result.recordset || [];
  let totalBookings = 0;
  let totalRoomRevenue = 0;
  let totalServiceRevenue = 0;
  let totalRevenue = 0;

  for (const row of items) {
    totalBookings += Number(row.BookingCount) || 0;
    totalRoomRevenue += Number(row.RoomRevenue) || 0;
    totalServiceRevenue += Number(row.ServiceRevenue) || 0;
    totalRevenue += Number(row.TotalRevenue) || 0;
  }

  const avgBookingValue =
    totalBookings > 0 ? Math.round((totalRevenue / totalBookings) * 100) / 100 : 0;

  return {
    items,
    summary: {
      totalBookings,
      totalRoomRevenue,
      totalServiceRevenue,
      totalRevenue,
      avgBookingValue,
    },
  };
}

function escapeCsvCell(value) {
  if (value === null || value === undefined) return '';
  let text = String(value);
  // Ngan Excel hieu nham o bat dau bang ky tu cong thuc
  if (/^[=+\-@\t\r]/.test(text) && Number.isNaN(Number(text))) {
    text = `'${text}`;
  }
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

// GET /api/reports/revenue - Bao cao doanh thu tu SP sp_GetRevenueReport (chi Admin)
router.get('/reports/revenue', requireLogin, requireAdmin, async (req, res) => {
  try {
    const parsed = parseRevenueFilters(req.query);
    if (parsed.error) {
      return res.status(400).json({ error: parsed.error });
    }

    const pool = await getPool();
    const report = await fetchRevenueReport(pool, parsed.filters);

    return res.json({
      filters: parsed.filters,
      summary: report.summary,
      items: report.items,
    });
  } catch (err) {
    console.error('Revenue report error:', err);
    return res.status(500).json({ error: 'Không thể tải báo cáo doanh thu.' });
  }
});

// GET /api/reports/top - Top hang phong dat nhieu nhat va Top khach hang chi tieu nhieu nhat (chi Admin)
router.get('/reports/top', requireLogin, requireAdmin, async (req, res) => {
  try {
    const rawLimit = req.query.limit;
    let limit = 5;
    if (rawLimit !== undefined && rawLimit !== null && String(rawLimit).trim() !== '') {
      const parsedLimit = parsePositiveInt(rawLimit);
      if (!parsedLimit || parsedLimit > 50) {
        return res.status(400).json({ error: 'Tham số limit không hợp lệ (chấp nhận từ 1 đến 50).' });
      }
      limit = parsedLimit;
    }

    const fromCheck = parseDateParam(req.query.fromDate ?? req.query.FromDate, 'Từ ngày');
    if (fromCheck.error) return res.status(400).json({ error: fromCheck.error });

    const toCheck = parseDateParam(req.query.toDate ?? req.query.ToDate, 'Đến ngày');
    if (toCheck.error) return res.status(400).json({ error: toCheck.error });

    if (fromCheck.value && toCheck.value && fromCheck.value > toCheck.value) {
      return res.status(400).json({ error: 'Từ ngày phải nhỏ hơn hoặc bằng Đến ngày.' });
    }

    const pool = await getPool();

    const roomTypesResult = await pool
      .request()
      .input('Limit', sql.Int, limit)
      .input('FromDate', sql.Date, toSqlDate(fromCheck.value))
      .input('ToDate', sql.Date, toSqlDate(toCheck.value))
      .query(`
        SELECT TOP (@Limit)
          rt.RoomTypeID,
          rt.TypeName,
          rt.BasePrice,
          COUNT(DISTINCT CASE WHEN b.BookingID IS NOT NULL THEN b.BookingID END) AS BookingCount,
          COUNT(CASE WHEN b.BookingID IS NOT NULL THEN br.RoomID END) AS RoomBookingCount,
          ISNULL(SUM(
            CASE WHEN b.BookingID IS NOT NULL
              THEN dbo.fn_CalculateNights(b.CheckInDate, b.CheckOutDate)
              ELSE 0
            END
          ), 0) AS TotalNightsSold,
          CAST(ISNULL(SUM(
            CASE WHEN b.BookingID IS NOT NULL
              THEN dbo.fn_CalculateNights(b.CheckInDate, b.CheckOutDate) * CAST(br.PricePerNight AS DECIMAL(14, 2))
              ELSE 0
            END
          ), 0) AS DECIMAL(14, 2)) AS RoomRevenue
        FROM dbo.RoomTypes AS rt
        LEFT JOIN dbo.Rooms AS r
          ON rt.RoomTypeID = r.RoomTypeID
        LEFT JOIN dbo.BookingRooms AS br
          ON r.RoomID = br.RoomID
        LEFT JOIN dbo.Bookings AS b
          ON br.BookingID = b.BookingID
          AND b.Status <> N'Cancelled'
          AND (@FromDate IS NULL OR b.CheckInDate >= @FromDate)
          AND (@ToDate IS NULL OR b.CheckInDate <= @ToDate)
        GROUP BY
          rt.RoomTypeID,
          rt.TypeName,
          rt.BasePrice
        ORDER BY
          RoomBookingCount DESC,
          BookingCount DESC,
          RoomRevenue DESC,
          rt.RoomTypeID ASC
      `);

    const customersResult = await pool
      .request()
      .input('Limit', sql.Int, limit)
      .input('FromDate', sql.Date, toSqlDate(fromCheck.value))
      .input('ToDate', sql.Date, toSqlDate(toCheck.value))
      .query(`
        SELECT TOP (@Limit)
          c.CustomerID,
          c.FullName,
          c.Phone,
          c.Email,
          COUNT(v.BookingID) AS BookingCount,
          CAST(ISNULL(SUM(v.RoomRevenue), 0) AS DECIMAL(14, 2)) AS TotalRoomRevenue,
          CAST(ISNULL(SUM(v.ServiceRevenue), 0) AS DECIMAL(14, 2)) AS TotalServiceRevenue,
          CAST(ISNULL(SUM(v.TotalAmount), 0) AS DECIMAL(14, 2)) AS TotalSpending,
          CAST(ISNULL(AVG(v.TotalAmount), 0) AS DECIMAL(14, 2)) AS AvgBookingSpending
        FROM dbo.Customers AS c
        INNER JOIN dbo.vw_RevenueSummary AS v
          ON c.CustomerID = v.CustomerID
        WHERE (@FromDate IS NULL OR v.CheckInDate >= @FromDate)
          AND (@ToDate IS NULL OR v.CheckInDate <= @ToDate)
        GROUP BY
          c.CustomerID,
          c.FullName,
          c.Phone,
          c.Email
        ORDER BY
          TotalSpending DESC,
          BookingCount DESC,
          c.CustomerID ASC
      `);

    return res.json({
      limit,
      filters: {
        fromDate: fromCheck.value,
        toDate: toCheck.value,
      },
      topRoomTypes: roomTypesResult.recordset || [],
      topCustomers: customersResult.recordset || [],
    });
  } catch (err) {
    console.error('Top report error:', err);
    return res.status(500).json({ error: 'Không thể tải dữ liệu thống kê Top.' });
  }
});

// GET /api/reports/insights - Phan tich kenh dat, phuong thuc thanh toan, quoc tich & Top dich vu (chi Admin)
router.get('/reports/insights', requireLogin, requireAdmin, async (req, res) => {
  try {
    const rawLimit = req.query.limit;
    let limit = 8;
    if (rawLimit !== undefined && rawLimit !== null && String(rawLimit).trim() !== '') {
      const parsedLimit = parsePositiveInt(rawLimit);
      if (!parsedLimit || parsedLimit > 50) {
        return res.status(400).json({ error: 'Tham số limit không hợp lệ (chấp nhận từ 1 đến 50).' });
      }
      limit = parsedLimit;
    }

    const fromCheck = parseDateParam(req.query.fromDate ?? req.query.FromDate, 'Từ ngày');
    if (fromCheck.error) return res.status(400).json({ error: fromCheck.error });

    const toCheck = parseDateParam(req.query.toDate ?? req.query.ToDate, 'Đến ngày');
    if (toCheck.error) return res.status(400).json({ error: toCheck.error });

    if (fromCheck.value && toCheck.value && fromCheck.value > toCheck.value) {
      return res.status(400).json({ error: 'Từ ngày phải nhỏ hơn hoặc bằng Đến ngày.' });
    }

    const pool = await getPool();
    const bindDateFilters = (request) =>
      request
        .input('FromDate', sql.Date, toSqlDate(fromCheck.value))
        .input('ToDate', sql.Date, toSqlDate(toCheck.value));

    const [sourceRes, paymentRes, nationalityRes, serviceRes] = await Promise.all([
      bindDateFilters(pool.request()).query(`
        SELECT
          b.BookingSource,
          COUNT(*) AS BookingCount,
          ISNULL(SUM(b.GuestCount), 0) AS TotalGuests,
          CAST(ISNULL(SUM(b.TotalAmount), 0) AS DECIMAL(14, 2)) AS TotalRevenue,
          CAST(ISNULL(AVG(b.TotalAmount), 0) AS DECIMAL(14, 2)) AS AvgBookingValue
        FROM dbo.Bookings AS b
        WHERE b.Status <> N'Cancelled'
          AND (@FromDate IS NULL OR b.CheckInDate >= @FromDate)
          AND (@ToDate IS NULL OR b.CheckInDate <= @ToDate)
        GROUP BY b.BookingSource
        ORDER BY TotalRevenue DESC, BookingCount DESC, b.BookingSource ASC
      `),
      bindDateFilters(pool.request()).query(`
        SELECT
          CASE
            WHEN b.PaymentStatus = N'Paid' THEN ISNULL(b.PaymentMethod, N'Cash')
            ELSE N'Unpaid'
          END AS PaymentKey,
          COUNT(*) AS BookingCount,
          CAST(ISNULL(SUM(b.TotalAmount), 0) AS DECIMAL(14, 2)) AS TotalAmount
        FROM dbo.Bookings AS b
        WHERE b.Status <> N'Cancelled'
          AND (@FromDate IS NULL OR b.CheckInDate >= @FromDate)
          AND (@ToDate IS NULL OR b.CheckInDate <= @ToDate)
        GROUP BY
          CASE
            WHEN b.PaymentStatus = N'Paid' THEN ISNULL(b.PaymentMethod, N'Cash')
            ELSE N'Unpaid'
          END
        ORDER BY TotalAmount DESC, BookingCount DESC
      `),
      bindDateFilters(pool.request()).query(`
        SELECT
          c.Nationality,
          CASE WHEN c.IdType = N'Passport' OR c.Nationality <> N'Việt Nam' THEN N'Quốc tế' ELSE N'Việt Nam' END AS Segment,
          COUNT(DISTINCT c.CustomerID) AS CustomerCount,
          COUNT(b.BookingID) AS BookingCount,
          CAST(ISNULL(SUM(b.TotalAmount), 0) AS DECIMAL(14, 2)) AS TotalRevenue
        FROM dbo.Bookings AS b
        INNER JOIN dbo.Customers AS c
          ON b.CustomerID = c.CustomerID
        WHERE b.Status <> N'Cancelled'
          AND (@FromDate IS NULL OR b.CheckInDate >= @FromDate)
          AND (@ToDate IS NULL OR b.CheckInDate <= @ToDate)
        GROUP BY
          c.Nationality,
          CASE WHEN c.IdType = N'Passport' OR c.Nationality <> N'Việt Nam' THEN N'Quốc tế' ELSE N'Việt Nam' END
        ORDER BY TotalRevenue DESC, BookingCount DESC, c.Nationality ASC
      `),
      bindDateFilters(pool.request()).input('Limit', sql.Int, limit).query(`
        SELECT TOP (@Limit)
          s.ServiceID,
          s.ServiceName,
          s.Category,
          s.Unit,
          s.UnitPrice,
          COUNT(CASE WHEN b.BookingID IS NOT NULL THEN bs.BookingServiceID END) AS UsageCount,
          ISNULL(SUM(CASE WHEN b.BookingID IS NOT NULL THEN bs.Quantity ELSE 0 END), 0) AS TotalQuantity,
          CAST(ISNULL(SUM(
            CASE WHEN b.BookingID IS NOT NULL
              THEN CAST(bs.Quantity AS DECIMAL(14, 2)) * CAST(bs.UnitPrice AS DECIMAL(14, 2))
              ELSE 0
            END
          ), 0) AS DECIMAL(14, 2)) AS ServiceRevenue
        FROM dbo.Services AS s
        LEFT JOIN dbo.BookingServices AS bs
          ON s.ServiceID = bs.ServiceID
        LEFT JOIN dbo.Bookings AS b
          ON bs.BookingID = b.BookingID
          AND b.Status <> N'Cancelled'
          AND (@FromDate IS NULL OR b.CheckInDate >= @FromDate)
          AND (@ToDate IS NULL OR b.CheckInDate <= @ToDate)
        GROUP BY
          s.ServiceID,
          s.ServiceName,
          s.Category,
          s.Unit,
          s.UnitPrice
        ORDER BY ServiceRevenue DESC, TotalQuantity DESC, s.ServiceID ASC
      `),
    ]);

    return res.json({
      limit,
      filters: {
        fromDate: fromCheck.value,
        toDate: toCheck.value,
      },
      byBookingSource: sourceRes.recordset || [],
      byPaymentMethod: paymentRes.recordset || [],
      byNationality: nationalityRes.recordset || [],
      topServices: serviceRes.recordset || [],
    });
  } catch (err) {
    console.error('Report insights error:', err);
    return res.status(500).json({ error: 'Không thể tải dữ liệu phân tích kênh đặt & dịch vụ.' });
  }
});

// GET /api/reports/export/csv - Xuat file CSV UTF-8 BOM khop bo loc bao cao (chi Admin)
router.get('/reports/export/csv', requireLogin, requireAdmin, async (req, res) => {
  try {
    const parsed = parseRevenueFilters(req.query);
    if (parsed.error) {
      return res.status(400).json({ error: parsed.error });
    }

    const pool = await getPool();
    const report = await fetchRevenueReport(pool, parsed.filters);

    const headers = [
      'Mã kỳ',
      'Kỳ báo cáo',
      'Số đơn',
      'Doanh thu phòng (VNĐ)',
      'Doanh thu dịch vụ (VNĐ)',
      'Tổng doanh thu (VNĐ)',
      'Giá trị trung bình/đơn (VNĐ)',
    ];

    const lines = [headers.map(escapeCsvCell).join(',')];

    for (const row of report.items) {
      lines.push(
        [
          row.PeriodKey,
          row.PeriodLabel,
          Number(row.BookingCount) || 0,
          Number(row.RoomRevenue) || 0,
          Number(row.ServiceRevenue) || 0,
          Number(row.TotalRevenue) || 0,
          Number(row.AvgBookingValue) || 0,
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    }

    const { periodType, fromDate, toDate, roomTypeId } = parsed.filters;
    const filenameParts = ['bao-cao-doanh-thu', periodType];
    if (fromDate) filenameParts.push(`tu-${fromDate}`);
    if (toDate) filenameParts.push(`den-${toDate}`);
    if (roomTypeId) filenameParts.push(`hang-${roomTypeId}`);
    const filename = `${filenameParts.join('_')}.csv`;

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.status(200).send(`\uFEFF${lines.join('\r\n')}`);
  } catch (err) {
    console.error('Export CSV error:', err);
    return res.status(500).json({ error: 'Không thể xuất file CSV báo cáo doanh thu.' });
  }
});

// GET /api/reports/invoice/:id - Lay thong tin day du cho hoa don A4/PDF
router.get('/reports/invoice/:id', requireLogin, async (req, res) => {
  try {
    const bookingId = parsePositiveInt(req.params.id);
    if (!bookingId) {
      return res.status(400).json({ error: 'Mã đơn đặt phòng không hợp lệ.' });
    }

    const pool = await getPool();

    // 1. Lay thong tin chung tu View dbo.vw_BookingInvoiceDetail
    const bookingResult = await pool
      .request()
      .input('BookingID', sql.Int, bookingId)
      .query(`
        SELECT
          BookingID,
          BookingCode,
          CustomerID,
          CustomerName,
          CustomerPhone,
          CustomerEmail,
          IdType,
          IdentityNumber,
          Nationality,
          CustomerAddress,
          CONVERT(CHAR(10), CheckInDate, 23) AS CheckInDate,
          CONVERT(CHAR(10), CheckOutDate, 23) AS CheckOutDate,
          Nights,
          GuestCount,
          BookingSource,
          Status,
          PaymentStatus,
          PaymentMethod,
          TotalAmount,
          CONVERT(NVARCHAR(19), CheckedInAt, 120) AS CheckedInAt,
          CONVERT(NVARCHAR(19), CheckedOutAt, 120) AS CheckedOutAt,
          Note,
          CreatedByUserID,
          CreatedByUsername,
          CreatedByName
        FROM dbo.vw_BookingInvoiceDetail
        WHERE BookingID = @BookingID
      `);

    const booking = bookingResult.recordset[0];
    if (!booking) {
      return res.status(404).json({ error: 'Không tìm thấy đơn đặt phòng cần xem hóa đơn.' });
    }

    const nights = Number(booking.Nights) > 0 ? Number(booking.Nights) : 1;

    // 2. Lay danh sach phong tu BookingRooms (gia chot tai thoi diem dat)
    const roomsResult = await pool
      .request()
      .input('BookingID', sql.Int, bookingId)
      .input('Nights', sql.Int, nights)
      .query(`
        SELECT
          br.BookingID,
          br.RoomID,
          r.RoomNumber,
          r.Floor,
          rt.RoomTypeID,
          rt.TypeName,
          rt.AreaSqm,
          rt.BedSummary,
          br.PricePerNight,
          CAST(br.PricePerNight * @Nights AS DECIMAL(14,2)) AS LineTotal
        FROM dbo.BookingRooms AS br
        INNER JOIN dbo.Rooms AS r
          ON br.RoomID = r.RoomID
        INNER JOIN dbo.RoomTypes AS rt
          ON r.RoomTypeID = rt.RoomTypeID
        WHERE br.BookingID = @BookingID
        ORDER BY r.RoomNumber ASC
      `);

    // 3. Lay danh sach dich vu tu BookingServices (gia chot tai thoi diem dung)
    const servicesResult = await pool
      .request()
      .input('BookingID', sql.Int, bookingId)
      .query(`
        SELECT
          bs.BookingServiceID,
          bs.BookingID,
          bs.ServiceID,
          s.ServiceName,
          s.Category,
          s.Unit,
          bs.Quantity,
          bs.UnitPrice,
          CAST(bs.Quantity * bs.UnitPrice AS DECIMAL(14,2)) AS LineTotal,
          CONVERT(NVARCHAR(19), bs.UsedAt, 120) AS UsedAt
        FROM dbo.BookingServices AS bs
        INNER JOIN dbo.Services AS s
          ON bs.ServiceID = s.ServiceID
        WHERE bs.BookingID = @BookingID
        ORDER BY bs.UsedAt ASC, bs.BookingServiceID ASC
      `);

    return res.json({
      booking,
      rooms: roomsResult.recordset,
      services: servicesResult.recordset,
    });
  } catch (err) {
    console.error('Invoice detail error:', err);
    return res.status(500).json({ error: 'Không thể tải dữ liệu hóa đơn.' });
  }
});

module.exports = router;
