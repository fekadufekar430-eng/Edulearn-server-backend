const { query } = require('../config/database');

// ======================================================
// ROLE AUTHORIZATION
// ======================================================

function requireRoles(...allowedRoles) {
  if (
    allowedRoles.length === 0 ||
    allowedRoles.some(
      (role) => typeof role !== 'string' || !role.trim()
    )
  ) {
    throw new Error('requireRoles requires at least one valid role.');
  }

  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication is required.'
      });
    }

    // Defense-in-depth: block non-active accounts if status is attached.
    if (req.user.status && req.user.status !== 'active') {
      return res.status(403).json({
        success: false,
        message: 'Your account is not active. Contact an administrator.'
      });
    }

    // Administrator has full Super-Admin access across all roles.
    if (req.user.role_key === 'administrator') {
      return next();
    }

    if (!allowedRoles.includes(req.user.role_key)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to perform this action.'
      });
    }

    return next();
  };
}

// ======================================================
// PERMISSION AUTHORIZATION
// ======================================================

function requirePermissions(...permissions) {
  if (
    permissions.length === 0 ||
    permissions.some(
      (permission) =>
        typeof permission !== 'string' || !permission.trim()
    )
  ) {
    throw new Error('requirePermissions requires at least one valid permission.');
  }

  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Authentication is required.'
        });
      }

      if (req.user.status && req.user.status !== 'active') {
        return res.status(403).json({
          success: false,
          message: 'Your account is not active. Contact an administrator.'
        });
      }

      if (req.user.role_key === 'administrator') {
        return next();
      }

      const placeholders = permissions.map(() => '?').join(',');

      const rows = await query(
        `SELECT COUNT(DISTINCT p.permission_key) AS matched
         FROM role_permissions rp
         JOIN permissions p ON p.permission_id = rp.permission_id
         JOIN users u ON u.role_id = rp.role_id
         WHERE u.user_id = ?
           AND u.status = 'active'
           AND u.deleted_at IS NULL
           AND p.permission_key IN (${placeholders})`,
        [req.user.user_id, ...permissions]
      );

      const matched = Number(rows[0]?.matched || 0);

      if (matched < permissions.length) {
        return res.status(403).json({
          success: false,
          message: 'Required permission is missing.'
        });
      }

      return next();
    } catch (error) {
      return next(error);
    }
  };
}

// ======================================================
// VERIFIED INSTRUCTOR GUARD (OPTIONAL ROUTE MIDDLEWARE)
// ======================================================

async function requireVerifiedInstructor(req, res, next) {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication is required.'
      });
    }

    if (req.user.role_key === 'administrator') {
      return next();
    }

    const rows = await query(
      `SELECT u.status, u.email_verified_at, r.role_key
       FROM users u
       JOIN roles r ON r.role_id = u.role_id
       WHERE u.user_id = ? AND u.deleted_at IS NULL
       LIMIT 1`,
      [req.user.user_id]
    );

    const account = rows[0];
    if (!account || account.role_key !== 'instructor' || account.status !== 'active') {
      return res.status(403).json({
        success: false,
        message: 'Only administrator-approved active instructors can perform this action.'
      });
    }

    if (!account.email_verified_at) {
      return res.status(403).json({
        success: false,
        message: 'Please verify your email address before creating or managing courses.'
      });
    }

    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  requireRoles,
  requirePermissions,
  requireVerifiedInstructor
};