const router = require('express').Router();
const { body } = require('express-validator');

const authenticate = require('../middleware/authenticate');
const validate = require('../middleware/validate');
const asyncHandler = require('../utils/async-handler');
const controller = require('../controllers/profile.controller');

// Require login for every profile route.
router.use(authenticate);

// ======================================================
// 1. GET USER PROFILE
// ======================================================
router.get(
  '/me',
  asyncHandler(controller.me)
);

// ======================================================
// 2. UPDATE USER PROFILE
// ======================================================
router.patch(
  '/me',
  [
    body('first_name')
      .optional()
      .trim()
      .isLength({ min: 1, max: 100 }),

    body('last_name')
      .optional()
      .trim()
      .isLength({ min: 1, max: 100 }),

    body('display_name')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 150 }),

    body('avatar_url')
      .optional({ nullable: true })
      .isURL({ require_protocol: true })
      .isLength({ max: 500 }),

    body('bio')
      .optional({ nullable: true })
      .isLength({ max: 5000 }),

    validate
  ],
  asyncHandler(controller.update)
);

// ======================================================
// 3. CHANGE USER PASSWORD
// ======================================================
router.patch(
  '/password',
  [
    body('current_password')
      .isString()
      .notEmpty()
      .withMessage('Current password is required.'),

    body('new_password')
      .isString()
      .isLength({ min: 8, max: 30 })
      .withMessage('New password must be 8–30 characters.'),

    validate
  ],
  asyncHandler(controller.changePassword)
);

module.exports = router;