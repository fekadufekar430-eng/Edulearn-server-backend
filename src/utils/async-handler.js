
/**
 * Wraps an asynchronous route handler and forwards
 * any rejected Promise to Express error-handling middleware.
 */
module.exports = function asyncHandler(handler) {
  return function wrapped(req, res, next) {
    // Execute the handler and catch any asynchronous errors.
    Promise.resolve(handler(req, res, next)).catch(next);
  };
};
