
/**
 * Custom error class for handling HTTP errors in the application.
 * Extends the built-in JavaScript Error class.
 */
class HttpError extends Error {
  constructor(statusCode, message, details = []) {
    // Initialize the parent Error class with the error message.
    super(message);

    // Set the custom error name and HTTP response information.
    this.name = 'HttpError';
    this.statusCode = statusCode;
    this.details = details;
  }
}

// Export the custom HTTP error class for use throughout the application.
module.exports = HttpError;
