-- Phan 2 - Ngo Hai Dang (24080381)
-- View vw_CustomerServiceProfile va 3 cau truy van SQL (Q02, Q10, Q12).
-- Luu y: File nay tham chieu toi cac bang Bookings va BookingServices cua Phan 3.
-- Thu tu chay chuan tren SSMS 19 / VS Code:
--   1. database/01_part1_master_rooms.sql
--   2. database/01_part2_customers_services.sql
--   3. database/01_part3_bookings.sql (cua Nguyen Tien Anh)
--   4. database/04_queries_dang.sql

SET NOCOUNT ON;
GO

USE HoanKiemHeritageHotel;
GO

-- ============================================================
-- A. VIEW: dbo.vw_CustomerServiceProfile
-- Tong hop ho so chi tieu cua tung khach hang:
--   - So luong don dat phong hop le (bo don Cancelled)
--   - Tong so luot dung dich vu va tong so luong dich vu
--   - Tong tien dich vu va tong tien chi tieu (Bookings.TotalAmount)
-- Ky thuat: Gom nhom (GROUP BY) rieng Bookings va BookingServices truoc khi LEFT JOIN
--           voi Customers de KHONG bi nhan ban dong va dem trung du lieu.
-- ============================================================
IF OBJECT_ID(N'dbo.vw_CustomerServiceProfile', N'V') IS NOT NULL
    DROP VIEW dbo.vw_CustomerServiceProfile;
GO

CREATE VIEW dbo.vw_CustomerServiceProfile
AS
SELECT
    c.CustomerID,
    c.FullName,
    c.Phone,
    c.Email,
    c.IdentityNumber,
    c.Address,
    ISNULL(ba.TotalBookings, 0)         AS TotalBookings,
    ISNULL(sa.TotalServiceUsages, 0)    AS TotalServiceUsages,
    ISNULL(sa.TotalServiceQuantity, 0)  AS TotalServiceQuantity,
    ISNULL(sa.TotalServiceAmount, 0.00) AS TotalServiceAmount,
    ISNULL(ba.TotalSpent, 0.00)         AS TotalSpent
FROM dbo.Customers AS c
LEFT JOIN (
    SELECT
        b.CustomerID,
        COUNT(b.BookingID)                                   AS TotalBookings,
        CAST(ISNULL(SUM(b.TotalAmount), 0) AS DECIMAL(14,2)) AS TotalSpent
    FROM dbo.Bookings AS b
    WHERE b.Status <> N'Cancelled'
    GROUP BY b.CustomerID
) AS ba
    ON c.CustomerID = ba.CustomerID
LEFT JOIN (
    SELECT
        b.CustomerID,
        COUNT(bs.BookingServiceID) AS TotalServiceUsages,
        ISNULL(SUM(bs.Quantity), 0) AS TotalServiceQuantity,
        CAST(ISNULL(SUM(CAST(bs.Quantity AS DECIMAL(12,2)) * bs.UnitPrice), 0) AS DECIMAL(14,2)) AS TotalServiceAmount
    FROM dbo.BookingServices AS bs
    INNER JOIN dbo.Bookings AS b
        ON bs.BookingID = b.BookingID
    WHERE b.Status <> N'Cancelled'
    GROUP BY b.CustomerID
) AS sa
    ON c.CustomerID = sa.CustomerID;
GO

-- Kiem tra nhanh ket qua View vw_CustomerServiceProfile
SELECT
    CustomerID,
    FullName,
    Phone,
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
    c.IdentityNumber,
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
