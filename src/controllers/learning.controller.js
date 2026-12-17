const service = require('../services/learning.service');

/**
 * Retrieve learning dashboard summary for the authenticated student.
 *
 * @route GET /api/learning/dashboard
 * @access Authenticated student
 */
exports.dashboard = async (req, res) => {
  const data = await service.dashboard(req.user);

  return res.json({
    success: true,
    data
  });
};

/**
 * Enroll the authenticated student in a published course.
 *
 * @route POST /api/learning/courses/:courseId/enroll
 * @access Authenticated student
 */
exports.enroll = async (req, res) => {
  const data = await service.enroll(req.params.courseId, req.user);

  return res.status(201).json({
    success: true,
    message: 'Enrolled successfully.',
    data
  });
};

/**
 * Retrieve all course enrollments for the authenticated student.
 *
 * @route GET /api/learning/enrollments/me
 * @access Authenticated student
 */
exports.mine = async (req, res) => {
  const data = await service.myEnrollments(req.user);

  return res.json({
    success: true,
    data
  });
};

/**
 * Generate a secure temporary download URL for a lesson material.
 *
 * @route GET /api/learning/materials/:materialId/download
 * @access Authenticated user
 */
exports.downloadMaterial = async (req, res) => {
  const data = await service.getMaterialDownload(req.params.materialId, req.user);

  return res.json({
    success: true,
    data
  });
};

/**
 * Retrieve enrolled students for a course.
 *
 * @route GET /api/learning/courses/:courseId/enrollments
 * @access Authorized instructor or administrator
 */
exports.courseEnrollments = async (req, res) => {
  const data = await service.courseEnrollments(
    req.params.courseId,
    req.query,
    req.user
  );

  return res.json({
    success: true,
    data
  });
};

/**
 * Retrieve a single enrollment and its lesson progress.
 *
 * @route GET /api/learning/enrollments/:enrollmentId
 * @access Student owner, course instructor, or administrator
 */
exports.getEnrollment = async (req, res) => {
  const data = await service.getEnrollment(req.params.enrollmentId, req.user);

  return res.json({
    success: true,
    data
  });
};

/**
 * Update a student's progress for a lesson within an enrollment.
 *
 * @route PUT /api/learning/enrollments/:enrollmentId/lessons/:lessonId/progress
 * @access Authenticated student
 */
exports.progress = async (req, res) => {
  const data = await service.updateProgress(
    req.params.enrollmentId,
    req.params.lessonId,
    req.body.status,
    req.user
  );

  return res.json({
    success: true,
    message: 'Lesson progress updated.',
    data
  });
};