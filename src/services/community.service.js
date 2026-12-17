
const { query } = require('../config/database');
const HttpError = require('../utils/http-error');
const pagination = require('../utils/pagination');
const { recordAudit } = require('../utils/audit');

// Creates a course review for a student who has completed the course.
async function createReview(courseId, input, user, req = null) {
  // Convert incoming IDs to numbers and validate them.
  const normalizedCourseId = Number(courseId);
  const normalizedEnrollmentId = Number(input?.enrollment_id);

  if (!Number.isSafeInteger(normalizedCourseId) || normalizedCourseId <= 0) {
    throw new HttpError(422, 'Invalid course ID.');
  }

  if (!Number.isSafeInteger(normalizedEnrollmentId) || normalizedEnrollmentId <= 0) {
    throw new HttpError(422, 'A valid enrollment ID is required.');
  }

  // Ensure the request body is a valid object.
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new HttpError(422, 'Invalid review data.');
  }

  // Only students are allowed to submit course reviews.
  if (!user || user.role_key !== 'student') {
    throw new HttpError(403, 'Only students can review courses.');
  }

  // Validate the rating value.
  const rating = Number(input.rating);

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new HttpError(422, 'Rating must be an integer between 1 and 5.');
  }

  // Validate the optional review title.
  if (
    input.title !== undefined &&
    input.title !== null &&
    (typeof input.title !== 'string' || input.title.length > 200)
  ) {
    throw new HttpError(422, 'Review title must not exceed 200 characters.');
  }

  // Validate the optional review comment.
  if (
    input.comment !== undefined &&
    input.comment !== null &&
    (typeof input.comment !== 'string' || input.comment.length > 10000)
  ) {
    throw new HttpError(422, 'Review comment must not exceed 10000 characters.');
  }

  // Confirm that the enrollment belongs to this student and course and is completed.
  const enrollments = await query(
    `SELECT enrollment_id
     FROM enrollments
     WHERE enrollment_id = ?
       AND course_id = ?
       AND student_id = ?
       AND status = 'completed'
     LIMIT 1`,
    [normalizedEnrollmentId, normalizedCourseId, user.user_id]
  );

  if (!enrollments.length) {
    throw new HttpError(
      403,
      'A completed enrollment in this course is required to leave a review.'
    );
  }

  let result;

  try {
    // Insert the new review into the database.
    result = await query(
      `INSERT INTO course_reviews
        (course_id, student_id, enrollment_id, rating, title, comment)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        normalizedCourseId,
        user.user_id,
        normalizedEnrollmentId,
        rating,
        input.title?.trim() || null,
        input.comment?.trim() || null
      ]
    );
  } catch (error) {
    // Handle duplicate reviews without exposing the raw database error.
    if (error.code === 'ER_DUP_ENTRY' || error.errno === 1062) {
      throw new HttpError(409, 'You have already reviewed this course.');
    }

    throw error;
  }

  // Retrieve the newly created review.
  const review = (
    await query(
      'SELECT * FROM course_reviews WHERE review_id = ?',
      [result.insertId]
    )
  )[0];

  // Record the review creation in the audit log.
  await recordAudit({
    actorUserId: user.user_id,
    action: 'course.review.created',
    entityType: 'course_review',
    entityId: result.insertId,
    req,
    metadata: {
      course_id: normalizedCourseId,
      enrollment_id: normalizedEnrollmentId,
      rating
    }
  });

  return review;
}

// Updates an existing review owned by the authenticated student.
async function updateReview(reviewId, input, user, req = null) {
  // Validate the request body.
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new HttpError(422, 'Invalid review data.');
  }

  // Validate the review ID.
  const normalizedReviewId = Number(reviewId);
  if (!Number.isSafeInteger(normalizedReviewId) || normalizedReviewId <= 0) {
    throw new HttpError(422, 'Invalid review ID.');
  }

  // Only students can update their own reviews.
  if (!user || user.role_key !== 'student') {
    throw new HttpError(403, 'Only students can update their reviews.');
  }

  // Define the fields that students are allowed to update.
  const allowed = ['rating', 'title', 'comment'];
  const suppliedKeys = Object.keys(input || {});

  if (!suppliedKeys.length) {
    throw new HttpError(400, 'No review fields supplied.');
  }

  // Reject fields that are not in the allowed list.
  const invalidKeys = suppliedKeys.filter(
    key => !allowed.includes(key)
  );

  if (invalidKeys.length) {
    throw new HttpError(422, 'Invalid review fields supplied.');
  }

  const entries = Object.entries(input);

  if (!entries.length) {
    throw new HttpError(400, 'No review fields supplied.');
  }

  // Validate each supplied review field.
  for (const [key, value] of entries) {
    if (key === 'rating') {
      const rating = Number(value);

      if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        throw new HttpError(422, 'Rating must be an integer between 1 and 5.');
      }
    }

    if (key === 'title') {
      if (
        value !== null &&
        (typeof value !== 'string' || value.length > 200)
      ) {
        throw new HttpError(422, 'Review title must not exceed 200 characters.');
      }
    }

    if (key === 'comment') {
      if (
        value !== null &&
        (typeof value !== 'string' || value.length > 10000)
      ) {
        throw new HttpError(422, 'Review comment must not exceed 10000 characters.');
      }
    }
  }

  // Confirm that the review exists, belongs to this student, and is not removed.
  const existing = await query(
    `SELECT review_id
     FROM course_reviews
     WHERE review_id = ?
       AND student_id = ?
       AND status <> 'removed'
     LIMIT 1`,
    [normalizedReviewId, user.user_id]
  );

  if (!existing.length) {
    throw new HttpError(404, 'Review not found or cannot be changed.');
  }

  // Normalize the supplied values before updating the database.
  const values = entries.map(([key, value]) => {
    if (key === 'rating') return Number(value);
    if (typeof value === 'string') return value.trim() || null;
    return value;
  });

  // Build the update statement using only allowed column names.
  const set = entries
    .map(([key]) => `\`${key}\` = ?`)
    .join(', ');

  await query(
    `UPDATE course_reviews
     SET ${set}
     WHERE review_id = ?
       AND student_id = ?
       AND status <> 'removed'`,
    [...values, normalizedReviewId, user.user_id]
  );

  // Retrieve the updated review.
  const review = (
    await query(
      'SELECT * FROM course_reviews WHERE review_id = ?',
      [normalizedReviewId]
    )
  )[0];

  // Record the updated fields in the audit log.
  await recordAudit({
    actorUserId: user.user_id,
    action: 'course.review.updated',
    entityType: 'course_review',
    entityId: normalizedReviewId,
    req,
    metadata: {
      updated_fields: entries.map(([key]) => key)
    }
  });

  return review;
}

// Returns visible reviews for a course with pagination and rating statistics.
async function listReviews(courseId, filters = {}) {
  const normalizedCourseId = Number(courseId);

  if (!Number.isSafeInteger(normalizedCourseId) || normalizedCourseId <= 0) {
    throw new HttpError(422, 'Invalid course ID.');
  }

  // Calculate pagination values from the supplied filters.
  const { limit, offset } = pagination(filters);

  // Retrieve visible reviews and their student display names.
  const rows = await query(
    `SELECT
       r.review_id,
       r.rating,
       r.title,
       r.comment,
       r.created_at,
       COALESCE(
         u.display_name,
         CONCAT(u.first_name, ' ', u.last_name)
       ) AS student_name
     FROM course_reviews r
     JOIN users u ON u.user_id = r.student_id
     WHERE r.course_id = ?
       AND r.status = 'visible'
     ORDER BY r.created_at DESC
     LIMIT ? OFFSET ?`,
    [normalizedCourseId, limit, offset]
  );

  // Calculate the total number of visible reviews and their average rating.
  const counts = await query(
    `SELECT
       COUNT(*) AS total,
       AVG(rating) AS average_rating
     FROM course_reviews
     WHERE course_id = ?
       AND status = 'visible'`,
    [normalizedCourseId]
  );

  return {
    items: rows,
    summary: {
      total: counts[0].total,
      average_rating: Number(counts[0].average_rating || 0)
    }
  };
}

// Checks whether the target of a report exists in the database.
async function validateReportTarget(targetType, targetId) {
  // Map each supported target type to its corresponding database query.
  const targetQueries = {
    course: `
      SELECT course_id AS id
      FROM courses
      WHERE course_id = ?
        AND deleted_at IS NULL
      LIMIT 1
    `,
    lesson: `
      SELECT l.lesson_id AS id
      FROM lessons l
      JOIN modules m ON m.module_id = l.module_id
      JOIN courses c ON c.course_id = m.course_id
      WHERE l.lesson_id = ?
        AND c.deleted_at IS NULL
      LIMIT 1
    `,
    review: `
      SELECT review_id AS id
      FROM course_reviews
      WHERE review_id = ?
      LIMIT 1
    `,
    user: `
      SELECT user_id AS id
      FROM users
      WHERE user_id = ?
        AND deleted_at IS NULL
      LIMIT 1
    `
  };

  const sql = targetQueries[targetType];

  // The "other" target type does not refer to a specific database record.
  if (!sql) {
    if (targetType === 'other') return;
    throw new HttpError(422, 'Invalid report target type.');
  }

  const rows = await query(sql, [targetId]);

  if (!rows.length) {
    throw new HttpError(404, 'The reported target was not found.');
  }
}

// Creates a report about a course, lesson, review, user, or other issue.
async function createReport(input, user, req = null) {
  // Validate the request body.
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new HttpError(422, 'Invalid report data.');
  }

  // Define the target types supported by the reporting system.
  const allowedTypes = ['course', 'lesson', 'review', 'user', 'other'];

  if (!allowedTypes.includes(input.target_type)) {
    throw new HttpError(422, 'Invalid report target type.');
  }

  // Validate the target record ID.
  const targetId = Number(input.target_id);

  if (!Number.isSafeInteger(targetId) || targetId <= 0) {
    throw new HttpError(422, 'A valid report target ID is required.');
  }

  // Validate the report reason.
  if (
    typeof input.reason !== 'string' ||
    input.reason.trim().length < 3 ||
    input.reason.trim().length > 200
  ) {
    throw new HttpError(422, 'Report reason must contain 3 to 200 characters.');
  }

  // Validate optional report details.
  if (
    input.details !== undefined &&
    input.details !== null &&
    (typeof input.details !== 'string' || input.details.length > 10000)
  ) {
    throw new HttpError(422, 'Report details must not exceed 10000 characters.');
  }

  // Ensure the reported target exists before creating the report.
  await validateReportTarget(input.target_type, targetId);

  // Save the report. Anonymous reports use a NULL reporter ID.
  const result = await query(
    `INSERT INTO content_reports
      (reporter_id, target_type, target_id, reason, details)
     VALUES (?, ?, ?, ?, ?)`,
    [
      user?.user_id || null,
      input.target_type,
      targetId,
      input.reason.trim(),
      input.details?.trim() || null
    ]
  );

  // Record the report creation in the audit log.
  await recordAudit({
    actorUserId: user?.user_id || null,
    action: 'content.report.created',
    entityType: 'content_report',
    entityId: result.insertId,
    req,
    metadata: {
      target_type: input.target_type,
      target_id: targetId
    }
  });

  return {
    report_id: result.insertId,
    status: 'open'
  };
}

// Export the community service functions for use by controllers.
module.exports = {
  createReview,
  updateReview,
  listReviews,
  createReport
};
