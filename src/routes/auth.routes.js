const router = require('express').Router();
const { body } = require('express-validator');

const asyncHandler = require('../utils/async-handler');
const validate = require('../middleware/validate');
const { authLimiter } = require('../middleware/rate-limiters');
const authenticate = require('../middleware/authenticate');
const controller = require('../controllers/auth.controller');
const { validateStrongPassword } = require('../utils/password-policy');

// Validate and normalize email addresses.
const emailRule = body('email')
  .isEmail()
  .withMessage('A valid email is required.')
  .normalizeEmail()
  .isLength({ max: 255 });

// Validate strong password policy for new accounts and resets (login stays backward-compatible).
const strongPasswordRule = (field = 'password') =>
  body(field)
    .isString()
    .custom((value, { req }) => {
      const firstName = req.body?.first_name || '';
      const lastName = req.body?.last_name || '';
      const fullName = `${firstName} ${lastName}`.trim();
      const message = validateStrongPassword(value, {
        email: req.body?.email || '',
        name: fullName,
      });
      if (message) {
        throw new Error(message);
      }
      return true;
    });

// Return public Google Sign-In configuration.
router.get('/google/config', asyncHandler(controller.googleConfig));

// Sign in or register with a Google ID token (student only on new signup).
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

// Register a new user account (student only; instructor roles are admin-assigned).
router.post(
  '/register',
  authLimiter,
  [
    emailRule,
    strongPasswordRule('password'),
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

// Authenticate a user and create a login session (legacy passwords remain accepted).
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
    strongPasswordRule('password'),
    validate
  ],
  asyncHandler(controller.resetPassword)
);

module.exports = router;