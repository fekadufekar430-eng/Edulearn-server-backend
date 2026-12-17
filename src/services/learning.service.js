
const { query, withTransaction } = require('../config/database');
const HttpError = require('../utils/http-error');
const { assertCourseAccess } = require('./catalog.service');
const uploadService = require('./upload.service');
const pagination = require('../utils/pagination');

// Enrolls a student in a published course.
async function enroll(courseId, user) {
  if (user.role_key !== 'student') {
    throw new HttpError(
      403,
      'Only student accounts can enroll in courses.'
    );
  }

  try {
    return await withTransaction(async (connection) => {
      // Lock the course and confirm that it is published and not deleted.
      const [courses] = await connection.execute(
        `SELECT course_id
         FROM courses
         WHERE course_id = ?
           AND status = 'published'
           AND deleted_at IS NULL
         FOR UPDATE`,
        [courseId]
      );

      if (!courses.length) {
        throw new HttpError(404, 'Published course not found.');
      }

      // Prevent the same student from enrolling in the course more than once.
      const [existing] = await connection.execute(
        `SELECT enrollment_id
         FROM enrollments
         WHERE course_id = ?
           AND student_id = ?
         LIMIT 1`,
        [courseId, user.user_id]
      );

      if (existing.length) {
        throw new HttpError(
          409,
          'You are already enrolled in this course.'
        );
      }

      // Create the enrollment record.
      const [result] = await connection.execute(
        `INSERT INTO enrollments (course_id, student_id)
         VALUES (?, ?)`,
        [courseId, user.user_id]
      );

      // Retrieve and return the newly created enrollment.
      const [enrollments] = await connection.execute(
        `SELECT *
         FROM enrollments
         WHERE enrollment_id = ?`,
        [result.insertId]
      );

      return enrollments[0];
    });
  } catch (error) {
    // Convert duplicate-key errors into a user-friendly conflict response.
    if (error.code === 'ER_DUP_ENTRY') {
      throw new HttpError(
        409,
        'You are already enrolled in this course.'
      );
    }

    throw error;
  }
}

// Returns all courses in which the current student is enrolled.
async function myEnrollments(user) {
  return query(
    `SELECT
        e.enrollment_id,
        e.course_id,
        e.status,
        e.progress_percent,
        CASE
          WHEN m.module_id IS NOT NULL THEN e.last_lesson_id
          ELSE NULL
        END AS last_lesson_id,
        e.last_accessed_at,
        e.enrolled_at,
        e.completed_at,
        c.title AS course_title,
        c.slug,
        c.thumbnail_url,
        c.level,
        CASE
          WHEN m.module_id IS NOT NULL THEN l.title
          ELSE NULL
        END AS last_lesson_title
     FROM enrollments e
     JOIN courses c
       ON c.course_id = e.course_id
     LEFT JOIN lessons l
       ON l.lesson_id = e.last_lesson_id
     LEFT JOIN modules m
       ON m.module_id = l.module_id
       AND m.course_id = e.course_id
     WHERE e.student_id = ?
     ORDER BY
       e.last_accessed_at DESC,
       e.enrolled_at DESC`,
    [user.user_id]
  );
}

// Retrieves an enrollment and its published lessons for an authorized user.
async function getEnrollment(enrollmentId, user) {
  const rows = await query(
    `SELECT
        e.enrollment_id,
        e.course_id,
        e.student_id,
        e.status,
        e.progress_percent,
        e.last_lesson_id,
        e.last_accessed_at,
        e.enrolled_at,
        e.completed_at,
        c.title AS course_title,
        c.slug,
        c.instructor_id
     FROM enrollments e
     JOIN courses c
       ON c.course_id = e.course_id
     WHERE e.enrollment_id = ?
     LIMIT 1`,
    [enrollmentId]
  );

  if (!rows.length) {
    throw new HttpError(404, 'Enrollment not found.');
  }

  const enrollment = rows[0];

  // Allow access to the student, the course instructor, or an administrator.
  if (
    user.role_key !== 'administrator' &&
    Number(enrollment.student_id) !== Number(user.user_id) &&
    !(
      user.role_key === 'instructor' &&
      Number(enrollment.instructor_id) === Number(user.user_id)
    )
  ) {
    throw new HttpError(
      403,
      'You cannot access this enrollment.'
    );
  }

  // Load published lessons and the student's progress for this enrollment.
  enrollment.lessons = await query(
    `SELECT
        l.lesson_id,
        l.title,
        l.position,
        l.status,
        COALESCE(lp.status, 'not_started') AS progress_status,
        lp.last_accessed_at,
        lp.completed_at
     FROM modules m
     JOIN lessons l
       ON l.module_id = m.module_id
     LEFT JOIN lesson_progress lp
       ON lp.lesson_id = l.lesson_id
       AND lp.enrollment_id = ?
     WHERE m.course_id = ?
       AND m.status = 'published'
       AND l.status = 'published'
     ORDER BY m.position, l.position`,
    [enrollmentId, enrollment.course_id]
  );

  // Do not expose the internal instructor ID in the response.
  delete enrollment.instructor_id;

  return enrollment;
}

// Updates a student's lesson progress and recalculates course completion.
async function updateProgress(enrollmentId, lessonId, status, user) {
  if (user.role_key !== 'student') {
    throw new HttpError(
      403,
      'Only students can update their learning progress.'
    );
  }

  return withTransaction(async (connection) => {
    // Confirm that the lesson belongs to the enrolled course and is published.
    // The enrollment must also belong to the current student.
    const [rows] = await connection.execute(
      `SELECT
          e.enrollment_id,
          e.course_id,
          e.student_id
       FROM enrollments e
       JOIN lessons l
         ON l.lesson_id = ?
         AND l.status = 'published'
       JOIN modules m
         ON m.module_id = l.module_id
         AND m.course_id = e.course_id
         AND m.status = 'published'
       JOIN courses c
         ON c.course_id = e.course_id
         AND c.status = 'published'
         AND c.deleted_at IS NULL
       WHERE e.enrollment_id = ?
         AND e.student_id = ?
         AND e.status IN ('active', 'completed')
       FOR UPDATE`,
      [lessonId, enrollmentId, user.user_id]
    );

    if (!rows.length) {
      throw new HttpError(
        404,
        'Active enrollment or matching lesson not found.'
      );
    }

    const enrollment = rows[0];

    // Insert the lesson progress or update its existing record.
    // A completed lesson remains completed if a later request sends another status.
    await connection.execute(
      `INSERT INTO lesson_progress (
          enrollment_id,
          lesson_id,
          status,
          last_accessed_at,
          completed_at
       )
       VALUES (?, ?, ?, UTC_TIMESTAMP(),
          IF(? = 'completed', UTC_TIMESTAMP(), NULL))
       ON DUPLICATE KEY UPDATE
          status = IF(status = 'completed', 'completed', VALUES(status)),
          last_accessed_at = UTC_TIMESTAMP(),
          completed_at = IF(
            status = 'completed' OR VALUES(status) = 'completed',
            COALESCE(completed_at, UTC_TIMESTAMP()),
            NULL
          )`,
      [enrollmentId, lessonId, status, status]
    );

    // Count all published lessons and the lessons completed by this student.
    const [totals] = await connection.execute(
      `SELECT
          COUNT(l.lesson_id) AS total_lessons,
          SUM(
            CASE WHEN lp.status = 'completed' THEN 1 ELSE 0 END
          ) AS completed_lessons
       FROM modules m
       JOIN lessons l
         ON l.module_id = m.module_id
         AND l.status = 'published'
       LEFT JOIN lesson_progress lp
         ON lp.lesson_id = l.lesson_id
         AND lp.enrollment_id = ?
       WHERE m.course_id = ?
         AND m.status = 'published'`,
      [enrollmentId, enrollment.course_id]
    );

    const total = Number(totals[0].total_lessons || 0);
    const completed = Number(totals[0].completed_lessons || 0);

    // Calculate the completion percentage using published lessons only.
    const percent =
      total > 0
        ? Math.min(100, Number(((completed / total) * 100).toFixed(2)))
        : 0;

    // Mark the enrollment completed when every published lesson is completed.
    const newStatus =
      percent >= 100 && total > 0 ? 'completed' : 'active';

    // Save the updated course progress and the student's latest lesson.
    await connection.execute(
      `UPDATE enrollments
       SET progress_percent = ?,
           status = ?,
           last_lesson_id = ?,
           last_accessed_at = UTC_TIMESTAMP(),
           completed_at = IF(
             ? = 'completed',
             COALESCE(completed_at, UTC_TIMESTAMP()),
             NULL
           )
       WHERE enrollment_id = ?`,
      [percent, newStatus, lessonId, newStatus, enrollmentId]
    );

    return {
      enrollment_id: enrollmentId,
      lesson_id: lessonId,
      lesson_status: status,
      progress_percent: percent,
      enrollment_status: newStatus
    };
  });
}

// Returns the students enrolled in a course for its instructor or an administrator.
async function courseEnrollments(courseId, filters, user) {
  if (!['instructor', 'administrator'].includes(user.role_key)) {
    throw new HttpError(
      403,
      'Instructor or administrator access is required.'
    );
  }

  // Verify that the user has permission to access this course.
  const course = await assertCourseAccess(courseId, user);
  const { limit, offset } = pagination(filters || {});

  // Retrieve the paginated list of active student accounts and their enrollment data.
  const items = await query(
    `SELECT
        e.enrollment_id,
        e.student_id,
        e.status,
        e.progress_percent,
        e.enrolled_at,
        e.last_accessed_at,
        e.completed_at,
        u.email,
        u.first_name,
        u.last_name,
        u.display_name
     FROM enrollments e
     JOIN users u
       ON u.user_id = e.student_id
     WHERE e.course_id = ?
       AND u.status = 'active'
       AND u.deleted_at IS NULL
     ORDER BY e.enrolled_at DESC
     LIMIT ? OFFSET ?`,
    [course.course_id, limit, offset]
  );

  // Count matching records so the frontend can display pagination information.
  const [count] = await query(
    `SELECT COUNT(*) AS total
     FROM enrollments e
     JOIN users u
       ON u.user_id = e.student_id
     WHERE e.course_id = ?
       AND u.status = 'active'
       AND u.deleted_at IS NULL`,
    [course.course_id]
  );

  return {
    items,
    pagination: {
      limit,
      offset,
      total: Number(count.total)
    }
  };
}

/**
 * Generates a short-lived Cloudinary download URL
 * after verifying the user's permission to access the material.
 */

// Checks material access and generates a secure download URL.
async function getMaterialDownload(materialId, user) {
  const rows = await query(
    `SELECT
        lm.material_id,
        lm.title,
        lm.cloudinary_public_id,
        lm.cloudinary_resource_type,
        lm.cloudinary_delivery_type,
        lm.mime_type,
        l.lesson_id,
        l.is_preview,
        l.status AS lesson_status,
        m.status AS module_status,
        c.course_id,
        c.status AS course_status,
        c.instructor_id
     FROM lesson_materials lm
     JOIN lessons l ON l.lesson_id = lm.lesson_id
     JOIN modules m ON m.module_id = l.module_id
     JOIN courses c ON c.course_id = m.course_id
     WHERE lm.material_id = ?
       AND c.deleted_at IS NULL
     LIMIT 1`,
    [materialId]
  );

  if (!rows.length) {
    throw new HttpError(404, 'Learning material not found.');
  }

  const material = rows[0];

  // Apply role-specific access rules before generating the download URL.
  if (user.role_key === 'administrator') {
    // Administrator can access the material.
  } else if (user.role_key === 'instructor') {
    // The instructor must have permission to manage the material's course.
    await assertCourseAccess(material.course_id, user);
  } else if (user.role_key === 'student') {
    // Students can access materials only in published courses and lessons.
    if (
      material.course_status !== 'published' ||
      material.module_status !== 'published' ||
      material.lesson_status !== 'published'
    ) {
      throw new HttpError(404, 'Learning material not found.');
    }

    // Preview lesson materials are accessible without enrollment.
    if (!material.is_preview) {
      const enrollments = await query(
        `SELECT enrollment_id
         FROM enrollments
         WHERE course_id = ?
           AND student_id = ?
           AND status IN ('active', 'completed')
         LIMIT 1`,
        [material.course_id, user.user_id]
      );

      if (!enrollments.length) {
        throw new HttpError(
          403,
          'You must be enrolled in this course to download this material.'
        );
      }
    }
  } else {
    throw new HttpError(403, 'You cannot download this material.');
  }

  // Confirm that the material has the required private Cloudinary settings.
  if (
    !material.cloudinary_public_id ||
    !material.cloudinary_resource_type ||
    material.cloudinary_delivery_type !== 'authenticated' ||
    !material.mime_type
  ) {
    throw new HttpError(
      409,
      'This material is not configured for secure Cloudinary download.'
    );
  }

  // Map supported MIME types to their Cloudinary download formats.
  const formatByMimeType = {
    'application/pdf': 'pdf',
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp'
  };

  const format = formatByMimeType[material.mime_type];

  if (!format) {
    throw new HttpError(
      415,
      'This material has an unsupported download format.'
    );
  }

  // Generate a private download URL with a limited validity period.
  const downloadUrl = uploadService.createPrivateDownloadUrl(
    material.cloudinary_public_id,
    format,
    material.cloudinary_resource_type
  );

  return {
    material_id: material.material_id,
    title: material.title,
    mime_type: material.mime_type,
    download_url: downloadUrl,
    expires_in: 300
  };
}

// Returns summary statistics and recent learning activity for the student dashboard.
async function dashboard(user) {
  // Calculate the student's enrollment and course completion statistics.
  const [enrollments] = await query(
    `SELECT
        COUNT(*) AS total,
        COALESCE(SUM(e.status = 'completed'), 0) AS completed,
        COALESCE(AVG(e.progress_percent), 0) AS average_progress
     FROM enrollments e
     JOIN courses c
       ON c.course_id = e.course_id
     WHERE e.student_id = ?
       AND c.deleted_at IS NULL`,
    [user.user_id]
  );

  // Retrieve the five most recently accessed courses.
  const recent = await query(
    `SELECT
        e.enrollment_id,
        e.course_id,
        e.progress_percent,
        e.status,
        c.title AS course_title,
        c.thumbnail_url,
        CASE
          WHEN m.module_id IS NOT NULL THEN e.last_lesson_id
          ELSE NULL
        END AS last_lesson_id,
        CASE
          WHEN m.module_id IS NOT NULL THEN l.title
          ELSE NULL
        END AS last_lesson_title,
        e.last_accessed_at
     FROM enrollments e
     JOIN courses c
       ON c.course_id = e.course_id
     LEFT JOIN lessons l
       ON l.lesson_id = e.last_lesson_id
     LEFT JOIN modules m
       ON m.module_id = l.module_id
       AND m.course_id = e.course_id
     WHERE e.student_id = ?
       AND c.deleted_at IS NULL
     ORDER BY
       e.last_accessed_at DESC,
       e.enrolled_at DESC
     LIMIT 5`,
    [user.user_id]
  );

  // Count the student's graded quiz attempts and successful attempts.
  const [quiz] = await query(
    `SELECT
        COUNT(*) AS attempts,
        COALESCE(SUM(passed = 1), 0) AS passed
     FROM quiz_attempts
     WHERE student_id = ?
       AND status = 'graded'`,
    [user.user_id]
  );

  // Retrieve the student's five most recently issued, non-revoked certificates.
  const certificates = await query(
    `SELECT
        certificate_id,
        course_id,
        verification_code,
        issued_at
     FROM certificates
     WHERE student_id = ?
       AND revoked_at IS NULL
     ORDER BY issued_at DESC
     LIMIT 5`,
    [user.user_id]
  );

  // Return dashboard statistics, recent courses, and certificates.
  return {
    stats: {
      enrolled_courses: Number(enrollments.total || 0),
      completed_courses: Number(enrollments.completed || 0),
      average_progress: Number(
        Number(enrollments.average_progress || 0).toFixed(2)
      ),
      quiz_attempts: Number(quiz.attempts || 0),
      quizzes_passed: Number(quiz.passed || 0)
    },
    continue_learning: recent,
    certificates
  };
}

// Export the learning service methods for use by controllers.
module.exports = {
  enroll,
  myEnrollments,
  getEnrollment,
  updateProgress,
  courseEnrollments,
  getMaterialDownload,
  dashboard
};
