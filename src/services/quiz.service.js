
const { query, withTransaction } = require('../config/database');
const HttpError = require('../utils/http-error');
const { assertCourseAccess } = require('./catalog.service');

// Supported quiz question types.
const ALLOWED_QUESTION_TYPES = [
  'single_choice',
  'multiple_choice',
  'true_false',
  'short_answer'
];

// Maximum allowed question and quiz scores.
const MAX_QUESTION_POINTS = 9999.99;
const MAX_QUIZ_TOTAL_POINTS = 99999.99;
const MAX_QUESTIONS_PER_QUIZ = 200;

// Checks whether a value is a plain JavaScript object.
function isPlainObject(value) {
  return (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value)
  );
}

// Validates and converts an ID into a positive safe integer.
function parsePositiveId(value, fieldName = 'ID') {
  if (
    typeof value !== 'number' &&
    !(typeof value === 'string' && /^\d+$/.test(value))
  ) {
    throw new HttpError(422, `Invalid ${fieldName}.`);
  }

  const id = Number(value);

  if (!Number.isSafeInteger(id) || id < 1) {
    throw new HttpError(422, `Invalid ${fieldName}.`);
  }

  return id;
}

// Validates a decimal number within the specified range.
// Only values with up to two decimal places are accepted.
function parseDecimal(value, fieldName, min, max) {
  if (
    typeof value !== 'number' &&
    !(typeof value === 'string' && value.trim() !== '')
  ) {
    throw new HttpError(422, `Invalid ${fieldName}.`);
  }

  const number = Number(value);
  const scaled = number * 100;

  if (
    !Number.isFinite(number) ||
    number < min ||
    number > max ||
    Math.abs(scaled - Math.round(scaled)) > 1e-8
  ) {
    throw new HttpError(422, `Invalid ${fieldName}.`);
  }

  return number;
}

// Loads a quiz and verifies that the user can manage its course.
async function assertQuizAccess(quizId, user) {
  const id = parsePositiveId(quizId, 'quiz ID');

  const rows = await query(
    `SELECT quiz_id, course_id, status
     FROM quizzes
     WHERE quiz_id = ?
     LIMIT 1`,
    [id]
  );

  if (!rows.length) {
    throw new HttpError(404, 'Quiz not found.');
  }

  await assertCourseAccess(rows[0].course_id, user);

  return rows[0];
}

// Ensures an optional lesson belongs to the selected course.
async function validateLessonCourse(lessonId, courseId) {
  if (lessonId === null) {
    return;
  }

  const lessons = await query(
    `SELECT m.course_id
     FROM lessons l
     JOIN modules m ON m.module_id = l.module_id
     WHERE l.lesson_id = ?
     LIMIT 1`,
    [lessonId]
  );

  if (
    !lessons.length ||
    Number(lessons[0].course_id) !== Number(courseId)
  ) {
    throw new HttpError(
      422,
      'lesson_id must belong to the selected course.'
    );
  }
}

// Validates selectable options according to the question type.
function validateQuestionOptions(questionType, options) {
  // Short-answer questions do not use selectable options.
  if (questionType === 'short_answer') {
    if (options !== undefined) {
      throw new HttpError(
        422,
        'Short-answer questions must not include selectable options.'
      );
    }

    return;
  }

  // Choice questions require between 2 and 20 options.
  if (
    !Array.isArray(options) ||
    options.length < 2 ||
    options.length > 20
  ) {
    throw new HttpError(
      422,
      'Choice questions require between two and twenty options.'
    );
  }

  // Validate every option's text, correctness value, and position.
  for (const option of options) {
    if (
      !isPlainObject(option) ||
      typeof option.option_text !== 'string' ||
      !option.option_text.trim() ||
      option.option_text.trim().length > 1000 ||
      typeof option.is_correct !== 'boolean'
    ) {
      throw new HttpError(
        422,
        'Each option requires valid option_text and a boolean is_correct value.'
      );
    }

    if (option.position !== undefined) {
      const position = parsePositiveId(
        option.position,
        'option position'
      );

      if (position > 2147483647) {
        throw new HttpError(422, 'Invalid option position.');
      }
    }
  }

  // True/false questions must contain exactly two options.
  if (
    questionType === 'true_false' &&
    options.length !== 2
  ) {
    throw new HttpError(
      422,
      'True/false questions require exactly two options.'
    );
  }

  // Count how many options are marked as correct.
  const correctCount = options.filter(
    option => option.is_correct === true
  ).length;

  // Single-choice and true/false questions require one correct option.
  if (
    (
      questionType === 'single_choice' ||
      questionType === 'true_false'
    ) &&
    correctCount !== 1
  ) {
    throw new HttpError(
      422,
      'Single-choice and true/false questions require exactly one correct option.'
    );
  }

  // Multiple-choice questions require at least one correct option.
  if (
    questionType === 'multiple_choice' &&
    correctCount < 1
  ) {
    throw new HttpError(
      422,
      'Multiple-choice questions require at least one correct option.'
    );
  }
}

// Checks that the quiz's total question points stay within the limit.
async function assertQuestionTotalPoints(
  connection,
  quizId,
  additionalPoints,
  excludedQuestionId = null
) {
  let sql = `
    SELECT COALESCE(SUM(points), 0) AS total
    FROM quiz_questions
    WHERE quiz_id = ?
  `;

  const params = [quizId];

  // Exclude the current question when its points are being updated.
  if (excludedQuestionId !== null) {
    sql += ' AND question_id <> ?';
    params.push(excludedQuestionId);
  }

  const [rows] = await connection.execute(sql, params);

  const total = Number(rows[0].total) + additionalPoints;

  if (total > MAX_QUIZ_TOTAL_POINTS) {
    throw new HttpError(
      422,
      'The total points for this quiz exceed the allowed maximum.'
    );
  }
}

// Creates a new quiz for a course managed by the current user.
async function createQuiz(input, user) {
  if (!isPlainObject(input)) {
    throw new HttpError(422, 'Invalid quiz data.');
  }

  const courseId = parsePositiveId(input.course_id, 'course_id');

  // Validate the quiz title.
  if (
    typeof input.title !== 'string' ||
    input.title.trim().length < 2 ||
    input.title.trim().length > 200
  ) {
    throw new HttpError(
      422,
      'Quiz title must contain between 2 and 200 characters.'
    );
  }

  // Validate the optional description.
  if (
    input.description !== undefined &&
    input.description !== null &&
    (
      typeof input.description !== 'string' ||
      input.description.length > 1000
    )
  ) {
    throw new HttpError(422, 'Invalid quiz description.');
  }

  // Validate boolean configuration fields.
  if (
    input.is_final_assessment !== undefined &&
    typeof input.is_final_assessment !== 'boolean'
  ) {
    throw new HttpError(
      422,
      'is_final_assessment must be a boolean.'
    );
  }

  if (
    input.shuffle_questions !== undefined &&
    typeof input.shuffle_questions !== 'boolean'
  ) {
    throw new HttpError(
      422,
      'shuffle_questions must be a boolean.'
    );
  }

  // A quiz may optionally be associated with a lesson.
  let lessonId = null;

  if (input.lesson_id !== undefined && input.lesson_id !== null) {
    lessonId = parsePositiveId(input.lesson_id, 'lesson_id');
  }

  // Validate the optional time limit.
  let timeLimit = null;

  if (
    input.time_limit_minutes !== undefined &&
    input.time_limit_minutes !== null
  ) {
    timeLimit = Number(input.time_limit_minutes);

    if (
      !Number.isSafeInteger(timeLimit) ||
      timeLimit < 1 ||
      timeLimit > 600
    ) {
      throw new HttpError(
        422,
        'time_limit_minutes must be between 1 and 600.'
      );
    }
  }

  // Use 60 percent as the default passing percentage.
  const passingPercentage =
    input.passing_percentage === undefined
      ? 60
      : parseDecimal(
          input.passing_percentage,
          'passing_percentage',
          0,
          100
        );

  // Validate the optional maximum number of attempts.
  let maxAttempts = null;

  if (
    input.max_attempts !== undefined &&
    input.max_attempts !== null
  ) {
    maxAttempts = Number(input.max_attempts);

    if (
      !Number.isSafeInteger(maxAttempts) ||
      maxAttempts < 1 ||
      maxAttempts > 100
    ) {
      throw new HttpError(
        422,
        'max_attempts must be between 1 and 100.'
      );
    }
  }

  // Verify course ownership and lesson-course relationship.
  await assertCourseAccess(courseId, user);
  await validateLessonCourse(lessonId, courseId);

  // New quizzes are created as drafts until explicitly published.
  const result = await query(
    `INSERT INTO quizzes (
        course_id,
        lesson_id,
        title,
        description,
        is_final_assessment,
        time_limit_minutes,
        passing_percentage,
        max_attempts,
        shuffle_questions,
        status
     )
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      courseId,
      lessonId,
      input.title.trim(),
      input.description || null,
      input.is_final_assessment === true ? 1 : 0,
      timeLimit,
      passingPercentage,
      maxAttempts,
      input.shuffle_questions === true ? 1 : 0,
      'draft'
    ]
  );

  return getQuizForManagement(result.insertId, user);
}

// Updates quiz settings while protecting existing student attempts.
async function updateQuiz(quizId, input, user) {
  if (!isPlainObject(input)) {
    throw new HttpError(422, 'Invalid quiz data.');
  }

  const id = parsePositiveId(quizId, 'quiz ID');
  const quiz = await assertQuizAccess(id, user);

  // Only explicitly allowed quiz fields can be updated.
  const allowed = [
    'lesson_id',
    'title',
    'description',
    'is_final_assessment',
    'time_limit_minutes',
    'passing_percentage',
    'max_attempts',
    'shuffle_questions',
    'status'
  ];

  const entries = Object.entries(input).filter(
    ([key]) => allowed.includes(key)
  );

  if (!entries.length) {
    throw new HttpError(400, 'No quiz fields supplied.');
  }

  // Validate updated title and description.
  if (
    input.title !== undefined &&
    (
      typeof input.title !== 'string' ||
      input.title.trim().length < 2 ||
      input.title.trim().length > 200
    )
  ) {
    throw new HttpError(422, 'Invalid quiz title.');
  }

  if (
    input.description !== undefined &&
    input.description !== null &&
    (
      typeof input.description !== 'string' ||
      input.description.length > 1000
    )
  ) {
    throw new HttpError(422, 'Invalid quiz description.');
  }

  // Validate boolean settings.
  for (const field of [
    'is_final_assessment',
    'shuffle_questions'
  ]) {
    if (
      input[field] !== undefined &&
      typeof input[field] !== 'boolean'
    ) {
      throw new HttpError(422, `${field} must be a boolean.`);
    }
  }

  // Only supported quiz statuses are accepted.
  if (
    input.status !== undefined &&
    !['draft', 'published', 'archived'].includes(input.status)
  ) {
    throw new HttpError(422, 'Invalid quiz status.');
  }

  // Validate the updated lesson association.
  let lessonId;

  if (input.lesson_id !== undefined) {
    lessonId = input.lesson_id === null
      ? null
      : parsePositiveId(input.lesson_id, 'lesson_id');

    await validateLessonCourse(lessonId, quiz.course_id);
  }

  // Validate an updated time limit.
  let timeLimit;

  if (input.time_limit_minutes !== undefined) {
    if (input.time_limit_minutes === null) {
      timeLimit = null;
    } else {
      timeLimit = Number(input.time_limit_minutes);

      if (
        !Number.isSafeInteger(timeLimit) ||
        timeLimit < 1 ||
        timeLimit > 600
      ) {
        throw new HttpError(
          422,
          'time_limit_minutes must be between 1 and 600.'
        );
      }
    }
  }

  // Validate an updated passing percentage.
  let passingPercentage;

  if (input.passing_percentage !== undefined) {
    passingPercentage = parseDecimal(
      input.passing_percentage,
      'passing_percentage',
      0,
      100
    );
  }

  // Validate an updated maximum attempt count.
  let maxAttempts;

  if (input.max_attempts !== undefined) {
    if (input.max_attempts === null) {
      maxAttempts = null;
    } else {
      maxAttempts = Number(input.max_attempts);

      if (
        !Number.isSafeInteger(maxAttempts) ||
        maxAttempts < 1 ||
        maxAttempts > 100
      ) {
        throw new HttpError(
          422,
          'max_attempts must be between 1 and 100.'
        );
      }
    }
  }

  await withTransaction(async connection => {
    // Lock the quiz to prevent concurrent configuration changes.
    const [lockedQuiz] = await connection.execute(
      `SELECT quiz_id
       FROM quizzes
       WHERE quiz_id = ?
       FOR UPDATE`,
      [id]
    );

    if (!lockedQuiz.length) {
      throw new HttpError(404, 'Quiz not found.');
    }

    // Check whether students have already started attempts.
    const [attempts] = await connection.execute(
      `SELECT COUNT(*) AS total
       FROM quiz_attempts
       WHERE quiz_id = ?`,
      [id]
    );

    // Protect scoring and timing settings after attempts exist.
    if (
      Number(attempts[0].total) > 0 &&
      entries.some(([key]) =>
        !['title', 'description', 'status'].includes(key)
      )
    ) {
      throw new HttpError(
        409,
        'Quiz scoring and timing settings cannot be changed after student attempts exist. You may update its title, description, or publication status.'
      );
    }

    // A quiz must contain at least one question before publication.
    if (input.status === 'published') {
      const [counts] = await connection.execute(
        `SELECT COUNT(*) AS total
         FROM quiz_questions
         WHERE quiz_id = ?`,
        [id]
      );

      if (Number(counts[0].total) === 0) {
        throw new HttpError(
          422,
          'Add at least one question before publishing this quiz.'
        );
      }
    }

    // Convert values into their database-compatible representations.
    const normalizedEntries = entries.map(([key, value]) => {
      switch (key) {
        case 'title':
          return [key, value.trim()];

        case 'is_final_assessment':
        case 'shuffle_questions':
          return [key, value ? 1 : 0];

        case 'lesson_id':
          return [key, lessonId];

        case 'time_limit_minutes':
          return [key, timeLimit];

        case 'passing_percentage':
          return [key, passingPercentage];

        case 'max_attempts':
          return [key, maxAttempts];

        default:
          return [key, value];
      }
    });

    // Build the UPDATE statement using only whitelisted column names.
    const set = normalizedEntries
      .map(([key]) => `\`${key}\` = ?`)
      .join(', ');

    await connection.execute(
      `UPDATE quizzes
       SET ${set}
       WHERE quiz_id = ?`,
      [
        ...normalizedEntries.map(([, value]) => value),
        id
      ]
    );
  });

  return getQuizForManagement(id, user);
}

// Deletes a quiz only when no student attempts are associated with it.
async function deleteQuiz(quizId, user) {
  const id = parsePositiveId(quizId, 'quiz ID');

  await assertQuizAccess(id, user);

  await withTransaction(async connection => {
    // Lock the quiz before checking its attempts.
    const [locked] = await connection.execute(
      `SELECT quiz_id
       FROM quizzes
       WHERE quiz_id = ?
       FOR UPDATE`,
      [id]
    );

    if (!locked.length) {
      throw new HttpError(404, 'Quiz not found.');
    }

    const [attempts] = await connection.execute(
      `SELECT COUNT(*) AS total
       FROM quiz_attempts
       WHERE quiz_id = ?`,
      [id]
    );

    if (Number(attempts[0].total) > 0) {
      throw new HttpError(
        409,
        'A quiz with student attempts cannot be deleted. Archive it instead.'
      );
    }

    await connection.execute(
      `DELETE FROM quizzes
       WHERE quiz_id = ?`,
      [id]
    );
  });

  return { deleted: true };
}

// Returns quiz settings, questions, and correct answers for authorized managers.
async function getQuizForManagement(quizId, user) {
  const id = parsePositiveId(quizId, 'quiz ID');

  const quizRows = await query(
    `SELECT
        quiz_id,
        course_id,
        lesson_id,
        title,
        description,
        is_final_assessment,
        time_limit_minutes,
        passing_percentage,
        max_attempts,
        shuffle_questions,
        status,
        created_at,
        updated_at
     FROM quizzes
     WHERE quiz_id = ?`,
    [id]
  );

  if (!quizRows.length) {
    throw new HttpError(404, 'Quiz not found.');
  }

  const quiz = quizRows[0];

  // Verify that the current user can manage this course.
  await assertCourseAccess(quiz.course_id, user);

  // Retrieve all questions belonging to the quiz.
  const questions = await query(
    `SELECT
        question_id,
        quiz_id,
        question_text,
        question_type,
        points,
        explanation,
        position,
        created_at
     FROM quiz_questions
     WHERE quiz_id = ?
     ORDER BY position ASC, question_id ASC`,
    [id]
  );

  if (questions.length > 0) {
    const questionIds = questions.map(
      question => question.question_id
    );

    const placeholders = questionIds.map(() => '?').join(', ');

    // Retrieve options, including correctness information for managers.
    const options = await query(
      `SELECT
          option_id,
          question_id,
          option_text,
          is_correct,
          position
       FROM quiz_options
       WHERE question_id IN (${placeholders})
       ORDER BY question_id ASC, position ASC, option_id ASC`,
      questionIds
    );

    // Group options by their corresponding question.
    const optionsByQuestion = new Map();

    for (const option of options) {
      const key = String(option.question_id);

      if (!optionsByQuestion.has(key)) {
        optionsByQuestion.set(key, []);
      }

      optionsByQuestion.get(key).push(option);
    }

    // Attach the options array to each question.
    for (const question of questions) {
      question.options =
        optionsByQuestion.get(String(question.question_id)) || [];
    }
  } else {
    for (const question of questions) {
      question.options = [];
    }
  }

  quiz.questions = questions;

  return quiz;
}

// Adds a new question and its selectable options to a quiz.
async function addQuestion(quizId, input, user) {
  const id = parsePositiveId(quizId, 'quiz ID');

  if (!isPlainObject(input)) {
    throw new HttpError(422, 'Invalid question data.');
  }

  const quiz = await assertQuizAccess(id, user);

  // Validate question text.
  if (
    typeof input.question_text !== 'string' ||
    !input.question_text.trim() ||
    input.question_text.length > 65535
  ) {
    throw new HttpError(422, 'Invalid question text.');
  }

  // Use single-choice as the default question type.
  const questionType = input.question_type === undefined
    ? 'single_choice'
    : input.question_type;

  if (!ALLOWED_QUESTION_TYPES.includes(questionType)) {
    throw new HttpError(422, 'Unsupported question type.');
  }

  // Validate question points and position.
  const points = input.points === undefined
    ? 1
    : parseDecimal(
        input.points,
        'question points',
        0.01,
        MAX_QUESTION_POINTS
      );

  const position = input.position === undefined
    ? 1
    : parsePositiveId(input.position, 'question position');

  if (position > 2147483647) {
    throw new HttpError(422, 'Invalid question position.');
  }

  // Validate optional explanation text.
  if (
    input.explanation !== undefined &&
    input.explanation !== null &&
    (
      typeof input.explanation !== 'string' ||
      input.explanation.length > 65535
    )
  ) {
    throw new HttpError(422, 'Invalid question explanation.');
  }

  const isChoiceQuestion = questionType !== 'short_answer';

  // Validate options according to the selected question type.
  validateQuestionOptions(
    questionType,
    isChoiceQuestion ? input.options : input.options
  );

  const questionId = await withTransaction(async connection => {
    // Lock the quiz to prevent concurrent question changes.
    const [locked] = await connection.execute(
      `SELECT quiz_id
       FROM quizzes
       WHERE quiz_id = ?
       FOR UPDATE`,
      [quiz.quiz_id]
    );

    if (!locked.length) {
      throw new HttpError(404, 'Quiz not found.');
    }

    // Prevent changes to the question structure after attempts exist.
    const [attempts] = await connection.execute(
      `SELECT COUNT(*) AS total
       FROM quiz_attempts
       WHERE quiz_id = ?`,
      [quiz.quiz_id]
    );

    if (Number(attempts[0].total) > 0) {
      throw new HttpError(
        409,
        'Question structure cannot be changed after students have attempted this quiz.'
      );
    }

    // Enforce the maximum number of questions per quiz.
    const [questionCount] = await connection.execute(
      `SELECT COUNT(*) AS total
       FROM quiz_questions
       WHERE quiz_id = ?`,
      [quiz.quiz_id]
    );

    if (Number(questionCount[0].total) >= MAX_QUESTIONS_PER_QUIZ) {
      throw new HttpError(
        422,
        'This quiz has reached the maximum number of questions.'
      );
    }

    // Ensure adding this question does not exceed the quiz score limit.
    await assertQuestionTotalPoints(
      connection,
      quiz.quiz_id,
      points
    );

    // Insert the question.
    const [insert] = await connection.execute(
      `INSERT INTO quiz_questions (
          quiz_id,
          question_text,
          question_type,
          points,
          explanation,
          position
       )
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        quiz.quiz_id,
        input.question_text.trim(),
        questionType,
        points,
        input.explanation ?? null,
        position
      ]
    );

    // Insert selectable options for choice-based questions.
    if (isChoiceQuestion) {
      for (let i = 0; i < input.options.length; i += 1) {
        const option = input.options[i];

        await connection.execute(
          `INSERT INTO quiz_options (
              question_id,
              option_text,
              is_correct,
              position
           )
           VALUES (?, ?, ?, ?)`,
          [
            insert.insertId,
            option.option_text.trim(),
            option.is_correct ? 1 : 0,
            option.position === undefined
              ? i + 1
              : parsePositiveId(option.position, 'option position')
          ]
        );
      }
    }

    return insert.insertId;
  });

  // Retrieve the newly created question.
  const questionRows = await query(
    `SELECT
        question_id,
        quiz_id,
        question_text,
        question_type,
        points,
        explanation,
        position
     FROM quiz_questions
     WHERE question_id = ?`,
    [questionId]
  );

  if (!questionRows.length) {
    throw new HttpError(404, 'Created question not found.');
  }

  const question = questionRows[0];

  // Retrieve the options associated with the new question.
  question.options = await query(
    `SELECT
        option_id,
        question_id,
        option_text,
        is_correct,
        position
     FROM quiz_options
     WHERE question_id = ?
     ORDER BY position ASC, option_id ASC`,
    [questionId]
  );

  return question;
}

// Deletes a question when the quiz has no existing student attempts.
async function deleteQuestion(questionId, user) {
  const id = parsePositiveId(questionId, 'question ID');

  const rows = await query(
    `SELECT quiz_id
     FROM quiz_questions
     WHERE question_id = ?
     LIMIT 1`,
    [id]
  );

  if (!rows.length) {
    throw new HttpError(404, 'Question not found.');
  }

  const quizId = Number(rows[0].quiz_id);

  await assertQuizAccess(quizId, user);

  await withTransaction(async connection => {
    // Lock the quiz and question before deleting.
    const [lockedQuiz] = await connection.execute(
      `SELECT quiz_id
       FROM quizzes
       WHERE quiz_id = ?
       FOR UPDATE`,
      [quizId]
    );

    if (!lockedQuiz.length) {
      throw new HttpError(404, 'Quiz not found.');
    }

    const [lockedQuestion] = await connection.execute(
      `SELECT question_id
       FROM quiz_questions
       WHERE question_id = ?
         AND quiz_id = ?
       FOR UPDATE`,
      [id, quizId]
    );

    if (!lockedQuestion.length) {
      throw new HttpError(404, 'Question not found.');
    }

    // Check whether the quiz has existing attempts.
    const [attempts] = await connection.execute(
      `SELECT COUNT(*) AS total
       FROM quiz_attempts
       WHERE quiz_id = ?`,
      [quizId]
    );

    if (Number(attempts[0].total) > 0) {
      throw new HttpError(
        409,
        'Questions cannot be deleted after students have attempted this quiz.'
      );
    }

    // Delete the selected question.
    await connection.execute(
      `DELETE FROM quiz_questions
       WHERE question_id = ?
         AND quiz_id = ?`,
      [id, quizId]
    );

    // Return the quiz to draft status if no questions remain.
    const [remaining] = await connection.execute(
      `SELECT COUNT(*) AS total
       FROM quiz_questions
       WHERE quiz_id = ?`,
      [quizId]
    );

    if (Number(remaining[0].total) === 0) {
      await connection.execute(
        `UPDATE quizzes
         SET status = 'draft'
         WHERE quiz_id = ?`,
        [quizId]
      );
    }
  });

  return { deleted: true };
}

// Updates a question and optionally replaces its selectable options.
async function updateQuestion(questionId, input, user) {
  const id = parsePositiveId(questionId, 'question ID');

  if (!isPlainObject(input)) {
    throw new HttpError(422, 'Invalid question data.');
  }

  const rows = await query(
    `SELECT question_id, quiz_id
     FROM quiz_questions
     WHERE question_id = ?
     LIMIT 1`,
    [id]
  );

  if (!rows.length) {
    throw new HttpError(404, 'Question not found.');
  }

  const quiz = await assertQuizAccess(rows[0].quiz_id, user);

  // Only supported question fields can be updated.
  const allowed = [
    'question_text',
    'question_type',
    'points',
    'explanation',
    'position'
  ];

  const entries = Object.entries(input).filter(
    ([key]) => allowed.includes(key)
  );

  if (!entries.length && input.options === undefined) {
    throw new HttpError(400, 'No question fields supplied.');
  }

  // Validate updated question text.
  if (
    input.question_text !== undefined &&
    (
      typeof input.question_text !== 'string' ||
      !input.question_text.trim() ||
      input.question_text.length > 65535
    )
  ) {
    throw new HttpError(422, 'Invalid question text.');
  }

  // Validate the new question type.
  if (
    input.question_type !== undefined &&
    !ALLOWED_QUESTION_TYPES.includes(input.question_type)
  ) {
    throw new HttpError(422, 'Invalid question type.');
  }

  // Validate updated points.
  let normalizedPoints;

  if (input.points !== undefined) {
    normalizedPoints = parseDecimal(
      input.points,
      'question points',
      0.01,
      MAX_QUESTION_POINTS
    );
  }

  // Validate updated position.
  let normalizedPosition;

  if (input.position !== undefined) {
    normalizedPosition = parsePositiveId(
      input.position,
      'question position'
    );

    if (normalizedPosition > 2147483647) {
      throw new HttpError(422, 'Invalid question position.');
    }
  }

  // Validate the optional explanation.
  if (
    input.explanation !== undefined &&
    input.explanation !== null &&
    (
      typeof input.explanation !== 'string' ||
      input.explanation.length > 65535
    )
  ) {
    throw new HttpError(422, 'Invalid question explanation.');
  }

  // Normalize values before building the database update.
  const normalizedEntries = entries.map(([key, value]) => {
    switch (key) {
      case 'question_text':
        return [key, value.trim()];

      case 'points':
        return [key, normalizedPoints];

      case 'position':
        return [key, normalizedPosition];

      default:
        return [key, value];
    }
  });

  await withTransaction(async connection => {
    // Lock the quiz before changing its question structure.
    const [quizRows] = await connection.execute(
      `SELECT quiz_id
       FROM quizzes
       WHERE quiz_id = ?
       FOR UPDATE`,
      [quiz.quiz_id]
    );

    if (!quizRows.length) {
      throw new HttpError(404, 'Quiz not found.');
    }

    // Prevent question changes after student attempts exist.
    const [attempts] = await connection.execute(
      `SELECT COUNT(*) AS total
       FROM quiz_attempts
       WHERE quiz_id = ?`,
      [quiz.quiz_id]
    );

    if (Number(attempts[0].total) > 0) {
      throw new HttpError(
        409,
        'Questions and options cannot be changed after students have attempted this quiz.'
      );
    }

    // Lock and retrieve the current question.
    const [currentRows] = await connection.execute(
      `SELECT question_type, points
       FROM quiz_questions
       WHERE question_id = ?
         AND quiz_id = ?
       FOR UPDATE`,
      [id, quiz.quiz_id]
    );

    if (!currentRows.length) {
      throw new HttpError(404, 'Question not found.');
    }

    // Determine the question type after the requested update.
    const effectiveType =
      input.question_type === undefined
        ? currentRows[0].question_type
        : input.question_type;

    let effectiveOptions;

    // Retrieve the existing options for validation when needed.
    const [existingOptions] = await connection.execute(
      `SELECT option_text, is_correct, position
       FROM quiz_options
       WHERE question_id = ?
       ORDER BY position ASC`,
      [id]
    );

    if (effectiveType === 'short_answer') {
      // Short-answer questions cannot contain selectable options.
      if (
        input.options !== undefined &&
        (
          !Array.isArray(input.options) ||
          input.options.length > 0
        )
      ) {
        throw new HttpError(
          422,
          'Short-answer questions must not include selectable options.'
        );
      }

      effectiveOptions = undefined;
    } else {
      // Use existing options unless replacement options were supplied.
      effectiveOptions = input.options === undefined
        ? existingOptions
        : input.options;

      validateQuestionOptions(effectiveType, effectiveOptions);
    }

    // Calculate the resulting question points.
    const updatedPoints = normalizedPoints === undefined
      ? Number(currentRows[0].points)
      : normalizedPoints;

    // Recheck the quiz's total score if the question points changed.
    if (normalizedPoints !== undefined) {
      await assertQuestionTotalPoints(
        connection,
        quiz.quiz_id,
        updatedPoints,
        id
      );
    }

    // Update question fields when at least one field was provided.
    if (normalizedEntries.length > 0) {
      const set = normalizedEntries
        .map(([key]) => `\`${key}\` = ?`)
        .join(', ');

      await connection.execute(
        `UPDATE quiz_questions
         SET ${set}
         WHERE question_id = ?
           AND quiz_id = ?`,
        [
          ...normalizedEntries.map(([, value]) => value),
          id,
          quiz.quiz_id
        ]
      );
    }

    // Replace options when requested or when converting to short answer.
    if (
      input.options !== undefined ||
      effectiveType === 'short_answer'
    ) {
      await connection.execute(
        `DELETE FROM quiz_options
         WHERE question_id = ?`,
        [id]
      );

      // Insert the replacement options for choice-based questions.
      if (effectiveType !== 'short_answer') {
        for (let i = 0; i < effectiveOptions.length; i += 1) {
          const option = effectiveOptions[i];

          await connection.execute(
            `INSERT INTO quiz_options (
                question_id,
                option_text,
                is_correct,
                position
             )
             VALUES (?, ?, ?, ?)`,
            [
              id,
              option.option_text.trim(),
              option.is_correct ? 1 : 0,
              option.position === undefined
                ? i + 1
                : parsePositiveId(option.position, 'option position')
            ]
          );
        }
      }
    }
  });

  // Retrieve the updated question and its options.
  const questionRows = await query(
    `SELECT
        question_id,
        quiz_id,
        question_text,
        question_type,
        points,
        explanation,
        position
     FROM quiz_questions
     WHERE question_id = ?
       AND quiz_id = ?`,
    [id, quiz.quiz_id]
  );

  if (!questionRows.length) {
    throw new HttpError(404, 'Question not found.');
  }

  const question = questionRows[0];

  question.options = await query(
    `SELECT
        option_id,
        question_id,
        option_text,
        is_correct,
        position
     FROM quiz_options
     WHERE question_id = ?
     ORDER BY position ASC, option_id ASC`,
    [id]
  );

  return question;
}

// Returns published quiz content to an enrolled student.
// Correct-answer information is intentionally excluded.
async function getQuizForStudent(quizId, user) {
  const id = parsePositiveId(quizId, 'quiz ID');

  if (!user || user.role_key !== 'student') {
    throw new HttpError(403, 'Only students can access this quiz.');
  }

  // Retrieve the quiz only when its course and associated lesson are published.
  const quizRows = await query(
    `SELECT
        q.quiz_id,
        q.course_id,
        q.lesson_id,
        q.title,
        q.description,
        q.is_final_assessment,
        q.time_limit_minutes,
        q.passing_percentage,
        q.max_attempts,
        q.shuffle_questions
     FROM quizzes q
     JOIN courses c
       ON c.course_id = q.course_id
     LEFT JOIN lessons l
       ON l.lesson_id = q.lesson_id
     LEFT JOIN modules m
       ON m.module_id = l.module_id
     WHERE q.quiz_id = ?
       AND q.status = 'published'
       AND c.status = 'published'
       AND c.deleted_at IS NULL
       AND (
         q.lesson_id IS NULL
         OR (
           l.status = 'published'
           AND m.status = 'published'
           AND m.course_id = q.course_id
         )
       )
     LIMIT 1`,
    [id]
  );

  if (!quizRows.length) {
    throw new HttpError(404, 'Published quiz not found.');
  }

  const quiz = quizRows[0];

  // Confirm that the student has an active or completed enrollment.
  const enrollment = await query(
    `SELECT enrollment_id
     FROM enrollments
     WHERE course_id = ?
       AND student_id = ?
       AND status IN ('active', 'completed')
     LIMIT 1`,
    [quiz.course_id, user.user_id]
  );

  if (!enrollment.length) {
    throw new HttpError(
      403,
      'Enroll in this course to access the quiz.'
    );
  }

  // Retrieve questions, optionally randomizing their order.
  quiz.questions = await query(
    `SELECT
        question_id,
        question_text,
        question_type,
        points,
        position
     FROM quiz_questions
     WHERE quiz_id = ?
     ORDER BY ${
       quiz.shuffle_questions ? 'RAND()' : 'position ASC, question_id ASC'
     }`,
    [id]
  );

  if (quiz.questions.length > 0) {
    const questionIds = quiz.questions.map(
      question => question.question_id
    );

    const placeholders = questionIds.map(() => '?').join(', ');

    // Return option text and IDs without exposing correct-answer flags.
    const options = await query(
      `SELECT
          option_id,
          question_id,
          option_text,
          position
       FROM quiz_options
       WHERE question_id IN (${placeholders})
       ORDER BY question_id ASC, position ASC, option_id ASC`,
      questionIds
    );

    // Group options under their corresponding questions.
    const optionsByQuestion = new Map();

    for (const option of options) {
      const key = String(option.question_id);

      if (!optionsByQuestion.has(key)) {
        optionsByQuestion.set(key, []);
      }

      optionsByQuestion.get(key).push(option);
    }

    for (const question of quiz.questions) {
      question.options =
        optionsByQuestion.get(String(question.question_id)) || [];
    }
  } else {
    for (const question of quiz.questions) {
      question.options = [];
    }
  }

  return quiz;
}

// Creates a new attempt for an enrolled student.
async function startAttempt(quizId, user) {
  const id = parsePositiveId(quizId, 'quiz ID');

  if (!user || user.role_key !== 'student') {
    throw new HttpError(
      403,
      'Only students can start quiz attempts.'
    );
  }

  return withTransaction(async connection => {
    // Lock and retrieve the published quiz and its publication status.
    const [quizzes] = await connection.execute(
      `SELECT
          q.*,
          c.status AS course_status,
          c.deleted_at,
          l.status AS lesson_status,
          m.status AS module_status,
          m.course_id AS lesson_course_id
       FROM quizzes q
       JOIN courses c
         ON c.course_id = q.course_id
       LEFT JOIN lessons l
         ON l.lesson_id = q.lesson_id
       LEFT JOIN modules m
         ON m.module_id = l.module_id
       WHERE q.quiz_id = ?
         AND q.status = 'published'
       FOR UPDATE`,
      [id]
    );

    if (!quizzes.length) {
      throw new HttpError(404, 'Published quiz not found.');
    }

    const quiz = quizzes[0];

    // Verify that the quiz, course, and associated lesson are published.
    if (
      quiz.course_status !== 'published' ||
      quiz.deleted_at ||
      (
        quiz.lesson_id &&
        (
          quiz.lesson_status !== 'published' ||
          quiz.module_status !== 'published' ||
          Number(quiz.lesson_course_id) !== Number(quiz.course_id)
        )
      )
    ) {
      throw new HttpError(404, 'Published quiz not found.');
    }

    // A quiz must contain at least one question before an attempt can start.
    const [questionCounts] = await connection.execute(
      `SELECT COUNT(*) AS total
       FROM quiz_questions
       WHERE quiz_id = ?`,
      [id]
    );

    if (Number(questionCounts[0].total) === 0) {
      throw new HttpError(409, 'This quiz has no questions yet.');
    }

    // Confirm that the student is enrolled in the quiz's course.
    const [enrollments] = await connection.execute(
      `SELECT enrollment_id
       FROM enrollments
       WHERE course_id = ?
         AND student_id = ?
         AND status IN ('active', 'completed')
       LIMIT 1`,
      [quiz.course_id, user.user_id]
    );

    if (!enrollments.length) {
      throw new HttpError(403, 'An active enrollment is required.');
    }

    // Enforce the configured maximum number of attempts.
    if (quiz.max_attempts !== null) {
      const [count] = await connection.execute(
        `SELECT COUNT(*) AS total
         FROM quiz_attempts
         WHERE quiz_id = ?
           AND student_id = ?`,
        [id, user.user_id]
      );

      if (Number(count[0].total) >= Number(quiz.max_attempts)) {
        throw new HttpError(409, 'Maximum quiz attempts reached.');
      }
    }

    // Prevent a student from opening multiple simultaneous attempts.
    const [open] = await connection.execute(
      `SELECT attempt_id
       FROM quiz_attempts
       WHERE quiz_id = ?
         AND student_id = ?
         AND status = 'in_progress'
       LIMIT 1`,
      [id, user.user_id]
    );

    if (open.length) {
      throw new HttpError(
        409,
        'You already have an in-progress attempt for this quiz.',
        [{ attempt_id: open[0].attempt_id }]
      );
    }

    // Generate the next attempt number for this student and quiz.
    const [number] = await connection.execute(
      `SELECT COALESCE(MAX(attempt_number), 0) + 1 AS next_number
       FROM quiz_attempts
       WHERE quiz_id = ?
         AND student_id = ?`,
      [id, user.user_id]
    );

    const nextNumber = Number(number[0].next_number);

    // Create the attempt and associate it with the student's enrollment.
    const [insert] = await connection.execute(
      `INSERT INTO quiz_attempts (
          quiz_id,
          student_id,
          enrollment_id,
          attempt_number,
          status
       )
       VALUES (?, ?, ?, ?, 'in_progress')`,
      [
        id,
        user.user_id,
        enrollments[0].enrollment_id,
        nextNumber
      ]
    );

    // Retrieve the database-generated start timestamp.
    const [created] = await connection.execute(
      `SELECT started_at
       FROM quiz_attempts
       WHERE attempt_id = ?`,
      [insert.insertId]
    );

    return {
      attempt_id: insert.insertId,
      quiz_id: id,
      attempt_number: nextNumber,
      time_limit_minutes: quiz.time_limit_minutes,
      started_at: created[0].started_at
    };
  });
}

// Compares two arrays as sets of numeric IDs, ignoring their order.
function sameSet(a, b) {
  const aa = [...a].map(Number).sort((x, y) => x - y);
  const bb = [...b].map(Number).sort((x, y) => x - y);

  return (
    aa.length === bb.length &&
    aa.every((value, index) => value === bb[index])
  );
}

// Validates the structure and basic values of submitted answers.
function validateSubmissionAnswers(answers) {
  if (!Array.isArray(answers) || answers.length > 200) {
    throw new HttpError(422, 'Invalid answers.');
  }

  const questionIds = new Set();

  for (const answer of answers) {
    if (!isPlainObject(answer)) {
      throw new HttpError(
        422,
        'Each answer must be a valid object.'
      );
    }

    const questionId = parsePositiveId(
      answer.question_id,
      'question ID'
    );

    // Reject duplicate answers for the same question.
    if (questionIds.has(questionId)) {
      throw new HttpError(
        422,
        'Duplicate question answers are not allowed.'
      );
    }

    questionIds.add(questionId);

    // Validate optional free-text answers.
    if (
      answer.answer_text !== undefined &&
      answer.answer_text !== null &&
      (
        typeof answer.answer_text !== 'string' ||
        answer.answer_text.length > 5000
      )
    ) {
      throw new HttpError(422, 'Invalid answer text.');
    }

    // Validate selected option IDs and reject duplicates.
    if (answer.selected_option_ids !== undefined) {
      if (!Array.isArray(answer.selected_option_ids)) {
        throw new HttpError(
          422,
          'Selected options must be an array.'
        );
      }

      const optionIds = new Set();

      for (const optionId of answer.selected_option_ids) {
        const normalizedId = parsePositiveId(
          optionId,
          'selected option ID'
        );

        if (optionIds.has(normalizedId)) {
          throw new HttpError(
            422,
            'Duplicate selected options are not allowed.'
          );
        }

        optionIds.add(normalizedId);
      }
    }
  }
}

// Submits a student's answers and automatically grades objective questions.
async function submitAttempt(attemptId, answers, user) {
  const id = parsePositiveId(attemptId, 'attempt ID');

  if (!user || user.role_key !== 'student') {
    throw new HttpError(403, 'Only students can submit quiz attempts.');
  }

  validateSubmissionAnswers(answers);

  const result = await withTransaction(async connection => {
    // Lock the attempt and retrieve its quiz settings.
    const [attemptRows] = await connection.execute(
      `SELECT
          a.*,
          q.time_limit_minutes,
          q.passing_percentage,
          q.quiz_id
       FROM quiz_attempts a
       JOIN quizzes q
         ON q.quiz_id = a.quiz_id
       WHERE a.attempt_id = ?
         AND a.student_id = ?
       FOR UPDATE`,
      [id, user.user_id]
    );

    if (!attemptRows.length) {
      throw new HttpError(404, 'Quiz attempt not found.');
    }

    const attempt = attemptRows[0];

    // Only attempts that are still in progress can be submitted.
    if (attempt.status !== 'in_progress') {
      throw new HttpError(
        409,
        'This quiz attempt is already submitted or closed.'
      );
    }

    // Expire the attempt when its configured time limit has passed.
    if (
      attempt.time_limit_minutes &&
      Date.now() >
        new Date(attempt.started_at).getTime() +
        Number(attempt.time_limit_minutes) * 60000
    ) {
      await connection.execute(
        `UPDATE quiz_attempts
         SET status = 'expired',
             submitted_at = UTC_TIMESTAMP()
         WHERE attempt_id = ?`,
        [id]
      );

      return { __expired: true };
    }

    // Retrieve all questions belonging to this quiz.
    const [questions] = await connection.execute(
      `SELECT question_id, question_type, points
       FROM quiz_questions
       WHERE quiz_id = ?`,
      [attempt.quiz_id]
    );

    const questionMap = new Map(
      questions.map(question => [
        Number(question.question_id),
        question
      ])
    );

    const submittedIds = new Set();
    let objectiveScore = 0;

    // Manual grading is required if at least one short-answer question exists.
    const needsManual = questions.some(
      question => question.question_type === 'short_answer'
    );

    // Validate and save each submitted answer.
    for (const answer of answers) {
      const questionId = parsePositiveId(
        answer.question_id,
        'question ID'
      );

      const question = questionMap.get(questionId);

      if (!question || submittedIds.has(questionId)) {
        throw new HttpError(
          422,
          'Each answer must reference a unique question in this quiz.'
        );
      }

      submittedIds.add(questionId);

      // Save short answers for later instructor grading.
      if (question.question_type === 'short_answer') {
        if (
          Array.isArray(answer.selected_option_ids) &&
          answer.selected_option_ids.length > 0
        ) {
          throw new HttpError(
            422,
            'Short-answer questions do not accept selected options.'
          );
        }

        await connection.execute(
          `INSERT INTO quiz_attempt_answers (
              attempt_id,
              question_id,
              answer_text,
              is_correct,
              points_awarded
           )
           VALUES (?, ?, ?, NULL, 0)`,
          [
            id,
            questionId,
            answer.answer_text ?? ''
          ]
        );

        continue;
      }

      // Normalize the selected option IDs.
      const selected = Array.isArray(answer.selected_option_ids)
        ? answer.selected_option_ids.map(value =>
            parsePositiveId(value, 'selected option ID')
          )
        : [];

      if (!selected.length) {
        throw new HttpError(
          422,
          `Select at least one option for question ${questionId}.`
        );
      }

      // Single-choice and true/false questions accept one option only.
      if (
        (
          question.question_type === 'single_choice' ||
          question.question_type === 'true_false'
        ) &&
        selected.length !== 1
      ) {
        throw new HttpError(
          422,
          `Question ${questionId} accepts exactly one selected option.`
        );
      }

      // Verify that every selected option belongs to the current question.
      const placeholders = selected.map(() => '?').join(', ');

      const [chosenRows] = await connection.execute(
        `SELECT option_id
         FROM quiz_options
         WHERE question_id = ?
           AND option_id IN (${placeholders})`,
        [questionId, ...selected]
      );

      if (chosenRows.length !== selected.length) {
        throw new HttpError(
          422,
          `One or more selected options do not belong to question ${questionId}.`
        );
      }

      // Retrieve the correct option IDs for automatic grading.
      const [correctRows] = await connection.execute(
        `SELECT option_id
         FROM quiz_options
         WHERE question_id = ?
           AND is_correct = 1`,
        [questionId]
      );

      // An answer is correct only when its selected option set matches exactly.
      const correct = sameSet(
        selected,
        correctRows.map(row => row.option_id)
      );

      const points = correct
        ? Number(question.points)
        : 0;

      objectiveScore += points;

      // Save the automatically graded answer.
      const [answerInsert] = await connection.execute(
        `INSERT INTO quiz_attempt_answers (
            attempt_id,
            question_id,
            answer_text,
            is_correct,
            points_awarded
         )
         VALUES (?, ?, NULL, ?, ?)`,
        [
          id,
          questionId,
          correct ? 1 : 0,
          points
        ]
      );

      // Save each selected option for the submitted answer.
      for (const optionId of selected) {
        await connection.execute(
          `INSERT INTO quiz_answer_selected_options (
              answer_id,
              option_id
           )
           VALUES (?, ?)`,
          [answerInsert.insertId, optionId]
        );
      }
    }

    // Create empty answer records for questions the student skipped.
    for (const question of questions) {
      if (submittedIds.has(Number(question.question_id))) {
        continue;
      }

      if (question.question_type === 'short_answer') {
        await connection.execute(
          `INSERT INTO quiz_attempt_answers (
              attempt_id,
              question_id,
              answer_text,
              is_correct,
              points_awarded
           )
           VALUES (?, ?, '', NULL, 0)`,
          [id, question.question_id]
        );
      } else {
        await connection.execute(
          `INSERT INTO quiz_attempt_answers (
              attempt_id,
              question_id,
              answer_text,
              is_correct,
              points_awarded
           )
           VALUES (?, ?, NULL, 0, 0)`,
          [id, question.question_id]
        );
      }
    }

    // Calculate the maximum possible score for the quiz.
    const maxScore = questions.reduce(
      (sum, question) => sum + Number(question.points),
      0
    );

    if (maxScore > MAX_QUIZ_TOTAL_POINTS) {
      throw new HttpError(
        500,
        'Quiz total points exceed the database limit.'
      );
    }

    // Calculate the automatically graded percentage.
    const percentage = maxScore > 0
      ? Number(
          ((objectiveScore / maxScore) * 100).toFixed(2)
        )
      : 0;

    // Keep the attempt pending when manual grading is required.
    const status = needsManual ? 'submitted' : 'graded';

    // Save the final submission state and automatic score.
    await connection.execute(
      `UPDATE quiz_attempts
       SET status = ?,
           submitted_at = UTC_TIMESTAMP(),
           score = ?,
           max_score = ?,
           percentage = ?,
           passed = ?
       WHERE attempt_id = ?`,
      [
        status,
        objectiveScore,
        maxScore,
        needsManual ? null : percentage,
        needsManual
          ? null
          : (
              percentage >= Number(attempt.passing_percentage)
                ? 1
                : 0
            ),
        id
      ]
    );

    return {
      attempt_id: id,
      status,
      score: objectiveScore,
      max_score: maxScore,
      percentage: needsManual ? null : percentage,
      passed: needsManual
        ? null
        : percentage >= Number(attempt.passing_percentage),
      manual_review_required: needsManual
    };
  });

  // Return an expiration error after the transaction saves the expired status.
  if (result.__expired) {
    throw new HttpError(
      409,
      'The quiz time limit has expired.'
    );
  }

  return result;
}

// Allows an authorized instructor to grade short-answer responses.
async function gradeShortAnswers(attemptId, grades, user) {
  const id = parsePositiveId(attemptId, 'attempt ID');

  // Validate the submitted grading data.
  if (
    !Array.isArray(grades) ||
    grades.length === 0 ||
    grades.length > 200
  ) {
    throw new HttpError(
      422,
      'grades must contain between 1 and 200 items.'
    );
  }

  const answerIds = new Set();

  for (const grade of grades) {
    if (!isPlainObject(grade)) {
      throw new HttpError(
        422,
        'Each grade must be a valid object.'
      );
    }

    const answerId = parsePositiveId(
      grade.answer_id,
      'answer ID'
    );

    // Reject duplicate grading entries.
    if (answerIds.has(answerId)) {
      throw new HttpError(
        422,
        'Duplicate answer IDs are not allowed.'
      );
    }

    answerIds.add(answerId);

    // Validate awarded points and correctness.
    if (
      typeof grade.points_awarded !== 'number' ||
      !Number.isFinite(grade.points_awarded) ||
      grade.points_awarded < 0 ||
      Math.abs(grade.points_awarded * 100 -
        Math.round(grade.points_awarded * 100)
        ) > 1e-8
    ) {
      throw new HttpError(422, 'Invalid awarded points.');
    }

    if (typeof grade.is_correct !== 'boolean') {
      throw new HttpError(422, 'Invalid correctness value.');
    }
  }

  // Retrieve the quiz course to verify instructor access.
  const attemptRows = await query(
    `SELECT
        a.attempt_id,
        a.quiz_id,
        q.course_id
     FROM quiz_attempts a
     JOIN quizzes q
       ON q.quiz_id = a.quiz_id
     WHERE a.attempt_id = ?`,
    [id]
  );

  if (!attemptRows.length) {
    throw new HttpError(404, 'Quiz attempt not found.');
  }

  await assertCourseAccess(attemptRows[0].course_id, user);

  return withTransaction(async connection => {
    // Lock the attempt before applying manual grades.
    const [attempts] = await connection.execute(
      `SELECT *
       FROM quiz_attempts
       WHERE attempt_id = ?
       FOR UPDATE`,
      [id]
    );

    if (!attempts.length) {
      throw new HttpError(404, 'Quiz attempt not found.');
    }

    const attempt = attempts[0];

    // Only submitted attempts awaiting review can be graded.
    if (attempt.status !== 'submitted') {
      throw new HttpError(
        409,
        'Only submitted attempts awaiting review can be graded.'
      );
    }

    // Validate and save each instructor-assigned grade.
    for (const grade of grades) {
      const answerId = parsePositiveId(
        grade.answer_id,
        'answer ID'
      );

      const points = grade.points_awarded;

      const [rows] = await connection.execute(
        `SELECT
            a.answer_id,
            q.points,
            q.question_type
         FROM quiz_attempt_answers a
         JOIN quiz_questions q
           ON q.question_id = a.question_id
         WHERE a.answer_id = ?
           AND a.attempt_id = ?`,
        [answerId, id]
      );

      // Ensure the answer belongs to this attempt and is short-answer.
      if (
        !rows.length ||
        rows[0].question_type !== 'short_answer' ||
        points > Number(rows[0].points)
      ) {
        throw new HttpError(
          422,
          'Each grade must reference a short-answer response and award between zero and the question points.'
        );
      }

      await connection.execute(
        `UPDATE quiz_attempt_answers
         SET is_correct = ?,
             points_awarded = ?
         WHERE answer_id = ?
           AND attempt_id = ?`,
        [
          grade.is_correct ? 1 : 0,
          points,
          answerId,
          id
        ]
      );
    }

    // Check whether any short-answer responses still need grading.
    const [pending] = await connection.execute(
      `SELECT COUNT(*) AS total
       FROM quiz_attempt_answers
       WHERE attempt_id = ?
         AND is_correct IS NULL`,
      [id]
    );

    if (Number(pending[0].total) > 0) {
      throw new HttpError(
        409,
        'Grade every short-answer response before finalizing the attempt.'
      );
    }

    // Calculate the total score after manual grading.
    const [aggregate] = await connection.execute(
      `SELECT COALESCE(SUM(points_awarded), 0) AS score
       FROM quiz_attempt_answers
       WHERE attempt_id = ?`,
      [id]
    );

    const score = Number(aggregate[0].score);
    const maxScore = Number(attempt.max_score || 0);

    if (
      score > maxScore ||
      score > MAX_QUIZ_TOTAL_POINTS
    ) {
      throw new HttpError(
        500,
        'The calculated quiz score is outside the allowed range.'
      );
    }

    // Calculate the final percentage.
    const percentage = maxScore > 0
      ? Number(
          ((score / maxScore) * 100).toFixed(2)
        )
      : 0;

    // Retrieve the passing percentage configured for this quiz.
    const [quiz] = await connection.execute(
      `SELECT passing_percentage
       FROM quizzes
       WHERE quiz_id = ?`,
      [attempt.quiz_id]
    );

    if (!quiz.length) {
      throw new HttpError(404, 'Quiz not found.');
    }

    const passed =
      percentage >= Number(quiz[0].passing_percentage) ? 1 : 0;

    // Finalize the attempt with the complete manually reviewed score.
    await connection.execute(
      `UPDATE quiz_attempts
       SET status = 'graded',
           score = ?,
           percentage = ?,
           passed = ?
       WHERE attempt_id = ?`,
      [score, percentage, passed, id]
    );

    return {
      attempt_id: id,
      status: 'graded',
      score,
      max_score: maxScore,
      percentage,
      passed: Boolean(passed)
    };
  });
}

// Returns the authenticated student's attempts for a specific quiz.
async function attemptsForStudent(quizId, user) {
  const id = parsePositiveId(quizId, 'quiz ID');

  if (!user || user.role_key !== 'student') {
    throw new HttpError(
      403,
      'Only students can access their quiz attempts.'
    );
  }

  return query(
    `SELECT
        attempt_id,
        quiz_id,
        attempt_number,
        status,
        started_at,
        submitted_at,
        score,
        max_score,
        percentage,
        passed
     FROM quiz_attempts
     WHERE quiz_id = ?
       AND student_id = ?
     ORDER BY attempt_number DESC`,
    [id, user.user_id]
  );
}

// Export quiz management, student, and grading operations.
module.exports = {
  createQuiz,
  updateQuiz,
  deleteQuiz,
  getQuizForManagement,
  addQuestion,
  updateQuestion,
  deleteQuestion,
  getQuizForStudent,
  startAttempt,
  submitAttempt,
  gradeShortAnswers,
  attemptsForStudent
};
