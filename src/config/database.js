// Import the MySQL library with Promise support.
const mysql = require('mysql2/promise');

// Load database connection settings from the environment configuration.
const env = require('./environment');

// Use SSL only for cloud databases (like TiDB Cloud), not localhost/XAMPP.
const isLocalDb =
  env.db.host === '127.0.0.1' ||
  env.db.host === 'localhost';

// Create a reusable MySQL connection pool.
const pool = mysql.createPool({
  ...env.db,
  ...(isLocalDb ? {} : { ssl: { rejectUnauthorized: true } }),
  waitForConnections: true,
  connectionLimit: env.db.connectionLimit,
  queueLimit: env.db.queueLimit,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
  // Match the collation used by the tables.
  charset: 'utf8mb4_unicode_ci',
  timezone: 'Z',
  decimalNumbers: true,
  stringifyObjects: true
});

// Set the same collation on every new connection.
pool.on('connection', (connection) => {
  connection.query('SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci', (error) => {
    if (error) console.error('❌ Failed to set collation:', error.message);
  });
});

// Convert objects and arrays to JSON, the same way execute() does.
function toJsonParams(params = []) {
  return params.map((value) =>
    value !== null &&
    typeof value === 'object' &&
    !(value instanceof Date) &&
    !Buffer.isBuffer(value)
      ? JSON.stringify(value)
      : value
  );
}

// TiDB rejects some prepared statement arguments (such as LIMIT ?),
// so every execute() call is sent through query() instead.
function useQueryForExecute(target) {
  target.execute = (sql, params) => target.query(sql, toJsonParams(params));
  return target;
}

useQueryForExecute(pool);

// Check database connection status in the terminal on startup.
pool.getConnection()
  .then((connection) => {
    console.log(
      isLocalDb
        ? '✅ Connected to Local MySQL successfully!'
        : '✅ Connected to TiDB Cloud MySQL successfully!'
    );
    connection.release();
  })
  .catch((error) => {
    console.error('❌ Failed to connect to MySQL:', error.code, error.message);
  });

/**
 * Executes a parameterized SQL query using the connection pool.
 */
async function query(sql, params = []) {
  const [rows] = await pool.execute(sql, params);
  return rows;
}

/**
 * Executes multiple database operations inside a transaction.
 */
async function withTransaction(work) {
  const connection = useQueryForExecute(await pool.getConnection());

  try {
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (error) {
    try {
      await connection.rollback();
    } catch (_) {
      // Preserve the original error if rollback also fails.
    }
    throw error;
  } finally {
    connection.release();
  }
}

/**
 * Checks whether the application can communicate with MySQL.
 */
async function pingDatabase() {
  const [rows] = await pool.execute(
    'SELECT DATABASE() AS database_name, 1 AS ok'
  );

  return rows[0];
}

// Export database utilities for use throughout the application.
module.exports = {
  pool,
  query,
  withTransaction,
  pingDatabase
};