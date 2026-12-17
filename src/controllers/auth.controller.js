const auth = require('../services/auth.service');

/**
 * Return public Google Sign-In configuration (client ID availability).
 *
 * @route GET /api/auth/google/config
 * @access Public
 */
exports.googleConfig = async (req, res) => {
  const data = auth.getGoogleConfig();
  return res.json({
    success: true,
    data
  });
};

/**
 * Sign in or register a user using a Google ID token.
 *
 * @route POST /api/auth/google
 * @access Public
 */
exports.googleAuth = async (req, res) => {
  const data = await auth.googleAuth(req.body, req);
  return res.status(data.is_new_user ? 201 : 200).json({
    success: true,
    message: data.is_new_user
      ? 'Account created with Google.'
      : 'Signed in with Google.',
    data
  });
};

/**
 * Register a new user account and immediately create a signed-in session.
 *
 * @route POST /api/auth/register
 * @access Public
 */
exports.register = async (req, res) => {
  const data = await auth.register(req.body, req);

  return res.status(201).json({
    success: true,
    message: data.message || 'Account created successfully.',
    data
  });
};

/**
 * Verify a user's email address using the verification token.
 *
 * @route POST /api/auth/verify-email
 * @access Public
 */
exports.verifyEmail = async (req, res) => {
  const data = await auth.verifyEmail(req.body.token);

  return res.json({
    success: true,
    message: 'Email verified successfully.',
    data
  });
};

/**
 * Authenticate a user and create a login session.
 *
 * @route POST /api/auth/login
 * @access Public
 */
exports.login = async (req, res) => {
  const data = await auth.login(req.body, req);

  return res.json({
    success: true,
    message: 'Signed in successfully.',
    data
  });
};

/**
 * Log out the currently authenticated user.
 *
 * @route POST /api/auth/logout
 * @access Authenticated
 */
exports.logout = async (req, res) => {
  const token = (req.get('authorization') || '').replace(/^Bearer\s+/i, '');
  const data = await auth.logout(token);

  return res.json({
    success: true,
    message: 'Signed out.',
    data
  });
};

/**
 * Request a password reset email.
 *
 * @route POST /api/auth/password/forgot
 * @access Public
 */
exports.requestPasswordReset = async (req, res) => {
  const data = await auth.requestPasswordReset(req.body.email);

  return res.json({
    success: true,
    message: 'If the account exists, reset instructions will be sent.',
    data
  });
};

/**
 * Reset a user's password using a valid reset token.
 *
 * @route POST /api/auth/password/reset
 * @access Public
 */
exports.resetPassword = async (req, res) => {
  const data = await auth.resetPassword(
    req.body.token,
    req.body.password
  );

  return res.json({
    success: true,
    message: 'Password updated. Sign in again.',
    data
  });
};

/**
 * Resend the email verification message.
 *
 * @route POST /api/auth/verify-email/resend
 * @access Public
 */
exports.resendVerificationEmail = async (req, res) => {
  const data = await auth.resendVerificationEmail(req.body.email);

  return res.json({
    success: true,
    data
  });
};