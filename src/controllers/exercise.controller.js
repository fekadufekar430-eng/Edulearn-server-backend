
const service = require('../services/exercise.service');

/**
 * Retrieve all exercises belonging to a specific lesson.
 *
 * @route GET /api/exercises/lessons/:lessonId
 * @access Authenticated user
 */
exports.listForLesson = async (req, res) => {
  // Pass the lesson ID and authenticated user to the exercise service.
  const data = await service.listForLesson(
    req.params.lessonId,
    req.user
  );

  // Return the exercises associated with the lesson.
  return res.json({
    success: true,
    data
  });
};

/**
 * Retrieve a specific exercise by its ID.
 *
 * Non-student users may access hidden exercise details.
 *
 * @route GET /api/exercises/:exerciseId
 * @access Authenticated user
 */
exports.get = async (req, res) => {
  // Allow non-student roles to request hidden exercise information.
  const includeHidden = req.user?.role_key !== 'student';

  // Retrieve the exercise using its ID, user information, and visibility option.
  const data = await service.getById(
    req.params.exerciseId,
    req.user,
    includeHidden
  );

  // Return the requested exercise.
  return res.json({
    success: true,
    data
  });
};

/**
 * Create a new exercise.
 *
 * @route POST /api/exercises
 * @access Authorized instructor or administrator
 */
exports.create = async (req, res) => {
  // Pass the exercise details and authenticated user to the service.
  const data = await service.create(
    req.body,
    req.user
  );

  // Return HTTP 201 because a new exercise has been created.
  return res.status(201).json({
    success: true,
    data
  });
};

/**
 * Update an existing exercise.
 *
 * @route PATCH /api/exercises/:exerciseId
 * @access Authorized instructor or administrator
 */
exports.update = async (req, res) => {
  // Pass the exercise ID, updated data, and authenticated user.
  const data = await service.update(
    req.params.exerciseId,
    req.body,
    req.user
  );

  // Return the updated exercise.
  return res.json({
    success: true,
    data
  });
};

/**
 * Delete an exercise.
 *
 * @route DELETE /api/exercises/:exerciseId
 * @access Authorized instructor or administrator
 */
exports.remove = async (req, res) => {
  // Request deletion of the specified exercise.
  const data = await service.deleteExercise(
    req.params.exerciseId,
    req.user
  );

  // Return the deletion result.
  return res.json({
    success: true,
    data
  });
};

/**
 * Add a test case to an exercise.
 *
 * @route POST /api/exercises/:exerciseId/test-cases
 * @access Authorized instructor or administrator
 */
exports.addTestCase = async (req, res) => {
  // Pass the exercise ID, test case details, and authenticated user.
  const data = await service.addTestCase(
    req.params.exerciseId,
    req.body,
    req.user
  );

  // Return HTTP 201 because a new test case has been created.
  return res.status(201).json({
    success: true,
    data
  });
};

/**
 * Submit a student's solution for an exercise.
 *
 * @route POST /api/exercises/:exerciseId/submissions
 * @access Authenticated student
 */
exports.submit = async (req, res) => {
  // Store the submitted solution and request its evaluation workflow.
  const data = await service.submit(
    req.params.exerciseId,
    req.body,
    req.user
  );

  // Return HTTP 201 because a new submission has been recorded.
  return res.status(201).json({
    success: true,
    message: 'Submission received.',
    data
  });
};

/**
 * Retrieve the submission history for a specific exercise.
 *
 * @route GET /api/exercises/:exerciseId/submissions
 * @access Authenticated user
 */
exports.history = async (req, res) => {
  // Retrieve the current user's submission history for this exercise.
  const data = await service.submissionHistory(
    req.params.exerciseId,
    req.user
  );

  // Return the submission history.
  return res.json({
    success: true,
    data
  });
};

/**
 * Record the evaluation result returned by the isolated evaluator.
 *
 * @route POST /api/exercises/internal/submissions/:submissionId/evaluation
 * @access Internal evaluator only
 */
exports.evaluate = async (req, res) => {
  // Pass the submission ID and evaluator result to the service.
  const data = await service.recordEvaluation(
    req.params.submissionId,
    req.body
  );

  // Return the recorded evaluation result.
  return res.json({
    success: true,
    data
  });
};

/**
 * Claim the next available submission for evaluation.
 *
 * @route GET /api/exercises/internal/submissions/next
 * @access Internal evaluator only
 */
exports.claimNext = async (req, res) => {
  // Request the next available submission from the evaluation queue.
  const data = await service.claimNextSubmission();

  // Return the claimed submission, or the service's empty result.
  return res.json({
    success: true,
    data
  });
};

/**
 * Update an existing test case.
 *
 * @route PATCH /api/exercises/:exerciseId/test-cases/:testCaseId
 * @access Authorized instructor or administrator
 */
exports.updateTestCase = async (req, res) => {
  // Pass both IDs, updated test case data, and authenticated user.
  const data = await service.updateTestCase(
    req.params.exerciseId,
    req.params.testCaseId,
    req.body,
    req.user
  );

  // Return the updated test case.
  return res.json({
    success: true,
    data
  });
};

/**
 * Delete a test case from an exercise.
 *
 * @route DELETE /api/exercises/:exerciseId/test-cases/:testCaseId
 * @access Authorized instructor or administrator
 */
exports.deleteTestCase = async (req, res) => {
  // Pass the exercise ID, test case ID, and authenticated user.
  const data = await service.deleteTestCase(
    req.params.exerciseId,
    req.params.testCaseId,
    req.user
  );

  // Return the deletion result.
  return res.json({
    success: true,
    data
  });
};
