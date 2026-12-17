
const router = require('express').Router();
const { body, param } = require('express-validator');

const asyncHandler = require('../utils/async-handler');
const validate = require('../middleware/validate');
const authenticate = require('../middleware/authenticate');
const evaluatorAuth = require('../middleware/evaluator-auth');

const {
  requireRoles,
  requirePermissions
} = require('../middleware/authorize');

const c = require('../controllers/exercise.controller');

// Reusable validation rule for positive integer IDs.
const id = (name) => param(name).isInt({ min: 1 });


// ======================================================
// 1. EXERCISE RETRIEVAL
// ======================================================

// Get all exercises belonging to a specific lesson.
router.get(
  '/lessons/:lessonId',
  authenticate,
  [
    id('lessonId'),
    validate
  ],
  asyncHandler(c.listForLesson)
);

// Get one exercise using its ID.
router.get(
  '/:exerciseId',
  authenticate,
  [
    id('exerciseId'),
    validate
  ],
  asyncHandler(c.get)
);


// ======================================================
// 2. EXERCISE MANAGEMENT
// ======================================================

// Create a new exercise.
// The user must have permission to manage assessments.
router.post(
  '/',
  authenticate,
  requirePermissions('assessment.manage.own'),
  [
    body('lesson_id').isInt({ min: 1 }),
    body('title')
      .trim()
      .isLength({ min: 2, max: 200 }),
    body('instructions')
      .isString()
      .notEmpty(),
    body('max_score')
      .optional()
      .isFloat({ min: 0.01, max: 9999.99 }),
    body('passing_score')
      .optional()
      .isFloat({ min: 0, max: 9999.99 }),
    body('max_attempts')
      .optional({ nullable: true })
      .isInt({ min: 1, max: 1000 }),
    validate
  ],
  asyncHandler(c.create)
);

// Update an existing exercise.
router.patch(
  '/:exerciseId',
  authenticate,
  requirePermissions('assessment.manage.own'),
  [
    id('exerciseId'),
    body('title')
      .optional()
      .trim()
      .isLength({ min: 2, max: 200 }),
    body('instructions')
      .optional()
      .isString()
      .notEmpty(),
    body('starter_html')
      .optional({ nullable: true })
      .isString()
      .isLength({ max: 100000 }),
    body('starter_css')
      .optional({ nullable: true })
      .isString()
      .isLength({ max: 100000 }),
    body('starter_js')
      .optional({ nullable: true })
      .isString()
      .isLength({ max: 100000 }),
    body('max_score')
      .optional()
      .isFloat({ min: 0.01, max: 9999.99 }),
    body('passing_score')
      .optional()
      .isFloat({ min: 0, max: 9999.99 }),
    body('max_attempts')
      .optional({ nullable: true })
      .isInt({ min: 1, max: 1000 }),
    body('position')
      .optional()
      .isInt({ min: 1 }),
    body('status')
      .optional()
      .isIn(['draft', 'published']),
    validate
  ],
  asyncHandler(c.update)
);

// Delete an exercise.
router.delete(
  '/:exerciseId',
  authenticate,
  requirePermissions('assessment.manage.own'),
  [
    id('exerciseId'),
    validate
  ],
  asyncHandler(c.remove)
);


// ======================================================
// 3. EXERCISE TEST CASE MANAGEMENT
// ======================================================

// Add a test case used to evaluate student submissions.
router.post(
  '/:exerciseId/test-cases',
  authenticate,
  requirePermissions('assessment.manage.own'),
  [
    id('exerciseId'),
    body('name')
      .trim()
      .isLength({ min: 1, max: 200 }),
    body('test_definition').isObject(),
    body('test_type')
      .optional()
      .isIn(['dom', 'css', 'js_output', 'custom']),
    body('points')
      .optional()
      .isFloat({ min: 0.01, max: 9999.99 }),
    body('is_hidden')
      .optional()
      .isBoolean({ strict: true }),
    body('expected_result')
      .optional({ nullable: true }),
    validate
  ],
  asyncHandler(c.addTestCase)
);

// Update an existing test case.
router.patch(
  '/:exerciseId/test-cases/:testCaseId',
  authenticate,
  requirePermissions('assessment.manage.own'),
  [
    id('exerciseId'),
    id('testCaseId'),
    body('name')
      .optional()
      .trim()
      .isLength({ min: 1, max: 200 }),
    body('test_type')
      .optional()
      .isIn(['dom', 'css', 'js_output', 'custom']),
    body('test_definition')
      .optional()
      .isObject(),
    body('expected_result')
      .optional({ nullable: true }),
    body('points')
      .optional()
      .isFloat({ min: 0.01, max: 9999.99 }),
    body('is_hidden')
      .optional()
      .isBoolean({ strict: true }),
    body('position')
      .optional()
      .isInt({ min: 1 }),
    validate
  ],
  asyncHandler(c.updateTestCase)
);

// Delete a test case from an exercise.
router.delete(
  '/:exerciseId/test-cases/:testCaseId',
  authenticate,
  requirePermissions('assessment.manage.own'),
  [
    id('exerciseId'),
    id('testCaseId'),
    validate
  ],
  asyncHandler(c.deleteTestCase)
);


// ======================================================
// 4. INTERNAL EVALUATOR WORKFLOW
// ======================================================

// Allow the isolated evaluator to claim the next pending submission.
// This endpoint uses evaluator authentication instead of user login.
router.get(
  '/internal/submissions/next',
  evaluatorAuth,
  asyncHandler(c.claimNext)
);


// ======================================================
// 5. STUDENT SUBMISSIONS
// ======================================================

// Submit HTML, CSS, and JavaScript code for an exercise.
router.post(
  '/:exerciseId/submissions',
  authenticate,
  requireRoles('student'),
  [
    id('exerciseId'),
    body('html_code')
      .optional()
      .isString()
      .isLength({ max: 100000 }),
    body('css_code')
      .optional()
      .isString()
      .isLength({ max: 100000 }),
    body('js_code')
      .optional()
      .isString()
      .isLength({ max: 100000 }),
    validate
  ],
  asyncHandler(c.submit)
);

// Get the authenticated student's submission history.
router.get(
  '/:exerciseId/submissions/me',
  authenticate,
  requireRoles('student'),
  [
    id('exerciseId'),
    validate
  ],
  asyncHandler(c.history)
);


// ======================================================
// 6. INTERNAL EVALUATION RESULTS
// ======================================================

// Receive evaluation results from the isolated evaluator.
// The claim token helps verify that the evaluator owns the submission.
router.post(
  '/internal/submissions/:submissionId/evaluation',
  evaluatorAuth,
  [
    id('submissionId'),
    body('claim_token')
      .isString()
      .matches(/^[a-f0-9]{64}$/),
    body('results')
      .isArray({ min: 1, max: 200 }),
    body('results.*.test_case_id')
      .isInt({ min: 1 }),
    body('results.*.passed')
      .isBoolean({ strict: true }),
    body('results.*.actual_output')
      .optional({ nullable: true })
      .isString()
      .isLength({ max: 5000 }),
    body('results.*.feedback')
      .optional({ nullable: true })
      .isString()
      .isLength({ max: 1000 }),
    body('feedback')
      .optional({ nullable: true })
      .isString()
      .isLength({ max: 10000 }),
    validate
  ],
  asyncHandler(c.evaluate)
);


// Export the exercise router.
module.exports = router;
