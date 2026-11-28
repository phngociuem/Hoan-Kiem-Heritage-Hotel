-- ============================================================================
-- Phan 1 - Nguyen Ngoc Minh (24080439)
-- Tap truy van kiem thu phan he Phong & Hang phong (Q08, Q03, Q11)
-- Muc dich: Chung minh ky thuat Aggregate (MIN/MAX/AVG/COUNT), JOIN nhieu bang
--           va LEFT JOIN tim ban ghi chua co quan he theo dung yeu cau de thi.
-- ============================================================================

USE HoanKiemHeritageHotel;
GO

-- ----------------------------------------------------------------------------
-- Q08 (Chay duoc ngay sau 01_part1_master_rooms.sql):
-- Thong ke so luong phong, gia thap nhat/cao nhat/trung binh theo tung hang phong
-- Ky thuat: Aggregate (COUNT, MIN, MAX, AVG, SUM CASE) + GROUP BY + ORDER BY
-- ----------------------------------------------------------------------------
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

-- ----------------------------------------------------------------------------
-- Q03 (Chay sau khi ghep script 01_part3_bookings.sql cua Nguyen Tien Anh - 24080377):
-- Thong ke so luot dat phong (khong tinh don da huy) cua tung phong
-- Ky thuat: JOIN nhieu bang + COUNT(DISTINCT ...) + dieu kien loc dat trong ON
-- ----------------------------------------------------------------------------
/*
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
*/

-- ----------------------------------------------------------------------------
-- Q11 (Chay sau khi ghep script 01_part3_bookings.sql cua Nguyen Tien Anh - 24080377):
-- Tim cac phong chua tung co luot dat nao (hoac chi co don Cancelled)
-- Ky thuat: LEFT JOIN + b.Status <> 'Cancelled' trong ON + WHERE b.BookingID IS NULL
-- Luu y nghiep vu: Phong 404 va 405 duoc giu trong mau de kiem chung Q11.
-- ----------------------------------------------------------------------------
/*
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
LEFT JOIN dbo.BookingRooms AS br
    ON r.RoomID = br.RoomID
LEFT JOIN dbo.Bookings AS b
    ON br.BookingID = b.BookingID
    AND b.Status <> N'Cancelled'
WHERE b.BookingID IS NULL
ORDER BY r.RoomNumber ASC;
GO
*/
