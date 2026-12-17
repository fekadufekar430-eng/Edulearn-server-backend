
const crypto = require('crypto');

const { query, withTransaction } = require('../config/database');
const HttpError = require('../utils/http-error');
const { assertLessonAccess, assertCourseAccess } = require('./catalog.service');

// Returns exercises for a lesson after checking course visibility and access.
async function listForLesson(lessonId, user) {
  const lessonRows = await query(
    `SELECT
        l.lesson_id,
        l.status AS lesson_status,
        m.course_id,
        m.status AS module_status,
        c.status AS course_status,
        c.instructor_id
     FROM lessons l
     JOIN modules m
       ON m.module_id = l.module_id
     JOIN courses c
       ON c.course_id = m.course_id
     WHERE l.lesson_id = ?
       AND c.deleted_at IS NULL`,
    [lessonId]
  );

  if (!lessonRows.length) {
    throw new HttpError(404, 'Lesson not found.');
  }

  const lesson = lessonRows[0];

  // Only the administrator or the instructor who owns the course has owner access.
  const owner = Boolean(
    user &&
    (
      user.role_key === 'administrator' ||
      (
        user.role_key === 'instructor' &&
        Number(user.user_id) === Number(lesson.instructor_id)
      )
    )
  );

  if (!owner) {
    // Hide unpublished lessons from users who do not own the course.
    if (
      lesson.course_status !== 'published' ||
      lesson.module_status !== 'published' ||
      lesson.lesson_status !== 'published'
    ) {
      throw new HttpError(404, 'Lesson not found.');
    }

    // Students must be enrolled before accessing lesson exercises.
    if (!user || user.role_key !== 'student') {
      throw new HttpError(
        403,
        'Student enrollment is required.'
      );
    }

    const enrolled = await query(
      `SELECT enrollment_id
       FROM enrollments
       WHERE course_id = ?
         AND student_id = ?
         AND status IN ('active', 'completed')
       LIMIT 1`,
      [lesson.course_id, user.user_id]
    );

    if (!enrolled.length) {
      throw new HttpError(
        403,
        'Enroll in this course to access its exercises.'
      );
    }
  }

  // Owners can view unpublished exercises; other users see published exercises only.
  const roleKey = owner ? user.role_key : 'guest';

  const exercises = await query(
    `SELECT
        exercise_id,
        lesson_id,
        title,
        instructions,
        starter_html,
        starter_css,
        starter_js,
        max_score,
        passing_score,
        max_attempts,
        position,
        status
     FROM exercises
     WHERE lesson_id = ?
       AND (
         status = 'published'
         OR ? IN ('instructor', 'administrator')
       )
     ORDER BY position`,
    [lessonId, roleKey]
  );

  return exercises;
}

// Creates a new exercise in draft status.
async function create(input, user) {
  // Confirm that the user can manage the lesson.
  await assertLessonAccess(input.lesson_id, user);

  // Exercises must have test cases before they can be published.
  if (input.status === 'published') {
    throw new HttpError(422, 'Create the exercise as a draft, add test cases, then publish it.');
  }

  // Validate the exercise scoring configuration.
  const maxScore = Number(input.max_score ?? 100);
  const passingScore = Number(input.passing_score ?? 60);

  if (!Number.isFinite(maxScore) || !Number.isFinite(passingScore) || maxScore <= 0 || passingScore < 0 || passingScore > maxScore) {
    throw new HttpError(422, 'passing_score must be between zero and max_score, and max_score must be positive.');
  }

  const result = await query(
    `INSERT INTO exercises (lesson_id, title, instructions, starter_html, starter_css, starter_js,
      max_score, passing_score, max_attempts, position, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.lesson_id,
      input.title,
      input.instructions,
      input.starter_html || null,
      input.starter_css || null,
      input.starter_js || null,
      input.max_score ?? 100,
      input.passing_score ?? 60,
      input.max_attempts ?? null,
      input.position || 1,
      'draft'
    ]
  );

  // Return the newly created exercise with its management details.
  return getById(result.insertId, user, true);
}

// Retrieves an exercise and includes hidden test cases only for its owner.
async function getById(exerciseId, user, includeHidden = false) {
  const rows = await query(
    `SELECT
        x.*,
        l.module_id,
        m.course_id,
        c.instructor_id,
        c.status AS course_status,
        m.status AS module_status,
        l.status AS lesson_status
     FROM exercises x
     JOIN lessons l ON l.lesson_id = x.lesson_id
     JOIN modules m ON m.module_id = l.module_id
     JOIN courses c ON c.course_id = m.course_id
     WHERE x.exercise_id = ?
       AND c.deleted_at IS NULL
     LIMIT 1`,
    [exerciseId]
  );

  if (!rows.length) {
    throw new HttpError(404, 'Exercise not found.');
  }

  const exercise = rows[0];

  // Only an administrator or the actual course instructor is an owner.
  const owner = Boolean(
    user &&
    (
      user.role_key === 'administrator' ||
      (
        user.role_key === 'instructor' &&
        Number(user.user_id) === Number(exercise.instructor_id)
      )
    )
  );

  // Non-owners cannot access exercises in unpublished courses, modules, or lessons.
  if (
    (
      exercise.status !== 'published' ||
      exercise.course_status !== 'published' ||
      exercise.module_status !== 'published' ||
      exercise.lesson_status !== 'published'
    ) &&
    !owner
  ) {
    throw new HttpError(404, 'Exercise not found.');
  }

  // Authenticated non-owners must have an active or completed enrollment.
  if (user && user.role_key !== 'administrator' && !owner) {
    const enrolled = await query(
      `SELECT enrollment_id
       FROM enrollments
       WHERE course_id = ?
         AND student_id = ?
         AND status IN ('active', 'completed')
       LIMIT 1`,
      [exercise.course_id, user.user_id]
    );

    if (!enrolled.length) {
      throw new HttpError(
        403,
        'Enroll in this course to access its exercises.'
      );
    }
  }

  if (includeHidden && owner) {
    // Owners need the full test-case definitions to manage the exercise.
    exercise.test_cases = await query(
      `SELECT
          test_case_id,
          name,
          test_type,
          test_definition,
          expected_result,
          points,
          is_hidden,
          position
       FROM exercise_test_cases
       WHERE exercise_id = ?
       ORDER BY position`,
      [exerciseId]
    );
  } else {
    // Students receive visible test-case information without hidden definitions.
    exercise.test_cases = await query(
      `SELECT
          test_case_id,
          name,
          test_type,
          points,
          is_hidden,
          position
       FROM exercise_test_cases
       WHERE exercise_id = ?
         AND is_hidden = 0
       ORDER BY position`,
      [exerciseId]
    );
  }

  // Remove internal course ownership and publication fields from the response.
  delete exercise.instructor_id;
  delete exercise.course_status;
  delete exercise.module_status;
  delete exercise.lesson_status;

  return exercise;
}

// Updates exercise details while protecting exercises that already have submissions.
async function update(exerciseId, input, user) {
  const exercise = await getById(exerciseId, user, true);
  await assertCourseAccess(exercise.course_id, user);

  // Only these predefined columns can be updated.
  const allowed = [
    'title',
    'instructions',
    'starter_html',
    'starter_css',
    'starter_js',
    'max_score',
    'passing_score',
    'max_attempts',
    'position',
    'status'
  ];

  const entries = Object.entries(input).filter(([key]) =>
    allowed.includes(key)
  );

  if (!entries.length) {
    throw new HttpError(400, 'No exercise fields supplied.');
  }

  await withTransaction(async (connection) => {
    // Lock the exercise so concurrent updates cannot change its state unexpectedly.
    const [locked] = await connection.execute(
      'SELECT exercise_id, max_score, passing_score FROM exercises WHERE exercise_id = ? FOR UPDATE',
      [exerciseId]
    );

    if (!locked.length) {
      throw new HttpError(404, 'Exercise not found.');
    }

    // Preserve the original exercise content after students have submitted it.
    const [submissionCount] = await connection.execute(
      'SELECT COUNT(*) AS total FROM exercise_submissions WHERE exercise_id = ?',
      [exerciseId]
    );

    if (Number(submissionCount[0].total) > 0 && entries.some(([key]) => key !== 'status')) {
      throw new HttpError(409, 'Exercise content and scoring cannot be changed after student submissions exist. You may only change its publication status.');
    }

    // Validate the final scoring values, including values not changed in this request.
    const effectiveMax = Number(input.max_score ?? locked[0].max_score);
    const effectivePass = Number(input.passing_score ?? locked[0].passing_score);

    if (!Number.isFinite(effectiveMax) || !Number.isFinite(effectivePass) || effectiveMax <= 0 || effectivePass < 0 || effectivePass > effectiveMax) {
      throw new HttpError(422, 'passing_score must be between zero and max_score, and max_score must be positive.');
    }

    // An exercise must have at least one test case before publication.
    if (input.status === 'published') {
      const [count] = await connection.execute(
        'SELECT COUNT(*) AS total FROM exercise_test_cases WHERE exercise_id = ?',
        [exerciseId]
      );

      if (Number(count[0].total) === 0) {
        throw new HttpError(422, 'Add at least one test case before publishing this exercise.');
      }
    }

    // Column names come only from the predefined allowlist above.
    const set = entries.map(([key]) => `\`${key}\` = ?`).join(', ');

    await connection.execute(
      `UPDATE exercises SET ${set} WHERE exercise_id = ?`,
      [...entries.map(([, value]) => value), exerciseId]
    );
  });

  return getById(exerciseId, user, true);
}

// Deletes an exercise only when no student submissions exist.
async function deleteExercise(exerciseId, user) {
  const exercise = await getById(exerciseId, user, true);
  await assertCourseAccess(exercise.course_id, user);

  await withTransaction(async (connection) => {
    // Lock the exercise before checking its submission history.
    const [locked] = await connection.execute(
      'SELECT exercise_id FROM exercises WHERE exercise_id = ? FOR UPDATE',
      [exerciseId]
    );

    if (!locked.length) {
      throw new HttpError(404, 'Exercise not found.');
    }

    const [submitted] = await connection.execute(
      'SELECT COUNT(*) AS total FROM exercise_submissions WHERE exercise_id = ?',
      [exerciseId]
    );

    if (Number(submitted[0].total) > 0) {
      throw new HttpError(409, 'An exercise with student submissions cannot be deleted. Change its status to draft instead.');
    }

    await connection.execute(
      'DELETE FROM exercises WHERE exercise_id = ?',
      [exerciseId]
    );
  });

  return { deleted: true };
}

// Adds a test case to an exercise that is still in draft status.
async function addTestCase(exerciseId, input, user) {
  const exercise = await getById(exerciseId, user, true);
  await assertCourseAccess(exercise.course_id, user);

  // Validate the test-case name.
  if (
    !input ||
    typeof input.name !== 'string' ||
    !input.name.trim() ||
    input.name.length > 200
  ) {
    throw new HttpError(422, 'A valid test-case name is required.');
  }

  // Allow only supported evaluator test types.
  const testType = input.test_type || 'dom';

  if (!['dom', 'css', 'js_output', 'custom'].includes(testType)) {
    throw new HttpError(422, 'Invalid test type.');
  }

  // The test definition must be a JSON object.
  if (
    !input.test_definition ||
    typeof input.test_definition !== 'object' ||
    Array.isArray(input.test_definition)
  ) {
    throw new HttpError(422, 'Test definition must be a JSON object.');
  }

  // Validate the supported expected-result data types.
  if (
    input.expected_result !== undefined &&
    input.expected_result !== null &&
    !['string', 'number', 'boolean', 'object'].includes(
      typeof input.expected_result
    )
  ) {
    throw new HttpError(422, 'Invalid expected result.');
  }

  // Convert JSON values into strings for database storage.
  const definitionJson = JSON.stringify(input.test_definition);
  const expectedJson =
    input.expected_result == null
      ? null
      : JSON.stringify(input.expected_result);

  // Limit the amount of data stored in each test case.
  if (definitionJson.length > 50000) {
    throw new HttpError(422, 'Test definition is too large.');
  }

  if (expectedJson && expectedJson.length > 10000) {
    throw new HttpError(422, 'Expected result is too large.');
  }

  const points = input.points ?? 1;
  const position = input.position ?? 1;

  if (!Number.isFinite(Number(points)) || Number(points) <= 0 || Number(points) > 9999.99) {
    throw new HttpError(422, 'Test-case points must be greater than zero.');
  }

  if (!Number.isInteger(Number(position)) || Number(position) < 1) {
    throw new HttpError(422, 'Test-case position must be a positive integer.');
  }

  if (
    input.is_hidden !== undefined &&
    typeof input.is_hidden !== 'boolean'
  ) {
    throw new HttpError(422, 'is_hidden must be a boolean.');
  }

  const testCaseId = await withTransaction(async (connection) => {
    // Lock the exercise while checking its status and inserting the test case.
    const [locked] = await connection.execute(
      'SELECT exercise_id, status FROM exercises WHERE exercise_id = ? FOR UPDATE',
      [exerciseId]
    );

    if (!locked.length) {
      throw new HttpError(404, 'Exercise not found.');
    }

    if (locked[0].status !== 'draft') {
      throw new HttpError(
        409,
        'Move the exercise to draft before changing its test cases.'
      );
    }

    // Test cases cannot be changed after student submissions begin.
    const [submitted] = await connection.execute(
      'SELECT COUNT(*) AS total FROM exercise_submissions WHERE exercise_id = ?',
      [exerciseId]
    );

    if (Number(submitted[0].total) > 0) {
      throw new HttpError(
        409,
        'Test cases cannot be changed after the first student submission.'
      );
    }

    const [insert] = await connection.execute(
      `INSERT INTO exercise_test_cases
        (exercise_id, name, test_type, test_definition,
         expected_result, points, is_hidden, position)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        exerciseId,
        input.name.trim(),
        testType,
        definitionJson,
        expectedJson,
        points,
        input.is_hidden === true ? 1 : 0,
        position
      ]
    );

    return insert.insertId;
  });

  return {
    test_case_id: testCaseId,
    exercise_id: exerciseId
  };
}

// Updates an existing test case after validating its supplied fields.
async function updateTestCase(exerciseId, testCaseId, input, user) {
  const exercise = await getById(exerciseId, user, true);
  await assertCourseAccess(exercise.course_id, user);

  // Only supported test-case fields can be changed.
  const allowed = [
    'name',
    'test_type',
    'test_definition',
    'expected_result',
    'points',
    'is_hidden',
    'position'
  ];

  const entries = Object.entries(input || {}).filter(([key]) =>
    allowed.includes(key)
  );

  if (!entries.length) {
    throw new HttpError(400, 'No test-case fields supplied.');
  }

  const values = {};

  // Validate each supplied field before building the update query.
  for (const [key, value] of entries) {
    if (key === 'name') {
      if (
        typeof value !== 'string' ||
        !value.trim() ||
        value.length > 200
      ) {
        throw new HttpError(422, 'Invalid test-case name.');
      }

      values[key] = value.trim();
    } else if (key === 'test_type') {
      if (!['dom', 'css', 'js_output', 'custom'].includes(value)) {
        throw new HttpError(422, 'Invalid test type.');
      }

      values[key] = value;
    } else if (key === 'test_definition') {
      if (
        !value ||
        typeof value !== 'object' ||
        Array.isArray(value)
      ) {
        throw new HttpError(422, 'Test definition must be a JSON object.');
      }

      const json = JSON.stringify(value);

      if (json.length > 50000) {
        throw new HttpError(422, 'Test definition is too large.');
      }

      values[key] = json;
    } else if (key === 'expected_result') {
      if (value === null) {
        values[key] = null;
      } else {
        const type = typeof value;

        if (!['string', 'number', 'boolean', 'object'].includes(type)) {
          throw new HttpError(422, 'Invalid expected result.');
        }

        const json = JSON.stringify(value);

        if (json.length > 10000) {
          throw new HttpError(422, 'Expected result is too large.');
        }

        values[key] = json;
      }
    } else if (key === 'points') {
      if (
        !Number.isFinite(Number(value)) ||
        Number(value) <= 0 ||
        Number(value) > 9999.99
      ) {
        throw new HttpError(422, 'Invalid test-case points.');
      }

      values[key] = value;
    } else if (key === 'is_hidden') {
      if (typeof value !== 'boolean') {
        throw new HttpError(422, 'is_hidden must be a boolean.');
      }

      values[key] = value ? 1 : 0;
    } else if (key === 'position') {
      if (!Number.isInteger(Number(value)) || Number(value) < 1) {
        throw new HttpError(422, 'Position must be a positive integer.');
      }

      values[key] = value;
    }
  }

  await withTransaction(async (connection) => {
    // Lock the exercise to prevent concurrent test-case changes.
    const [locked] = await connection.execute(
      'SELECT exercise_id, status FROM exercises WHERE exercise_id = ? FOR UPDATE',
      [exerciseId]
    );

    if (!locked.length) {
      throw new HttpError(404, 'Exercise not found.');
    }

    if (locked[0].status !== 'draft') {
      throw new HttpError(
        409,
        'Move the exercise to draft before changing its test cases.'
      );
    }

    // Preserve test-case definitions once student submissions exist.
    const [submitted] = await connection.execute(
      'SELECT COUNT(*) AS total FROM exercise_submissions WHERE exercise_id = ?',
      [exerciseId]
    );

    if (Number(submitted[0].total) > 0) {
      throw new HttpError(
        409,
        'Test cases cannot be changed after the first student submission.'
      );
    }

    // Confirm that this test case belongs to the specified exercise.
    const [testCase] = await connection.execute(
      `SELECT test_case_id
       FROM exercise_test_cases
       WHERE test_case_id = ? AND exercise_id = ?
       FOR UPDATE`,
      [testCaseId, exerciseId]
    );

    if (!testCase.length) {
      throw new HttpError(404, 'Test case not found.');
    }

    // Build the update using only validated column names.
    const columns = Object.keys(values);
    const setClause = columns.map((key) => `\`${key}\` = ?`).join(', ');

    await connection.execute(
      `UPDATE exercise_test_cases
       SET ${setClause}
       WHERE test_case_id = ? AND exercise_id = ?`,
      [...columns.map((key) => values[key]), testCaseId, exerciseId]
    );
  });

  // Return the updated test case.
  const [updated] = await query(
    `SELECT
        test_case_id,
        exercise_id,
        name,
        test_type,
        test_definition,
        expected_result,
        points,
        is_hidden,
        position
     FROM exercise_test_cases
     WHERE test_case_id = ? AND exercise_id = ?`,
    [testCaseId, exerciseId]
  );

  return updated[0] || null;
}

// Deletes a test case only while the exercise is a draft with no submissions.
async function deleteTestCase(exerciseId, testCaseId, user) {
  const exercise = await getById(exerciseId, user, true);
  await assertCourseAccess(exercise.course_id, user);

  await withTransaction(async (connection) => {
    // Lock the exercise before checking whether deletion is allowed.
    const [locked] = await connection.execute(
      'SELECT exercise_id, status FROM exercises WHERE exercise_id=? FOR UPDATE',
      [exerciseId]
    );

    if (!locked.length) {
      throw new HttpError(404, 'Exercise not found.');
    }

    if (locked[0].status !== 'draft') {
      throw new HttpError(409, 'Move the exercise to draft before changing its test cases.');
    }

    const [submitted] = await connection.execute(
      'SELECT COUNT(*) AS total FROM exercise_submissions WHERE exercise_id=?',
      [exerciseId]
    );

    if (Number(submitted[0].total) > 0) {
      throw new HttpError(409, 'Test cases cannot be changed after the first student submission.');
    }

    const [result] = await connection.execute(
      'DELETE FROM exercise_test_cases WHERE test_case_id=? AND exercise_id=?',
      [testCaseId, exerciseId]
    );

    if (!result.affectedRows) {
      throw new HttpError(404, 'Test case not found.');
    }
  });

  return { deleted: true };
}

// Saves a student's exercise submission for evaluation by the isolated worker.
async function submit(exerciseId, input, user) {
  if (!user || user.role_key !== 'student') {
    throw new HttpError(403, 'Only students can submit exercises.');
  }

  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new HttpError(422, 'Invalid submission data.');
  }

  // Validate the submitted HTML, CSS, and JavaScript source lengths.
  for (const field of ['html_code', 'css_code', 'js_code']) {
    const value = input[field];

    if (value !== undefined && value !== null) {
      if (typeof value !== 'string' || value.length > 100000) {
        throw new HttpError(422, `${field} must be a string of at most 100000 characters.`);
      }
    }
  }

  const exercise = await getById(exerciseId, user, false);

  // Check that the student has an active enrollment in the course.
  const enrollmentRows = await query(
    `SELECT enrollment_id
     FROM enrollments
     WHERE course_id = ?
       AND student_id = ?
       AND status = 'active'
     LIMIT 1`,
    [exercise.course_id, user.user_id]
  );

  if (!enrollmentRows.length) {
    throw new HttpError(
      403,
      'An active course enrollment is required to submit this exercise.'
    );
  }

  return withTransaction(async (connection) => {
    // Lock the exercise to safely enforce its publication status and attempt limit.
    const [lockedExercise] = await connection.execute(
      `SELECT exercise_id, max_attempts, max_score, status
       FROM exercises
       WHERE exercise_id = ?
       FOR UPDATE`,
      [exerciseId]
    );

    if (
      !lockedExercise.length ||
      lockedExercise[0].status !== 'published'
    ) {
      throw new HttpError(404, 'Published exercise not found.');
    }

    // Recheck and lock the student's active enrollment inside the transaction.
    const [enrollments] = await connection.execute(
      `SELECT enrollment_id
       FROM enrollments
       WHERE course_id = ?
         AND student_id = ?
         AND status = 'active'
       LIMIT 1
       FOR UPDATE`,
      [exercise.course_id, user.user_id]
    );

    if (!enrollments.length) {
      throw new HttpError(
        403,
        'An active course enrollment is required to submit this exercise.'
      );
    }

    const enrollmentId = enrollments[0].enrollment_id;

    // Calculate the next attempt number for this student and exercise.
    const [counts] = await connection.execute(
      `SELECT COUNT(*) AS total
       FROM exercise_submissions
       WHERE exercise_id = ?
         AND student_id = ?`,
      [exerciseId, user.user_id]
    );

    const attemptNumber = Number(counts[0].total) + 1;

    // Enforce the maximum number of allowed attempts when configured.
    if (
      lockedExercise[0].max_attempts !== null &&
      attemptNumber > Number(lockedExercise[0].max_attempts)
    ) {
      throw new HttpError(409, 'Maximum exercise attempts reached.');
    }

    const [insert] = await connection.execute(
      `INSERT INTO exercise_submissions
        (exercise_id, student_id, enrollment_id, attempt_number,
         html_code, css_code, js_code, status, max_score)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'submitted', ?)`,
      [
        exerciseId,
        user.user_id,
        enrollmentId,
        attemptNumber,
        input.html_code ?? null,
        input.css_code ?? null,
        input.js_code ?? null,
        lockedExercise[0].max_score
      ]
    );

    return {
      submission_id: insert.insertId,
      exercise_id: exerciseId,
      attempt_number: attemptNumber,
      status: 'submitted',
      message: 'Submission saved. Evaluation must be performed by the isolated evaluator service.'
    };
  });
}

// Returns the current student's submission history for an exercise.
async function submissionHistory(exerciseId, user) {
  await getById(exerciseId, user, false);

  return query(
    `SELECT submission_id, exercise_id, attempt_number, status, score, max_score, feedback, submitted_at, evaluated_at
     FROM exercise_submissions
     WHERE exercise_id = ? AND student_id = ?
     ORDER BY attempt_number DESC`,
    [exerciseId, user.user_id]
  );
}

// Claims the next pending submission for the isolated evaluation worker.
async function claimNextSubmission() {
  return withTransaction(async (connection) => {
    const maxEvaluationAttempts = 5;
    const leaseMinutes = 5;

    // Mark submissions as failed if their evaluation worker repeatedly stops responding.
    await connection.execute(
      `UPDATE exercise_submissions
       SET status = 'error',
           claimed_at = NULL,
           claim_token = NULL,
           feedback = 'Evaluation worker failed repeatedly. Maximum retry attempts reached.',
           evaluated_at = UTC_TIMESTAMP()
       WHERE status = 'evaluating'
         AND evaluation_attempts >= ?
         AND (
           claimed_at IS NULL
           OR claimed_at < DATE_SUB(UTC_TIMESTAMP(), INTERVAL ${leaseMinutes} MINUTE)
         )`,
      [maxEvaluationAttempts]
    );

    // Find the oldest pending submission or one whose worker lease has expired.
    // SKIP LOCKED allows multiple workers to claim different submissions concurrently.
    const [rows] = await connection.execute(
      `SELECT
          s.submission_id,
          s.exercise_id,
          s.attempt_number,
          s.html_code,
          s.css_code,
          s.js_code,
          s.submitted_at,
          s.evaluation_attempts,
          x.title AS exercise_title,
          x.instructions,
          x.max_score
       FROM exercise_submissions s
       JOIN exercises x ON x.exercise_id = s.exercise_id
       WHERE x.status = 'published'
         AND s.evaluation_attempts < ?
         AND (
           s.status = 'submitted'
           OR (
             s.status = 'evaluating'
             AND (
               s.claimed_at IS NULL
               OR s.claimed_at < DATE_SUB(
                 UTC_TIMESTAMP(),
                 INTERVAL ${leaseMinutes} MINUTE
               )
             )
           )
         )
       ORDER BY s.submitted_at ASC, s.submission_id ASC
       LIMIT 1
       FOR UPDATE SKIP LOCKED`,
      [maxEvaluationAttempts]
    );

    if (!rows.length) {
      return { submission: null };
    }

    const submission = rows[0];

    // Generate a unique token that the worker must return with its evaluation.
    const claimToken = crypto.randomBytes(32).toString('hex');

    const [updated] = await connection.execute(
      `UPDATE exercise_submissions
       SET status = 'evaluating',
           claimed_at = UTC_TIMESTAMP(),
           claim_token = ?,
           evaluation_attempts = evaluation_attempts + 1
       WHERE submission_id = ?
         AND evaluation_attempts < ?`,
      [
        claimToken,
        submission.submission_id,
        maxEvaluationAttempts
      ]
    );

    if (!updated.affectedRows) {
      return { submission: null };
    }

    // Provide all test cases to the trusted evaluator, including hidden cases.
    const [testCases] = await connection.execute(
      `SELECT
          test_case_id,
          name,
          test_type,
          test_definition,
          expected_result,
          points,
          is_hidden,
          position
       FROM exercise_test_cases
       WHERE exercise_id = ?
       ORDER BY position`,
      [submission.exercise_id]
    );

    // Do not leave a submission in evaluating status when no test cases exist.
    if (!testCases.length) {
      await connection.execute(
        `UPDATE exercise_submissions
         SET status = 'error',
             claimed_at = NULL,
             claim_token = NULL,
             feedback = 'No test cases are configured for this exercise.',
             evaluated_at = UTC_TIMESTAMP()
         WHERE submission_id = ?`,
        [submission.submission_id]
      );

      return {
        submission: null,
        skipped_submission_id: submission.submission_id
      };
    }

    return {
      submission: {
        ...submission,
        claim_token: claimToken,
        evaluation_attempts:
          Number(submission.evaluation_attempts) + 1
      },
      test_cases
    };
  });
}

// Saves evaluation results only when they match the current worker claim.
async function recordEvaluation(submissionId, payload) {
  // Validate the overall evaluation payload and claim token format.
  if (
    !payload ||
    typeof payload !== 'object' ||
    Array.isArray(payload) ||
    typeof payload.claim_token !== 'string' ||
    !/^[a-f0-9]{64}$/.test(payload.claim_token) ||
    !Array.isArray(payload.results) ||
    payload.results.length === 0 ||
    payload.results.length > 200
  ) {
    throw new HttpError(422, 'Invalid evaluation payload.');
  }

  // Validate optional overall feedback.
  if (
    payload.feedback !== undefined &&
    payload.feedback !== null &&
    (
      typeof payload.feedback !== 'string' ||
      payload.feedback.length > 10000
    )
  ) {
    throw new HttpError(422, 'Invalid evaluation feedback.');
  }

  // Validate each individual test result before writing to the database.
  for (const result of payload.results) {
    if (!result || typeof result !== 'object' || Array.isArray(result)) {
      throw new HttpError(422, 'Each evaluation result must be an object.');
    }

    if (
      !Number.isInteger(Number(result.test_case_id)) ||
      Number(result.test_case_id) < 1
    ) {
      throw new HttpError(422, 'Invalid test_case_id.');
    }

    if (typeof result.passed !== 'boolean') {
      throw new HttpError(422, 'Each test result must include a boolean passed value.');
    }

    if (
      result.actual_output !== undefined &&
      result.actual_output !== null &&
      typeof result.actual_output !== 'string'
    ) {
      throw new HttpError(422, 'actual_output must be a string.');
    }

    if (
      result.feedback !== undefined &&
      result.feedback !== null &&
      (
        typeof result.feedback !== 'string' ||
        result.feedback.length > 1000
      )
    ) {
      throw new HttpError(422, 'Invalid test feedback.');
    }
  }

  return withTransaction(async (connection) => {
    // Lock the submission so only its current evaluation can be recorded.
    const [subRows] = await connection.execute(
      `SELECT submission_id, exercise_id, status, claim_token
       FROM exercise_submissions
       WHERE submission_id = ?
       FOR UPDATE`,
      [submissionId]
    );

    if (!subRows.length) {
      throw new HttpError(404, 'Submission not found.');
    }

    const submission = subRows[0];

    if (submission.status !== 'evaluating' || !submission.claim_token) {
      throw new HttpError(409, 'Submission is not currently being evaluated.');
    }

    // Compare claim tokens using a timing-safe comparison.
    const storedToken = Buffer.from(submission.claim_token, 'utf8');
    const receivedToken = Buffer.from(payload.claim_token, 'utf8');

    if (
      storedToken.length !== receivedToken.length ||
      !crypto.timingSafeEqual(storedToken, receivedToken)
    ) {
      throw new HttpError(409, 'Evaluation claim is no longer valid.');
    }

    // Load the official test cases and their configured point values.
    const [cases] = await connection.execute(
      `SELECT test_case_id, points
       FROM exercise_test_cases
       WHERE exercise_id = ?`,
      [submission.exercise_id]
    );

    if (!cases.length) {
      throw new HttpError(409, 'This exercise has no configured test cases.');
    }

    // Map test-case IDs to their point values for score calculation.
    const caseMap = new Map(
      cases.map((row) => [
        Number(row.test_case_id),
        Number(row.points)
      ])
    );

    // Require exactly one result for every configured test case.
    if (payload.results.length !== caseMap.size) {
      throw new HttpError(
        422,
        'The evaluator must return exactly one result for every test case.'
      );
    }

    let score = 0;
    const seen = new Set();

    for (const result of payload.results) {
      const id = Number(result.test_case_id);

      // Reject unknown test cases and duplicate result entries.
      if (!caseMap.has(id) || seen.has(id)) {
        throw new HttpError(
          422,
          'Each test result must reference a unique test case in this exercise.'
        );
      }

      seen.add(id);

      // Award the configured points only when the test passed.
      const points = result.passed ? caseMap.get(id) : 0;
      score += points;

      // Store or update the result for this submission and test case.
      await connection.execute(
        `INSERT INTO submission_test_results
          (submission_id, test_case_id, passed,
           points_awarded, actual_output, feedback)
         VALUES (?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           passed = VALUES(passed),
           points_awarded = VALUES(points_awarded),
           actual_output = VALUES(actual_output),
           feedback = VALUES(feedback)`,
        [
          submissionId,
          id,
          result.passed ? 1 : 0,
          points,
          result.actual_output == null
            ? null
            : result.actual_output.slice(0, 5000),
          result.feedback ?? null
        ]
      );
    }

    // Confirm that every configured test case received a result.
    if (seen.size !== caseMap.size) {
      throw new HttpError(422, 'The evaluator result set is incomplete.');
    }

    const [exerciseRows] = await connection.execute(
      `SELECT max_score, passing_score
       FROM exercises
       WHERE exercise_id = ?`,
      [submission.exercise_id]
    );

    if (!exerciseRows.length) {
      throw new HttpError(404, 'Exercise not found.');
    }

    const maxScore = Number(exerciseRows[0].max_score);
    const passingScore = Number(exerciseRows[0].passing_score);

    // Normalize the earned points to the exercise's configured maximum score.
    const rawMax = cases.reduce(
      (sum, item) => sum + Number(item.points),
      0
    );

    const normalizedScore = rawMax > 0
      ? Math.min(maxScore, (score / rawMax) * maxScore)
      : 0;

    const finalScore = Number(normalizedScore.toFixed(2));
    const status = finalScore >= passingScore ? 'passed' : 'failed';

    // Save the final score and clear the claim so it cannot be reused.
    await connection.execute(
      `UPDATE exercise_submissions
       SET status = ?,
           score = ?,
           max_score = ?,
           feedback = ?,
           claimed_at = NULL,
           claim_token = NULL,
           evaluated_at = UTC_TIMESTAMP()
       WHERE submission_id = ?`,
      [
        status,
        finalScore,
        maxScore,
        payload.feedback ?? null,
        submissionId
      ]
    );

    return {
      submission_id: submissionId,
      status,
      score: finalScore,
      max_score: maxScore
    };
  });
}

// Export the service methods used by the exercise controllers.
module.exports = {
  listForLesson,
  create,
  getById,
  update,
  deleteExercise,
  addTestCase,
  submit,
  submissionHistory,
  updateTestCase,
  deleteTestCase,
  claimNextSubmission,
  recordEvaluation
};
