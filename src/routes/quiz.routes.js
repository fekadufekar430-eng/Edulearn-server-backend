
const router = require('express').Router();
const { body, param } = require('express-validator');

const asyncHandler = require('../utils/async-handler');
const validate = require('../middleware/validate');
const authenticate = require('../middleware/authenticate');

const {
  requireRoles,
  requirePermissions
} = require('../middleware/authorize');

const c = require('../controllers/quiz.controller');

// Reusable validation rule for positive integer IDs.
const id = (name) => param(name).isInt({ min: 1 });


// ======================================================
// 1. QUIZ MANAGEMENT
// ======================================================

// Create a new quiz.
router.post(
  '/',
  authenticate,
  requirePermissions('assessment.manage.own'),
  [
    body('course_id').isInt({ min: 1 }),
    body('lesson_id')
      .optional({ nullable: true })
      .isInt({ min: 1 }),
    body('title')
      .trim()
      .isLength({ min: 2, max: 200 }),
    body('description')
      .optional({ nullable: true })
      .isLength({ max: 1000 }),
    body('is_final_assessment')
      .optional()
      .isBoolean({ strict: true }),
    body('time_limit_minutes')
      .optional({ nullable: true })
      .isInt({ min: 1, max: 600 }),
    body('passing_percentage')
      .optional()
      .isFloat({ min: 0, max: 100 }),
    body('max_attempts')
      .optional({ nullable: true })
      .isInt({ min: 1, max: 100 }),
    body('shuffle_questions')
      .optional()
      .isBoolean({ strict: true }),
    validate
  ],
  asyncHandler(c.create)
);

// Update an existing quiz.
router.patch(
  '/:quizId',
  authenticate,
  requirePermissions('assessment.manage.own'),
  [
    id('quizId'),
    body('lesson_id')
      .optional({ nullable: true })
      .isInt({ min: 1 }),
    body('title')
      .optional()
      .trim()
      .isLength({ min: 2, max: 200 }),
    body('description')
      .optional({ nullable: true })
      .isLength({ max: 1000 }),
    body('is_final_assessment')
      .optional()
      .isBoolean({ strict: true }),
    body('time_limit_minutes')
      .optional({ nullable: true })
      .isInt({ min: 1, max: 600 }),
    body('passing_percentage')
      .optional()
      .isFloat({ min: 0, max: 100 }),
    body('max_attempts')
      .optional({ nullable: true })
      .isInt({ min: 1, max: 100 }),
    body('shuffle_questions')
      .optional()
      .isBoolean({ strict: true }),
    body('status')
      .optional()
      .isIn(['draft', 'published', 'archived']),
    validate
  ],
  asyncHandler(c.update)
);

// Delete a quiz.
router.delete(
  '/:quizId',
  authenticate,
  requirePermissions('assessment.manage.own'),
  [
    id('quizId'),
    validate
  ],
  asyncHandler(c.remove)
);

// Get quiz details for instructors managing the quiz.
router.get(
  '/:quizId/manage',
  authenticate,
  requirePermissions('assessment.manage.own'),
  [
    id('quizId'),
    validate
  ],
  asyncHandler(c.manageGet)
);


// ======================================================
// 2. QUIZ QUESTION MANAGEMENT
// ======================================================

// Add a question to a quiz.
router.post(
  '/:quizId/questions',
  authenticate,
  requirePermissions('assessment.manage.own'),
  [
    id('quizId'),
    body('question_text')
      .isString()
      .notEmpty(),
    body('question_type')
      .optional()
      .isIn([
        'single_choice',
        'multiple_choice',
        'true_false',
        'short_answer'
      ]),
    body('points')
      .optional()
      .isFloat({ min: 0.01, max: 9999.99 }),
    body('options')
      .optional()
      .isArray({ max: 20 }),
    body('options.*.option_text')
      .if(body('options').exists())
      .isString()
      .trim()
      .isLength({ min: 1, max: 1000 }),
    body('options.*.is_correct')
      .if(body('options').exists())
      .isBoolean({ strict: true }),
    validate
  ],
  asyncHandler(c.addQuestion)
);

// Update an existing question.
router.patch(
  '/questions/:questionId',
  authenticate,
  requirePermissions('assessment.manage.own'),
  [
    id('questionId'),
    body('question_text')
      .optional()
      .isString()
      .notEmpty(),
    body('question_type')
      .optional()
      .isIn([
        'single_choice',
        'multiple_choice',
        'true_false',
        'short_answer'
      ]),
    body('points')
      .optional()
      .isFloat({ min: 0.01, max: 9999.99 }),
    body('explanation')
      .optional({ nullable: true })
      .isString(),
    body('position')
      .optional()
      .isInt({ min: 1 }),
    body('options')
      .optional()
      .isArray({ max: 20 }),
    body('options.*.option_text')
      .if(body('options').exists())
      .isString()
      .trim()
      .isLength({ min: 1, max: 1000 }),
    body('options.*.is_correct')
      .if(body('options').exists())
      .isBoolean({ strict: true }),
    validate
  ],
  asyncHandler(c.updateQuestion)
);

// Delete a question.
router.delete(
  '/questions/:questionId',
  authenticate,
  requirePermissions('assessment.manage.own'),
  [
    id('questionId'),
    validate
  ],
  asyncHandler(c.deleteQuestion)
);


// ======================================================
// 3. STUDENT QUIZ ACCESS
// ======================================================

// Get a quiz for a student to take.
router.get(
  '/:quizId',
  authenticate,
  requireRoles('student'),
  [
    id('quizId'),
    validate
  ],
  asyncHandler(c.get)
);

// Start a new quiz attempt.
router.post(
  '/:quizId/attempts',
  authenticate,
  requireRoles('student'),
  [
    id('quizId'),
    validate
  ],
  asyncHandler(c.start)
);

// Get the logged-in student's attempts for a quiz.
router.get(
  '/:quizId/attempts/me',
  authenticate,
  requireRoles('student'),
  [
    id('quizId'),
    validate
  ],
  asyncHandler(c.attempts)
);


// ======================================================
// 4. QUIZ SUBMISSION
// ======================================================

// Submit the student's answers for an attempt.
router.post(
  '/attempts/:attemptId/submit',
  authenticate,
  requireRoles('student'),
  [
    id('attemptId'),
    body('answers').isArray(),
    validate
  ],
  asyncHandler(c.submit)
);


// ======================================================
// 5. MANUAL GRADING
// ======================================================

// Allow an authorized instructor to grade submitted answers.
router.post(
  '/attempts/:attemptId/grade',
  authenticate,
  requirePermissions('assessment.manage.own'),
  [
    id('attemptId'),
    body('grades').isArray({ min: 1 }),
    body('grades.*.answer_id').isInt({ min: 1 }),
    body('grades.*.points_awarded').isFloat({ min: 0 }),
    body('grades.*.is_correct').isBoolean({ strict: true }),
    validate
  ],
  asyncHandler(c.grade)
);


// Export the quiz router.
module.exports = router;
