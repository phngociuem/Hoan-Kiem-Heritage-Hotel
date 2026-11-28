-- ============================================================================
-- Phan 1 - Nguyen Ngoc Minh (24080439)
-- He thong Quan ly Quay Le tan - Khach san Hoan Kiem Heritage (Ha Noi)
-- Muc dich: Khoi tao Database, 3 bang nen tang (Users, RoomTypes, Rooms),
--           du lieu mau Ha Noi, Function fn_CalculateNights va View vw_RoomOverview.
-- Huong dan: Mo trong SSMS 19 va bam Execute (F5).
-- ============================================================================

SET NOCOUNT ON;
GO

IF DB_ID(N'HoanKiemHeritageHotel') IS NULL
BEGIN
    CREATE DATABASE HoanKiemHeritageHotel;
END
GO

USE HoanKiemHeritageHotel;
GO

-- Xoa View va Function cu de tao lai sach se
IF OBJECT_ID(N'dbo.vw_RoomOverview', N'V') IS NOT NULL
    DROP VIEW dbo.vw_RoomOverview;
GO

IF OBJECT_ID(N'dbo.fn_CalculateNights', N'FN') IS NOT NULL
    DROP FUNCTION dbo.fn_CalculateNights;
GO

-- Chi drop lai 3 bang goc neu chua co cac bang giao dich cua Phan 2, 3, 4 tham chieu toi
IF OBJECT_ID(N'dbo.BookingRooms', N'U') IS NOT NULL
   OR OBJECT_ID(N'dbo.Bookings', N'U') IS NOT NULL
   OR OBJECT_ID(N'dbo.BookingServices', N'U') IS NOT NULL
BEGIN
    RAISERROR(N'Da ton tai bang BookingRooms/Bookings/BookingServices. Hay chay script xoa theo thu tu nguoc truoc khi reset Phan 1.', 16, 1);
    RETURN;
END
GO

IF OBJECT_ID(N'dbo.Rooms', N'U') IS NOT NULL
    DROP TABLE dbo.Rooms;
IF OBJECT_ID(N'dbo.RoomTypes', N'U') IS NOT NULL
    DROP TABLE dbo.RoomTypes;
IF OBJECT_ID(N'dbo.Users', N'U') IS NOT NULL
    DROP TABLE dbo.Users;
GO

-- ============================================================================
-- 1. Bang Users (Tai khoan Admin & Nhan vien Le tan)
-- ============================================================================
CREATE TABLE dbo.Users (
    UserID       INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Users PRIMARY KEY,
    Username     NVARCHAR(50)      NOT NULL CONSTRAINT UQ_Users_Username UNIQUE,
    PasswordHash NVARCHAR(255)     NOT NULL,
    FullName     NVARCHAR(100)     NOT NULL,
    Role         NVARCHAR(20)      NOT NULL CONSTRAINT CK_Users_Role CHECK (Role IN (N'Admin', N'Staff')),
    IsActive     BIT               NOT NULL CONSTRAINT DF_Users_IsActive DEFAULT (1),
    CreatedAt    DATETIME2         NOT NULL CONSTRAINT DF_Users_CreatedAt DEFAULT (SYSDATETIME())
);
GO

-- ============================================================================
-- 2. Bang RoomTypes (Danh muc Hang phong va gia niem yet theo dem)
-- ============================================================================
CREATE TABLE dbo.RoomTypes (
    RoomTypeID  INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_RoomTypes PRIMARY KEY,
    TypeName    NVARCHAR(60)      NOT NULL CONSTRAINT UQ_RoomTypes_TypeName UNIQUE,
    BasePrice   DECIMAL(12,2)     NOT NULL CONSTRAINT CK_RoomTypes_BasePrice CHECK (BasePrice > 0),
    MaxGuests   INT               NOT NULL CONSTRAINT CK_RoomTypes_MaxGuests CHECK (MaxGuests BETWEEN 1 AND 20),
    Description NVARCHAR(255)     NULL
);
GO

-- ============================================================================
-- 3. Bang Rooms (Danh sach 20 phong cua Khach san Hoan Kiem Heritage)
-- ============================================================================
CREATE TABLE dbo.Rooms (
    RoomID     INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Rooms PRIMARY KEY,
    RoomNumber NVARCHAR(10)      NOT NULL CONSTRAINT UQ_Rooms_RoomNumber UNIQUE,
    Floor      INT               NOT NULL CONSTRAINT CK_Rooms_Floor CHECK (Floor BETWEEN 1 AND 50),
    RoomTypeID INT               NOT NULL CONSTRAINT FK_Rooms_RoomTypes FOREIGN KEY REFERENCES dbo.RoomTypes(RoomTypeID),
    Status     NVARCHAR(20)      NOT NULL CONSTRAINT DF_Rooms_Status DEFAULT (N'Available')
                                          CONSTRAINT CK_Rooms_Status CHECK (Status IN (N'Available', N'Occupied', N'Cleaning', N'Maintenance')),
    Note       NVARCHAR(255)     NULL
);
GO

-- ============================================================================
-- 4. Du lieu mau Ha Noi (bcrypt hash that cho Admin@123 va Staff@123)
-- ============================================================================
INSERT INTO dbo.Users (Username, PasswordHash, FullName, Role, IsActive)
VALUES
    (N'admin',  N'$2a$10$TtexC.gMfNSeMHPh9eJz5OtEiAT4Sy5fO.aQv/Th3DWJzRE8et6NS', N'Nguyễn Ngọc Minh (Quản lý)', N'Admin', 1),
    (N'letan1', N'$2a$10$cZTOYsqgJDU/ba6oy.FMfuNsQhRdCuYt5e6M1ilgztDV3VizYKsCe', N'Ngô Hải Đăng',                N'Staff', 1),
    (N'letan2', N'$2a$10$cZTOYsqgJDU/ba6oy.FMfuNsQhRdCuYt5e6M1ilgztDV3VizYKsCe', N'Nguyễn Tiến Anh',             N'Staff', 1),
    (N'letan3', N'$2a$10$cZTOYsqgJDU/ba6oy.FMfuNsQhRdCuYt5e6M1ilgztDV3VizYKsCe', N'Quách Lê Việt Bách',          N'Staff', 1),
    (N'letan4', N'$2a$10$cZTOYsqgJDU/ba6oy.FMfuNsQhRdCuYt5e6M1ilgztDV3VizYKsCe', N'Trần Thu Hà',                 N'Staff', 1);
GO

INSERT INTO dbo.RoomTypes (TypeName, BasePrice, MaxGuests, Description)
VALUES
    (N'Standard Phố Cổ',    850000.00,  2, N'Phòng tiêu chuẩn ấm cúng, phù hợp khách công tác và cặp đôi'),
    (N'Superior Cửa Sổ',    1150000.00, 2, N'Phòng có cửa sổ thoáng nhìn ra phố Hàng Trống'),
    (N'Deluxe View Hồ',     1650000.00, 3, N'Phòng rộng có ban công hướng Hồ Hoàn Kiếm'),
    (N'Family Suite',       2400000.00, 4, N'Phòng gia đình 2 giường lớn, khu vực tiếp khách riêng'),
    (N'Heritage Executive', 3600000.00, 4, N'Hạng phòng cao cấp tầng 4 kèm phòng khách và bồn tắm đá');
GO

-- 20 phong trai deu 4 tang (101-405); phong 404 va 405 giu trong de kiem thu Q11 sau nay
INSERT INTO dbo.Rooms (RoomNumber, Floor, RoomTypeID, Status, Note)
SELECT v.RoomNumber, v.Floor, rt.RoomTypeID, v.Status, v.Note
FROM (VALUES
    (N'101', 1, N'Standard Phố Cổ',    N'Available',   N'Gần thang máy, yên tĩnh'),
    (N'102', 1, N'Standard Phố Cổ',    N'Occupied',    N'Khách công tác từ TP.HCM'),
    (N'103', 1, N'Standard Phố Cổ',    N'Cleaning',    N'Vừa trả phòng buổi sáng'),
    (N'104', 1, N'Superior Cửa Sổ',    N'Available',   N'Cửa sổ hướng phố Hàng Trống'),
    (N'105', 1, N'Superior Cửa Sổ',    N'Available',   N'Cạnh giếng trời thoáng'),
    (N'201', 2, N'Standard Phố Cổ',    N'Available',   N'Nội thất gỗ lim truyền thống'),
    (N'202', 2, N'Superior Cửa Sổ',    N'Occupied',    N'Khách đoàn du lịch'),
    (N'203', 2, N'Superior Cửa Sổ',    N'Available',   N'Gần khu vực sảnh tầng 2'),
    (N'204', 2, N'Deluxe View Hồ',     N'Available',   N'Ban công nhỏ nhìn ra mặt phố'),
    (N'205', 2, N'Deluxe View Hồ',     N'Maintenance', N'Đang bảo trì điều hòa định kỳ'),
    (N'301', 3, N'Superior Cửa Sổ',    N'Available',   N'Yên tĩnh, phù hợp lưu trú dài ngày'),
    (N'302', 3, N'Deluxe View Hồ',     N'Occupied',    N'View trực diện Tháp Rùa'),
    (N'303', 3, N'Deluxe View Hồ',     N'Available',   N'Trang bị bàn làm việc rộng'),
    (N'304', 3, N'Family Suite',       N'Cleaning',    N'Đang thay ga giường bổ sung'),
    (N'305', 3, N'Family Suite',       N'Available',   N'Phù hợp gia đình có trẻ nhỏ'),
    (N'401', 4, N'Deluxe View Hồ',     N'Available',   N'Tầng cao, ban công thoáng'),
    (N'402', 4, N'Family Suite',       N'Available',   N'Góc hai mặt thoáng'),
    (N'403', 4, N'Heritage Executive', N'Available',   N'Phòng VIP hướng toàn cảnh Hồ Gươm'),
    (N'404', 4, N'Heritage Executive', N'Available',   N'Phòng hạng sang mới hoàn thiện (dành kiểm thử Q11)'),
    (N'405', 4, N'Family Suite',       N'Available',   N'Phòng dự phòng sự kiện (dành kiểm thử Q11)')
) AS v(RoomNumber, Floor, TypeName, Status, Note)
INNER JOIN dbo.RoomTypes AS rt
    ON rt.TypeName = v.TypeName;
GO

-- ============================================================================
-- 5. Scalar Function tinh so dem luu tru (toi thieu 1 dem)
-- ============================================================================
CREATE FUNCTION dbo.fn_CalculateNights
(
    @CheckInDate  DATE,
    @CheckOutDate DATE
)
RETURNS INT
AS
BEGIN
    DECLARE @Nights INT;
    SET @Nights = DATEDIFF(DAY, @CheckInDate, @CheckOutDate);
    IF @Nights IS NULL OR @Nights < 1
        SET @Nights = 1;
    RETURN @Nights;
END;
GO

-- ============================================================================
-- 6. View tong hop thong tin Phong va Hang phong (chi dinh ro cot, khong SELECT *)
-- ============================================================================
CREATE VIEW dbo.vw_RoomOverview
AS
SELECT
    r.RoomID,
    r.RoomNumber,
    r.Floor,
    r.RoomTypeID,
    rt.TypeName,
    rt.BasePrice,
    rt.MaxGuests,
    r.Status,
    r.Note
FROM dbo.Rooms AS r
INNER JOIN dbo.RoomTypes AS rt
    ON r.RoomTypeID = rt.RoomTypeID;
GO
