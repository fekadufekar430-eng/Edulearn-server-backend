
const router = require('express').Router();
const { body, param } = require('express-validator');

const authenticate = require('../middleware/authenticate');
const { requireRoles } = require('../middleware/authorize');
const validate = require('../middleware/validate');
const asyncHandler = require('../utils/async-handler');
const c = require('../controllers/admin.controller');

// Reject unexpected fields in request bodies.
const allowOnlyFields = (...allowedFields) =>
  body().custom((value) => {
    if (
      !value ||
      typeof value !== 'object' ||
      Array.isArray(value)
    ) {
      throw new Error('A valid request body is required.');
    }

    const invalidFields = Object.keys(value).filter(
      (field) => !allowedFields.includes(field)
    );

    if (invalidFields.length > 0) {
      throw new Error(
        `Unexpected fields: ${invalidFields.join(', ')}`
      );
    }

    return true;
  });

// All admin routes require authentication and administrator role.
router.use(
  authenticate,
  requireRoles('administrator')
);

// Dashboard
router.get(
  '/dashboard',
  asyncHandler(c.dashboard)
);

// Course review and approval
router.get(
  '/courses/pending-review',
  asyncHandler(c.pendingCourses)
);

router.patch(
  '/courses/:courseId/review',
  [
    param('courseId').isInt({ min: 1 }),
    allowOnlyFields('decision'),
    body('decision').isIn(['approve', 'reject']),
    validate
  ],
  asyncHandler(c.reviewCourse)
);

// User management
router.get(
  '/users',
  asyncHandler(c.users)
);

router.patch(
  '/users/:userId/role',
  [
    param('userId').isInt({ min: 1 }),
    allowOnlyFields('role_key'),
    body('role_key').isIn([
      'student',
      'instructor',
      'administrator'
    ]),
    validate
  ],
  asyncHandler(c.userRole)
);

router.patch(
  '/users/:userId/status',
  [
    param('userId').isInt({ min: 1 }),
    allowOnlyFields('status'),
    body('status').isIn([
      'active',
      'suspended',
      'deactivated'
    ]),
    validate
  ],
  asyncHandler(c.userStatus)
);

// Content reports
router.get(
  '/reports',
  asyncHandler(c.reports)
);

router.patch(
  '/reports/:reportId',
  [
    param('reportId').isInt({ min: 1 }),
    allowOnlyFields('status', 'resolution_notes'),
    body('status').isIn([
      'under_review',
      'resolved',
      'dismissed'
    ]),
    body('resolution_notes')
      .optional()
      .isLength({ max: 10000 }),
    validate
  ],
  asyncHandler(c.updateReport)
);

// Review moderation
router.get(
  '/reviews',
  asyncHandler(c.reviews)
);

router.patch(
  '/reviews/:reviewId',
  [
    param('reviewId').isInt({ min: 1 }),
    allowOnlyFields('status'),
    body('status').isIn([
      'visible',
      'hidden',
      'removed'
    ]),
    validate
  ],
  asyncHandler(c.moderateReview)
);

// Platform settings
router.get(
  '/settings',
  asyncHandler(c.settings)
);

router.patch(
  '/settings/:key',
  [
    param('key').isLength({ min: 1, max: 100 }),
    allowOnlyFields('setting_value', 'value_type'),
    body('setting_value').exists(),
    body('value_type').isIn([
      'string',
      'integer',
      'boolean',
      'json'
    ]),
    validate
  ],
  asyncHandler(c.updateSetting)
);

// Audit logs
router.get(
  '/audit-logs',
  asyncHandler(c.auditLogs)
);

module.exports = router;
