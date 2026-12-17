
const service = require('../services/quiz.service');

/**
 * Create a new quiz.
 *
 * @route POST /api/quizzes
 * @access Authorized instructor or administrator
 */
exports.create = async (req, res) => {
  // Pass the quiz details and authenticated user to the quiz service.
  const data = await service.createQuiz(
    req.body,
    req.user
  );

  // Return HTTP 201 because a new quiz has been created.
  return res.status(201).json({
    success: true,
    data
  });
};

/**
 * Update an existing quiz.
 *
 * @route PATCH /api/quizzes/:quizId
 * @access Authorized instructor or administrator
 */
exports.update = async (req, res) => {
  // Pass the quiz ID, updated quiz data, and authenticated user.
  const data = await service.updateQuiz(
    req.params.quizId,
    req.body,
    req.user
  );

  // Return the updated quiz information.
  return res.json({
    success: true,
    data
  });
};

/**
 * Retrieve quiz details for management purposes.
 *
 * @route GET /api/quizzes/:quizId/manage
 * @access Authorized instructor or administrator
 */
exports.manageGet = async (req, res) => {
  // Retrieve quiz information with management-level details.
  const data = await service.getQuizForManagement(
    req.params.quizId,
    req.user
  );

  // Return the quiz management data.
  return res.json({
    success: true,
    data
  });
};

/**
 * Add a new question to a quiz.
 *
 * @route POST /api/quizzes/:quizId/questions
 * @access Authorized instructor or administrator
 */
exports.addQuestion = async (req, res) => {
  // Pass the quiz ID, question details, and authenticated user.
  const data = await service.addQuestion(
    req.params.quizId,
    req.body,
    req.user
  );

  // Return HTTP 201 because a new question has been created.
  return res.status(201).json({
    success: true,
    data
  });
};

/**
 * Delete a question from a quiz.
 *
 * @route DELETE /api/quizzes/questions/:questionId
 * @access Authorized instructor or administrator
 */
exports.deleteQuestion = async (req, res) => {
  // Pass the question ID and authenticated user to the service.
  const data = await service.deleteQuestion(
    req.params.questionId,
    req.user
  );

  // Return the question deletion result.
  return res.json({
    success: true,
    data
  });
};

/**
 * Retrieve quiz details for a student.
 *
 * @route GET /api/quizzes/:quizId
 * @access Authenticated student
 */
exports.get = async (req, res) => {
  // Retrieve the student-accessible quiz information.
  const data = await service.getQuizForStudent(
    req.params.quizId,
    req.user
  );

  // Return the quiz information available to the student.
  return res.json({
    success: true,
    data
  });
};

/**
 * Start a new attempt for a quiz.
 *
 * @route POST /api/quizzes/:quizId/attempts
 * @access Authenticated student
 */
exports.start = async (req, res) => {
  // Create a new quiz attempt for the authenticated student.
  const data = await service.startAttempt(
    req.params.quizId,
    req.user
  );

  // Return HTTP 201 because a new attempt has been created.
  return res.status(201).json({
    success: true,
    data
  });
};

/**
 * Submit answers for an existing quiz attempt.
 *
 * @route POST /api/quizzes/attempts/:attemptId/submit
 * @access Authenticated student
 */
exports.submit = async (req, res) => {
  // Pass the attempt ID, submitted answers, and authenticated user.
  const data = await service.submitAttempt(
    req.params.attemptId,
    req.body.answers,
    req.user
  );

  // Return the submission result.
  return res.json({
    success: true,
    data
  });
};

/**
 * Grade short-answer questions in a quiz attempt.
 *
 * @route PATCH /api/quizzes/attempts/:attemptId/grade
 * @access Authorized instructor or administrator
 */
exports.grade = async (req, res) => {
  // Pass the attempt ID, grading data, and authenticated user.
  const data = await service.gradeShortAnswers(
    req.params.attemptId,
    req.body.grades,
    req.user
  );

  // Return the grading result.
  return res.json({
    success: true,
    data
  });
};

/**
 * Retrieve the authenticated student's attempts for a quiz.
 *
 * @route GET /api/quizzes/:quizId/attempts
 * @access Authenticated student
 */
exports.attempts = async (req, res) => {
  // Retrieve the current student's attempts for the specified quiz.
  const data = await service.attemptsForStudent(
    req.params.quizId,
    req.user
  );

  // Return the student's quiz attempt history.
  return res.json({
    success: true,
    data
  });
};

/**
 * Delete an existing quiz.
 *
 * @route DELETE /api/quizzes/:quizId
 * @access Authorized instructor or administrator
 */
exports.remove = async (req, res) => {
  // Pass the quiz ID and authenticated user to the service.
  const data = await service.deleteQuiz(
    req.params.quizId,
    req.user
  );

  // Return the quiz deletion result.
  return res.json({
    success: true,
    data
  });
};

/**
 * Update an existing quiz question.
 *
 * @route PATCH /api/quizzes/questions/:questionId
 * @access Authorized instructor or administrator
 */
exports.updateQuestion = async (req, res) => {
  // Pass the question ID, updated question data, and authenticated user.
  const data = await service.updateQuestion(
    req.params.questionId,
    req.body,
    req.user
  );

  // Return the updated question information.
  return res.json({
    success: true,
    data
  });
};
