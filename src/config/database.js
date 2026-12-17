// Import the MySQL library with Promise support.
const mysql = require('mysql2/promise');

// Load database connection settings from the environment configuration.
const env = require('./environment');

// Create a reusable MySQL connection pool.
const pool = mysql.createPool({
  ...env.db,
  ssl: { rejectUnauthorized: true },
  waitForConnections: true,
  connectionLimit: env.db.connectionLimit,
  queueLimit: env.db.queueLimit,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
  charset: 'utf8mb4',
  timezone: 'Z',
  decimalNumbers: true
});

// Check TiDB connection status in the terminal on startup.
pool.getConnection()
  .then((connection) => {
    console.log('✅ Connected to TiDB Cloud MySQL successfully!');
    connection.release();
  })
  .catch((error) => {
    console.error('❌ Failed to connect to TiDB Cloud MySQL:', error.message);
  });

/**
 * Executes a parameterized SQL query using the connection pool.
 *
 * @param {string} sql - SQL statement to execute.
 * @param {Array} params - Values used in the SQL statement.
 * @returns {Promise<Array>} Query results.
 */
async function query(sql, params = []) {
  const [rows] = await pool.execute(sql, params);
  return rows;
}

/**
 * Executes multiple database operations inside a transaction.
 *
 * @param {Function} work - Function containing database operations.
 * @returns {Promise<*>} Result returned by the transaction function.
 */
async function withTransaction(work) {
  // Get a dedicated database connection for this transaction.
  const connection = await pool.getConnection();

  try {
    // Start the transaction before executing database operations.
    await connection.beginTransaction();

    // Execute the supplied operations using the transaction connection.
    const result = await work(connection);

    // Commit all changes if every operation succeeds.
    await connection.commit();

    return result;
  } catch (error) {
    // Roll back database changes if any operation fails.
    try {
      await connection.rollback();
    } catch (_) {
      // Preserve the original error if rollback also fails.
    }

    throw error;
  } finally {
    // Always release the connection back to the pool.
    connection.release();
  }
}

/**
 * Checks whether the application can communicate with MySQL.
 *
 * @returns {Promise<Object>} Database name and connection status.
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
