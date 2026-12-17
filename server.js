const path = require('path');

// Always load Server/.env explicitly regardless of where node/nodemon is started from.
require('dotenv').config({ path: path.resolve(__dirname, '.env') });

// Optional fallback to project root .env if AI_API_KEY was placed there instead.
if (!process.env.AI_API_KEY) {
  require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });
}

// Import the configured Express application and environment settings.
const app = require('./src/app');
const env = require('./src/config/environment');

// Import the MySQL connection pool for proper shutdown handling.
const { pool } = require('./src/config/database');

// Start the HTTP server using the configured application port.
const server = app.listen(env.port, () => {
  console.log(`E-Learning API listening on http://localhost:${env.port}`);
  console.log(`Health endpoint: http://localhost:${env.port}${env.apiPrefix}/health`);
  console.log(
    env.ai.apiKey
      ? `AI Tutor: Ready (model: ${env.ai.model})`
      : 'AI Tutor: Not configured (add AI_API_KEY to Server/.env and restart)'
  );
});

/**
 * Gracefully shuts down the HTTP server and database connections.
 *
 * @param {string} signal - The operating system signal received.
 */
async function shutdown(signal) {
  console.log(`${signal} received. Closing HTTP and database connections...`);

  // Stop accepting new HTTP connections and wait for active requests to finish.
  server.close(async (error) => {
    if (error) {
      console.error('HTTP server close error:', error.message);
    }

    try {
      // Close all database pool connections.
      await pool.end();
    } catch (dbError) {
      console.error('DB pool close error:', dbError.message);
    }

    // Exit with an appropriate status code.
    process.exit(error ? 1 : 0);
  });

  // Force process termination if graceful shutdown takes longer than 10 seconds.
  setTimeout(() => process.exit(1), 10000).unref();
}

// Handle Ctrl+C and other interrupt signals.
process.on('SIGINT', () => shutdown('SIGINT'));

// Handle termination signals sent by the operating system or hosting platform.
process.on('SIGTERM', () => shutdown('SIGTERM'));