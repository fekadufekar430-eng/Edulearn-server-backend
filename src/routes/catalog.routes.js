
// Import Express Router and request validation tools.
const router = require('express').Router();
const {
  body,
  param,
  query: queryRule
} = require('express-validator');

// Import middleware used by the routes.
const asyncHandler = require('../utils/async-handler');
const validate = require('../middleware/validate');
const authenticate = require('../middleware/authenticate');
const optionalAuth = require('../middleware/optional-authenticate');
const {
  requireRoles,
  requirePermissions
} = require('../middleware/authorize');

// Import catalog controller functions.
const c = require('../controllers/catalog.controller');

// Reusable validation rule for positive integer IDs in URL parameters.
const id = (name) => param(name).isInt({ min: 1 });


// ======================================================
// 1. COURSE SEARCH
// ======================================================

// Search for courses using a search term.
router.get(
  '/search',
  [
    queryRule('q')
      .isString()
      .trim()
      .isLength({ min: 2, max: 120 }),
    validate
  ],
  asyncHandler(c.search)
);


// ======================================================
// 2. CATEGORY MANAGEMENT
// ======================================================

// Get categories. Authentication is optional.
router.get(
  '/categories',
  optionalAuth,
  asyncHandler(c.categories)
);

// Create a category. Only administrators are allowed.
router.post(
  '/categories',
  authenticate,
  requireRoles('administrator'),
  [
    body('name').trim().isLength({ min: 2, max: 120 }),
    body('slug')
      .optional()
      .trim()
      .isLength({ min: 2, max: 140 }),
    body('parent_category_id')
      .optional({ nullable: true })
      .isInt({ min: 1 }),
    body('description')
      .optional({ nullable: true })
      .isLength({ max: 500 }),
    validate
  ],
  asyncHandler(c.createCategory)
);

// Update an existing category. Only administrators are allowed.
router.patch(
  '/categories/:categoryId',
  authenticate,
  requireRoles('administrator'),
  [
    id('categoryId'),
    body('name')
      .optional()
      .trim()
      .isLength({ min: 2, max: 120 }),
    body('slug')
      .optional()
      .trim()
      .isLength({ min: 2, max: 140 }),
    body('description')
      .optional({ nullable: true })
      .isLength({ max: 500 }),
    body('is_active')
      .optional()
      .isBoolean({ strict: true }),
    validate
  ],
  asyncHandler(c.updateCategory)
);

// Delete a category. Only administrators are allowed.
router.delete(
  '/categories/:categoryId',
  authenticate,
  requireRoles('administrator'),
  [
    id('categoryId'),
    validate
  ],
  asyncHandler(c.deleteCategory)
);


// ======================================================
// 3. COURSE MANAGEMENT
// ======================================================

// Get the list of courses. Authentication is optional.
router.get(
  '/courses',
  optionalAuth,
  [
    queryRule('limit')
      .optional()
      .isInt({ min: 1, max: 100 }),
    queryRule('offset')
      .optional()
      .isInt({ min: 0 }),
    queryRule('level')
      .optional()
      .isIn(['beginner', 'intermediate', 'advanced']),
    validate
  ],
  asyncHandler(c.courses)
);

// Get courses created or managed by the authenticated instructor.
router.get(
  '/courses/mine',
  authenticate,
  requireRoles('instructor', 'administrator'),
  asyncHandler(c.myCourses)
);

// Create a new course. The user must have course.create permission.
router.post(
  '/courses',
  authenticate,
  requirePermissions('course.create'),
  [
    body('title')
      .trim()
      .isLength({ min: 3, max: 200 }),
    body('slug')
      .optional()
      .trim()
      .isLength({ min: 3, max: 220 }),
    body('instructor_id')
      .optional()
      .isInt({ min: 1 }),
    body('category_id')
      .optional({ nullable: true })
      .isInt({ min: 1 }),
    body('short_description')
      .optional({ nullable: true })
      .isLength({ max: 500 }),
    body('description')
      .optional({ nullable: true })
      .isString()
      .isLength({ max: 50000 }),
    body('level')
      .optional()
      .isIn(['beginner', 'intermediate', 'advanced']),
    body('language_code')
      .optional()
      .isLength({ min: 2, max: 10 }),
    body('thumbnail_url')
      .optional({ nullable: true })
      .isURL({ require_protocol: true })
      .isLength({ max: 500 }),
    body('estimated_duration_minutes')
      .optional({ nullable: true })
      .isInt({ min: 1 }),
    body('objectives')
      .optional()
      .isArray({ max: 30 }),
    body('objectives.*')
      .if(body('objectives').exists())
      .isString()
      .trim()
      .isLength({ min: 1, max: 500 }),
    validate
  ],
  asyncHandler(c.createCourse)
);

// Get one course using its ID.
router.get(
  '/courses/:courseId',
  optionalAuth,
  [
    id('courseId'),
    validate
  ],
  asyncHandler(c.course)
);

// Update an existing course. The service must verify course ownership.
router.patch(
  '/courses/:courseId',
  authenticate,
  requirePermissions('course.manage.own'),
  [
    id('courseId'),
    body('category_id')
      .optional({ nullable: true })
      .isInt({ min: 1 }),
    body('title')
      .optional()
      .trim()
      .isLength({ min: 3, max: 200 }),
    body('slug')
      .optional()
      .trim()
      .isLength({ min: 3, max: 220 }),
    body('short_description')
      .optional({ nullable: true })
      .isLength({ max: 500 }),
    body('description')
      .optional({ nullable: true })
      .isString()
      .isLength({ max: 50000 }),
    body('level')
      .optional()
      .isIn(['beginner', 'intermediate', 'advanced']),
    body('language_code')
      .optional()
      .isLength({ min: 2, max: 10 }),
    body('thumbnail_url')
      .optional({ nullable: true })
      .isURL({ require_protocol: true })
      .isLength({ max: 500 }),
    body('estimated_duration_minutes')
      .optional({ nullable: true })
      .isInt({ min: 1 }),
    body('objectives')
      .optional()
      .isArray({ max: 30 }),
    body('objectives.*')
      .if(body('objectives').exists())
      .isString()
      .trim()
      .isLength({ min: 1, max: 500 }),
    validate
  ],
  asyncHandler(c.updateCourse)
);

// Publish a course after checking the user's permission and course ownership.
router.post(
  '/courses/:courseId/publish',
  authenticate,
  requirePermissions('course.manage.own'),
  [
    id('courseId'),
    validate
  ],
  asyncHandler(c.publishCourse)
);

// Archive a course.
router.post(
  '/courses/:courseId/archive',
  authenticate,
  requirePermissions('course.manage.own'),
  [
    id('courseId'),
    validate
  ],
  asyncHandler(c.archiveCourse)
);

// Get all modules belonging to a course.
router.get(
  '/courses/:courseId/modules',
  optionalAuth,
  [
    id('courseId'),
    validate
  ],
  asyncHandler(c.modules)
);


// ======================================================
// 4. MODULE MANAGEMENT
// ======================================================

// Create a module inside a course.
router.post(
  '/modules',
  authenticate,
  requirePermissions('learning_content.manage.own'),
  [
    body('course_id').isInt({ min: 1 }),
    body('title')
      .trim()
      .isLength({ min: 2, max: 200 }),
    body('description')
      .optional({ nullable: true })
      .isLength({ max: 1000 }),
    body('position')
      .optional()
      .isInt({ min: 1 }),
    body('status')
      .optional()
      .isIn(['draft', 'published']),
    validate
  ],
  asyncHandler(c.createModule)
);

// Update an existing module.
router.patch(
  '/modules/:moduleId',
  authenticate,
  requirePermissions('learning_content.manage.own'),
  [
    id('moduleId'),
    body('title')
      .optional()
      .trim()
      .isLength({ min: 2, max: 200 }),
    body('description')
      .optional({ nullable: true })
      .isLength({ max: 1000 }),
    body('position')
      .optional()
      .isInt({ min: 1 }),
    body('status')
      .optional()
      .isIn(['draft', 'published']),
    validate
  ],
  asyncHandler(c.updateModule)
);

// Delete a module.
router.delete(
  '/modules/:moduleId',
  authenticate,
  requirePermissions('learning_content.manage.own'),
  [
    id('moduleId'),
    validate
  ],
  asyncHandler(c.deleteModule)
);

// Get lessons belonging to a module.
router.get(
  '/modules/:moduleId/lessons',
  optionalAuth,
  [
    id('moduleId'),
    validate
  ],
  asyncHandler(c.lessons)
);


// ======================================================
// 5. LESSON MANAGEMENT
// ======================================================

// Create a lesson inside a module.
router.post(
  '/lessons',
  authenticate,
  requirePermissions('learning_content.manage.own'),
  [
    body('module_id').isInt({ min: 1 }),
    body('title')
      .trim()
      .isLength({ min: 2, max: 200 }),
    body('content_type')
      .optional()
      .isIn(['text', 'video', 'interactive']),
    body('content_html')
      .optional({ nullable: true })
      .isString()
      .isLength({ max: 100000 }),
    body('video_url')
      .optional({ nullable: true })
      .isURL({ require_protocol: true })
      .isLength({ max: 500 }),
    body('estimated_minutes')
      .optional({ nullable: true })
      .isInt({ min: 1, max: 10000 }),
    body('position')
      .optional()
      .isInt({ min: 1 }),
    body('is_preview')
      .optional()
      .isBoolean({ strict: true }),
    body('status')
      .optional()
      .isIn(['draft', 'published']),
    validate
  ],
  asyncHandler(c.createLesson)
);

// Get one lesson using its ID.
router.get(
  '/lessons/:lessonId',
  optionalAuth,
  [
    id('lessonId'),
    validate
  ],
  asyncHandler(c.lesson)
);

// Update an existing lesson.
router.patch(
  '/lessons/:lessonId',
  authenticate,
  requirePermissions('learning_content.manage.own'),
  [
    id('lessonId'),
    body('title')
      .optional()
      .trim()
      .isLength({ min: 2, max: 200 }),
    body('content_type')
      .optional()
      .isIn(['text', 'video', 'interactive']),
    body('content_html')
      .optional({ nullable: true })
      .isString()
      .isLength({ max: 100000 }),
    body('video_url')
      .optional({ nullable: true })
      .isURL({ require_protocol: true })
      .isLength({ max: 500 }),
    body('estimated_minutes')
      .optional({ nullable: true })
      .isInt({ min: 1, max: 10000 }),
    body('position')
      .optional()
      .isInt({ min: 1 }),
    body('is_preview')
      .optional()
      .isBoolean({ strict: true }),
    body('status')
      .optional()
      .isIn(['draft', 'published']),
    validate
  ],
  asyncHandler(c.updateLesson)
);

// Delete a lesson.
router.delete(
  '/lessons/:lessonId',
  authenticate,
  requirePermissions('learning_content.manage.own'),
  [
    id('lessonId'),
    validate
  ],
  asyncHandler(c.deleteLesson)
);


// ======================================================
// 6. LESSON MATERIAL MANAGEMENT
// ======================================================

// Add a material link or file reference to a lesson.
router.post(
  '/lessons/:lessonId/materials',
  authenticate,
  requirePermissions('learning_content.manage.own'),
  [
    id('lessonId'),
    body('title')
      .trim()
      .isLength({ min: 1, max: 200 }),
    body('file_url')
      .isURL({ require_protocol: true })
      .isLength({ max: 500 }),
    body('material_type')
      .optional()
      .isIn(['file', 'link', 'image', 'video', 'document']),
    body('mime_type')
      .optional({ nullable: true })
      .isLength({ max: 120 }),
    body('file_size_bytes')
      .optional({ nullable: true })
      .isInt({ min: 0 }),
    body('position')
      .optional()
      .isInt({ min: 1 }),
    validate
  ],
  asyncHandler(c.createMaterial)
);

// Update a lesson material.
router.patch(
  '/lessons/:lessonId/materials/:materialId',
  authenticate,
  requirePermissions('learning_content.manage.own'),
  [
    id('lessonId'),
    id('materialId'),
    body('title')
      .optional()
      .isLength({ min: 1, max: 200 }),
    body('file_url')
      .optional()
      .isURL({ require_protocol: true })
      .isLength({ max: 500 }),
    body('material_type')
      .optional()
      .isIn(['file', 'link', 'image', 'video', 'document']),
    body('mime_type')
      .optional({ nullable: true })
      .isLength({ max: 120 }),
    body('file_size_bytes')
      .optional({ nullable: true })
      .isInt({ min: 0 }),
    body('position')
      .optional()
      .isInt({ min: 1 }),
    validate
  ],
  asyncHandler(c.updateMaterial)
);

// Delete a lesson material.
router.delete(
  '/lessons/:lessonId/materials/:materialId',
  authenticate,
  requirePermissions('learning_content.manage.own'),
  [
    id('lessonId'),
    id('materialId'),
    validate
  ],
  asyncHandler(c.deleteMaterial)
);


// ======================================================
// 7. LESSON CODE EXAMPLE MANAGEMENT
// ======================================================

// Add an HTML, CSS, or JavaScript example to a lesson.
router.post(
  '/lessons/:lessonId/examples',
  authenticate,
  requirePermissions('learning_content.manage.own'),
  [
    id('lessonId'),
    body('title')
      .trim()
      .isLength({ min: 1, max: 200 }),
    body('description')
      .optional({ nullable: true })
      .isLength({ max: 1000 }),
    body('html_code')
      .optional({ nullable: true })
      .isString()
      .isLength({ max: 100000 }),
    body('css_code')
      .optional({ nullable: true })
      .isString()
      .isLength({ max: 100000 }),
    body('js_code')
      .optional({ nullable: true })
      .isString()
      .isLength({ max: 100000 }),
    body('is_runnable')
      .optional()
      .isBoolean({ strict: true }),
    body('position')
      .optional()
      .isInt({ min: 1 }),
    validate
  ],
  asyncHandler(c.createExample)
);

// Update an existing lesson code example.
router.patch(
  '/lessons/:lessonId/examples/:exampleId',
  authenticate,
  requirePermissions('learning_content.manage.own'),
  [
    id('lessonId'),
    id('exampleId'),
    body('title')
      .optional()
      .isLength({ min: 1, max: 200 }),
    body('description')
      .optional({ nullable: true })
      .isLength({ max: 1000 }),
    body('html_code')
      .optional({ nullable: true })
      .isString()
      .isLength({ max: 100000 }),
    body('css_code')
      .optional({ nullable: true })
      .isString()
      .isLength({ max: 100000 }),
    body('js_code')
      .optional({ nullable: true })
      .isString()
      .isLength({ max: 100000 }),
    body('is_runnable')
      .optional()
      .isBoolean({ strict: true }),
    body('position')
      .optional()
      .isInt({ min: 1 }),
    validate
  ],
  asyncHandler(c.updateExample)
);

// Delete a lesson code example.
router.delete(
  '/lessons/:lessonId/examples/:exampleId',
  authenticate,
  requirePermissions('learning_content.manage.own'),
  [
    id('lessonId'),
    id('exampleId'),
    validate
  ],
  asyncHandler(c.deleteExample)
);


// Export the router so it can be mounted in the main Express application.
module.exports = router;
