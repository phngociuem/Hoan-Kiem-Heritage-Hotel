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
    connectionTimeout: 15000,
    requestTimeout: 30000,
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
  if (poolPromise) {
    try {
      const existingPool = await poolPromise;
      if (existingPool && existingPool.connected) {
        return existingPool;
      }
    } catch {
      // Se tao lai pool moi ben duoi
    }
    poolPromise = null;
  }

  const config = buildDbConfig();
  const currentPromise = new sql.ConnectionPool(config)
    .connect()
    .then((pool) => {
      pool.on('error', () => {
        if (poolPromise === currentPromise) {
          poolPromise = null;
        }
      });
      return pool;
    })
    .catch((err) => {
      if (poolPromise === currentPromise) {
        poolPromise = null;
      }
      throw err;
    });

  poolPromise = currentPromise;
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
