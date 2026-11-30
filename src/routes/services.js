const express = require('express');
const { sql, getPool } = require('../config/db');
const { requireLogin, requireAdmin } = require('../middleware/auth');

const router = express.Router();

const MAX_SQL_INT = 2147483647;
const MAX_UNIT_PRICE = 9999999999.99; // Gioi han toi da cua kieu DECIMAL(12,2) trong SQL Server

// Bang anh xa cot sap xep an toan (Allowlist) de chong SQL Injection qua ORDER BY
const ALLOWED_SERVICE_SORTS = {
  serviceId_asc: 's.ServiceID ASC',
  serviceId_desc: 's.ServiceID DESC',
  name_asc: 's.ServiceName ASC, s.ServiceID ASC',
  name_desc: 's.ServiceName DESC, s.ServiceID DESC',
  price_asc: 's.UnitPrice ASC, s.ServiceName ASC, s.ServiceID ASC',
  price_desc: 's.UnitPrice DESC, s.ServiceName ASC, s.ServiceID ASC',
  category_asc: 's.Category ASC, s.ServiceName ASC, s.ServiceID ASC',
};

function parsePositiveInt(value) {
  const num = Number(value);
  return Number.isInteger(num) && num > 0 && num <= MAX_SQL_INT ? num : null;
}

// Thoat cac ky tu dac biet cua LIKE trong SQL Server (%, _, [, \)
function escapeLikePattern(value) {
  return value.replace(/[\\%_\[]/g, '\\$&');
}

function parseActiveBit(value, defaultValue = true) {
  if (value === undefined || value === null || value === '') return defaultValue;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'false' || normalized === '0' || normalized === 'no') return false;
    if (normalized === 'true' || normalized === '1' || normalized === 'yes') return true;
  }
  return Boolean(value);
}

// Kiem tra du lieu dau vao cho ca POST (them) va PUT (sua) dich vu
function validateServicePayload(body) {
  const serviceName = typeof body.serviceName === 'string' ? body.serviceName.trim() : '';
  const category = typeof body.category === 'string' ? body.category.trim() : '';
  const unit = typeof body.unit === 'string' ? body.unit.trim() : '';
  const unitPriceRaw = body.unitPrice;
  const unitPrice = Number(unitPriceRaw);
  const roundedPrice = Math.round(unitPrice * 100) / 100;
  const isActive = parseActiveBit(body.isActive, true);

  if (!serviceName || serviceName.length > 100) {
    return { field: 'serviceName', error: 'Tên dịch vụ không được để trống và tối đa 100 ký tự.' };
  }
  if (!category || category.length > 50) {
    return { field: 'category', error: 'Nhóm dịch vụ không được để trống và tối đa 50 ký tự.' };
  }
  if (
    unitPriceRaw === '' ||
    unitPriceRaw === null ||
    unitPriceRaw === undefined ||
    !Number.isFinite(unitPrice) ||
    roundedPrice < 0 ||
    roundedPrice > MAX_UNIT_PRICE
  ) {
    return {
      field: 'unitPrice',
      error: 'Đơn giá dịch vụ phải từ 0 đến 9.999.999.999,99 VNĐ.',
    };
  }
  if (!unit || unit.length > 30) {
    return { field: 'unit', error: 'Đơn vị tính không được để trống và tối đa 30 ký tự.' };
  }

  return {
    data: {
      serviceName,
      category,
      unitPrice: roundedPrice,
      unit,
      isActive,
    },
  };
}

// Bat loi trung lap (2627/2601) va loi khoa ngoai (547) tu SQL Server
function handleServiceSqlError(res, err) {
  if (err && (err.number === 2627 || err.number === 2601)) {
    return res.status(409).json({
      field: 'serviceName',
      error: 'Tên dịch vụ này đã tồn tại trong danh mục.',
    });
  }
  if (err && err.number === 547) {
    return res.status(409).json({
      error: 'Dịch vụ đã được sử dụng trong đơn đặt phòng hoặc hóa đơn, không thể xóa.',
    });
  }
  console.error('Service SQL error:', err);
  return res.status(500).json({ error: 'Lỗi xử lý cơ sở dữ liệu.' });
}

// GET /api/services - Danh sach dich vu + thong ke that (Admin va Staff deu xem duoc)
router.get('/services', requireLogin, async (req, res) => {
  try {
    const keyword = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const isActiveParam = typeof req.query.isActive === 'string' ? req.query.isActive.trim() : '';
    const sortKey = typeof req.query.sort === 'string' ? req.query.sort.trim() : 'serviceId_asc';
    const orderBySql = Object.prototype.hasOwnProperty.call(ALLOWED_SERVICE_SORTS, sortKey)
      ? ALLOWED_SERVICE_SORTS[sortKey]
      : ALLOWED_SERVICE_SORTS.serviceId_asc;

    const page = parsePositiveInt(req.query.page) || 1;
    const rawPageSize = parsePositiveInt(req.query.pageSize) || 10;
    const pageSize = Math.min(rawPageSize, 50);

    const pool = await getPool();
    const countReq = pool.request();
    const listReq = pool.request();

    const conditions = ['1 = 1'];

    if (keyword) {
      const escapedKeyword = escapeLikePattern(keyword.slice(0, 100));
      const likeValue = `%${escapedKeyword}%`;
      conditions.push("s.ServiceName LIKE @Keyword ESCAPE '\\'");
      countReq.input('Keyword', sql.NVarChar(255), likeValue);
      listReq.input('Keyword', sql.NVarChar(255), likeValue);
    }

    if (category) {
      conditions.push('s.Category = @Category');
      countReq.input('Category', sql.NVarChar(50), category);
      listReq.input('Category', sql.NVarChar(50), category);
    }

    if (isActiveParam === '1' || isActiveParam === '0') {
      const activeBit = isActiveParam === '1';
      conditions.push('s.IsActive = @IsActive');
      countReq.input('IsActive', sql.Bit, activeBit);
      listReq.input('IsActive', sql.Bit, activeBit);
    }

    const whereClause = conditions.join(' AND ');

    const countResult = await countReq.query(`
      SELECT COUNT(*) AS Total
      FROM dbo.Services AS s
      WHERE ${whereClause}
    `);

    const total = countResult.recordset[0] ? countResult.recordset[0].Total : 0;
    const totalPages = total === 0 ? 1 : Math.ceil(total / pageSize);
    const safePage = Math.min(page, totalPages);
    const offset = (safePage - 1) * pageSize;

    listReq.input('Offset', sql.Int, offset);
    listReq.input('PageSize', sql.Int, pageSize);

    const listResult = await listReq.query(`
      SELECT
        s.ServiceID,
        s.ServiceName,
        s.Category,
        s.UnitPrice,
        s.Unit,
        s.IsActive
      FROM dbo.Services AS s
      WHERE ${whereClause}
      ORDER BY ${orderBySql}
      OFFSET @Offset ROWS
      FETCH NEXT @PageSize ROWS ONLY
    `);

    const categoriesResult = await pool.request().query(`
      SELECT DISTINCT Category
      FROM dbo.Services
      ORDER BY Category ASC
    `);

    const statsResult = await pool.request().query(`
      SELECT
        COUNT(*) AS TotalServices,
        SUM(CASE WHEN IsActive = 1 THEN 1 ELSE 0 END) AS ActiveCount,
        SUM(CASE WHEN IsActive = 0 THEN 1 ELSE 0 END) AS InactiveCount,
        COUNT(DISTINCT Category) AS CategoryCount
      FROM dbo.Services
    `);

    const stats = statsResult.recordset[0] || {
      TotalServices: 0,
      ActiveCount: 0,
      InactiveCount: 0,
      CategoryCount: 0,
    };

    return res.json({
      items: listResult.recordset,
      total,
      page: safePage,
      pageSize,
      totalPages,
      categories: categoriesResult.recordset.map((row) => row.Category),
      summary: {
        totalServices: stats.TotalServices || 0,
        activeCount: stats.ActiveCount || 0,
        inactiveCount: stats.InactiveCount || 0,
        categoryCount: stats.CategoryCount || 0,
      },
    });
  } catch (err) {
    console.error('List services error:', err);
    return res.status(500).json({ error: 'Không thể tải danh sách dịch vụ.' });
  }
});

// POST /api/services - Them dich vu moi (chi Admin)
router.post('/services', requireLogin, requireAdmin, async (req, res) => {
  try {
    const validation = validateServicePayload(req.body || {});
    if (validation.error) {
      return res.status(400).json({ field: validation.field, error: validation.error });
    }

    const { serviceName, category, unitPrice, unit, isActive } = validation.data;
    const pool = await getPool();
    const result = await pool
      .request()
      .input('ServiceName', sql.NVarChar(100), serviceName)
      .input('Category', sql.NVarChar(50), category)
      .input('UnitPrice', sql.Decimal(12, 2), unitPrice)
      .input('Unit', sql.NVarChar(30), unit)
      .input('IsActive', sql.Bit, isActive)
      .query(`
        INSERT INTO dbo.Services (ServiceName, Category, UnitPrice, Unit, IsActive)
        OUTPUT
          INSERTED.ServiceID,
          INSERTED.ServiceName,
          INSERTED.Category,
          INSERTED.UnitPrice,
          INSERTED.Unit,
          INSERTED.IsActive
        VALUES (@ServiceName, @Category, @UnitPrice, @Unit, @IsActive)
      `);

    return res.status(201).json({ item: result.recordset[0] });
  } catch (err) {
    return handleServiceSqlError(res, err);
  }
});

// PUT /api/services/:id - Cap nhat dich vu (chi Admin)
router.put('/services/:id', requireLogin, requireAdmin, async (req, res) => {
  try {
    const serviceId = parsePositiveInt(req.params.id);
    if (!serviceId) {
      return res.status(400).json({ error: 'Mã dịch vụ không hợp lệ.' });
    }

    const validation = validateServicePayload(req.body || {});
    if (validation.error) {
      return res.status(400).json({ field: validation.field, error: validation.error });
    }

    const { serviceName, category, unitPrice, unit, isActive } = validation.data;
    const pool = await getPool();
    const result = await pool
      .request()
      .input('ServiceID', sql.Int, serviceId)
      .input('ServiceName', sql.NVarChar(100), serviceName)
      .input('Category', sql.NVarChar(50), category)
      .input('UnitPrice', sql.Decimal(12, 2), unitPrice)
      .input('Unit', sql.NVarChar(30), unit)
      .input('IsActive', sql.Bit, isActive)
      .query(`
        UPDATE dbo.Services
        SET ServiceName = @ServiceName,
            Category = @Category,
            UnitPrice = @UnitPrice,
            Unit = @Unit,
            IsActive = @IsActive
        OUTPUT
          INSERTED.ServiceID,
          INSERTED.ServiceName,
          INSERTED.Category,
          INSERTED.UnitPrice,
          INSERTED.Unit,
          INSERTED.IsActive
        WHERE ServiceID = @ServiceID
      `);

    if (!result.recordset[0]) {
      return res.status(404).json({ error: 'Không tìm thấy dịch vụ cần cập nhật.' });
    }

    return res.json({ item: result.recordset[0] });
  } catch (err) {
    return handleServiceSqlError(res, err);
  }
});

// DELETE /api/services/:id - Xoa dich vu (chi Admin, bat loi 547 neu dich vu da dung trong hoa don)
router.delete('/services/:id', requireLogin, requireAdmin, async (req, res) => {
  try {
    const serviceId = parsePositiveInt(req.params.id);
    if (!serviceId) {
      return res.status(400).json({ error: 'Mã dịch vụ không hợp lệ.' });
    }

    const pool = await getPool();
    const result = await pool
      .request()
      .input('ServiceID', sql.Int, serviceId)
      .query('DELETE FROM dbo.Services WHERE ServiceID = @ServiceID');

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ error: 'Không tìm thấy dịch vụ cần xóa.' });
    }

    return res.json({ message: 'Đã xóa dịch vụ thành công.' });
  } catch (err) {
    return handleServiceSqlError(res, err);
  }
});

module.exports = router;
