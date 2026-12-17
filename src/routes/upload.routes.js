
const router = require('express').Router();

const authenticate = require('../middleware/authenticate');

const {
  requirePermissions
} = require('../middleware/authorize');

const upload = require('../middleware/upload.middleware');
const asyncHandler = require('../utils/async-handler');
const controller = require('../controllers/upload.controller');


// ======================================================
// 1. USER AVATAR UPLOAD
// ======================================================

// Upload a profile picture for the logged-in user.
// The uploaded file must use the field name "file".
router.post(
  '/avatar',
  authenticate,
  ...upload.single('file'),
  asyncHandler(controller.uploadAvatar)
);


// ======================================================
// 2. COURSE THUMBNAIL UPLOAD
// ======================================================

// Upload or update a course thumbnail.
// The user must have permission to manage the course.
router.post(
  '/courses/:courseId/thumbnail',
  authenticate,
  requirePermissions('course.manage.own'),
  ...upload.single('file'),
  asyncHandler(controller.uploadCourseThumbnail)
);


// ======================================================
// 3. LESSON MATERIAL UPLOAD
// ======================================================

// Upload learning materials for a lesson.
// The user must have permission to manage learning content.
router.post(
  '/lessons/:lessonId/materials',
  authenticate,
  requirePermissions('learning_content.manage.own'),
  ...upload.single('file'),
  asyncHandler(controller.uploadLessonMaterial)
);


// Export the upload router.
module.exports = router;

