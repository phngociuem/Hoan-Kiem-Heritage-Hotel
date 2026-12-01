-- Phan 2 - Ngo Hai Dang (24080381)
-- Kiem tra vw_CustomerServiceProfile va 3 cau truy van (Q02, Q10, Q12)

SET NOCOUNT ON;
GO

USE HoanKiemHeritageHotel;
GO

-- Kiem tra View dbo.vw_CustomerServiceProfile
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

-- Q02: Lich su su dung dich vu cua khach hang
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

-- Q10: Tim khach hang chua co don dat phong hop le (dat dieu kien Cancelled trong ON)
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

-- Q12: Tim dich vu trong danh muc chua tung duoc su dung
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
