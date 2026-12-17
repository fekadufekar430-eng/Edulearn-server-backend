const { query } = require('../config/database');
const { hashToken } = require('../utils/security');

// ======================================================
// AUTHENTICATION MIDDLEWARE
// ======================================================

module.exports = async function authenticate(req, res, next) {
  try {
    // 1. Read Authorization header.
    const header = req.get('authorization') || '';

    // 2. Validate Bearer token.
    // Tokens are generated using 32-64 random bytes.
    // Each byte produces two hexadecimal characters.
    const match = header.match(
      /^Bearer\s+((?:[a-f0-9]{2}){32,64})$/i
    );

    if (!match) {
      return res.status(401).json({
        success: false,
        message: 'Authentication is required.'
      });
    }

    // 3. Hash the supplied token.
    const tokenHash = hashToken(match[1]);

    // 4. Find a valid active session.
    const rows = await query(
      `SELECT
          u.user_id,
          u.email,
          u.first_name,
          u.last_name,
          u.display_name,
          u.status,
          u.email_verified_at,
          r.role_key,
          s.session_id

       FROM user_sessions s

       JOIN users u
         ON u.user_id = s.user_id

       JOIN roles r
         ON r.role_id = u.role_id

       WHERE s.token_hash = ?
         AND s.revoked_at IS NULL
         AND s.expires_at > UTC_TIMESTAMP()
         AND u.status = 'active'
         AND u.deleted_at IS NULL

       LIMIT 1`,
      [tokenHash]
    );

    // 5. Reject invalid or expired sessions.
    if (!rows.length) {
      return res.status(401).json({
        success: false,
        message: 'Session is invalid or expired.'
      });
    }

    // 6. Attach authenticated user (including verification state) to request.
    req.user = {
      ...rows[0],
      email_verified: Boolean(rows[0].email_verified_at)
    };

    // 7. Continue to the next middleware/controller.
    return next();

  } catch (error) {
    return next(error);
  }
};