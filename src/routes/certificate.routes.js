const router = require('express').Router();
const { body, param } = require('express-validator');

const authenticate = require('../middleware/authenticate');
const { requireRoles } = require('../middleware/authorize');
const validate = require('../middleware/validate');
const asyncHandler = require('../utils/async-handler');
const c = require('../controllers/certificate.controller');

// ======================================================
// 1. PUBLIC CERTIFICATE VERIFICATION
// ======================================================

router.get(
  '/verify/:code',
  [
    param('code')
      .isString()
      .isLength({ min: 32, max: 64 }),
    validate
  ],
  asyncHandler(c.verify)
);

// ======================================================
// 2. AUTHENTICATION
// ======================================================

router.use(authenticate);

// ======================================================
// 3. ADMINISTRATOR CERTIFICATE LISTING
// ======================================================

router.get(
  '/',
  requireRoles('administrator'),
  asyncHandler(c.listAll)
);

// ======================================================
// 4. STUDENT / SUPER-ADMIN CERTIFICATE MANAGEMENT
// ======================================================

router.get(
  '/me',
  requireRoles('student'),
  asyncHandler(c.mine)
);

router.post(
  '/enrollments/:enrollmentId/issue',
  requireRoles('student'),
  [
    param('enrollmentId').isInt({ min: 1 }),
    validate
  ],
  asyncHandler(c.issue)
);

router.get(
  '/:certificateId/download',
  requireRoles('student'),
  [
    param('certificateId').isInt({ min: 1 }),
    validate
  ],
  asyncHandler(c.download)
);

// ======================================================
// 5. ADMINISTRATOR CERTIFICATE REVOCATION
// ======================================================

router.post(
  '/:certificateId/revoke',
  requireRoles('administrator'),
  [
    param('certificateId').isInt({ min: 1 }),
    body('reason')
      .optional()
      .isLength({ max: 500 }),
    validate
  ],
  asyncHandler(c.revoke)
);

module.exports = router;