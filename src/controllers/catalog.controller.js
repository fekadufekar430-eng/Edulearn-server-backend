
'use strict';

/*
|--------------------------------------------------------------------------
| Catalog Controller
|--------------------------------------------------------------------------
|
| This controller handles all HTTP requests related to the EduLearn
| course catalog.
|
| Responsibilities:
| - Search courses.
| - Manage course categories.
| - Create, update, publish, and archive courses.
| - Manage course modules.
| - Manage lessons.
| - Manage lesson materials.
| - Manage lesson code examples.
|
| The controller handles HTTP requests and responses.
| Business logic and database operations are handled by catalog.service.js.
|
|--------------------------------------------------------------------------
*/

const service = require('../services/catalog.service');


// ============================================================================
// 1. COURSE SEARCH
// ============================================================================

/**
 * Search courses in the catalog.
 *
 * @route GET /api/catalog/search
 * @access Public
 *
 * @param {Object} req.query.q - Search keyword.
 * @param {Object} req.query - Additional search filters and pagination.
 *
 * @returns {Object} Matching courses.
 */
exports.search = async (req, res) => {
  const data = await service.searchCatalog(
    req.query.q,
    req.query
  );

  res.json({
    success: true,
    data
  });
};


// ============================================================================
// 2. CATEGORY MANAGEMENT
// ============================================================================

/**
 * Retrieve the list of course categories.
 *
 * Administrators can also view inactive categories.
 *
 * @route GET /api/categories
 * @access Public / Administrator
 *
 * @returns {Object} List of categories.
 */
exports.categories = async (req, res) => {
  const data = await service.listCategories({
    includeInactive: req.user?.role_key === 'administrator'
  });

  res.json({
    success: true,
    data
  });
};


/**
 * Create a new course category.
 *
 * @route POST /api/categories
 * @access Administrator
 *
 * @param {Object} req.body - Category information.
 * @param {Object} req.user - Authenticated administrator.
 *
 * @returns {Object} Newly created category.
 */
exports.createCategory = async (req, res) => {
  const data = await service.createCategory(
    req.body,
    req.user
  );

  res.status(201).json({
    success: true,
    message: 'Category created.',
    data
  });
};


/**
 * Update an existing course category.
 *
 * @route PUT /api/categories/:categoryId
 * @access Administrator
 *
 * @param {string} req.params.categoryId - Category ID.
 * @param {Object} req.body - Updated category information.
 *
 * @returns {Object} Updated category.
 */
exports.updateCategory = async (req, res) => {
  const data = await service.updateCategory(
    req.params.categoryId,
    req.body,
    req.user
  );

  res.json({
    success: true,
    message: 'Category updated.',
    data
  });
};


/**
 * Delete a course category.
 *
 * @route DELETE /api/categories/:categoryId
 * @access Administrator
 *
 * @param {string} req.params.categoryId - Category ID.
 *
 * @returns {Object} Deletion result.
 */
exports.deleteCategory = async (req, res) => {
  const data = await service.deleteCategory(
    req.params.categoryId,
    req.user
  );

  res.json({
    success: true,
    data
  });
};


// ============================================================================
// 3. COURSE MANAGEMENT
// ============================================================================

/**
 * Retrieve courses from the catalog.
 *
 * Supports query filters, sorting, and pagination.
 *
 * @route GET /api/courses
 * @access Public / Authenticated users
 *
 * @param {Object} req.query - Course filters and pagination parameters.
 * @param {Object|null} req.user - Authenticated user or null.
 *
 * @returns {Object} List of courses.
 */
exports.courses = async (req, res) => {
  const data = await service.listCourses(
    req.query,
    req.user || null
  );

  res.json({
    success: true,
    data
  });
};


/**
 * Retrieve courses belonging to the authenticated user.
 *
 * The mine parameter instructs the service to return the user's
 * own courses.
 *
 * @route GET /api/courses/my-courses
 * @access Authenticated users
 *
 * @returns {Object} List of the user's courses.
 */
exports.myCourses = async (req, res) => {
  const data = await service.listCourses(
    {
      ...req.query,
      mine: 'true'
    },
    req.user
  );

  res.json({
    success: true,
    data
  });
};


/**
 * Retrieve a single course by its ID.
 *
 * @route GET /api/courses/:courseId
 * @access Public / Authenticated users
 *
 * @param {string} req.params.courseId - Course ID.
 *
 * @returns {Object} Course details.
 */
exports.course = async (req, res) => {
  const data = await service.getCourse(
    req.params.courseId,
    req.user || null
  );

  res.json({
    success: true,
    data
  });
};


/**
 * Create a new course.
 *
 * The request object is passed to the service for audit logging
 * and other request-related operations.
 *
 * @route POST /api/courses
 * @access Instructor / Administrator
 *
 * @param {Object} req.body - Course information.
 * @param {Object} req.user - Authenticated user.
 *
 * @returns {Object} Newly created course.
 */
exports.createCourse = async (req, res) => {
  const data = await service.createCourse(
    req.body,
    req.user,
    req
  );

  res.status(201).json({
    success: true,
    message: 'Course created.',
    data
  });
};


/**
 * Update an existing course.
 *
 * @route PUT /api/courses/:courseId
 * @access Course owner / Administrator
 *
 * @param {string} req.params.courseId - Course ID.
 * @param {Object} req.body - Updated course information.
 *
 * @returns {Object} Updated course.
 */
exports.updateCourse = async (req, res) => {
  const data = await service.updateCourse(
    req.params.courseId,
    req.body,
    req.user,
    req
  );

  res.json({
    success: true,
    message: 'Course updated.',
    data
  });
};


/**
 * Update the publication status of a course.
 *
 * The service is responsible for checking publication requirements,
 * permissions, and course ownership.
 *
 * @route PATCH /api/courses/:courseId/publish
 * @access Instructor / Administrator
 *
 * @param {string} req.params.courseId - Course ID.
 *
 * @returns {Object} Updated publication status.
 */
exports.publishCourse = async (req, res) => {
  const data = await service.publishCourse(
    req.params.courseId,
    req.user,
    req
  );

  res.json({
    success: true,
    message: 'Course publication status updated.',
    data
  });
};


/**
 * Archive an existing course.
 *
 * @route PATCH /api/courses/:courseId/archive
 * @access Course owner / Administrator
 *
 * @param {string} req.params.courseId - Course ID.
 *
 * @returns {Object} Archive operation result.
 */
exports.archiveCourse = async (req, res) => {
  const data = await service.archiveCourse(
    req.params.courseId,
    req.user,
    req
  );

  res.json({
    success: true,
    message: 'Course archived.',
    data
  });
};


// ============================================================================
// 4. MODULE MANAGEMENT
// ============================================================================

/**
 * Retrieve all modules belonging to a course.
 *
 * @route GET /api/courses/:courseId/modules
 * @access Public / Authenticated users
 *
 * @param {string} req.params.courseId - Course ID.
 *
 * @returns {Object} List of course modules.
 */
exports.modules = async (req, res) => {
  const data = await service.listModules(
    req.params.courseId,
    req.user || null
  );

  res.json({
    success: true,
    data
  });
};


/**
 * Create a new module inside a course.
 *
 * The course ID and module information are provided in the request body.
 *
 * @route POST /api/modules
 * @access Instructor / Administrator
 *
 * @param {Object} req.body - Module information.
 *
 * @returns {Object} Newly created module.
 */
exports.createModule = async (req, res) => {
  const data = await service.createModule(
    req.body,
    req.user
  );

  res.status(201).json({
    success: true,
    message: 'Module created.',
    data
  });
};


/**
 * Update an existing course module.
 *
 * @route PUT /api/modules/:moduleId
 * @access Course owner / Administrator
 *
 * @param {string} req.params.moduleId - Module ID.
 * @param {Object} req.body - Updated module information.
 *
 * @returns {Object} Updated module.
 */
exports.updateModule = async (req, res) => {
  const data = await service.updateModule(
    req.params.moduleId,
    req.body,
    req.user
  );

  res.json({
    success: true,
    data
  });
};


/**
 * Delete a course module.
 *
 * @route DELETE /api/modules/:moduleId
 * @access Course owner / Administrator
 *
 * @param {string} req.params.moduleId - Module ID.
 *
 * @returns {Object} Deletion result.
 */
exports.deleteModule = async (req, res) => {
  const data = await service.deleteModule(
    req.params.moduleId,
    req.user
  );

  res.json({
    success: true,
    data
  });
};


// ============================================================================
// 5. LESSON MANAGEMENT
// ============================================================================

/**
 * Retrieve all lessons belonging to a module.
 *
 * @route GET /api/modules/:moduleId/lessons
 * @access Public / Authenticated users
 *
 * @param {string} req.params.moduleId - Module ID.
 *
 * @returns {Object} List of lessons.
 */
exports.lessons = async (req, res) => {
  const data = await service.listLessons(
    req.params.moduleId,
    req.user || null
  );

  res.json({
    success: true,
    data
  });
};


/**
 * Retrieve a single lesson by its ID.
 *
 * @route GET /api/lessons/:lessonId
 * @access Public / Authenticated users
 *
 * @param {string} req.params.lessonId - Lesson ID.
 *
 * @returns {Object} Lesson details.
 */
exports.lesson = async (req, res) => {
  const data = await service.getLesson(
    req.params.lessonId,
    req.user || null
  );

  res.json({
    success: true,
    data
  });
};


/**
 * Create a new lesson inside a module.
 *
 * @route POST /api/lessons
 * @access Instructor / Administrator
 *
 * @param {Object} req.body - Lesson information.
 *
 * @returns {Object} Newly created lesson.
 */
exports.createLesson = async (req, res) => {
  const data = await service.createLesson(
    req.body,
    req.user
  );

  res.status(201).json({
    success: true,
    data
  });
};


/**
 * Update an existing lesson.
 *
 * @route PUT /api/lessons/:lessonId
 * @access Course owner / Administrator
 *
 * @param {string} req.params.lessonId - Lesson ID.
 * @param {Object} req.body - Updated lesson information.
 *
 * @returns {Object} Updated lesson.
 */
exports.updateLesson = async (req, res) => {
  const data = await service.updateLesson(
    req.params.lessonId,
    req.body,
    req.user
  );

  res.json({
    success: true,
    data
  });
};


/**
 * Delete a lesson.
 *
 * @route DELETE /api/lessons/:lessonId
 * @access Course owner / Administrator
 *
 * @param {string} req.params.lessonId - Lesson ID.
 *
 * @returns {Object} Deletion result.
 */
exports.deleteLesson = async (req, res) => {
  const data = await service.deleteLesson(
    req.params.lessonId,
    req.user
  );

  res.json({
    success: true,
    data
  });
};


// ============================================================================
// 6. LESSON MATERIAL MANAGEMENT
// ============================================================================

/**
 * Create a learning material for a lesson.
 *
 * Examples include PDF documents, images, and other learning resources.
 *
 * @route POST /api/lessons/:lessonId/materials
 * @access Instructor / Administrator
 *
 * @param {string} req.params.lessonId - Lesson ID.
 * @param {Object} req.body - Material information.
 *
 * @returns {Object} Newly created material.
 */
exports.createMaterial = async (req, res) => {
  const data = await service.manageLessonChild(
    'material',
    req.params.lessonId,
    req.body,
    req.user
  );

  res.status(201).json({
    success: true,
    data
  });
};


/**
 * Update an existing lesson material.
 *
 * @route PUT /api/lessons/:lessonId/materials/:materialId
 * @access Instructor / Administrator
 *
 * @param {string} req.params.lessonId - Lesson ID.
 * @param {string} req.params.materialId - Material ID.
 * @param {Object} req.body - Updated material information.
 *
 * @returns {Object} Updated material.
 */
exports.updateMaterial = async (req, res) => {
  const data = await service.manageLessonChild(
    'material',
    req.params.lessonId,
    req.body,
    req.user,
    req.params.materialId
  );

  res.json({
    success: true,
    data
  });
};


/**
 * Delete a lesson material.
 *
 * A null payload indicates that this operation is a deletion.
 *
 * @route DELETE /api/lessons/:lessonId/materials/:materialId
 * @access Instructor / Administrator
 *
 * @param {string} req.params.lessonId - Lesson ID.
 * @param {string} req.params.materialId - Material ID.
 *
 * @returns {Object} Deletion result.
 */
exports.deleteMaterial = async (req, res) => {
  const data = await service.manageLessonChild(
    'material',
    req.params.lessonId,
    null,
    req.user,
    req.params.materialId
  );

  res.json({
    success: true,
    data
  });
};


// ============================================================================
// 7. LESSON EXAMPLE MANAGEMENT
// ============================================================================

/**
 * Create a code example for a lesson.
 *
 * Examples may contain HTML, CSS, JavaScript, or other lesson-related code.
 *
 * @route POST /api/lessons/:lessonId/examples
 * @access Instructor / Administrator
 *
 * @param {string} req.params.lessonId - Lesson ID.
 * @param {Object} req.body - Example information.
 *
 * @returns {Object} Newly created example.
 */
exports.createExample = async (req, res) => {
  const data = await service.manageLessonChild(
    'example',
    req.params.lessonId,
    req.body,
    req.user
  );

  res.status(201).json({
    success: true,
    data
  });
};


/**
 * Update an existing lesson code example.
 *
 * @route PUT /api/lessons/:lessonId/examples/:exampleId
 * @access Instructor / Administrator
 *
 * @param {string} req.params.lessonId - Lesson ID.
 * @param {string} req.params.exampleId - Example ID.
 * @param {Object} req.body - Updated example information.
 *
 * @returns {Object} Updated example.
 */
exports.updateExample = async (req, res) => {
  const data = await service.manageLessonChild(
    'example',
    req.params.lessonId,
    req.body,
    req.user,
    req.params.exampleId
  );

  res.json({
    success: true,
    data
  });
};


/**
 * Delete a lesson code example.
 *
 * A null payload indicates that this operation is a deletion.
 *
 * @route DELETE /api/lessons/:lessonId/examples/:exampleId
 * @access Instructor / Administrator
 *
 * @param {string} req.params.lessonId - Lesson ID.
 * @param {string} req.params.exampleId - Example ID.
 *
 * @returns {Object} Deletion result.
 */
exports.deleteExample = async (req, res) => {
  const data = await service.manageLessonChild(
    'example',
    req.params.lessonId,
    null,
    req.user,
    req.params.exampleId
  );

  res.json({
    success: true,
    data
  });
};
