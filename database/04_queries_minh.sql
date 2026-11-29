-- Phan 1 - Nguyen Ngoc Minh (24080439)
-- Bo truy van phan he Phong va Hang phong (Q08, Q03, Q11)

USE HoanKiemHeritageHotel;
GO

-- Q08 (chay ngay sau 01_part1_master_rooms.sql):
-- Thong ke so phong, gia thap nhat, cao nhat va trung binh theo tung hang phong
SELECT
    rt.RoomTypeID,
    rt.TypeName,
    COUNT(r.RoomID) AS TotalRooms,
    SUM(CASE WHEN r.Status = N'Available' THEN 1 ELSE 0 END) AS AvailableRooms,
    MIN(rt.BasePrice) AS MinBasePrice,
    MAX(rt.BasePrice) AS MaxBasePrice,
    AVG(rt.BasePrice) AS AvgBasePrice
FROM dbo.RoomTypes AS rt
LEFT JOIN dbo.Rooms AS r
    ON rt.RoomTypeID = r.RoomTypeID
GROUP BY rt.RoomTypeID, rt.TypeName
ORDER BY rt.TypeName ASC;
GO

-- Q03 (chay sau khi da chay 01_part3_bookings.sql cua Nguyen Tien Anh - 24080377):
-- Dem so don dat hop le (bo don da huy) theo tung phong
SELECT
    r.RoomID,
    r.RoomNumber,
    r.Floor,
    rt.TypeName,
    COUNT(DISTINCT b.BookingID) AS BookingCount
FROM dbo.Rooms AS r
INNER JOIN dbo.RoomTypes AS rt
    ON r.RoomTypeID = rt.RoomTypeID
LEFT JOIN dbo.BookingRooms AS br
    ON r.RoomID = br.RoomID
LEFT JOIN dbo.Bookings AS b
    ON br.BookingID = b.BookingID
    AND b.Status <> N'Cancelled'
GROUP BY r.RoomID, r.RoomNumber, r.Floor, rt.TypeName
ORDER BY BookingCount DESC, r.RoomNumber ASC;
GO

-- Q11 (chay sau khi da chay 01_part3_bookings.sql cua Nguyen Tien Anh - 24080377):
-- Tim cac phong chua co don dat nao (hoac chi tung co don Cancelled)
-- Mau phong 404 va 405 khong duoc gan don nao de kiem tra truy van nay.
SELECT
    r.RoomID,
    r.RoomNumber,
    r.Floor,
    rt.TypeName,
    rt.BasePrice,
    r.Status
FROM dbo.Rooms AS r
INNER JOIN dbo.RoomTypes AS rt
    ON r.RoomTypeID = rt.RoomTypeID
LEFT JOIN (
    SELECT DISTINCT br.RoomID
    FROM dbo.BookingRooms AS br
    INNER JOIN dbo.Bookings AS b
        ON br.BookingID = b.BookingID
    WHERE b.Status <> N'Cancelled'
) AS ab
    ON r.RoomID = ab.RoomID
WHERE ab.RoomID IS NULL
ORDER BY r.RoomNumber ASC;
GO
