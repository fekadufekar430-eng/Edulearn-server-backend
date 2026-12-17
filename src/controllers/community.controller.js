
const service = require('../services/community.service');

/**
 * Create a new review for a course.
 *
 * @route POST /api/community/courses/:courseId/reviews
 * @access Authenticated student
 */
exports.createReview = async (req, res) => {
  // Pass the course ID, review data, authenticated user, and request.
  const result = await service.createReview(
    req.params.courseId,
    req.body,
    req.user,
    req
  );

  // Return HTTP 201 because a new review has been created.
  return res.status(201).json({
    success: true,
    data: result
  });
};

/**
 * Update an existing review.
 *
 * @route PATCH /api/community/reviews/:reviewId
 * @access Authenticated review owner
 */
exports.updateReview = async (req, res) => {
  // Pass the review ID, updated review data, authenticated user, and request.
  const result = await service.updateReview(
    req.params.reviewId,
    req.body,
    req.user,
    req
  );

  // Return the updated review information.
  return res.json({
    success: true,
    data: result
  });
};

/**
 * Retrieve reviews associated with a specific course.
 *
 * @route GET /api/community/courses/:courseId/reviews
 * @access Public
 */
exports.reviews = async (req, res) => {
  // Pass the course ID and query parameters such as pagination and sorting.
  const result = await service.listReviews(
    req.params.courseId,
    req.query
  );

  // Return the course review list.
  return res.json({
    success: true,
    data: result
  });
};

/**
 * Submit a report about inappropriate content or user activity.
 *
 * @route POST /api/community/reports
 * @access Authenticated user
 */
exports.report = async (req, res) => {
  // Pass the report details, authenticated user, and request to the service.
  const result = await service.createReport(
    req.body,
    req.user,
    req
  );

  // Return HTTP 201 because a new report has been created.
  return res.status(201).json({
    success: true,
    data: result
  });
};
