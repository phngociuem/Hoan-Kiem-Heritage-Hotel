-- Phan 4 - Quach Le Viet Bach (24080426)
-- Truy van phan tich doanh thu va khach hang (Q04, Q05, Q09)

SET NOCOUNT ON;
GO

USE HoanKiemHeritageHotel;
GO

-- Q04: Khach hang co tu 2 don hop le va tong chi tieu tu 5.000.000 VND tro len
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

-- Q05: Cac thang co tong doanh thu tren 20.000.000 VND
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

-- Q09: Tong hop doanh thu theo tung quy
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
