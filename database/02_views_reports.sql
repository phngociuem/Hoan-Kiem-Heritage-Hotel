-- Phan 4 - Quach Le Viet Bach (24080426)
-- Views va Stored Procedure bao cao doanh thu

SET NOCOUNT ON;
GO

USE HoanKiemHeritageHotel;
GO

-- 1. View chi tiet hoa don
IF OBJECT_ID(N'dbo.vw_BookingInvoiceDetail', N'V') IS NOT NULL
    DROP VIEW dbo.vw_BookingInvoiceDetail;
GO

CREATE VIEW dbo.vw_BookingInvoiceDetail
AS
SELECT
    b.BookingID,
    b.BookingCode,
    b.CustomerID,
    c.FullName       AS CustomerName,
    c.Phone          AS CustomerPhone,
    c.Email          AS CustomerEmail,
    c.IdType         AS IdType,
    c.IdentityNumber AS IdentityNumber,
    c.Nationality    AS Nationality,
    c.Address        AS CustomerAddress,
    b.CheckInDate,
    b.CheckOutDate,
    dbo.fn_CalculateNights(b.CheckInDate, b.CheckOutDate) AS Nights,
    b.GuestCount,
    b.BookingSource,
    b.Status,
    b.PaymentStatus,
    b.PaymentMethod,
    b.TotalAmount,
    b.CheckedInAt,
    b.CheckedOutAt,
    b.Note,
    b.CreatedByUserID,
    u.Username       AS CreatedByUsername,
    u.FullName       AS CreatedByName
FROM dbo.Bookings AS b
INNER JOIN dbo.Customers AS c
    ON b.CustomerID = c.CustomerID
INNER JOIN dbo.Users AS u
    ON b.CreatedByUserID = u.UserID;
GO

-- 1B. View ho so chi tieu khach hang (Phan 2 - Ngo Hai Dang)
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
    c.IdType,
    c.IdentityNumber,
    c.Nationality,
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

-- 2. View tong hop doanh thu theo don (gom phong va dich vu rieng truoc khi join de tranh trung lap)
IF OBJECT_ID(N'dbo.vw_RevenueSummary', N'V') IS NOT NULL
    DROP VIEW dbo.vw_RevenueSummary;
GO

CREATE VIEW dbo.vw_RevenueSummary
AS
WITH RoomAgg AS (
    SELECT
        br.BookingID,
        COUNT(*) AS RoomCount,
        SUM(CAST(br.PricePerNight AS DECIMAL(14, 2))) AS NightlyRoomSum
    FROM dbo.BookingRooms AS br
    GROUP BY br.BookingID
),
ServiceAgg AS (
    SELECT
        bs.BookingID,
        COUNT(*) AS ServiceItemCount,
        ISNULL(SUM(bs.Quantity), 0) AS ServiceQuantitySum,
        SUM(CAST(bs.Quantity AS DECIMAL(14, 2)) * CAST(bs.UnitPrice AS DECIMAL(14, 2))) AS ServiceRevenue
    FROM dbo.BookingServices AS bs
    GROUP BY bs.BookingID
)
SELECT
    b.BookingID,
    b.BookingCode,
    b.CustomerID,
    c.FullName AS CustomerName,
    b.CreatedByUserID,
    b.CheckInDate,
    b.CheckOutDate,
    dbo.fn_CalculateNights(b.CheckInDate, b.CheckOutDate) AS Nights,
    b.Status,
    b.PaymentStatus,
    ISNULL(ra.RoomCount, 0) AS RoomCount,
    ISNULL(sa.ServiceItemCount, 0) AS ServiceItemCount,
    ISNULL(sa.ServiceQuantitySum, 0) AS ServiceQuantity,
    CAST(
        dbo.fn_CalculateNights(b.CheckInDate, b.CheckOutDate) * ISNULL(ra.NightlyRoomSum, 0)
        AS DECIMAL(14, 2)
    ) AS RoomRevenue,
    CAST(ISNULL(sa.ServiceRevenue, 0) AS DECIMAL(14, 2)) AS ServiceRevenue,
    CAST(
        dbo.fn_CalculateNights(b.CheckInDate, b.CheckOutDate) * ISNULL(ra.NightlyRoomSum, 0)
        + ISNULL(sa.ServiceRevenue, 0)
        AS DECIMAL(14, 2)
    ) AS CalculatedTotal,
    b.TotalAmount
FROM dbo.Bookings AS b
INNER JOIN dbo.Customers AS c
    ON b.CustomerID = c.CustomerID
LEFT JOIN RoomAgg AS ra
    ON b.BookingID = ra.BookingID
LEFT JOIN ServiceAgg AS sa
    ON b.BookingID = sa.BookingID
WHERE b.Status <> N'Cancelled';
GO

-- 3. SP bao cao doanh thu theo ngay / thang / quy / nam
IF OBJECT_ID(N'dbo.sp_GetRevenueReport', N'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_GetRevenueReport;
GO

CREATE PROCEDURE dbo.sp_GetRevenueReport
    @FromDate   DATE         = NULL,
    @ToDate     DATE         = NULL,
    @PeriodType NVARCHAR(10) = N'month',
    @RoomTypeID INT          = NULL
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @NormalizedPeriod NVARCHAR(10) = LOWER(LTRIM(RTRIM(ISNULL(@PeriodType, N'month'))));
    IF @NormalizedPeriod = N''
        SET @NormalizedPeriod = N'month';

    IF @NormalizedPeriod NOT IN (N'day', N'month', N'quarter', N'year')
    BEGIN
        RAISERROR(N'Tham số @PeriodType không hợp lệ. Chỉ chấp nhận: day, month, quarter, year.', 16, 1);
        RETURN;
    END;

    ;WITH FilteredBookings AS (
        SELECT
            v.BookingID,
            v.CheckInDate,
            v.Nights,
            v.RoomRevenue,
            v.ServiceRevenue,
            v.TotalAmount,
            CASE @NormalizedPeriod
                WHEN N'day'     THEN CONVERT(VARCHAR(10), v.CheckInDate, 23)
                WHEN N'month'   THEN CONVERT(VARCHAR(7), v.CheckInDate, 23)
                WHEN N'quarter' THEN CAST(YEAR(v.CheckInDate) AS VARCHAR(4)) + '-Q' + CAST(DATEPART(QUARTER, v.CheckInDate) AS VARCHAR(1))
                WHEN N'year'    THEN CAST(YEAR(v.CheckInDate) AS VARCHAR(4))
            END AS PeriodKey,
            CASE @NormalizedPeriod
                WHEN N'day'     THEN CONVERT(NVARCHAR(10), v.CheckInDate, 103)
                WHEN N'month'   THEN N'Tháng ' + RIGHT('0' + CAST(MONTH(v.CheckInDate) AS VARCHAR(2)), 2) + N'/' + CAST(YEAR(v.CheckInDate) AS VARCHAR(4))
                WHEN N'quarter' THEN N'Quý ' + CAST(DATEPART(QUARTER, v.CheckInDate) AS VARCHAR(1)) + N'/' + CAST(YEAR(v.CheckInDate) AS VARCHAR(4))
                WHEN N'year'    THEN N'Năm ' + CAST(YEAR(v.CheckInDate) AS VARCHAR(4))
            END AS PeriodLabel
        FROM dbo.vw_RevenueSummary AS v
        WHERE (@FromDate IS NULL OR v.CheckInDate >= @FromDate)
          AND (@ToDate   IS NULL OR v.CheckInDate <= @ToDate)
          AND (
              @RoomTypeID IS NULL
              OR EXISTS (
                  SELECT 1
                  FROM dbo.BookingRooms AS br
                  INNER JOIN dbo.Rooms AS r
                      ON br.RoomID = r.RoomID
                  WHERE br.BookingID = v.BookingID
                    AND r.RoomTypeID = @RoomTypeID
              )
          )
    )
    SELECT
        fb.PeriodKey,
        fb.PeriodLabel,
        COUNT(*) AS BookingCount,
        CAST(ISNULL(SUM(fb.RoomRevenue), 0) AS DECIMAL(14, 2)) AS RoomRevenue,
        CAST(ISNULL(SUM(fb.ServiceRevenue), 0) AS DECIMAL(14, 2)) AS ServiceRevenue,
        CAST(ISNULL(SUM(fb.TotalAmount), 0) AS DECIMAL(14, 2)) AS TotalRevenue,
        CAST(ISNULL(AVG(fb.TotalAmount), 0) AS DECIMAL(14, 2)) AS AvgBookingValue
    FROM FilteredBookings AS fb
    GROUP BY fb.PeriodKey, fb.PeriodLabel
    ORDER BY fb.PeriodKey ASC;
END;
GO
