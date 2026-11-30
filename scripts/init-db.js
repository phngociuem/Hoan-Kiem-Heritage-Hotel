/*
 * Khoi tao / lam moi toan bo CSDL SQL Server bang 1 lenh (npm run db:init)
 * Chay tuan tu 4 file SQL: 01_part1 -> 01_part2 -> 01_part3 -> 02_views_reports
 */
const fs = require('node:fs');
const path = require('node:path');
const sql = require('mssql');

const ROOT_DIR = path.resolve(__dirname, '..');
require('dotenv').config({ path: path.join(ROOT_DIR, '.env') });

const INIT_SQL_FILES = [
  'database/01_part1_master_rooms.sql',
  'database/01_part2_customers_services.sql',
  'database/01_part3_bookings.sql',
  'database/02_views_reports.sql',
];

function buildSqlConfig(databaseOverride) {
  const server = (process.env.DB_SERVER || 'localhost').trim();
  const database = (databaseOverride || process.env.DB_DATABASE || 'HoanKiemHeritageHotel').trim();
  const user = (process.env.DB_USER || 'sa').trim();
  const password = process.env.DB_PASSWORD || '';
  const portRaw = (process.env.DB_PORT || '').trim();
  const instance = (process.env.DB_INSTANCE || '').trim();

  const config = {
    user,
    password,
    server,
    database,
    requestTimeout: 60000,
    options: {
      encrypt: false,
      trustServerCertificate: true,
    },
    pool: {
      max: 1,
      min: 0,
      idleTimeoutMillis: 15000,
    },
  };

  if (portRaw) {
    config.port = Number(portRaw);
  } else if (instance) {
    config.options.instanceName = instance;
  }

  return config;
}

function hasExecutableSql(chunk) {
  const withoutBlockComments = chunk.replace(/\/\*[\s\S]*?\*\//g, '');
  const withoutLineComments = withoutBlockComments.replace(/--.*$/gm, '');
  return withoutLineComments.trim().length > 0;
}

function splitSqlBatches(sqlText) {
  const cleaned = String(sqlText || '').replace(/^\uFEFF/, '');
  return cleaned
    .split(/^\s*GO\s*(?:--.*)?$/gim)
    .map((part) => part.trim())
    .filter((part) => part.length > 0 && hasExecutableSql(part));
}

async function initDatabase({ onlyIfMissing = false, silent = false } = {}) {
  const startedAt = Date.now();
  const dbName = (process.env.DB_DATABASE || 'HoanKiemHeritageHotel').trim();
  if (!/^[A-Za-z0-9_]+$/.test(dbName)) {
    throw new Error(`Ten CSDL khong hop le: "${dbName}". Chi cho phep chu cai, so va dau gach duoi.`);
  }

  const log = (msg) => {
    if (!silent) console.log(msg);
  };

  let masterPool = null;
  let targetPool = null;

  try {
    masterPool = await new sql.ConnectionPool(buildSqlConfig('master')).connect();
    const dbCheck = await masterPool
      .request()
      .input('DbName', sql.NVarChar(128), dbName)
      .query('SELECT DB_ID(@DbName) AS DbId');
    const dbExists = dbCheck.recordset[0] && dbCheck.recordset[0].DbId !== null;

    if (onlyIfMissing && dbExists) {
      let schemaReady = false;
      try {
        targetPool = await new sql.ConnectionPool(buildSqlConfig(dbName)).connect();
        const objRes = await targetPool.request().query(`
          SELECT
            OBJECT_ID(N'dbo.Users', N'U') AS UsersObj,
            OBJECT_ID(N'dbo.vw_RevenueSummary', N'V') AS ViewObj
        `);
        const row = objRes.recordset[0];
        schemaReady = Boolean(row && row.UsersObj !== null && row.ViewObj !== null);
      } catch {
        schemaReady = false;
      } finally {
        if (targetPool) {
          await targetPool.close().catch(() => {});
          targetPool = null;
        }
      }

      if (schemaReady) {
        return { initialized: false, reason: 'already-exists', database: dbName };
      }
    }

    log(`Dang khoi tao lai CSDL [${dbName}]...`);
    if (dbExists) {
      await masterPool.request().batch(`
        ALTER DATABASE [${dbName}] SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
        DROP DATABASE [${dbName}];
      `);
    }
    await masterPool.request().batch(`CREATE DATABASE [${dbName}];`);
    await masterPool.close();
    masterPool = null;

    targetPool = await new sql.ConnectionPool(buildSqlConfig(dbName)).connect();

    for (const relPath of INIT_SQL_FILES) {
      const fullPath = path.join(ROOT_DIR, relPath);
      const rawSql = fs.readFileSync(fullPath, 'utf8');
      const batches = splitSqlBatches(rawSql);
      for (let i = 0; i < batches.length; i += 1) {
        try {
          await targetPool.request().batch(batches[i]);
        } catch (err) {
          throw new Error(`Loi khi chay ${relPath} (batch ${i + 1}/${batches.length}): ${err.message}`);
        }
      }
      log(`  [OK] ${relPath} (${batches.length} batches)`);
    }

    const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(2);
    log(`Hoan tat khoi tao CSDL [${dbName}] trong ${elapsedSec}s.`);
    return { initialized: true, database: dbName, elapsedSec: Number(elapsedSec) };
  } finally {
    if (targetPool) {
      await targetPool.close().catch(() => {});
    }
    if (masterPool) {
      await masterPool.close().catch(() => {});
    }
  }
}

if (require.main === module) {
  initDatabase({ onlyIfMissing: false, silent: false })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[DB INIT ERROR]:', err && err.message ? err.message : err);
      process.exit(1);
    });
}

module.exports = {
  initDatabase,
  splitSqlBatches,
};
