const sql = require('mssql');

// Cau hinh ket noi SQL Server 2019 (khong dung ORM)
function buildDbConfig() {
  const server = (process.env.DB_SERVER || 'localhost').trim();
  const database = (process.env.DB_DATABASE || 'HoanKiemHeritageHotel').trim();
  const user = (process.env.DB_USER || 'sa').trim();
  const password = process.env.DB_PASSWORD || '';
  const portRaw = (process.env.DB_PORT || '').trim();
  const instance = (process.env.DB_INSTANCE || '').trim();

  const config = {
    user,
    password,
    server,
    database,
    options: {
      encrypt: false,
      trustServerCertificate: true,
    },
    pool: {
      max: 10,
      min: 0,
      idleTimeoutMillis: 30000,
    },
  };

  if (portRaw) {
    config.port = Number(portRaw);
  } else if (instance) {
    config.options.instanceName = instance;
  }

  return config;
}

let poolPromise = null;

async function getPool() {
  if (!poolPromise) {
    const config = buildDbConfig();
    poolPromise = new sql.ConnectionPool(config)
      .connect()
      .catch((err) => {
        poolPromise = null;
        throw err;
      });
  }
  return poolPromise;
}

async function resetPool() {
  const current = poolPromise;
  poolPromise = null;
  if (!current) return;
  try {
    const pool = await current;
    await pool.close();
  } catch {
    // Bo qua loi dong pool cu sau khi RESTORE DATABASE
  }
}

module.exports = {
  sql,
  getPool,
  resetPool,
};
