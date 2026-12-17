
const HttpError = require('../utils/http-error');
const env = require('../config/environment');

module.exports = function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  let status = error instanceof HttpError ? error.statusCode : 500;
  let message = error instanceof HttpError
    ? error.message
    : 'Internal server error.';
  let errors = error instanceof HttpError ? error.details : [];

  // Handle common request and CORS errors.
  if (error.message === 'Origin is not allowed by CORS.') {
    status = 403;
    message = 'This frontend origin is not allowed by the API CORS policy.';
  } else if (error.type === 'entity.parse.failed') {
    status = 400;
    message = 'Request body contains invalid JSON.';
  } else if (error.type === 'entity.too.large') {
    status = 413;
    message = 'Request body is too large.';
  }

  // Convert common MySQL errors into appropriate HTTP responses.
  if (error.code === 'ER_DUP_ENTRY') {
    status = 409;
    message = 'A record with the same unique value already exists.';
  } else if (
    error.code === 'ER_NO_REFERENCED_ROW_2' ||
    error.code === 'ER_ROW_IS_REFERENCED_2'
  ) {
    status = 409;
    message = 'The operation conflicts with related records.';
  } else if (
    error.code === 'ER_BAD_NULL_ERROR' ||
    error.code === 'ER_TRUNCATED_WRONG_VALUE'
  ) {
    status = 422;
    message = 'One or more submitted values are invalid.';
  }

  // Log server errors without exposing internal details to clients.
  if (status >= 500) {
    console.error(
      `[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`,
      error
    );
  }

  const body = {
    success: false,
    message
  };

  if (errors?.length) {
    body.errors = errors;
  }

  if (!env.isProduction && status >= 500) {
    body.debug = {
      code: error.code || 'INTERNAL_ERROR'
    };
  }

  return res.status(status).json(body);
};
