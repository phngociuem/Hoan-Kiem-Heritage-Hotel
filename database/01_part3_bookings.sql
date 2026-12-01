-- Phan 3 - Nguyen Tien Anh (24080377)
-- 3 bang giao dich (Bookings, BookingRooms, BookingServices), SP sp_RecalculateBookingTotal,
-- 4 trigger (chan trung phong va suc chua, tu cap nhat tong tien set-based cho BookingRooms/BookingServices, cap nhat Bookings)
-- va du lieu mau 40 don dat phong.
-- Thu tu chay: 01_part1_master_rooms.sql -> 01_part2_customers_services.sql -> file nay.
-- Mo trong SSMS 19 va bam Execute (F5). Co the chay lai nhieu lan (reset du lieu Phan 3).

SET NOCOUNT ON;
SET XACT_ABORT ON;
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

USE HoanKiemHeritageHotel;
GO

-- 0. Kiem tra da co du bang cua Phan 1 va Phan 2 (thieu thi dung toan bo script)
IF OBJECT_ID(N'dbo.Users', N'U') IS NULL
   OR OBJECT_ID(N'dbo.Rooms', N'U') IS NULL
   OR OBJECT_ID(N'dbo.RoomTypes', N'U') IS NULL
   OR OBJECT_ID(N'dbo.Customers', N'U') IS NULL
   OR OBJECT_ID(N'dbo.Services', N'U') IS NULL
   OR OBJECT_ID(N'dbo.fn_CalculateNights', N'FN') IS NULL
BEGIN
    RAISERROR(N'Thieu bang/ham cua Phan 1 hoac Phan 2. Hay chay 01_part1 va 01_part2 truoc.', 16, 1);
    SET NOEXEC ON;
END
GO

IF (SELECT COUNT(*) FROM dbo.Customers) < 25 OR (SELECT COUNT(*) FROM dbo.Services) < 18
BEGIN
    RAISERROR(N'Du lieu mau Phan 2 chua du (can 25 khach hang va 18 dich vu).', 16, 1);
    SET NOEXEC ON;
END
GO

-- 1. Xoa doi tuong cu theo thu tu nguoc khoa ngoai (trigger tu mat khi xoa bang)
IF OBJECT_ID(N'dbo.BookingServices', N'U') IS NOT NULL
    DROP TABLE dbo.BookingServices;
IF OBJECT_ID(N'dbo.BookingRooms', N'U') IS NOT NULL
    DROP TABLE dbo.BookingRooms;
IF OBJECT_ID(N'dbo.Bookings', N'U') IS NOT NULL
    DROP TABLE dbo.Bookings;
IF OBJECT_ID(N'dbo.sp_RecalculateBookingTotal', N'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_RecalculateBookingTotal;
GO

-- 2. Bang Bookings (Master: don dat phong)
CREATE TABLE dbo.Bookings (
    BookingID       INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Bookings PRIMARY KEY,
    BookingCode     NVARCHAR(20)      NOT NULL CONSTRAINT UQ_Bookings_BookingCode UNIQUE,
    CustomerID      INT               NOT NULL CONSTRAINT FK_Bookings_Customers FOREIGN KEY REFERENCES dbo.Customers(CustomerID),
    CreatedByUserID INT               NOT NULL CONSTRAINT FK_Bookings_Users FOREIGN KEY REFERENCES dbo.Users(UserID),
    CheckInDate     DATE              NOT NULL,
    CheckOutDate    DATE              NOT NULL,
    GuestCount      INT               NOT NULL CONSTRAINT DF_Bookings_GuestCount DEFAULT (1)
                                               CONSTRAINT CK_Bookings_GuestCount CHECK (GuestCount BETWEEN 1 AND 100),
    BookingSource   NVARCHAR(20)      NOT NULL CONSTRAINT DF_Bookings_BookingSource DEFAULT (N'WalkIn')
                                               CONSTRAINT CK_Bookings_BookingSource CHECK (BookingSource IN (N'WalkIn', N'Phone', N'Website', N'OTA')),
    Status          NVARCHAR(20)      NOT NULL CONSTRAINT DF_Bookings_Status DEFAULT (N'Confirmed')
                                               CONSTRAINT CK_Bookings_Status CHECK (Status IN (N'Confirmed', N'CheckedIn', N'CheckedOut', N'Cancelled')),
    PaymentStatus   NVARCHAR(20)      NOT NULL CONSTRAINT DF_Bookings_PaymentStatus DEFAULT (N'Unpaid')
                                               CONSTRAINT CK_Bookings_PaymentStatus CHECK (PaymentStatus IN (N'Unpaid', N'Paid')),
    PaymentMethod   NVARCHAR(20)      NULL     CONSTRAINT CK_Bookings_PaymentMethod CHECK (PaymentMethod IN (N'Cash', N'Transfer', N'Card')),
    TotalAmount     DECIMAL(12,2)     NOT NULL CONSTRAINT DF_Bookings_TotalAmount DEFAULT (0)
                                               CONSTRAINT CK_Bookings_TotalAmount CHECK (TotalAmount >= 0),
    CheckedInAt     DATETIME2         NULL,
    CheckedOutAt    DATETIME2         NULL,
    Note            NVARCHAR(255)     NULL,
    CONSTRAINT CK_Bookings_Dates CHECK (CheckOutDate > CheckInDate),
    CONSTRAINT CK_Bookings_PaymentSync CHECK (
        (PaymentStatus = N'Unpaid' AND PaymentMethod IS NULL)
        OR (PaymentStatus = N'Paid' AND PaymentMethod IS NOT NULL)
    ),
    CONSTRAINT CK_Bookings_CheckOutTime CHECK (
        CheckedOutAt IS NULL OR CheckedInAt IS NULL OR CheckedOutAt >= CheckedInAt
    )
);
GO

-- 3. Bang BookingRooms (Detail N-N: 1 don nhieu phong, dong bang gia phong)
CREATE TABLE dbo.BookingRooms (
    BookingID     INT           NOT NULL CONSTRAINT FK_BookingRooms_Bookings FOREIGN KEY REFERENCES dbo.Bookings(BookingID),
    RoomID        INT           NOT NULL CONSTRAINT FK_BookingRooms_Rooms FOREIGN KEY REFERENCES dbo.Rooms(RoomID),
    PricePerNight DECIMAL(12,2) NOT NULL CONSTRAINT CK_BookingRooms_Price CHECK (PricePerNight > 0),
    CONSTRAINT PK_BookingRooms PRIMARY KEY (BookingID, RoomID)
);
GO

-- 4. Bang BookingServices (Detail N-N: dich vu phat sinh, dong bang don gia)
CREATE TABLE dbo.BookingServices (
    BookingServiceID INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_BookingServices PRIMARY KEY,
    BookingID        INT               NOT NULL CONSTRAINT FK_BookingServices_Bookings FOREIGN KEY REFERENCES dbo.Bookings(BookingID),
    ServiceID        INT               NOT NULL CONSTRAINT FK_BookingServices_Services FOREIGN KEY REFERENCES dbo.Services(ServiceID),
    Quantity         INT               NOT NULL CONSTRAINT CK_BookingServices_Quantity CHECK (Quantity > 0),
    UnitPrice        DECIMAL(12,2)     NOT NULL CONSTRAINT CK_BookingServices_UnitPrice CHECK (UnitPrice >= 0),
    UsedAt           DATETIME          NOT NULL CONSTRAINT DF_BookingServices_UsedAt DEFAULT (GETDATE())
);
GO

CREATE INDEX IX_BookingRooms_RoomID ON dbo.BookingRooms (RoomID);
CREATE INDEX IX_BookingServices_BookingID ON dbo.BookingServices (BookingID);
CREATE INDEX IX_Bookings_Dates ON dbo.Bookings (CheckInDate, CheckOutDate);
GO

-- 5. Stored Procedure: TotalAmount = (so dem x tong gia phong) + tong (so luong x don gia dich vu)
CREATE PROCEDURE dbo.sp_RecalculateBookingTotal
    @BookingID INT
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @CheckInDate  DATE;
    DECLARE @CheckOutDate DATE;
    DECLARE @Nights       INT;

    SELECT @CheckInDate = CheckInDate, @CheckOutDate = CheckOutDate
    FROM dbo.Bookings
    WHERE BookingID = @BookingID;

    -- Dung ham tinh so dem cua Phan 1
    SET @Nights = dbo.fn_CalculateNights(@CheckInDate, @CheckOutDate);

    UPDATE dbo.Bookings
    SET TotalAmount =
          @Nights
        * ISNULL((SELECT SUM(PricePerNight)
                  FROM dbo.BookingRooms
                  WHERE BookingID = @BookingID), 0)
        + ISNULL((SELECT SUM(Quantity * UnitPrice)
                  FROM dbo.BookingServices
                  WHERE BookingID = @BookingID), 0)
    WHERE BookingID = @BookingID;
END;
GO

-- 6. Trigger 1: chan dat trung phong trong khoang ngay giao nhau (chi tinh don Confirmed va CheckedIn)
-- va chan tong so khach vuot qua tong MaxGuests cua cac phong trong don (Set-Based).
-- Hai khoang [A1, A2) va [B1, B2) giao nhau khi A1 < B2 AND A2 > B1,
-- nen khach cu tra ngay 10/12 va khach moi nhan ngay 10/12 van hop le.
CREATE TRIGGER dbo.trg_BookingRooms_CheckOverlap
ON dbo.BookingRooms
AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @RoomNumber  NVARCHAR(10);
    DECLARE @OtherCode   NVARCHAR(20);
    DECLARE @Message     NVARCHAR(300);
    DECLARE @OverCode    NVARCHAR(20);
    DECLARE @Guests      INT;
    DECLARE @MaxCapacity INT;

    SELECT TOP (1)
        @RoomNumber = r.RoomNumber,
        @OtherCode  = otherB.BookingCode
    FROM inserted AS i
    INNER JOIN dbo.Bookings AS newB
        ON newB.BookingID = i.BookingID
    INNER JOIN dbo.BookingRooms AS otherBR
        ON otherBR.RoomID = i.RoomID
        AND otherBR.BookingID <> i.BookingID
    INNER JOIN dbo.Bookings AS otherB
        ON otherB.BookingID = otherBR.BookingID
    INNER JOIN dbo.Rooms AS r
        ON r.RoomID = i.RoomID
    WHERE newB.Status IN (N'Confirmed', N'CheckedIn')
      AND otherB.Status IN (N'Confirmed', N'CheckedIn')
      AND newB.CheckInDate < otherB.CheckOutDate
      AND newB.CheckOutDate > otherB.CheckInDate;

    IF @RoomNumber IS NOT NULL
    BEGIN
        SET @Message = N'Phòng ' + @RoomNumber + N' đã có đơn ' + @OtherCode + N' trong khoảng ngày này.';
        RAISERROR(@Message, 16, 1);
        ROLLBACK TRANSACTION;
        RETURN;
    END

    ;WITH TouchedBookings AS (
        SELECT DISTINCT BookingID FROM inserted
    )
    SELECT TOP (1)
        @OverCode    = b.BookingCode,
        @Guests      = b.GuestCount,
        @MaxCapacity = ISNULL(SUM(rt.MaxGuests), 0)
    FROM TouchedBookings AS tb
    INNER JOIN dbo.Bookings AS b
        ON b.BookingID = tb.BookingID
    INNER JOIN dbo.BookingRooms AS br
        ON br.BookingID = b.BookingID
    INNER JOIN dbo.Rooms AS r
        ON r.RoomID = br.RoomID
    INNER JOIN dbo.RoomTypes AS rt
        ON rt.RoomTypeID = r.RoomTypeID
    WHERE b.Status IN (N'Confirmed', N'CheckedIn')
    GROUP BY b.BookingID, b.BookingCode, b.GuestCount
    HAVING b.GuestCount > ISNULL(SUM(rt.MaxGuests), 0);

    IF @OverCode IS NOT NULL
    BEGIN
        SET @Message = N'Đơn ' + @OverCode + N' có ' + CAST(@Guests AS NVARCHAR(10))
                     + N' khách, vượt quá sức chứa tối đa (' + CAST(@MaxCapacity AS NVARCHAR(10)) + N' khách) của các phòng đã chọn.';
        RAISERROR(@Message, 16, 1);
        ROLLBACK TRANSACTION;
        RETURN;
    END
END;
GO

-- 7. Trigger 2: tu cap nhat Bookings.TotalAmount theo Set-Based khi them/sua/xoa phong hoac dich vu.
CREATE TRIGGER dbo.trg_BookingItems_UpdateTotal
ON dbo.BookingRooms
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;

    ;WITH Affected AS (
        SELECT BookingID FROM inserted
        UNION
        SELECT BookingID FROM deleted
    )
    UPDATE b
    SET TotalAmount =
          dbo.fn_CalculateNights(b.CheckInDate, b.CheckOutDate)
        * ISNULL((SELECT SUM(br.PricePerNight)
                  FROM dbo.BookingRooms AS br
                  WHERE br.BookingID = b.BookingID), 0)
        + ISNULL((SELECT SUM(bs.Quantity * bs.UnitPrice)
                  FROM dbo.BookingServices AS bs
                  WHERE bs.BookingID = b.BookingID), 0)
    FROM dbo.Bookings AS b
    INNER JOIN Affected AS a
        ON a.BookingID = b.BookingID;
END;
GO

CREATE TRIGGER dbo.trg_BookingItems_UpdateTotal_Services
ON dbo.BookingServices
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;

    ;WITH Affected AS (
        SELECT BookingID FROM inserted
        UNION
        SELECT BookingID FROM deleted
    )
    UPDATE b
    SET TotalAmount =
          dbo.fn_CalculateNights(b.CheckInDate, b.CheckOutDate)
        * ISNULL((SELECT SUM(br.PricePerNight)
                  FROM dbo.BookingRooms AS br
                  WHERE br.BookingID = b.BookingID), 0)
        + ISNULL((SELECT SUM(bs.Quantity * bs.UnitPrice)
                  FROM dbo.BookingServices AS bs
                  WHERE bs.BookingID = b.BookingID), 0)
    FROM dbo.Bookings AS b
    INNER JOIN Affected AS a
        ON a.BookingID = b.BookingID;
END;
GO

-- Trigger 3: chan trung phong, chan vuot suc chua va cap nhat TotalAmount khi sua Bookings
CREATE TRIGGER dbo.trg_Bookings_UpdateDatesOrStatus
ON dbo.Bookings
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    IF NOT (UPDATE(CheckInDate) OR UPDATE(CheckOutDate) OR UPDATE(Status) OR UPDATE(GuestCount))
        RETURN;

    DECLARE @RoomNumber  NVARCHAR(10);
    DECLARE @OtherCode   NVARCHAR(20);
    DECLARE @Message     NVARCHAR(300);
    DECLARE @OverCode    NVARCHAR(20);
    DECLARE @Guests      INT;
    DECLARE @MaxCapacity INT;

    IF UPDATE(CheckInDate) OR UPDATE(CheckOutDate) OR UPDATE(Status)
    BEGIN
        SELECT TOP (1)
            @RoomNumber = r.RoomNumber,
            @OtherCode  = otherB.BookingCode
        FROM inserted AS i
        INNER JOIN dbo.BookingRooms AS br
            ON br.BookingID = i.BookingID
        INNER JOIN dbo.BookingRooms AS otherBR
            ON otherBR.RoomID = br.RoomID
            AND otherBR.BookingID <> i.BookingID
        INNER JOIN dbo.Bookings AS otherB
            ON otherB.BookingID = otherBR.BookingID
        INNER JOIN dbo.Rooms AS r
            ON r.RoomID = br.RoomID
        WHERE i.Status IN (N'Confirmed', N'CheckedIn')
          AND otherB.Status IN (N'Confirmed', N'CheckedIn')
          AND i.CheckInDate < otherB.CheckOutDate
          AND i.CheckOutDate > otherB.CheckInDate;

        IF @RoomNumber IS NOT NULL
        BEGIN
            SET @Message = N'Phòng ' + @RoomNumber + N' đã có đơn ' + @OtherCode + N' trong khoảng ngày này.';
            RAISERROR(@Message, 16, 1);
            ROLLBACK TRANSACTION;
            RETURN;
        END
    END

    IF UPDATE(GuestCount) OR UPDATE(Status)
    BEGIN
        SELECT TOP (1)
            @OverCode    = i.BookingCode,
            @Guests      = i.GuestCount,
            @MaxCapacity = SUM(rt.MaxGuests)
        FROM inserted AS i
        INNER JOIN dbo.BookingRooms AS br
            ON br.BookingID = i.BookingID
        INNER JOIN dbo.Rooms AS r
            ON r.RoomID = br.RoomID
        INNER JOIN dbo.RoomTypes AS rt
            ON rt.RoomTypeID = r.RoomTypeID
        WHERE i.Status IN (N'Confirmed', N'CheckedIn')
        GROUP BY i.BookingID, i.BookingCode, i.GuestCount
        HAVING i.GuestCount > SUM(rt.MaxGuests);

        IF @OverCode IS NOT NULL
        BEGIN
            SET @Message = N'Đơn ' + @OverCode + N' có ' + CAST(@Guests AS NVARCHAR(10))
                         + N' khách, vượt quá sức chứa tối đa (' + CAST(@MaxCapacity AS NVARCHAR(10)) + N' khách) của các phòng đã chọn.';
            RAISERROR(@Message, 16, 1);
            ROLLBACK TRANSACTION;
            RETURN;
        END
    END

    IF UPDATE(CheckInDate) OR UPDATE(CheckOutDate)
    BEGIN
        UPDATE b
        SET TotalAmount =
              dbo.fn_CalculateNights(b.CheckInDate, b.CheckOutDate)
            * ISNULL((SELECT SUM(br.PricePerNight)
                      FROM dbo.BookingRooms AS br
                      WHERE br.BookingID = b.BookingID), 0)
            + ISNULL((SELECT SUM(bs.Quantity * bs.UnitPrice)
                      FROM dbo.BookingServices AS bs
                      WHERE bs.BookingID = b.BookingID), 0)
        FROM dbo.Bookings AS b
        INNER JOIN inserted AS i
            ON i.BookingID = b.BookingID;
    END
END;
GO

-- 8. Du lieu mau: 40 don rai 12 thang nam 2026 (cao diem Tet, 30/4, he, thu - dong).
-- CustNo = thu tu khach theo CustomerID (dung 1..22, chua lai khach cuoi cho Q10).
-- SvcNo  = thu tu dich vu theo ServiceID (dung 1..16, chua lai 2 dich vu cuoi cho Q12).
-- Khong gan don nao cho phong 404, 405 (phuc vu Q11).
BEGIN TRANSACTION;

DECLARE @B TABLE (
    N             INT          NOT NULL PRIMARY KEY,
    CustNo        INT          NOT NULL,
    Username      NVARCHAR(50) NOT NULL,
    CheckInDate   DATE         NOT NULL,
    CheckOutDate  DATE         NOT NULL,
    GuestCount    INT          NOT NULL,
    BookingSource NVARCHAR(20) NOT NULL,
    Status        NVARCHAR(20) NOT NULL,
    PaymentStatus NVARCHAR(20) NOT NULL,
    PaymentMethod NVARCHAR(20) NULL,
    Note          NVARCHAR(255) NULL
);

INSERT INTO @B (N, CustNo, Username, CheckInDate, CheckOutDate, GuestCount, BookingSource, Status, PaymentStatus, PaymentMethod, Note)
VALUES
    -- Thang 1
    ( 1,  1, N'letan1', '2026-01-05', '2026-01-08', 1, N'Phone',   N'CheckedOut', N'Paid',     N'Transfer', N'Khách công tác đầu năm'),
    ( 2,  2, N'letan2', '2026-01-18', '2026-01-20', 2, N'Website', N'CheckedOut', N'Paid',     N'Card',     N'Nghỉ cuối tuần ngắm Hồ Gươm'),
    -- Thang 2 (Tet Nguyen Dan)
    ( 3,  3, N'letan1', '2026-02-13', '2026-02-18', 5, N'Phone',   N'CheckedOut', N'Paid',     N'Transfer', N'Gia đình đón Tết tại Phố Cổ'),
    ( 4,  4, N'admin',  '2026-02-14', '2026-02-19', 2, N'Website', N'CheckedOut', N'Paid',     N'Card',     N'Khách VIP đón giao thừa'),
    ( 5,  5, N'letan3', '2026-02-15', '2026-02-18', 6, N'OTA',     N'CheckedOut', N'Paid',     N'Transfer', N'Đoàn khách du xuân'),
    ( 6,  1, N'letan4', '2026-02-16', '2026-02-20', 4, N'Phone',   N'CheckedOut', N'Paid',     N'Cash',     N'Cần phòng gia đình dịp Tết'),
    ( 7,  6, N'letan2', '2026-02-20', '2026-02-22', 2, N'OTA',     N'Cancelled',  N'Unpaid',   NULL,       N'Khách hủy do đổi lịch bay'),
    -- Thang 3
    ( 8,  7, N'letan1', '2026-03-06', '2026-03-08', 1, N'WalkIn',  N'CheckedOut', N'Paid',     N'Cash',     NULL),
    ( 9,  8, N'letan3', '2026-03-21', '2026-03-24', 2, N'Website', N'CheckedOut', N'Paid',     N'Transfer', N'Yêu cầu phòng có cửa sổ'),
    -- Thang 4 (le 30/4)
    (10, 19, N'letan2', '2026-04-10', '2026-04-12', 2, N'WalkIn',  N'CheckedOut', N'Paid',     N'Cash',     NULL),
    (11,  9, N'letan4', '2026-04-28', '2026-05-02', 5, N'OTA',     N'CheckedOut', N'Paid',     N'Card',     N'Hai gia đình đi nghỉ lễ'),
    (12, 10, N'admin',  '2026-04-29', '2026-05-03', 3, N'Phone',   N'CheckedOut', N'Paid',     N'Transfer', N'Phòng VIP dịp 30/4'),
    (13,  3, N'letan1', '2026-04-30', '2026-05-03', 6, N'Website', N'CheckedOut', N'Paid',     N'Transfer', N'Khách quen quay lại'),
    -- Thang 5
    (14, 12, N'letan3', '2026-05-15', '2026-05-17', 2, N'OTA',     N'CheckedOut', N'Paid',     N'Card',     NULL),
    (15,  2, N'letan2', '2026-05-22', '2026-05-25', 2, N'Website', N'Cancelled',  N'Unpaid',   NULL,       N'Khách báo hủy trước 3 ngày'),
    -- Thang 6 (cao diem he)
    (16, 13, N'letan1', '2026-06-05', '2026-06-09', 6, N'Phone',   N'CheckedOut', N'Paid',     N'Transfer', N'Đoàn du lịch hè'),
    (17,  4, N'admin',  '2026-06-12', '2026-06-15', 2, N'Website', N'CheckedOut', N'Paid',     N'Card',     N'Khách VIP yêu cầu tầng cao'),
    (18, 14, N'letan4', '2026-06-18', '2026-06-21', 2, N'WalkIn',  N'CheckedOut', N'Paid',     N'Cash',     NULL),
    (19, 15, N'letan3', '2026-06-26', '2026-06-30', 5, N'OTA',     N'CheckedOut', N'Paid',     N'Card',     N'Gia đình có trẻ nhỏ'),
    -- Thang 7
    (20,  5, N'letan2', '2026-07-03', '2026-07-07', 5, N'Website', N'CheckedOut', N'Paid',     N'Transfer', N'Cần thêm giường phụ'),
    (21, 16, N'letan1', '2026-07-10', '2026-07-13', 2, N'WalkIn',  N'CheckedOut', N'Paid',     N'Cash',     NULL),
    (22, 17, N'letan4', '2026-07-17', '2026-07-22', 3, N'OTA',     N'CheckedOut', N'Paid',     N'Card',     N'Lưu trú dài ngày'),
    (23,  1, N'admin',  '2026-07-24', '2026-07-27', 2, N'Phone',   N'CheckedOut', N'Paid',     N'Transfer', N'Kỷ niệm ngày cưới'),
    -- Thang 8
    (24, 18, N'letan3', '2026-08-07', '2026-08-10', 4, N'Website', N'CheckedOut', N'Paid',     N'Transfer', NULL),
    (25,  9, N'letan2', '2026-08-14', '2026-08-17', 5, N'Phone',   N'CheckedOut', N'Paid',     N'Cash',     N'Đặt hai phòng cạnh nhau'),
    (26,  8, N'letan1', '2026-08-21', '2026-08-23', 2, N'Website', N'Cancelled',  N'Unpaid',   NULL,       N'Hủy do bão, sân bay hoãn chuyến'),
    -- Thang 9
    (27, 20, N'letan4', '2026-09-01', '2026-09-04', 4, N'OTA',     N'CheckedOut', N'Paid',     N'Card',     N'Nghỉ lễ Quốc khánh'),
    (28,  6, N'letan3', '2026-09-19', '2026-09-21', 1, N'OTA',     N'CheckedOut', N'Paid',     N'Card',     NULL),
    -- Thang 10 (thu Ha Noi)
    (29, 21, N'admin',  '2026-10-02', '2026-10-06', 6, N'Phone',   N'CheckedOut', N'Paid',     N'Transfer', N'Đoàn chuyên gia dự hội thảo'),
    (30,  3, N'letan1', '2026-10-09', '2026-10-12', 5, N'Website', N'CheckedOut', N'Paid',     N'Transfer', N'Dịp Giải phóng Thủ đô 10/10'),
    (31, 22, N'letan2', '2026-10-16', '2026-10-19', 2, N'OTA',     N'CheckedOut', N'Paid',     N'Card',     NULL),
    (32, 13, N'letan4', '2026-10-24', '2026-10-27', 4, N'WalkIn',  N'CheckedOut', N'Paid',     N'Cash',     NULL),
    -- Thang 11
    (33,  4, N'admin',  '2026-11-06', '2026-11-10', 6, N'Phone',   N'CheckedOut', N'Paid',     N'Transfer', N'Khách VIP, đón tại sân bay'),
    (34,  8, N'letan3', '2026-11-13', '2026-11-15', 3, N'Website', N'CheckedOut', N'Paid',     N'Cash',     NULL),
    (35, 10, N'letan1', '2026-11-26', '2026-11-29', 4, N'WalkIn',  N'CheckedOut', N'Paid',     N'Transfer', N'Trả phòng buổi sáng'),
    (36, 11, N'letan2', '2026-11-27', '2026-12-10', 1, N'Phone',   N'CheckedIn',  N'Unpaid',   NULL,       N'Khách công tác từ TP.HCM'),
    (37,  2, N'letan4', '2026-11-28', '2026-12-11', 5, N'OTA',     N'CheckedIn',  N'Unpaid',   NULL,       N'Khách đoàn du lịch'),
    -- Thang 12 (don dat truoc)
    (38,  7, N'letan1', '2026-12-01', '2026-12-12', 3, N'Website', N'Confirmed',  N'Unpaid',   NULL,       N'Lưu trú dài ngày, đến muộn'),
    (39, 14, N'letan3', '2026-12-09', '2026-12-12', 5, N'Phone',   N'Confirmed',  N'Unpaid',   NULL,       N'Đoàn 5 khách'),
    (40,  1, N'admin',  '2026-12-24', '2026-12-27', 6, N'Website', N'Confirmed',  N'Unpaid',   NULL,       N'Nghỉ lễ Giáng sinh');

INSERT INTO dbo.Bookings (BookingCode, CustomerID, CreatedByUserID, CheckInDate, CheckOutDate, GuestCount, BookingSource, Status, PaymentStatus, PaymentMethod, CheckedInAt, CheckedOutAt, Note)
SELECT
    N'HK2026-' + RIGHT(N'0000' + CAST(b.N AS NVARCHAR(10)), 4),
    c.CustomerID, u.UserID, b.CheckInDate, b.CheckOutDate, b.GuestCount, b.BookingSource,
    b.Status, b.PaymentStatus, b.PaymentMethod,
    CASE WHEN b.Status IN (N'CheckedIn', N'CheckedOut') THEN DATEADD(HOUR, 14, CAST(b.CheckInDate AS DATETIME2)) ELSE NULL END,
    CASE WHEN b.Status = N'CheckedOut' THEN DATEADD(MINUTE, 690, CAST(b.CheckOutDate AS DATETIME2)) ELSE NULL END,
    b.Note
FROM @B AS b
INNER JOIN (
    SELECT CustomerID, ROW_NUMBER() OVER (ORDER BY CustomerID) AS CustNo
    FROM dbo.Customers
) AS c ON c.CustNo = b.CustNo
INNER JOIN dbo.Users AS u ON u.Username = b.Username
ORDER BY b.N;

IF @@ROWCOUNT <> 40
BEGIN
    RAISERROR(N'Khong tao du 40 don (kiem tra tai khoan mau Phan 1 va khach hang Phan 2).', 16, 1);
    ROLLBACK TRANSACTION;
    RETURN;
END

-- Gia phong dong bang theo BasePrice tai thoi diem dat
INSERT INTO dbo.BookingRooms (BookingID, RoomID, PricePerNight)
SELECT b.BookingID, r.RoomID, rt.BasePrice
FROM (VALUES
    ( 1, N'101'), ( 2, N'204'),
    ( 3, N'401'), ( 3, N'402'), ( 4, N'403'), ( 5, N'303'), ( 5, N'304'), ( 6, N'305'), ( 7, N'105'),
    ( 8, N'201'), ( 9, N'104'),
    (10, N'203'), (11, N'301'), (11, N'302'), (12, N'403'), (13, N'401'), (13, N'305'),
    (14, N'205'), (15, N'102'),
    (16, N'402'), (16, N'303'), (17, N'403'), (18, N'202'), (19, N'304'), (19, N'103'),
    (20, N'305'), (20, N'204'), (21, N'302'), (22, N'402'), (23, N'403'),
    (24, N'401'), (24, N'101'), (25, N'303'), (25, N'304'), (26, N'105'),
    (27, N'301'), (27, N'104'), (28, N'105'),
    (29, N'402'), (29, N'403'), (30, N'302'), (30, N'303'), (31, N'205'), (32, N'401'), (32, N'201'),
    (33, N'403'), (33, N'305'), (34, N'203'), (34, N'204'), (35, N'103'), (35, N'304'),
    (36, N'102'), (37, N'202'), (37, N'302'),
    (38, N'305'), (39, N'303'), (39, N'401'), (40, N'403'), (40, N'402')
) AS v(N, RoomNumber)
INNER JOIN dbo.Bookings AS b
    ON b.BookingCode = N'HK2026-' + RIGHT(N'0000' + CAST(v.N AS NVARCHAR(10)), 4)
INNER JOIN dbo.Rooms AS r
    ON r.RoomNumber = v.RoomNumber
INNER JOIN dbo.RoomTypes AS rt
    ON rt.RoomTypeID = r.RoomTypeID;

-- Dich vu: (so don, SvcNo, so luong, ngay su dung tinh tu ngay nhan phong, gio su dung)
INSERT INTO dbo.BookingServices (BookingID, ServiceID, Quantity, UnitPrice, UsedAt)
SELECT
    b.BookingID, s.ServiceID, v.Quantity, s.UnitPrice,
    DATEADD(HOUR, v.UsedHour, CAST(DATEADD(DAY, v.DayOffset, b.CheckInDate) AS DATETIME))
FROM (VALUES
    ( 1,  1, 3, 1,  7), ( 1,  2, 1, 0, 14),
    ( 2,  3, 2, 0, 18),
    ( 3,  1, 8, 1,  7), ( 3,  4, 4, 2,  9), ( 3,  5, 2, 3, 19),
    ( 4,  2, 2, 0, 13), ( 4,  6, 2, 1, 16), ( 4,  7, 4, 2, 19),
    ( 5,  1, 6, 1,  7), ( 5,  8, 5, 2, 10),
    ( 6,  9, 3, 1, 11), ( 6,  1, 4, 1,  7),
    ( 8, 10, 2, 0, 20),
    ( 9, 11, 1, 1,  9), ( 9,  3, 2, 2, 18),
    (10,  1, 2, 1,  7),
    (11,  4, 6, 1,  9), (11,  1, 8, 1,  7),
    (12,  6, 4, 1, 16), (12,  2, 1, 0, 13), (12,  7, 4, 2, 19),
    (13, 12, 3, 1, 10), (13,  5, 2, 2, 19),
    (14, 13, 2, 0, 21),
    (16,  1, 12, 1, 7), (16,  8, 6, 2, 10),
    (17,  6, 2, 1, 16), (17, 14, 1, 2, 15),
    (18,  3, 3, 0, 18),
    (19,  4, 4, 1,  9), (19, 15, 2, 2, 14),
    (20,  1, 10, 1, 7), (20,  9, 4, 2, 11),
    (21, 10, 3, 0, 20), (21, 11, 1, 1,  9),
    (22, 12, 5, 1, 10), (22, 16, 2, 3, 17),
    (23,  7, 2, 0, 19), (23,  6, 2, 1, 16),
    (24,  5, 3, 1, 19),
    (25,  8, 4, 1, 10), (25,  1, 6, 1,  7),
    (27, 13, 4, 1, 21), (27,  4, 3, 1,  9),
    (28,  2, 1, 0, 14),
    (29,  1, 16, 1, 7), (29, 14, 2, 1, 15), (29,  2, 2, 0, 13),
    (30, 15, 3, 1, 14), (30,  7, 4, 1, 19),
    (31,  3, 2, 1, 18),
    (32, 16, 2, 0, 17), (32, 10, 2, 1, 20),
    (33,  2, 2, 0, 13), (33,  6, 4, 2, 16),
    (34,  9, 2, 0, 11),
    (35,  1, 9, 1,  7), (35, 11, 2, 1,  9),
    (36,  1, 2, 1,  7), (36, 13, 3, 1, 21),
    (37,  1, 5, 1,  7), (37,  4, 5, 0, 20),
    (38,  2, 1, 0, 22),
    (39,  2, 2, 0, 13),
    (40,  5, 4, 0, 19)
) AS v(N, SvcNo, Quantity, DayOffset, UsedHour)
INNER JOIN dbo.Bookings AS b
    ON b.BookingCode = N'HK2026-' + RIGHT(N'0000' + CAST(v.N AS NVARCHAR(10)), 4)
INNER JOIN (
    SELECT ServiceID, UnitPrice, ROW_NUMBER() OVER (ORDER BY ServiceID) AS SvcNo
    FROM dbo.Services
) AS s ON s.SvcNo = v.SvcNo;

-- Don Cancelled khong co dich vu; trigger da tu tinh TotalAmount cho tung don.
COMMIT TRANSACTION;
GO

-- 9. Kiem tra nhanh sau khi chay
SELECT N'Bookings' AS TableName, COUNT(*) AS TotalRows FROM dbo.Bookings
UNION ALL
SELECT N'BookingRooms', COUNT(*) FROM dbo.BookingRooms
UNION ALL
SELECT N'BookingServices', COUNT(*) FROM dbo.BookingServices;
GO

SET NOEXEC OFF;
GO