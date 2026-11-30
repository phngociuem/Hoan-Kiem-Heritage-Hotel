-- Phan 2 - Ngo Hai Dang (24080381)
-- View vw_CustomerServiceProfile va 3 cau truy van SQL (Q02, Q10, Q12).
-- Luu y: File nay tham chieu toi cac bang Bookings va BookingServices cua Phan 3.
-- Thu tu chay chuan tren SSMS 19 / VS Code:
--   1. database/01_part1_master_rooms.sql
--   2. database/01_part2_customers_services.sql
--   3. database/01_part3_bookings.sql (cua Nguyen Tien Anh)
--   4. database/02_views_reports.sql (chua View vw_CustomerServiceProfile)
--   5. database/04_queries_dang.sql

SET NOCOUNT ON;
GO

USE HoanKiemHeritageHotel;
GO

-- ============================================================
-- A. KIEM TRA VIEW: dbo.vw_CustomerServiceProfile
-- (View duoc tao trong database/02_views_reports.sql)
-- ============================================================
SELECT
    CustomerID,
    FullName,
    Phone,
    IdType,
    Nationality,
    TotalBookings,
    TotalServiceUsages,
    TotalServiceQuantity,
    TotalServiceAmount,
    TotalSpent
FROM dbo.vw_CustomerServiceProfile
ORDER BY TotalSpent DESC, CustomerID ASC;
GO

-- ============================================================
-- B. 3 CAU TRUY VAN SQL (Q02, Q10, Q12)
-- ============================================================

-- Q02 - JOIN nhieu bang (4 bang: BookingServices, Bookings, Customers, Services)
-- Liet ke lich su su dung dich vu gom ten khach, ma don dat phong, ten dich vu, so luong va ngay su dung
SELECT
    bs.BookingServiceID,
    c.CustomerID,
    c.FullName                                        AS CustomerName,
    b.BookingCode,
    b.Status                                          AS BookingStatus,
    s.ServiceName,
    s.Category,
    bs.Quantity,
    s.Unit,
    bs.UnitPrice,
    CAST(bs.Quantity * bs.UnitPrice AS DECIMAL(14,2)) AS ServiceLineTotal,
    bs.UsedAt
FROM dbo.BookingServices AS bs
INNER JOIN dbo.Bookings AS b
    ON bs.BookingID = b.BookingID
INNER JOIN dbo.Customers AS c
    ON b.CustomerID = c.CustomerID
INNER JOIN dbo.Services AS s
    ON bs.ServiceID = s.ServiceID
ORDER BY bs.UsedAt DESC, b.BookingCode ASC, bs.BookingServiceID ASC;
GO

-- Q10 - LEFT JOIN (tim 3 khach hang da dang ky nhung chua tung dat phong)
-- Luu y: Dieu kien b.Status <> N'Cancelled' dat trong menh de ON (khong dat trong WHERE)
-- de khach chi tung co don bi huy van giu duoc dong o bang Customers va khop b.BookingID IS NULL.
-- Ket qua voi du lieu mau cua nhom: dung 3 khach hang ID 23, 24, 25.
SELECT
    c.CustomerID,
    c.FullName,
    c.Phone,
    c.Email,
    c.IdType,
    c.IdentityNumber,
    c.Nationality,
    c.Address
FROM dbo.Customers AS c
LEFT JOIN dbo.Bookings AS b
    ON c.CustomerID = b.CustomerID
    AND b.Status <> N'Cancelled'
WHERE b.BookingID IS NULL
ORDER BY c.CustomerID ASC;
GO

-- Q12 - LEFT JOIN (tim 2 dich vu trong danh muc nhung chua tung duoc su dung)
-- Ket qua voi du lieu mau cua nhom: dung 2 dich vu ID 17, 18.
SELECT
    s.ServiceID,
    s.ServiceName,
    s.Category,
    s.UnitPrice,
    s.Unit,
    s.IsActive
FROM dbo.Services AS s
LEFT JOIN dbo.BookingServices AS bs
    ON s.ServiceID = bs.ServiceID
WHERE bs.BookingServiceID IS NULL
ORDER BY s.ServiceID ASC;
GO
