
const router = require('express').Router();
const { body, param } = require('express-validator');

const authenticate = require('../middleware/authenticate');
const { requireRoles } = require('../middleware/authorize');
const validate = require('../middleware/validate');
const asyncHandler = require('../utils/async-handler');
const c = require('../controllers/learning.controller');

// Reusable validation rule for positive integer IDs.
// toInt() converts the validated parameter into an integer.
const id = (name) =>
  param(name)
    .isInt({ min: 1 })
    .toInt();

// Require authentication for every route in this router.
router.use(authenticate);


// ======================================================
// 1. STUDENT DASHBOARD
// ======================================================

// Get learning dashboard information for the logged-in student.
router.get(
  '/dashboard',
  requireRoles('student'),
  asyncHandler(c.dashboard)
);


// ======================================================
// 2. COURSE ENROLLMENT
// ======================================================

// Enroll the logged-in student in a course.
router.post(
  '/courses/:courseId/enroll',
  requireRoles('student'),
  [
    id('courseId'),
    validate
  ],
  asyncHandler(c.enroll)
);

// Get all course enrollments belonging to the logged-in student.
router.get(
  '/enrollments/me',
  requireRoles('student'),
  asyncHandler(c.mine)
);


// ======================================================
// 3. SECURE LESSON MATERIAL DOWNLOAD
// ======================================================

// Download lesson materials after checking access permissions.
router.get(
  '/materials/:materialId/download',
  [
    id('materialId'),
    validate
  ],
  asyncHandler(c.downloadMaterial)
);


// ======================================================
// 4. COURSE ENROLLMENT MANAGEMENT
// ======================================================

// Get students enrolled in a course.
// Access is restricted to instructors and administrators.
router.get(
  '/courses/:courseId/enrollments',
  requireRoles('instructor', 'administrator'),
  [
    id('courseId'),
    validate
  ],
  asyncHandler(c.courseEnrollments)
);

// Get a specific enrollment.
router.get(
  '/enrollments/:enrollmentId',
  [
    id('enrollmentId'),
    validate
  ],
  asyncHandler(c.getEnrollment)
);


// ======================================================
// 5. STUDENT LESSON PROGRESS
// ======================================================

// Update the logged-in student's progress for a lesson.
router.put(
  '/enrollments/:enrollmentId/lessons/:lessonId/progress',
  requireRoles('student'),
  [
    id('enrollmentId'),
    id('lessonId'),
    body('status')
      .isIn(['in_progress', 'completed']),
    validate
  ],
  asyncHandler(c.progress)
);


// Export the learning router.
module.exports = router;
