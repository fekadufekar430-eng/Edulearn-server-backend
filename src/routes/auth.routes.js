const router = require('express').Router();
const { body } = require('express-validator');

const asyncHandler = require('../utils/async-handler');
const validate = require('../middleware/validate');
const { authLimiter } = require('../middleware/rate-limiters');
const authenticate = require('../middleware/authenticate');
const controller = require('../controllers/auth.controller');

// Validate and normalize email addresses.
const emailRule = body('email')
  .isEmail()
  .withMessage('A valid email is required.')
  .normalizeEmail()
  .isLength({ max: 255 });

// Validate password length (8 to 30 characters).
const passwordRule = body('password')
  .isString()
  .isLength({ min: 8, max: 30 })
  .withMessage('Password must be 8–30 characters.');

// Return public Google Sign-In configuration.
router.get('/google/config', asyncHandler(controller.googleConfig));

// Sign in or register with a Google ID token (student or instructor only on new signup).
router.post(
  '/google',
  authLimiter,
  [
    body('credential')
      .isString()
      .trim()
      .isLength({ min: 20, max: 4096 })
      .withMessage('A valid Google credential is required.'),
    body('role')
      .optional()
      .isIn(['student', 'instructor'])
      .withMessage('Role must be either student or instructor.'),
    validate
  ],
  asyncHandler(controller.googleAuth)
);

// Register a new user account (student or instructor only).
router.post(
  '/register',
  authLimiter,
  [
    emailRule,
    passwordRule,
    body('first_name').trim().isLength({ min: 1, max: 100 }),
    body('last_name').trim().isLength({ min: 1, max: 100 }),
    body('display_name')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 150 }),
    body('role')
      .optional()
      .isIn(['student', 'instructor'])
      .withMessage('Role must be either student or instructor.'),
    validate
  ],
  asyncHandler(controller.register)
);

// Verify a user's email address using the verification token.
router.post(
  '/verify-email',
  authLimiter,
  [
    body('token')
      .isString()
      .isLength({ min: 64, max: 128 }),
    validate
  ],
  asyncHandler(controller.verifyEmail)
);

// Resend the email verification link.
router.post(
  '/verify-email/resend',
  authLimiter,
  [
    emailRule,
    validate
  ],
  asyncHandler(controller.resendVerificationEmail)
);

// Authenticate a user and create a login session.
router.post(
  '/login',
  authLimiter,
  [
    emailRule,
    body('password').isString().notEmpty(),
    validate
  ],
  asyncHandler(controller.login)
);

// End the authenticated user's session.
router.post(
  '/logout',
  authenticate,
  asyncHandler(controller.logout)
);

// Request a password reset link.
router.post(
  '/password/forgot',
  authLimiter,
  [
    emailRule,
    validate
  ],
  asyncHandler(controller.requestPasswordReset)
);

// Reset the user's password using a valid reset token.
router.post(
  '/password/reset',
  authLimiter,
  [
    body('token')
      .isString()
      .isLength({ min: 64, max: 128 }),
    passwordRule,
    validate
  ],
  asyncHandler(controller.resetPassword)
);

// Export the authentication router.
module.exports = router;