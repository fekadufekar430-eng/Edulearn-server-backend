const auth = require('../services/auth.service');

/**
 * Retrieve the profile of the currently authenticated user.
 *
 * @route GET /api/profile/me
 * @access Authenticated user
 */
exports.me = async (req, res) => {
  const data = await auth.getProfile(req.user.user_id);

  return res.json({
    success: true,
    data
  });
};

/**
 * Update the profile of the currently authenticated user.
 *
 * @route PATCH /api/profile/me
 * @access Authenticated user
 */
exports.update = async (req, res) => {
  const data = await auth.updateProfile(req.user.user_id, req.body);

  return res.json({
    success: true,
    message: 'Profile updated.',
    data
  });
};

/**
 * Change the password of the currently authenticated user.
 *
 * @route PATCH /api/profile/password
 * @access Authenticated user
 */
exports.changePassword = async (req, res) => {
  const data = await auth.changePassword(
    req.user.user_id,
    req.body.current_password,
    req.body.new_password,
    req.user.session_id
  );

  return res.json({
    success: true,
    message: 'Password updated successfully.',
    data
  });
};