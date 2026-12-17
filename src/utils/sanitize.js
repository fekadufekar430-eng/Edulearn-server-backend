
const sanitizeHtml = require('sanitize-html');

/**
 * Sanitizes lesson HTML content before it is stored or displayed.
 * Removes HTML elements and attributes that are not explicitly allowed.
 *
 * @param {string|null} value - Raw HTML lesson content.
 * @returns {string|null} Sanitized HTML content.
 */
function cleanLessonHtml(value) {
  // Preserve null values without processing them.
  if (value == null) return null;

  // Remove unsafe HTML while preserving approved lesson content.
  return sanitizeHtml(String(value), {
    // Allow default safe tags and additional educational content tags.
    allowedTags: sanitizeHtml.defaults.allowedTags.concat([
      'img',
      'h1',
      'h2',
      'h3',
      'pre',
      'code'
    ]),

    // Define which attributes are allowed for each HTML element.
    allowedAttributes: {
      '*': ['class', 'id'],
      a: ['href', 'name', 'target', 'rel'],
      img: ['src', 'alt', 'width', 'height']
    },

    // Restrict URL protocols to approved schemes.
    allowedSchemes: ['http', 'https', 'mailto'],

    // Force links to open in a new tab with additional security attributes.
    transformTags: {
      a: sanitizeHtml.simpleTransform('a', {
        rel: 'noopener noreferrer',
        target: '_blank'
      })
    }
  });
}

// Export the HTML sanitization function for use in other modules.
module.exports = { cleanLessonHtml };
