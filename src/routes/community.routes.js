
const router = require('express').Router();
const { body, param } = require('express-validator');

const authenticate = require('../middleware/authenticate');
const optionalAuth = require('../middleware/optional-authenticate');
const validate = require('../middleware/validate');
const asyncHandler = require('../utils/async-handler');
const c = require('../controllers/community.controller');


// ======================================================
// 1. COURSE REVIEWS
// ======================================================

// Get reviews belonging to a specific course.
// Public access is allowed.
router.get(
  '/courses/:courseId/reviews',
  [
    param('courseId').isInt({ min: 1 }),
    validate
  ],
  asyncHandler(c.reviews)
);


// Create a review for a course.
// The user must be logged in.
router.post(
  '/courses/:courseId/reviews',
  authenticate,
  [
    param('courseId').isInt({ min: 1 }),
    body('enrollment_id').isInt({ min: 1 }),
    body('rating').isInt({ min: 1, max: 5 }),
    body('title')
      .optional()
      .isLength({ max: 200 }),
    body('comment')
      .optional()
      .isLength({ max: 10000 }),
    validate
  ],
  asyncHandler(c.createReview)
);


// Update an existing review.
// Only the review owner should be allowed to update it.
router.patch(
  '/reviews/:reviewId',
  authenticate,
  [
    param('reviewId').isInt({ min: 1 }),

    // Ensure that the request contains at least one allowed field.
    body().custom((value) => {
      if (
        !value ||
        typeof value !== 'object' ||
        Array.isArray(value) ||
        Object.keys(value).length === 0
      ) {
        throw new Error('At least one review field is required.');
      }

      // Prevent users from changing fields that are not review content.
      const allowedFields = ['rating', 'title', 'comment'];

      const invalidFields = Object.keys(value).filter(
        (key) => !allowedFields.includes(key)
      );

      if (invalidFields.length > 0) {
        throw new Error(
          'Only rating, title, and comment can be updated.'
        );
      }

      return true;
    }),

    // Validate each field when it is included in the request.
    body('rating')
      .optional()
      .isInt({ min: 1, max: 5 }),
    body('title')
      .optional()
      .isLength({ max: 200 }),
    body('comment')
      .optional()
      .isLength({ max: 10000 }),

    validate
  ],
  asyncHandler(c.updateReview)
);


// ======================================================
// 2. COMMUNITY REPORTS
// ======================================================

// Submit a report about a course, lesson, review, user, or other issue.
// Authentication is optional, so both logged-in and anonymous users
// can submit reports.
router.post(
  '/reports',
  optionalAuth,
  [
    body('target_type').isIn([
      'course',
      'lesson',
      'review',
      'user',
      'other'
    ]),
    body('target_id').isInt({ min: 1 }),
    body('reason')
      .trim()
      .isLength({ min: 3, max: 200 }),
    body('details')
      .optional()
      .isLength({ max: 10000 }),
    validate
  ],
  asyncHandler(c.report)
);


// Export the community router.
module.exports = router;
