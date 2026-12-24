const COMMON_WEAK_PASSWORDS = new Set([
  'password',
  'password123',
  'password1234',
  '12345678',
  '123456789',
  '1234567890',
  'qwerty123',
  'admin123',
  'edulearn123',
  'welcome123',
  'abc12345',
  'letmein123',
]);

function validateStrongPassword(password, { email = '', name = '' } = {}) {
  const value = String(password || '');
  const lower = value.toLowerCase();

  if (value.length < 8 || value.length > 64) {
    return 'Password must be between 8 and 64 characters.';
  }
  if (!/[A-Z]/.test(value)) {
    return 'Password must include at least one uppercase letter (A–Z).';
  }
  if (!/[a-z]/.test(value)) {
    return 'Password must include at least one lowercase letter (a–z).';
  }
  if (!/[0-9]/.test(value)) {
    return 'Password must include at least one number (0–9).';
  }
  if (!/[^A-Za-z0-9\s]/.test(value)) {
    return 'Password must include at least one special character (!@#$%^&*).';
  }
  if (COMMON_WEAK_PASSWORDS.has(lower)) {
    return 'This password is too common. Please choose a stronger one.';
  }

  const emailLocal = email ? String(email).split('@')[0].toLowerCase().trim() : '';
  if (emailLocal.length >= 3 && lower.includes(emailLocal)) {
    return 'Password must not contain your email address.';
  }

  const nameTokens = name
    ? String(name)
        .toLowerCase()
        .split(/\s+/)
        .filter((t) => t.length >= 3)
    : [];
  if (nameTokens.some((token) => lower.includes(token))) {
    return 'Password must not contain your name.';
  }

  return null;
}

module.exports = {
  validateStrongPassword,
};