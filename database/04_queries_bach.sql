-- Phan 4 - Quach Le Viet Bach (24080426)
-- 3 cau truy van phan tich doanh thu va khach hang: Q04, Q05, Q09.
-- Thu tu chay chuan tren SSMS 19 / Azure Data Studio:
--   1. database/01_part1_master_rooms.sql
--   2. database/01_part2_customers_services.sql
--   3. database/01_part3_bookings.sql
--   4. database/02_views_reports.sql (chua View dbo.vw_RevenueSummary)
--   5. database/04_queries_bach.sql (file nay)

SET NOCOUNT ON;
GO

USE HoanKiemHeritageHotel;
GO

-- ============================================================
-- Q04 (GROUP BY + HAVING)
-- Tim khach hang co tu 2 don dat phong tro len (khong tinh don Cancelled)
-- va tong chi tieu tu 5.000.000 VND tro len.
-- ============================================================
SELECT
    c.CustomerID,
    c.FullName                                        AS CustomerName,
    c.Phone,
    c.Email,
    COUNT(b.BookingID)                                AS BookingCount,
    CAST(SUM(b.TotalAmount) AS DECIMAL(14, 2))        AS TotalSpending,
    CAST(AVG(b.TotalAmount) AS DECIMAL(14, 2))        AS AvgBookingSpending,
    MIN(b.CheckInDate)                                AS FirstCheckIn,
    MAX(b.CheckInDate)                                AS LastCheckIn
FROM dbo.Customers AS c
INNER JOIN dbo.Bookings AS b
    ON c.CustomerID = b.CustomerID
WHERE b.Status <> N'Cancelled'
GROUP BY
    c.CustomerID,
    c.FullName,
    c.Phone,
    c.Email
HAVING COUNT(b.BookingID) >= 2
   AND SUM(b.TotalAmount) >= 5000000
ORDER BY
    TotalSpending DESC,
    BookingCount DESC,
    c.CustomerID ASC;
GO

-- ============================================================
-- Q05 (GROUP BY + HAVING)
-- Thong ke cac thang co tong doanh thu tren 20.000.000 VND
-- (su dung View dbo.vw_RevenueSummary da loai don Cancelled
--  va da tach tong hop BookingRooms / BookingServices chong trung lap).
-- ============================================================
SELECT
    YEAR(v.CheckInDate)                               AS ReportYear,
    MONTH(v.CheckInDate)                              AS ReportMonth,
    CONVERT(VARCHAR(7), v.CheckInDate, 23)            AS MonthKey,
    N'Tháng ' + RIGHT('0' + CAST(MONTH(v.CheckInDate) AS VARCHAR(2)), 2)
        + N'/' + CAST(YEAR(v.CheckInDate) AS VARCHAR(4)) AS MonthLabel,
    COUNT(v.BookingID)                                AS BookingCount,
    CAST(SUM(v.RoomRevenue) AS DECIMAL(14, 2))        AS RoomRevenue,
    CAST(SUM(v.ServiceRevenue) AS DECIMAL(14, 2))     AS ServiceRevenue,
    CAST(SUM(v.TotalAmount) AS DECIMAL(14, 2))        AS TotalRevenue
FROM dbo.vw_RevenueSummary AS v
GROUP BY
    YEAR(v.CheckInDate),
    MONTH(v.CheckInDate),
    CONVERT(VARCHAR(7), v.CheckInDate, 23)
HAVING SUM(v.TotalAmount) > 20000000
ORDER BY
    ReportYear ASC,
    ReportMonth ASC;
GO

-- ============================================================
-- Q09 (SUM, COUNT, AVG)
-- Tong hop doanh thu theo tung quy:
-- tong doanh thu, doanh thu phong/dich vu, so luong don va gia tri trung binh moi don.
-- ============================================================
SELECT
    YEAR(v.CheckInDate)                               AS ReportYear,
    DATEPART(QUARTER, v.CheckInDate)                  AS ReportQuarter,
    CAST(YEAR(v.CheckInDate) AS VARCHAR(4))
        + '-Q' + CAST(DATEPART(QUARTER, v.CheckInDate) AS VARCHAR(1)) AS QuarterKey,
    N'Quý ' + CAST(DATEPART(QUARTER, v.CheckInDate) AS VARCHAR(1))
        + N'/' + CAST(YEAR(v.CheckInDate) AS VARCHAR(4))              AS QuarterLabel,
    COUNT(v.BookingID)                                AS BookingCount,
    CAST(SUM(v.RoomRevenue) AS DECIMAL(14, 2))        AS RoomRevenue,
    CAST(SUM(v.ServiceRevenue) AS DECIMAL(14, 2))     AS ServiceRevenue,
    CAST(SUM(v.TotalAmount) AS DECIMAL(14, 2))        AS TotalRevenue,
    CAST(AVG(v.TotalAmount) AS DECIMAL(14, 2))        AS AvgBookingValue
FROM dbo.vw_RevenueSummary AS v
GROUP BY
    YEAR(v.CheckInDate),
    DATEPART(QUARTER, v.CheckInDate)
ORDER BY
    ReportYear ASC,
    ReportQuarter ASC;
GO
