-- Phan 3 - Nguyen Tien Anh (24080377)
-- Bo truy van phan he Dat phong (Q01, Q06, Q07)
-- Chay sau 01_part1, 01_part2 va 01_part3.

USE HoanKiemHeritageHotel;
GO

-- Q01 (JOIN nhieu bang):
-- Liet ke chi tiet don dat gom ten khach, nhan vien tao don, phong va hang phong
SELECT
    b.BookingID,
    b.BookingCode,
    c.FullName AS CustomerName,
    c.Phone    AS CustomerPhone,
    u.FullName AS CreatedByName,
    r.RoomNumber,
    rt.TypeName,
    b.CheckInDate,
    b.CheckOutDate,
    dbo.fn_CalculateNights(b.CheckInDate, b.CheckOutDate) AS Nights,
    br.PricePerNight,
    b.Status
FROM dbo.Bookings AS b
INNER JOIN dbo.Customers AS c
    ON b.CustomerID = c.CustomerID
INNER JOIN dbo.Users AS u
    ON b.CreatedByUserID = u.UserID
INNER JOIN dbo.BookingRooms AS br
    ON b.BookingID = br.BookingID
INNER JOIN dbo.Rooms AS r
    ON br.RoomID = r.RoomID
INNER JOIN dbo.RoomTypes AS rt
    ON r.RoomTypeID = rt.RoomTypeID
ORDER BY b.CheckInDate DESC, b.BookingID DESC, r.RoomNumber ASC;
GO

-- Q06 (Subquery NOT EXISTS):
-- Tim cac phong con TRONG trong khoang ngay @From - @To, loc theo hang phong (NULL = tat ca)
DECLARE @From       DATE = '2026-12-09';
DECLARE @To         DATE = '2026-12-11';
DECLARE @RoomTypeID INT  = NULL;

SELECT
    r.RoomID,
    r.RoomNumber,
    r.Floor,
    rt.TypeName,
    rt.BasePrice,
    rt.MaxGuests,
    r.Status
FROM dbo.Rooms AS r
INNER JOIN dbo.RoomTypes AS rt
    ON r.RoomTypeID = rt.RoomTypeID
WHERE r.Status <> N'Maintenance'
  AND (@RoomTypeID IS NULL OR r.RoomTypeID = @RoomTypeID)
  AND NOT EXISTS (
        SELECT 1
        FROM dbo.BookingRooms AS br
        INNER JOIN dbo.Bookings AS b
            ON br.BookingID = b.BookingID
        WHERE br.RoomID = r.RoomID
          AND b.Status IN (N'Confirmed', N'CheckedIn')
          AND b.CheckInDate < @To
          AND b.CheckOutDate > @From
      )
ORDER BY rt.BasePrice ASC, r.RoomNumber ASC;
GO

-- Q07 (Subquery long nhau):
-- Tim khach hang co tong chi tieu cao hon muc chi tieu trung binh cua mot khach
-- (khong tinh don Cancelled)
SELECT
    c.CustomerID,
    c.FullName,
    c.Phone,
    COUNT(b.BookingID) AS BookingCount,
    SUM(b.TotalAmount) AS TotalSpent
FROM dbo.Customers AS c
INNER JOIN dbo.Bookings AS b
    ON c.CustomerID = b.CustomerID
WHERE b.Status <> N'Cancelled'
GROUP BY c.CustomerID, c.FullName, c.Phone
HAVING SUM(b.TotalAmount) > (
    SELECT AVG(t.CustomerTotal)
    FROM (
        SELECT SUM(b2.TotalAmount) AS CustomerTotal
        FROM dbo.Bookings AS b2
        WHERE b2.Status <> N'Cancelled'
        GROUP BY b2.CustomerID
    ) AS t
)
ORDER BY TotalSpent DESC, c.CustomerID ASC;
GO