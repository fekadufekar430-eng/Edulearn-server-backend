
const test = require('node:test');
const assert = require('node:assert/strict');

const {
  createOpaqueToken,
  hashToken,
  slugify
} = require('../src/utils/security');

const pagination = require('../src/utils/pagination');

// Verify that opaque tokens have the expected format and hashing behavior.
test('opaque tokens are high entropy hex values and hash deterministically', () => {
  const token = createOpaqueToken(32);

  // A 32-byte token should produce 64 hexadecimal characters.
  assert.match(token, /^[a-f0-9]{64}$/);

  // Hashing the same token should always produce the same hash.
  assert.equal(hashToken(token), hashToken(token));

  // The hashed value must not be identical to the original token.
  assert.notEqual(hashToken(token), token);
});

// Verify that text is converted into URL-friendly slugs.
test('slugify creates URL-safe slugs', () => {
  assert.equal(
    slugify('HTML & CSS Fundamentals'),
    'html-css-fundamentals'
  );
});

// Verify pagination defaults and maximum/minimum value restrictions.
test('pagination applies safe defaults and clamps limits', () => {
  // Apply default pagination values when no parameters are provided.
  assert.deepEqual(
    pagination({}),
    { limit: 20, offset: 0 }
  );

  // Limit values above 100 and negative offsets must be restricted.
  assert.deepEqual(
    pagination({ limit: '500', offset: '-8' }),
    { limit: 100, offset: 0 }
  );
});
