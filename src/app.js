
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const env = require('./config/environment');
const { pingDatabase } = require('./config/database');
const { apiLimiter } = require('./middleware/rate-limiters');
const routes = require('./routes');
const notFound = require('./middleware/not-found');
const errorHandler = require('./middleware/error-handler');

// Create the main Express application.
const app = express();

// Hide the Express technology information from HTTP responses.
app.disable('x-powered-by');

// Configure trusted proxy settings based on the application environment.
app.set('trust proxy', env.isProduction ? 1 : false);

// Apply security-related HTTP headers.
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'same-site' }
}));

// Configure Cross-Origin Resource Sharing (CORS).
app.use(cors({
  origin(origin, callback) {
    // Allow requests without an Origin header and approved frontend origins.
    if (!origin || env.frontendOrigins.includes(origin)) {
      return callback(null, true);
    }

    // Reject requests from origins that are not configured.
    return callback(new Error('Origin is not allowed by CORS.'));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Evaluator-Secret'],
  maxAge: 600
}));

// Parse incoming JSON request bodies with a 1 MB size limit.
app.use(express.json({
  limit: '1mb',
  strict: true
}));

// Parse URL-encoded request bodies without allowing nested objects.
app.use(express.urlencoded({
  extended: false,
  limit: '1mb'
}));

// Provide basic information about the API at the root endpoint.
app.get('/', (req, res) => res.json({
  success: true,
  message: 'Interactive E-Learning Platform API',
  api: env.apiPrefix,
  health: `${env.apiPrefix}/health`
}));

// Check whether the Express API process is running.
app.get(`${env.apiPrefix}/health`, (req, res) => res.json({
  success: true,
  message: 'API process is healthy.'
}));

// Check whether the application can successfully communicate with the database.
app.get(`${env.apiPrefix}/health/database`, async (req, res, next) => {
  try {
    const database = await pingDatabase();

    res.json({
      success: true,
      message: 'Database connection successful.',
      data: database
    });
  } catch (error) {
    // Forward database errors to the centralized error handler.
    next(error);
  }
});

// Apply API rate limiting and mount all application routes.
app.use(env.apiPrefix, apiLimiter, routes);

// Handle requests that do not match any registered route.
app.use(notFound);

// Handle application errors in one centralized middleware.
app.use(errorHandler);

// Export the configured Express application.
module.exports = app;
