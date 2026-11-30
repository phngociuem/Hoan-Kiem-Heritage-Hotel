const fs = require('fs');
const path = require('path');
const express = require('express');
const { sql, getPool, resetPool } = require('../config/db');
const { requireLogin, requireAdmin } = require('../middleware/auth');

const router = express.Router();

const LOCAL_BACKUP_DIR = path.join(process.cwd(), 'backup');
const SAFE_BACKUP_NAME_RE = /^[a-zA-Z0-9_-]+\.bak$/;

function getDatabaseName() {
  const raw = (process.env.DB_DATABASE || 'HoanKiemHeritageHotel').trim();
  if (!/^[a-zA-Z0-9_]+$/.test(raw)) {
    throw new Error('Tên database cấu hình không hợp lệ.');
  }
  return raw;
}

function ensureLocalBackupDir() {
  if (!fs.existsSync(LOCAL_BACKUP_DIR)) {
    fs.mkdirSync(LOCAL_BACKUP_DIR, { recursive: true });
  }
  return LOCAL_BACKUP_DIR;
}

// Kiem tra ten file hop le va chan tuyet doi Path Traversal (../, \, ky tu la)
function isSafeBackupFileName(fileName) {
  if (typeof fileName !== 'string') return false;
  const trimmed = fileName.trim();
  if (!trimmed || trimmed !== fileName) return false;
  if (trimmed.includes('..') || trimmed.includes('/') || trimmed.includes('\\')) return false;
  if (path.basename(trimmed) !== trimmed) return false;
  return SAFE_BACKUP_NAME_RE.test(trimmed);
}

function formatBackupTimestamp(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return (
    date.getFullYear() +
    pad(date.getMonth() + 1) +
    pad(date.getDate()) +
    '_' +
    pad(date.getHours()) +
    pad(date.getMinutes()) +
    pad(date.getSeconds())
  );
}

// Tao ket noi rieng toi database master (dung cho RESTORE de tranh ngat ket noi dang dung)
function buildMasterDbConfig() {
  const server = (process.env.DB_SERVER || 'localhost').trim();
  const user = (process.env.DB_USER || 'sa').trim();
  const password = process.env.DB_PASSWORD || '';
  const portRaw = (process.env.DB_PORT || '').trim();
  const instance = (process.env.DB_INSTANCE || '').trim();

  const config = {
    user,
    password,
    server,
    database: 'master',
    options: {
      encrypt: false,
      trustServerCertificate: true,
    },
    requestTimeout: 120000,
  };

  if (portRaw) {
    config.port = Number(portRaw);
  } else if (instance) {
    config.options.instanceName = instance;
  }

  return config;
}

async function getSqlEnvironment(pool) {
  const result = await pool.request().query(`
    SELECT
      CAST(SERVERPROPERTY('InstanceDefaultBackupPath') AS NVARCHAR(4000)) AS DefaultBackupPath,
      @@VERSION AS ServerVersion
  `);
  const row = result.recordset[0] || {};
  const defaultBackupPath = row.DefaultBackupPath ? String(row.DefaultBackupPath).trim() : null;
  const serverVersion = String(row.ServerVersion || '');
  const isSqlInContainerOrRemote =
    process.platform === 'darwin' && serverVersion.toLowerCase().includes('linux');

  return { defaultBackupPath, isSqlInContainerOrRemote };
}

function joinSqlDir(dir, fileName) {
  const sep = dir.includes('\\') ? '\\' : '/';
  const cleanDir = dir.endsWith(sep) ? dir.slice(0, -1) : dir;
  return `${cleanDir}${sep}${fileName}`;
}

async function listSqlDirBakFiles(pool, sqlDir) {
  if (!sqlDir) return [];
  const treeResult = await pool
    .request()
    .input('DirPath', sql.NVarChar(4000), sqlDir)
    .query('EXEC master.dbo.xp_dirtree @DirPath, 1, 1;');

  const bakNames = (treeResult.recordset || [])
    .filter((row) => row.file === 1 && isSafeBackupFileName(row.subdirectory))
    .map((row) => row.subdirectory);

  if (bakNames.length === 0) return [];

  const dbName = getDatabaseName();
  const metaResult = await pool
    .request()
    .input('DbName', sql.NVarChar(128), dbName)
    .query(`
      SELECT
        bmf.physical_device_name AS PhysicalPath,
        bs.backup_size AS BackupSize,
        bs.backup_finish_date AS BackupFinishDate
      FROM msdb.dbo.backupset AS bs
      INNER JOIN msdb.dbo.backupmediafamily AS bmf
        ON bs.media_set_id = bmf.media_set_id
      WHERE bs.database_name = @DbName
      ORDER BY bs.backup_finish_date DESC
    `);

  const metaByFileName = new Map();
  for (const row of metaResult.recordset || []) {
    const baseName = path.posix.basename(String(row.PhysicalPath || '').replace(/\\/g, '/'));
    if (!metaByFileName.has(baseName)) {
      metaByFileName.set(baseName, {
        sizeBytes: Number(row.BackupSize) || 0,
        createdAt: row.BackupFinishDate ? new Date(row.BackupFinishDate).toISOString() : null,
      });
    }
  }

  return bakNames
    .filter((fileName) => metaByFileName.has(fileName) || /^hotel_\d{8}_\d{6}\.bak$/i.test(fileName))
    .map((fileName) => {
      const meta = metaByFileName.get(fileName) || {};
      return {
        fileName,
        sizeBytes: meta.sizeBytes || 0,
        createdAt: meta.createdAt || new Date().toISOString(),
        location: 'sql-server',
      };
    });
}

// POST /api/backup/create - Tao ban sao luu .bak (chi Admin)
router.post('/backup/create', requireLogin, requireAdmin, async (req, res) => {
  try {
    ensureLocalBackupDir();
    const dbName = getDatabaseName();
    const fileName = `hotel_${formatBackupTimestamp(new Date())}.bak`;
    const localFilePath = path.resolve(LOCAL_BACKUP_DIR, fileName);

    const pool = await getPool();
    const { defaultBackupPath, isSqlInContainerOrRemote } = await getSqlEnvironment(pool);

    let usedPath = localFilePath;
    let location = 'local';

    if (isSqlInContainerOrRemote && defaultBackupPath) {
      usedPath = joinSqlDir(defaultBackupPath, fileName);
      location = 'sql-server';
      await pool
        .request()
        .input('FilePath', sql.NVarChar(4000), usedPath)
        .query(`BACKUP DATABASE [${dbName}] TO DISK = @FilePath WITH INIT;`);
    } else {
      try {
        await pool
          .request()
          .input('FilePath', sql.NVarChar(4000), localFilePath)
          .query(`BACKUP DATABASE [${dbName}] TO DISK = @FilePath WITH INIT;`);
      } catch (primaryErr) {
        if (!defaultBackupPath) throw primaryErr;
        usedPath = joinSqlDir(defaultBackupPath, fileName);
        location = 'sql-server';
        await pool
          .request()
          .input('FilePath', sql.NVarChar(4000), usedPath)
          .query(`BACKUP DATABASE [${dbName}] TO DISK = @FilePath WITH INIT;`);
      }

      // Neu chay qua Docker/may khac khien file khong xuat hien trong thu muc backup/ tren may Node,
      // ghi them vao DefaultBackupPath de GET /list va POST /restore doc duoc dong bo (tranh ghi trung neu da fallback)
      if (location === 'local' && !fs.existsSync(localFilePath) && defaultBackupPath) {
        usedPath = joinSqlDir(defaultBackupPath, fileName);
        location = 'sql-server';
        await pool
          .request()
          .input('FilePath', sql.NVarChar(4000), usedPath)
          .query(`BACKUP DATABASE [${dbName}] TO DISK = @FilePath WITH INIT;`);
      }
    }

    let sizeBytes = 0;
    let createdAt = new Date().toISOString();

    if (fs.existsSync(localFilePath)) {
      const stat = fs.statSync(localFilePath);
      sizeBytes = stat.size;
      createdAt = stat.birthtime ? stat.birthtime.toISOString() : stat.mtime.toISOString();
    } else {
      const metaRes = await pool
        .request()
        .input('PhysicalPath', sql.NVarChar(4000), usedPath)
        .query(`
          SELECT TOP (1)
            bs.backup_size AS BackupSize,
            bs.backup_finish_date AS BackupFinishDate
          FROM msdb.dbo.backupset AS bs
          INNER JOIN msdb.dbo.backupmediafamily AS bmf
            ON bs.media_set_id = bmf.media_set_id
          WHERE bmf.physical_device_name = @PhysicalPath
          ORDER BY bs.backup_finish_date DESC
        `);
      if (metaRes.recordset[0]) {
        sizeBytes = Number(metaRes.recordset[0].BackupSize) || 0;
        if (metaRes.recordset[0].BackupFinishDate) {
          createdAt = new Date(metaRes.recordset[0].BackupFinishDate).toISOString();
        }
      }
    }

    return res.status(201).json({
      message: 'Đã tạo bản sao lưu cơ sở dữ liệu thành công.',
      backup: {
        fileName,
        sizeBytes,
        createdAt,
        location,
      },
    });
  } catch (err) {
    console.error('Create backup error:', err);
    return res.status(500).json({ error: 'Không thể tạo bản sao lưu cơ sở dữ liệu.' });
  }
});

// GET /api/backup/list - Liet ke cac file .bak trong thu muc backup/ (chi Admin)
router.get('/backup/list', requireLogin, requireAdmin, async (req, res) => {
  try {
    ensureLocalBackupDir();

    const localFiles = fs
      .readdirSync(LOCAL_BACKUP_DIR, { withFileTypes: true })
      .filter((entry) => entry.isFile() && isSafeBackupFileName(entry.name))
      .map((entry) => {
        const fullPath = path.resolve(LOCAL_BACKUP_DIR, entry.name);
        const stat = fs.statSync(fullPath);
        return {
          fileName: entry.name,
          sizeBytes: stat.size,
          createdAt: stat.mtime.toISOString(),
          location: 'local',
        };
      });

    const pool = await getPool();
    const { defaultBackupPath } = await getSqlEnvironment(pool);
    const sqlFiles = await listSqlDirBakFiles(pool, defaultBackupPath);

    const byName = new Map();
    for (const item of sqlFiles) {
      byName.set(item.fileName, item);
    }
    for (const item of localFiles) {
      byName.set(item.fileName, item);
    }

    const items = Array.from(byName.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() || b.fileName.localeCompare(a.fileName)
    );

    return res.json({ items });
  } catch (err) {
    console.error('List backups error:', err);
    return res.status(500).json({ error: 'Không thể tải danh sách file sao lưu.' });
  }
});

// POST /api/backup/restore - Khoi phuc CSDL tu file .bak (chi Admin, chan Path Traversal)
router.post('/backup/restore', requireLogin, requireAdmin, async (req, res) => {
  let masterPool = null;
  let enteredSingleUser = false;
  try {
    const fileName = typeof req.body.fileName === 'string' ? req.body.fileName : '';
    if (!isSafeBackupFileName(fileName)) {
      return res.status(400).json({ error: 'Tên file sao lưu không hợp lệ hoặc chứa ký tự không được phép.' });
    }

    ensureLocalBackupDir();
    const resolvedLocal = path.resolve(LOCAL_BACKUP_DIR, fileName);
    const resolvedDir = path.resolve(LOCAL_BACKUP_DIR);

    // Kiem tra lai duong dan phai nam gon trong thu muc backup/
    if (!resolvedLocal.startsWith(resolvedDir + path.sep)) {
      return res.status(400).json({ error: 'Đường dẫn file sao lưu không hợp lệ.' });
    }

    let restoreFilePath = null;
    if (fs.existsSync(resolvedLocal) && fs.statSync(resolvedLocal).isFile()) {
      restoreFilePath = resolvedLocal;
    } else {
      const appPool = await getPool();
      const { defaultBackupPath } = await getSqlEnvironment(appPool);
      const sqlFiles = await listSqlDirBakFiles(appPool, defaultBackupPath);
      const matched = sqlFiles.find((f) => f.fileName === fileName);
      if (matched && defaultBackupPath) {
        restoreFilePath = joinSqlDir(defaultBackupPath, fileName);
      }
    }

    if (!restoreFilePath) {
      return res.status(404).json({ error: 'Không tìm thấy file sao lưu được chọn.' });
    }

    const dbName = getDatabaseName();
    masterPool = await new sql.ConnectionPool(buildMasterDbConfig()).connect();

    // Ngat ket noi mo toi DB dich, RESTORE WITH REPLACE va mo lai MULTI_USER an toan
    enteredSingleUser = true;
    await masterPool
      .request()
      .input('DbName', sql.NVarChar(128), dbName)
      .input('FilePath', sql.NVarChar(4000), restoreFilePath)
      .query(`
        BEGIN TRY
            IF DB_ID(@DbName) IS NOT NULL
                ALTER DATABASE [${dbName}] SET SINGLE_USER WITH ROLLBACK IMMEDIATE;

            RESTORE DATABASE [${dbName}]
            FROM DISK = @FilePath
            WITH REPLACE;

            ALTER DATABASE [${dbName}] SET MULTI_USER;
        END TRY
        BEGIN CATCH
            IF DB_ID(@DbName) IS NOT NULL
            BEGIN
                BEGIN TRY
                    ALTER DATABASE [${dbName}] SET MULTI_USER;
                END TRY
                BEGIN CATCH
                END CATCH
            END;
            THROW;
        END CATCH;
      `);

    return res.json({
      message: `Đã khôi phục cơ sở dữ liệu thành công từ bản sao lưu "${fileName}".`,
      restoredFile: fileName,
    });
  } catch (err) {
    console.error('Restore backup error:', err);
    return res.status(500).json({ error: 'Khôi phục cơ sở dữ liệu thất bại.' });
  } finally {
    if (enteredSingleUser) {
      await resetPool();
    }
    if (masterPool) {
      try {
        await masterPool.close();
      } catch {
        // Bo qua loi dong ket noi tam
      }
    }
  }
});

module.exports = router;
