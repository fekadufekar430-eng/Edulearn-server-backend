
const service = require('../services/admin.service');

/**
 * Retrieve courses that are waiting for administrator review.
 *
 * @route GET /api/admin/courses/pending
 * @access Administrator
 */
exports.pendingCourses = async (req, res) => {
  // Pass query parameters such as pagination and filters to the service.
  const data = await service.pendingCourses(req.query);

  // Return the pending courses in a standardized API response.
  res.json({
    success: true,
    data
  });
};

/**
 * Approve or reject a course submitted for review.
 *
 * @route PATCH /api/admin/courses/:courseId/review
 * @access Administrator
 */
exports.reviewCourse = async (req, res) => {
  // Pass the course ID, review decision, authenticated administrator, and request.
  const data = await service.reviewCourse(
    req.params.courseId,
    req.body.decision,
    req.user,
    req
  );

  // Return the result of the course review operation.
  res.json({
    success: true,
    data
  });
};

/**
 * Retrieve statistics and summary information for the admin dashboard.
 *
 * @route GET /api/admin/dashboard
 * @access Administrator
 */
exports.dashboard = async (req, res) => {
  // Request dashboard statistics from the admin service.
  const data = await service.dashboard();

  // Return dashboard information.
  res.json({
    success: true,
    data
  });
};

/**
 * Retrieve the list of registered platform users.
 *
 * @route GET /api/admin/users
 * @access Administrator
 */
exports.users = async (req, res) => {
  // Pass query parameters such as search, filters, and pagination.
  const data = await service.listUsers(req.query);

  // Return the users list.
  res.json({
    success: true,
    data
  });
};

/**
 * Change the role assigned to a platform user.
 *
 * @route PATCH /api/admin/users/:userId/role
 * @access Administrator
 */
exports.userRole = async (req, res) => {
  // Pass the target user ID, new role, administrator, and request.
  const data = await service.changeUserRole(
    req.params.userId,
    req.body.role_key,
    req.user,
    req
  );

  // Return the updated user role information.
  res.json({
    success: true,
    data
  });
};

/**
 * Change the account status of a platform user.
 *
 * @route PATCH /api/admin/users/:userId/status
 * @access Administrator
 */
exports.userStatus = async (req, res) => {
  // Pass the target user ID, new account status, administrator, and request.
  const data = await service.changeUserStatus(
    req.params.userId,
    req.body.status,
    req.user,
    req
  );

  // Return the updated account status information.
  res.json({
    success: true,
    data
  });
};

/**
 * Retrieve reports submitted by users.
 *
 * @route GET /api/admin/reports
 * @access Administrator
 */
exports.reports = async (req, res) => {
  // Pass query parameters such as report status and pagination.
  const data = await service.listReports(req.query);

  // Return the reports list.
  res.json({
    success: true,
    data
  });
};

/**
 * Update the status or other permitted information of a report.
 *
 * @route PATCH /api/admin/reports/:reportId
 * @access Administrator
 */
exports.updateReport = async (req, res) => {
  // Pass the report ID, submitted update data, administrator, and request.
  const data = await service.updateReport(
    req.params.reportId,
    req.body,
    req.user,
    req
  );

  // Return the updated report information.
  res.json({
    success: true,
    data
  });
};

/**
 * Retrieve the platform configuration settings.
 *
 * @route GET /api/admin/settings
 * @access Administrator
 */
exports.settings = async (req, res) => {
  // Request all available platform settings.
  const data = await service.listSettings();

  // Return the settings list.
  res.json({
    success: true,
    data
  });
};

/**
 * Update a platform configuration setting.
 *
 * @route PATCH /api/admin/settings/:key
 * @access Administrator
 */
exports.updateSetting = async (req, res) => {
  // Pass the setting key, update data, administrator, and request.
  const data = await service.updateSetting(
    req.params.key,
    req.body,
    req.user,
    req
  );

  // Return the updated setting.
  res.json({
    success: true,
    data
  });
};

/**
 * Retrieve reviews waiting for administrator moderation.
 *
 * @route GET /api/admin/reviews
 * @access Administrator
 */
exports.reviews = async (req, res) => {
  // Pass query parameters such as review status and pagination.
  const data = await service.reviewQueue(req.query);

  // Return the review moderation queue.
  res.json({
    success: true,
    data
  });
};

/**
 * Moderate a review by changing its moderation status.
 *
 * @route PATCH /api/admin/reviews/:reviewId/moderate
 * @access Administrator
 */
exports.moderateReview = async (req, res) => {
  // Pass the review ID, new moderation status, administrator, and request.
  const data = await service.moderateReview(
    req.params.reviewId,
    req.body.status,
    req.user,
    req
  );

  // Return the moderation result.
  res.json({
    success: true,
    data
  });
};

/**
 * Retrieve administrator audit logs.
 *
 * @route GET /api/admin/audit-logs
 * @access Administrator
 */
exports.auditLogs = async (req, res) => {
  // Pass query parameters such as date filters and pagination.
  const data = await service.auditLogs(req.query);

  // Return the audit log records.
  res.json({
    success: true,
    data
  });
};
