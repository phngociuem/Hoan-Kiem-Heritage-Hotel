-- Phan 2 - Ngo Hai Dang (24080381)
-- Tao 2 bang Customers va Services kem du lieu mau Ha Noi.
-- Chay sau khi da chay database/01_part1_master_rooms.sql.
-- Tren SSMS 19 (Windows) hoac VS Code MSSQL (macOS): mo file va bam Execute (F5 / Cmd+Shift+E).

SET NOCOUNT ON;
GO

USE HoanKiemHeritageHotel;
GO

-- Chi xoa va tao lai bang Phan 2 khi chua co bang giao dich cua Phan 3 tham chieu toi
IF OBJECT_ID(N'dbo.BookingServices', N'U') IS NOT NULL
   OR OBJECT_ID(N'dbo.Bookings', N'U') IS NOT NULL
BEGIN
    RAISERROR(N'Da ton tai bang Bookings/BookingServices cua Phan 3. Hay xoa bang Phan 3 truoc khi reset Phan 2.', 16, 1);
    RETURN;
END

IF OBJECT_ID(N'dbo.Services', N'U') IS NOT NULL
    DROP TABLE dbo.Services;
IF OBJECT_ID(N'dbo.Customers', N'U') IS NOT NULL
    DROP TABLE dbo.Customers;
GO

-- ============================================================
-- 1. Bang Customers (Quan ly thong tin khach hang luu tru)
-- ============================================================
CREATE TABLE dbo.Customers (
    CustomerID     INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Customers PRIMARY KEY,
    FullName       NVARCHAR(100)     NOT NULL,
    Phone          NVARCHAR(20)      NOT NULL CONSTRAINT UQ_Customers_Phone UNIQUE,
    Email          NVARCHAR(120)     NULL,
    IdType         NVARCHAR(20)      NOT NULL CONSTRAINT DF_Customers_IdType DEFAULT (N'CCCD')
                                              CONSTRAINT CK_Customers_IdType CHECK (IdType IN (N'CCCD', N'CMND', N'Passport')),
    IdentityNumber NVARCHAR(20)      NOT NULL CONSTRAINT UQ_Customers_IdentityNumber UNIQUE,
    Nationality    NVARCHAR(60)      NOT NULL CONSTRAINT DF_Customers_Nationality DEFAULT (N'Việt Nam'),
    Address        NVARCHAR(255)     NULL,
    CreatedAt      DATETIME2         NOT NULL CONSTRAINT DF_Customers_CreatedAt DEFAULT (SYSDATETIME()),
    CONSTRAINT CK_Customers_IdentityFormat CHECK (
        (IdType = N'CCCD' AND LEN(IdentityNumber) = 12 AND IdentityNumber NOT LIKE N'%[^0-9]%' COLLATE Latin1_General_BIN2)
        OR (IdType = N'CMND' AND LEN(IdentityNumber) = 9 AND IdentityNumber NOT LIKE N'%[^0-9]%' COLLATE Latin1_General_BIN2)
        OR (IdType = N'Passport' AND LEN(IdentityNumber) BETWEEN 6 AND 15 AND IdentityNumber NOT LIKE N'%[^0-9A-Za-z]%' COLLATE Latin1_General_BIN2)
    )
);
GO

-- Filtered Unique Index cho Email: dam bao Email khong trung nhau nhung van cho phep nhieu gia tri NULL
CREATE UNIQUE NONCLUSTERED INDEX UQ_Customers_Email
ON dbo.Customers (Email)
WHERE Email IS NOT NULL;
GO

-- ============================================================
-- 2. Bang Services (Quan ly danh muc dich vu khach san)
-- ============================================================
CREATE TABLE dbo.Services (
    ServiceID   INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Services PRIMARY KEY,
    ServiceName NVARCHAR(100)     NOT NULL CONSTRAINT UQ_Services_ServiceName UNIQUE,
    Category    NVARCHAR(50)      NOT NULL,
    UnitPrice   DECIMAL(12,2)     NOT NULL CONSTRAINT CK_Services_UnitPrice CHECK (UnitPrice >= 0),
    Unit        NVARCHAR(30)      NOT NULL,
    IsActive    BIT               NOT NULL CONSTRAINT DF_Services_IsActive DEFAULT (1)
);
GO

-- ============================================================
-- 3. Du lieu mau: 25 khach hang (21 Viet Nam va 4 quoc te, ID 1..25)
-- Luu y cho Phan 3 & Q10: 3 khach hang cuoi (ID 23, 24, 25)
-- KHONG duoc gan don dat phong nao de phuc vu cau truy van Q10.
-- ============================================================
INSERT INTO dbo.Customers (FullName, Phone, Email, IdType, IdentityNumber, Nationality, Address)
VALUES
    (N'Nguyễn Văn Hùng',       N'0912345601', N'hung.nguyen@gmail.com',     N'CCCD',     N'001088001234', N'Việt Nam', N'Số 24 Hàng Bông, Hoàn Kiếm, Hà Nội'),
    (N'Trần Thị Mai Anh',      N'0983456702', N'maianh.tran@gmail.com',     N'CCCD',     N'001192004567', N'Việt Nam', N'Số 15 Phố Huế, Hai Bà Trưng, Hà Nội'),
    (N'Lê Quang Minh',         N'0904567803', N'quangminh.le@outlook.com',  N'CCCD',     N'079085012345', N'Việt Nam', N'118 Nguyễn Huệ, Quận 1, TP. Hồ Chí Minh'),
    (N'Phạm Thị Hương Giang',  N'0915678904', N'huonggiang.pham@gmail.com', N'CCCD',     N'031195007891', N'Việt Nam', N'42 Lạch Tray, Ngô Quyền, Hải Phòng'),
    (N'Hoàng Đức Thắng',       N'0976789005', N'thang.hoang@yahoo.com',     N'CCCD',     N'001090015678', N'Việt Nam', N'88 Xuân Thủy, Cầu Giấy, Hà Nội'),
    (N'Claire Moreau',         N'0937890106', N'claire.moreau@orange.fr',   N'Passport', N'FR8924103',    N'Pháp',     N'Paris, Pháp (Lưu trú du lịch Phố Cổ)'),
    (N'Đặng Quốc Bảo',         N'0948901207', N'quocbao.dang@gmail.com',    N'CCCD',     N'079091023456', N'Việt Nam', N'205 Điện Biên Phủ, Bình Thạnh, TP. Hồ Chí Minh'),
    (N'Bùi Thị Ngọc Lan',      N'0969012308', N'ngoclan.bui@gmail.com',     N'CCCD',     N'022189009876', N'Việt Nam', N'12 Lê Thánh Tông, Hạ Long, Quảng Ninh'),
    (N'Đỗ Mạnh Cường',         N'0912112209', N'manhcuong.do@gmail.com',    N'CCCD',     N'001083006543', N'Việt Nam', N'Số 7 Đào Tấn, Ba Đình, Hà Nội'),
    (N'Ngô Thị Thanh Tâm',     N'0983223310', N'thanhtam.ngo@gmail.com',    N'CCCD',     N'027194008765', N'Việt Nam', N'90 Nguyễn Văn Cừ, TP. Bắc Ninh, Bắc Ninh'),
    (N'Dương Văn Khoa',        N'0904334411', N'khoa.duong@company.vn',     N'CCCD',     N'040087011223', N'Việt Nam', N'35 Quang Trung, TP. Vinh, Nghệ An'),
    (N'Kenji Takahashi',       N'0915445512', N'kenji.t@jp-travel.jp',      N'Passport', N'JP7451829',    N'Nhật Bản', N'Tokyo, Nhật Bản (Công tác tại Hà Nội)'),
    (N'Nguyễn Thị Kim Dung',   N'0976556613', N'kimdung.nguyen@gmail.com',  N'CCCD',     N'001186007788', N'Việt Nam', N'62 Nguyễn Chí Thanh, Đống Đa, Hà Nội'),
    (N'Trịnh Văn Hải',         N'0937667714', N'hai.trinh@gmail.com',       N'CCCD',     N'036091009900', N'Việt Nam', N'19 Trần Hưng Đạo, TP. Nam Định, Nam Định'),
    (N'Phan Thị Hồng Nhung',   N'0948778815', N'hongnhung.phan@gmail.com',  N'CCCD',     N'046197002211', N'Việt Nam', N'28 Lê Lợi, TP. Huế, Thừa Thiên Huế'),
    (N'Tạ Hoàng Long',         N'0969889916', N'hoanglong.ta@gmail.com',    N'CCCD',     N'001094013344', N'Việt Nam', N'105 Láng Hạ, Đống Đa, Hà Nội'),
    (N'Park Ji-hoon',          N'0912990017', N'jihoon.park@naver.com',     N'Passport', N'KR5192046',    N'Hàn Quốc', N'Seoul, Hàn Quốc (Du lịch Hà Nội)'),
    (N'Phan Văn Trọng',        N'0983101118', N'trong.phan@gmail.com',      N'CCCD',     N'038084005566', N'Việt Nam', N'45 Đại lộ Lê Lợi, TP. Thanh Hóa, Thanh Hóa'),
    (N'Chu Thị Thu Thảo',      N'0904212219', NULL,                         N'CCCD',     N'001175006677', N'Việt Nam', N'Số 9 Hàng Đào, Hoàn Kiếm, Hà Nội'),
    (N'Trương Anh Đức',        N'0915323320', N'anhduc.truong@gmail.com',   N'CCCD',     N'030095007799', N'Việt Nam', N'110 Trần Phú, TP. Hải Dương, Hải Dương'),
    (N'Lương Thị Mỹ Linh',     N'0976434421', NULL,                         N'CCCD',     N'024193008811', N'Việt Nam', N'33 Xương Giang, TP. Bắc Giang, Bắc Giang'),
    (N'Oliver Bennett',        N'0937545522', N'o.bennett@ukmail.co.uk',    N'Passport', N'GB6309481',    N'Anh',      N'London, Anh (Nghỉ dưỡng Phố Cổ)'),
    -- 3 khach hang cuoi (ID 23, 24, 25) chua tung dat phong (phuc vu cau Q10)
    (N'Võ Thành Đạt',          N'0948656623', N'thanhdat.vo@gmail.com',     N'CCCD',     N'077096003322', N'Việt Nam', N'64 Thùy Vân, TP. Vũng Tàu, Bà Rịa - Vũng Tàu'),
    (N'Đinh Thị Quỳnh Trang',  N'0969767724', N'quynhtrang.dinh@gmail.com', N'CCCD',     N'037199004433', N'Việt Nam', N'20 Tràng An, TP. Ninh Bình, Ninh Bình'),
    (N'Hồ Gia Huy',            N'0913878825', N'giahuy.ho@gmail.com',       N'CCCD',     N'079097015544', N'Việt Nam', N'89 Phan Xích Long, Phú Nhuận, TP. Hồ Chí Minh');
GO

-- ============================================================
-- 4. Du lieu mau: 18 dich vu khach san tai Ha Noi (ID 1 -> 18)
-- Luu y cho Phan 3 & Q12: 2 dich vu cuoi (ID 17, 18)
-- KHONG duoc su dung trong BookingServices de phuc vu cau Q12.
-- ============================================================
INSERT INTO dbo.Services (ServiceName, Category, UnitPrice, Unit, IsActive)
VALUES
    (N'Buffet sáng Phố Cổ',                     N'Ăn uống',         250000.00,  N'Suất',   1),
    (N'Phở bò & Cà phê trứng tại phòng',        N'Ăn uống',         160000.00,  N'Phần',   1),
    (N'Bữa tối Set Menu Hà Nội',                N'Ăn uống',         480000.00,  N'Suất',   1),
    (N'Minibar phòng (Nước suối, trà, snack)',  N'Ăn uống',         120000.00,  N'Gói',    1),
    (N'Đưa đón sân bay Nội Bài (Xe 4 chỗ)',     N'Vận chuyển',      450000.00,  N'Chuyến', 1),
    (N'Đưa đón sân bay Nội Bài (Xe 7 chỗ)',     N'Vận chuyển',      580000.00,  N'Chuyến', 1),
    (N'Thuê xe riêng đi Tràng An - Bái Đính',   N'Vận chuyển',     1650000.00,  N'Ngày',   1),
    (N'Thuê xe đạp dạo Hồ Hoàn Kiếm',           N'Vận chuyển',      100000.00,  N'Ngày',   1),
    (N'Giặt ủi thường theo cân',                N'Giặt là',          65000.00,  N'Kg',     1),
    (N'Giặt hấp vest / áo dài cao cấp',         N'Giặt là',         180000.00,  N'Bộ',     1),
    (N'Giặt ủi lấy nhanh trong 3 giờ',          N'Giặt là',         120000.00,  N'Kg',     1),
    (N'Massage đá nóng thư giãn (60 phút)',     N'Spa & Thư giãn',  550000.00,  N'Lượt',   1),
    (N'Xông hơi thảo dược Phố Cổ',              N'Spa & Thư giãn',  280000.00,  N'Lượt',   1),
    (N'Gội đầu dưỡng sinh thảo mộc',            N'Spa & Thư giãn',  320000.00,  N'Lượt',   1),
    (N'Tour xích lô dạo 36 phố phường',         N'Tour & Tiện ích', 350000.00,  N'Chuyến', 1),
    (N'Nhận phòng sớm / Trả phòng muộn',        N'Tour & Tiện ích', 400000.00,  N'Lần',    1),
    -- 2 dich vu cuoi (ID 17, 18) chua duoc su dung trong don nao (phuc vu cau Q12)
    (N'Trang trí phòng kỷ niệm & hoa tươi',     N'Tour & Tiện ích', 650000.00,  N'Gói',    1),
    (N'Hướng dẫn viên ẩm thực Phố Cổ (3 giờ)',  N'Tour & Tiện ích', 750000.00,  N'Chuyến', 1);
GO
