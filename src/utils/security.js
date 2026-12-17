
const crypto = require('node:crypto');

/**
 * Generates a cryptographically secure random token.
 *
 * @param {number} bytes - Number of random bytes to generate.
 * @returns {string} Random token represented as hexadecimal text.
 */
function createOpaqueToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex');
}

/**
 * Creates a SHA-256 hash of a token.
 * Used to store token hashes instead of storing raw tokens.
 *
 * @param {string} token - Original token.
 * @returns {string} SHA-256 hash in hexadecimal format.
 */
function hashToken(token) {
  return crypto.createHash('sha256').update(token, 'utf8').digest('hex');
}

/**
 * Compares two values using a timing-safe comparison.
 *
 * @param {string} left - First value.
 * @param {string} right - Second value.
 * @returns {boolean} True if both values are equal.
 */
function safeEqual(left, right) {
  // Convert both values into buffers before comparison.
  const a = Buffer.from(String(left || ''));
  const b = Buffer.from(String(right || ''));

  // Check equal lengths before performing the timing-safe comparison.
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/**
 * Converts a string into a URL-friendly slug.
 *
 * @param {string} value - Original text.
 * @returns {string} Normalized slug.
 */
function slugify(value) {
  return String(value || '').normalize('NFKD').toLowerCase()
    // Remove accent marks and replace non-alphanumeric characters with hyphens.
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    // Remove leading/trailing hyphens and limit the slug length.
    .replace(/^-+|-+$/g, '')
    .slice(0, 210);
}

// Export security and string utility functions for use in other modules.
module.exports = {
  createOpaqueToken,
  hashToken,
  safeEqual,
  slugify
};
