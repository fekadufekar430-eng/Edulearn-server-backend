
const rateLimit = require('express-rate-limit');

// Limits authentication requests to prevent repeated login attempts.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15-minute time window.
  limit: 10, // Allow a maximum of 10 requests per IP address.
  standardHeaders: 'draft-8', // Include modern rate-limit headers in responses.
  legacyHeaders: false, // Disable older rate-limit headers.
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again later.'
  }
});

// Limits general API requests to reduce excessive traffic.
const apiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1-minute time window.
  limit: 180, // Allow a maximum of 180 requests per IP address.
  standardHeaders: 'draft-8', // Include modern rate-limit headers in responses.
  legacyHeaders: false, // Disable older rate-limit headers.
  message: {
    success: false,
    message: 'Too many requests. Please slow down.'
  }
});

// Export both limiters so they can be used in route configuration.
module.exports = {
  authLimiter,
  apiLimiter
};
