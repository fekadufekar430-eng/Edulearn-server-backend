
/**
 * Extracts and validates pagination parameters from request query values.
 *
 * @param {Object} query - Request query parameters.
 * @returns {{ limit: number, offset: number }} Pagination settings.
 */
function pagination(query = {}) {
  // Set the page size between 1 and 100, using 20 as the default.
  const limit = Math.min(
    100,
    Math.max(1, Number.parseInt(query.limit, 10) || 20)
  );

  // Ensure the offset is not negative, using 0 as the default.
  const offset = Math.max(
    0,
    Number.parseInt(query.offset, 10) || 0
  );

  // Return the validated pagination values.
  return { limit, offset };
}

module.exports = pagination;
