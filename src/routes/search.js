// Phan 3 - Nguyen Tien Anh (24080377)
// Tim phong trong theo khoang ngay (Q06)

const express = require('express');
const { sql, getPool } = require('../config/db');
const { requireLogin } = require('../middleware/auth');

const router = express.Router();

const MAX_INT = 2147483647;

function parsePositiveInt(value) {
  const num = Number(value);
  return Number.isInteger(num) && num > 0 && num <= MAX_INT ? num : null;
}

function parseDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return null;
  return value;
}

function toSqlDate(value) {
  return new Date(`${value}T00:00:00Z`);
}

// GET /api/rooms/available?checkIn=&checkOut=&roomTypeId=&excludeBookingId=
router.get('/rooms/available', requireLogin, async (req, res) => {
  try {
    const checkIn = parseDate(req.query.checkIn);
    const checkOut = parseDate(req.query.checkOut);
    const roomTypeId = req.query.roomTypeId ? parsePositiveInt(req.query.roomTypeId) : null;
    const excludeId = req.query.excludeBookingId ? parsePositiveInt(req.query.excludeBookingId) : null;

    if (!checkIn || !checkOut || checkOut <= checkIn) {
      return res.status(400).json({ error: 'Cần chọn ngày nhận phòng và ngày trả phòng hợp lệ (trả sau nhận).' });
    }
    if (req.query.roomTypeId && !roomTypeId) {
      return res.status(400).json({ error: 'Mã hạng phòng không hợp lệ.' });
    }
    if (req.query.excludeBookingId && !excludeId) {
      return res.status(400).json({ error: 'Mã đơn không hợp lệ.' });
    }

    const pool = await getPool();
    // Q06: NOT EXISTS don con hieu luc co khoang ngay giao nhau
    const result = await pool
      .request()
      .input('From', sql.Date, toSqlDate(checkIn))
      .input('To', sql.Date, toSqlDate(checkOut))
      .input('RoomTypeID', sql.Int, roomTypeId)
      .input('ExcludeBookingID', sql.Int, excludeId)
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
          r.Status
        FROM dbo.Rooms AS r
        INNER JOIN dbo.RoomTypes AS rt
          ON r.RoomTypeID = rt.RoomTypeID
        WHERE (r.Status <> N'Maintenance'
               OR EXISTS (SELECT 1 FROM dbo.BookingRooms AS own
                          WHERE own.RoomID = r.RoomID AND own.BookingID = @ExcludeBookingID))
          AND (@RoomTypeID IS NULL OR r.RoomTypeID = @RoomTypeID)
          AND NOT EXISTS (
                SELECT 1
                FROM dbo.BookingRooms AS br
                INNER JOIN dbo.Bookings AS b
                  ON br.BookingID = b.BookingID
                WHERE br.RoomID = r.RoomID
                  AND b.Status IN (N'Confirmed', N'CheckedIn')
                  AND (@ExcludeBookingID IS NULL OR b.BookingID <> @ExcludeBookingID)
                  AND b.CheckInDate < @To
                  AND b.CheckOutDate > @From
              )
        ORDER BY r.RoomNumber ASC
      `);

    return res.json({ items: result.recordset });
  } catch (err) {
    console.error('Available rooms error:', err);
    return res.status(500).json({ error: 'Không thể tìm phòng trống.' });
  }
});

module.exports = router;