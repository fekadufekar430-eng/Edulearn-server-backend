const { query, withTransaction } = require('../config/database');
const HttpError = require('../utils/http-error');
const { slugify } = require('../utils/security');
const { cleanLessonHtml } = require('../utils/sanitize');
const { recordAudit } = require('../utils/audit');
const pagination = require('../utils/pagination');

// ======================================================
// COURSE AND LESSON ACCESS CONTROL
// ======================================================

// Verifies against live database state that the acting instructor is active and email-verified.
async function assertVerifiedActiveInstructor(user) {
  if (!user) {
    throw new HttpError(401, 'Authentication is required.');
  }

  if (user.role_key === 'administrator') {
    return;
  }

  const rows = await query(
    `SELECT u.status, u.email_verified_at, r.role_key
     FROM users u
     JOIN roles r ON r.role_id = u.role_id
     WHERE u.user_id = ?
       AND u.deleted_at IS NULL
     LIMIT 1`,
    [user.user_id]
  );

  const account = rows[0];

  if (!account || account.role_key !== 'instructor' || account.status !== 'active') {
    throw new HttpError(
      403,
      'Only administrator-approved active instructors can create or manage courses.'
    );
  }

  if (!account.email_verified_at) {
    throw new HttpError(
      403,
      'Please verify your email address before creating or managing courses.'
    );
  }
}

async function assertCourseAccess(courseId, user, { allowDraft = true } = {}) {
  const rows = await query(
    `SELECT course_id, instructor_id, status
     FROM courses
     WHERE course_id = ? AND deleted_at IS NULL
     LIMIT 1`,
    [courseId]
  );

  if (!rows.length) {
    throw new HttpError(404, 'Course not found.');
  }

  const course = rows[0];

  if (user.role_key !== 'administrator') {
    if (!allowDraft && course.status === 'published') {
      return course;
    }

    await assertVerifiedActiveInstructor(user);

    if (Number(course.instructor_id) !== Number(user.user_id)) {
      throw new HttpError(403, 'You cannot manage this course.');
    }
  }

  return course;
}

async function assertLessonAccess(lessonId, user) {
  const rows = await query(
    `SELECT l.lesson_id, l.module_id, m.course_id
     FROM lessons l
     JOIN modules m ON m.module_id = l.module_id
     JOIN courses c ON c.course_id = m.course_id
     WHERE l.lesson_id = ?
       AND c.deleted_at IS NULL
     LIMIT 1`,
    [lessonId]
  );

  if (!rows.length) {
    throw new HttpError(404, 'Lesson not found.');
  }

  await assertCourseAccess(rows[0].course_id, user);

  return rows[0];
}

// ======================================================
// CATEGORY MANAGEMENT
// ======================================================

async function listCategories({ includeInactive = false } = {}) {
  const where = includeInactive ? '' : 'WHERE is_active = 1';

  return query(
    `SELECT category_id, parent_category_id, name, slug,
            description, is_active
     FROM categories
     ${where}
     ORDER BY name ASC`
  );
}

async function createCategory(input, actor) {
  const result = await query(
    `INSERT INTO categories
      (parent_category_id, name, slug, description, is_active)
     VALUES (?, ?, ?, ?, ?)`,
    [
      input.parent_category_id || null,
      input.name,
      input.slug || slugify(input.name),
      input.description || null,
      input.is_active === false ? 0 : 1
    ]
  );

  await recordAudit({
    actorUserId: actor.user_id,
    action: 'category.create',
    entityType: 'category',
    entityId: result.insertId
  });

  return (
    await query(
      'SELECT * FROM categories WHERE category_id = ?',
      [result.insertId]
    )
  )[0];
}

async function updateCategory(categoryId, input, actor) {
  const allowed = [
    'parent_category_id',
    'name',
    'slug',
    'description',
    'is_active'
  ];

  const entries = Object.entries(input).filter(([key]) =>
    allowed.includes(key)
  );

  if (!entries.length) {
    throw new HttpError(400, 'No category fields supplied.');
  }

  const set = entries
    .map(([key]) => `\`${key}\` = ?`)
    .join(', ');

  await query(
    `UPDATE categories
     SET ${set}
     WHERE category_id = ?`,
    [...entries.map(([, value]) => value), categoryId]
  );

  const rows = await query(
    'SELECT * FROM categories WHERE category_id = ?',
    [categoryId]
  );

  if (!rows.length) {
    throw new HttpError(404, 'Category not found.');
  }

  await recordAudit({
    actorUserId: actor.user_id,
    action: 'category.update',
    entityType: 'category',
    entityId: categoryId
  });

  return rows[0];
}

async function deleteCategory(categoryId, actor) {
  const result = await query(
    'DELETE FROM categories WHERE category_id = ?',
    [categoryId]
  );

  if (!result.affectedRows) {
    throw new HttpError(404, 'Category not found.');
  }

  await recordAudit({
    actorUserId: actor.user_id,
    action: 'category.delete',
    entityType: 'category',
    entityId: categoryId
  });

  return { deleted: true };
}

// ======================================================
// COURSE MANAGEMENT
// ======================================================

async function listCourses(filters = {}, user = null) {
  const { limit, offset } = pagination(filters);

  const where = ['c.deleted_at IS NULL'];
  const params = [];

  const isMine = filters.mine === 'true';

  if (
    isMine &&
    user &&
    ['instructor', 'administrator'].includes(user.role_key)
  ) {
    if (user.role_key !== 'administrator') {
      where.push('c.instructor_id = ?');
      params.push(user.user_id);
    }
  } else {
    where.push("c.status = 'published'");
  }

  if (filters.category_id) {
    where.push('c.category_id = ?');
    params.push(filters.category_id);
  }

  if (filters.level) {
    where.push('c.level = ?');
    params.push(filters.level);
  }

  if (filters.q) {
    where.push('(c.title LIKE ? OR c.short_description LIKE ?)');
    params.push(`%${filters.q}%`, `%${filters.q}%`);
  }

  const clause = where.join(' AND ');

  const rows = await query(
    `SELECT
        c.course_id,
        c.instructor_id,
        c.category_id,
        c.title,
        c.slug,
        c.short_description,
        c.level,
        c.language_code,
        c.thumbnail_url,
        c.estimated_duration_minutes,
        c.status,
        c.published_at,
        u.display_name AS instructor_name,
        u.first_name,
        u.last_name,
        cat.name AS category_name,
        (
          SELECT COUNT(*)
          FROM enrollments e
          WHERE e.course_id = c.course_id
        ) AS enrollment_count
     FROM courses c
     JOIN users u ON u.user_id = c.instructor_id
     LEFT JOIN categories cat ON cat.category_id = c.category_id
     WHERE ${clause}
     ORDER BY c.created_at DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  const countRows = await query(
    `SELECT COUNT(*) AS total
     FROM courses c
     WHERE ${clause}`,
    params
  );

  return {
    items: rows,
    pagination: {
      limit,
      offset,
      total: countRows[0].total
    }
  };
}

async function getCourse(courseId, user = null) {
  const rows = await query(
    `SELECT
        c.*,
        u.display_name AS instructor_name,
        u.first_name AS instructor_first_name,
        u.last_name AS instructor_last_name,
        cat.name AS category_name
     FROM courses c
     JOIN users u ON u.user_id = c.instructor_id
     LEFT JOIN categories cat ON cat.category_id = c.category_id
     WHERE c.course_id = ?
       AND c.deleted_at IS NULL
     LIMIT 1`,
    [courseId]
  );

  if (!rows.length) {
    throw new HttpError(404, 'Course not found.');
  }

  const course = rows[0];

  const canSeeDraft =
    user &&
    (
      user.role_key === 'administrator' ||
      Number(course.instructor_id) === Number(user.user_id)
    );

  if (course.status !== 'published' && !canSeeDraft) {
    throw new HttpError(404, 'Course not found.');
  }

  course.objectives = await query(
    `SELECT objective_id, objective_text, position
     FROM course_objectives
     WHERE course_id = ?
     ORDER BY position`,
    [courseId]
  );

  course.modules = await query(
    `SELECT module_id, title, description, position, status
     FROM modules
     WHERE course_id = ?
       AND (? = 1 OR status = 'published')
     ORDER BY position`,
    [courseId, canSeeDraft ? 1 : 0]
  );

  course.quizzes = await query(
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
        q.shuffle_questions,
        q.status,
        (
          SELECT COUNT(*)
          FROM quiz_questions qq
          WHERE qq.quiz_id = q.quiz_id
        ) AS question_count
     FROM quizzes q
     WHERE q.course_id = ?
       AND (? = 1 OR q.status = 'published')
     ORDER BY q.created_at DESC`,
    [courseId, canSeeDraft ? 1 : 0]
  );

  return course;
}

async function createCourse(input, user, req) {
  let instructorId;

  // Administrator must assign the course to an active, non-deleted instructor.
  if (user.role_key === 'administrator') {
    if (!input.instructor_id) {
      throw new HttpError(
        422,
        'instructor_id is required when an administrator creates a course.'
      );
    }

    const teacher = await query(
      `SELECT u.user_id
       FROM users u
       JOIN roles r ON r.role_id = u.role_id
       WHERE u.user_id = ?
         AND r.role_key = 'instructor'
         AND u.status = 'active'
         AND u.deleted_at IS NULL
       LIMIT 1`,
      [input.instructor_id]
    );

    if (!teacher.length) {
      throw new HttpError(
        422,
        'instructor_id must identify an active instructor.'
      );
    }

    instructorId = teacher[0].user_id;
  } else if (user.role_key === 'instructor') {
    // Instructors must be active, admin-approved, and email-verified.
    await assertVerifiedActiveInstructor(user);
    instructorId = user.user_id;
  } else {
    throw new HttpError(
      403,
      'You are not allowed to create courses.'
    );
  }

  const slug = input.slug || slugify(input.title);

  const id = await withTransaction(async (connection) => {
    const [insert] = await connection.execute(
      `INSERT INTO courses (
        instructor_id,
        category_id,
        title,
        slug,
        short_description,
        description,
        level,
        language_code,
        thumbnail_url,
        estimated_duration_minutes,
        status
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft')`,
      [
        instructorId,
        input.category_id || null,
        input.title,
        slug,
        input.short_description || null,
        input.description || null,
        input.level || 'beginner',
        input.language_code || 'en',
        input.thumbnail_url || null,
        input.estimated_duration_minutes || null
      ]
    );

    if (Array.isArray(input.objectives)) {
      for (let i = 0; i < input.objectives.length; i += 1) {
        await connection.execute(
          `INSERT INTO course_objectives
            (course_id, objective_text, position)
           VALUES (?, ?, ?)`,
          [insert.insertId, input.objectives[i], i + 1]
        );
      }
    }

    return insert.insertId;
  });

  await recordAudit({
    actorUserId: user.user_id,
    action: 'course.create',
    entityType: 'course',
    entityId: id,
    req
  });

  return getCourse(id, user);
}

async function updateCourse(courseId, input, user, req) {
  await assertCourseAccess(courseId, user);

  const allowed = [
    'category_id',
    'title',
    'slug',
    'short_description',
    'description',
    'level',
    'language_code',
    'thumbnail_url',
    'estimated_duration_minutes'
  ];

  const entries = Object.entries(input).filter(([key]) =>
    allowed.includes(key)
  );

  if (!entries.length && !Array.isArray(input.objectives)) {
    throw new HttpError(400, 'No editable course fields supplied.');
  }

  await withTransaction(async (connection) => {
    if (entries.length) {
      const set = entries
        .map(([key]) => `\`${key}\` = ?`)
        .join(', ');

      await connection.execute(
        `UPDATE courses
         SET ${set}
         WHERE course_id = ?
           AND deleted_at IS NULL`,
        [...entries.map(([, value]) => value), courseId]
      );
    }

    if (Array.isArray(input.objectives)) {
      await connection.execute(
        'DELETE FROM course_objectives WHERE course_id = ?',
        [courseId]
      );

      for (let i = 0; i < input.objectives.length; i += 1) {
        await connection.execute(
          `INSERT INTO course_objectives
            (course_id, objective_text, position)
           VALUES (?, ?, ?)`,
          [courseId, input.objectives[i], i + 1]
        );
      }
    }
  });

  await recordAudit({
    actorUserId: user.user_id,
    action: 'course.update',
    entityType: 'course',
    entityId: courseId,
    req
  });

  return getCourse(courseId, user);
}

async function publishCourse(courseId, user, req) {
  await assertCourseAccess(courseId, user);

  const settings = await query(
    `SELECT setting_value
     FROM platform_settings
     WHERE setting_key = 'course.require_review_before_publish'
     LIMIT 1`
  );

  const requireReview =
    settings[0]?.setting_value === 'true' &&
    user.role_key !== 'administrator';

  const status = requireReview ? 'pending_review' : 'published';

  await query(
    `UPDATE courses
     SET status = ?,
         published_at = IF(? = 'published', UTC_TIMESTAMP(), published_at)
     WHERE course_id = ?`,
    [status, status, courseId]
  );

  await recordAudit({
    actorUserId: user.user_id,
    action: 'course.publish',
    entityType: 'course',
    entityId: courseId,
    req,
    metadata: { status }
  });

  return {
    course_id: courseId,
    status
  };
}

async function archiveCourse(courseId, user, req) {
  await assertCourseAccess(courseId, user);

  await query(
    "UPDATE courses SET status = 'archived' WHERE course_id = ?",
    [courseId]
  );

  await recordAudit({
    actorUserId: user.user_id,
    action: 'course.archive',
    entityType: 'course',
    entityId: courseId,
    req
  });

  return { archived: true };
}

// ======================================================
// MODULE MANAGEMENT
// ======================================================

async function listModules(courseId, user = null) {
  const course = await getCourse(courseId, user);

  const isOwner =
    user &&
    (
      user.role_key === 'administrator' ||
      Number(user.user_id) === Number(course.instructor_id)
    );

  return query(
    `SELECT module_id, course_id, title, description, position, status
     FROM modules
     WHERE course_id = ?
       AND (? = 1 OR status = 'published')
     ORDER BY position`,
    [course.course_id, isOwner ? 1 : 0]
  );
}

async function createModule(input, user) {
  await assertCourseAccess(input.course_id, user);

  const result = await query(
    `INSERT INTO modules
      (course_id, title, description, position, status)
     VALUES (?, ?, ?, ?, ?)`,
    [
      input.course_id,
      input.title,
      input.description || null,
      input.position || 1,
      input.status || 'draft'
    ]
  );

  return (
    await query(
      'SELECT * FROM modules WHERE module_id = ?',
      [result.insertId]
    )
  )[0];
}

async function updateModule(moduleId, input, user) {
  const rows = await query(
    'SELECT module_id, course_id FROM modules WHERE module_id = ?',
    [moduleId]
  );

  if (!rows.length) {
    throw new HttpError(404, 'Module not found.');
  }

  await assertCourseAccess(rows[0].course_id, user);

  const allowed = ['title', 'description', 'position', 'status'];

  const entries = Object.entries(input).filter(([key]) =>
    allowed.includes(key)
  );

  if (!entries.length) {
    throw new HttpError(400, 'No module fields supplied.');
  }

  const set = entries
    .map(([key]) => `\`${key}\` = ?`)
    .join(', ');

  await query(
    `UPDATE modules
     SET ${set}
     WHERE module_id = ?`,
    [...entries.map(([, value]) => value), moduleId]
  );

  return (
    await query(
      'SELECT * FROM modules WHERE module_id = ?',
      [moduleId]
    )
  )[0];
}

async function deleteModule(moduleId, user) {
  const rows = await query(
    'SELECT course_id FROM modules WHERE module_id = ?',
    [moduleId]
  );

  if (!rows.length) {
    throw new HttpError(404, 'Module not found.');
  }

  await assertCourseAccess(rows[0].course_id, user);

  const [enrolled] = await query(
    'SELECT COUNT(*) AS total FROM enrollments WHERE course_id = ?',
    [rows[0].course_id]
  );

  if (Number(enrolled.total) > 0) {
    throw new HttpError(
      409,
      'A module cannot be deleted after learners have enrolled in its course. Unpublish it instead.'
    );
  }

  await query(
    'DELETE FROM modules WHERE module_id = ?',
    [moduleId]
  );

  return { deleted: true };
}

// ======================================================
// LESSON MANAGEMENT
// ======================================================

async function listLessons(moduleId, user = null) {
  const rows = await query(
    `SELECT
        m.module_id,
        m.course_id,
        m.status AS module_status,
        c.status AS course_status,
        c.instructor_id
     FROM modules m
     JOIN courses c ON c.course_id = m.course_id
     WHERE m.module_id = ?
       AND c.deleted_at IS NULL`,
    [moduleId]
  );

  if (!rows.length) {
    throw new HttpError(404, 'Module not found.');
  }

  const owner =
    user &&
    (
      user.role_key === 'administrator' ||
      (
        user.role_key === 'instructor' &&
        Number(user.user_id) === Number(rows[0].instructor_id)
      )
    );

  if (
    !owner &&
    (
      rows[0].course_status !== 'published' ||
      rows[0].module_status !== 'published'
    )
  ) {
    throw new HttpError(404, 'Module not found.');
  }

  return query(
    `SELECT
        lesson_id,
        module_id,
        title,
        content_type,
        video_url,
        estimated_minutes,
        position,
        is_preview,
        status
     FROM lessons
     WHERE module_id = ?
       AND (? = 1 OR status = 'published')
     ORDER BY position`,
    [moduleId, owner ? 1 : 0]
  );
}

async function getLesson(lessonId, user = null) {
  const rows = await query(
    `SELECT
        l.*,
        m.course_id,
        m.status AS module_status,
        c.status AS course_status,
        c.instructor_id
     FROM lessons l
     JOIN modules m ON m.module_id = l.module_id
     JOIN courses c ON c.course_id = m.course_id
     WHERE l.lesson_id = ?
       AND c.deleted_at IS NULL
     LIMIT 1`,
    [lessonId]
  );

  if (!rows.length) {
    throw new HttpError(404, 'Lesson not found.');
  }

  const lesson = rows[0];

  const owner =
    user &&
    (
      user.role_key === 'administrator' ||
      (
        user.role_key === 'instructor' &&
        Number(user.user_id) === Number(lesson.instructor_id)
      )
    );

  if (
    (
      lesson.status !== 'published' ||
      lesson.module_status !== 'published' ||
      lesson.course_status !== 'published'
    ) &&
    !owner
  ) {
    throw new HttpError(404, 'Lesson not found.');
  }

  if (!owner && !lesson.is_preview) {
    if (!user || user.role_key !== 'student') {
      throw new HttpError(
        401,
        'Sign in and enroll to study this lesson.'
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
        'Enroll in this course to study this lesson.'
      );
    }
  }

  delete lesson.instructor_id;
  delete lesson.course_status;
  delete lesson.module_status;

  lesson.materials = await query(
    `SELECT
        material_id,
        title,
        material_type,
        file_url,
        cloudinary_public_id,
        mime_type,
        file_size_bytes,
        position
     FROM lesson_materials
     WHERE lesson_id = ?
     ORDER BY position`,
    [lessonId]
  );

  lesson.materials = lesson.materials.map((material) => {
    const isCloudinaryAsset = Boolean(material.cloudinary_public_id);

    const safeMaterial = {
      material_id: material.material_id,
      title: material.title,
      material_type: material.material_type,
      mime_type: material.mime_type,
      file_size_bytes: material.file_size_bytes,
      position: material.position
    };

    if (isCloudinaryAsset) {
      safeMaterial.file_url = null;
      safeMaterial.download_url =
        `/api/learning/materials/${material.material_id}/download`;
    } else {
      safeMaterial.file_url = material.file_url;
      safeMaterial.download_url = material.file_url;
    }

    return safeMaterial;
  });

  lesson.examples = await query(
    `SELECT
        example_id,
        title,
        description,
        html_code,
        css_code,
        js_code,
        is_runnable,
        position
     FROM lesson_code_examples
     WHERE lesson_id = ?
     ORDER BY position`,
    [lessonId]
  );

  lesson.exercises = await query(
    `SELECT
        exercise_id,
        title,
        instructions,
        starter_html,
        starter_css,
        starter_js,
        max_score,
        passing_score,
        max_attempts,
        position
     FROM exercises
     WHERE lesson_id = ?
       AND status = 'published'
     ORDER BY position`,
    [lessonId]
  );

  return lesson;
}

async function createLesson(input, user) {
  const modules = await query(
    'SELECT course_id FROM modules WHERE module_id = ?',
    [input.module_id]
  );

  if (!modules.length) {
    throw new HttpError(404, 'Module not found.');
  }

  await assertCourseAccess(modules[0].course_id, user);

  const result = await query(
    `INSERT INTO lessons (
        module_id,
        title,
        content_type,
        content_html,
        video_url,
        estimated_minutes,
        position,
        is_preview,
        status
     )
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.module_id,
      input.title,
      input.content_type || 'text',
      cleanLessonHtml(input.content_html),
      input.video_url || null,
      input.estimated_minutes || null,
      input.position || 1,
      input.is_preview ? 1 : 0,
      input.status || 'draft'
    ]
  );

  return getLesson(result.insertId, user);
}

async function updateLesson(lessonId, input, user) {
  const ownerInfo = await assertLessonAccess(lessonId, user);

  const allowed = [
    'title',
    'content_type',
    'content_html',
    'video_url',
    'estimated_minutes',
    'position',
    'is_preview',
    'status'
  ];

  const entries = Object.entries(input).filter(([key]) =>
    allowed.includes(key)
  );

  if (!entries.length) {
    throw new HttpError(400, 'No lesson fields supplied.');
  }

  const mapped = entries.map(([key, value]) => [
    key,
    key === 'content_html' ? cleanLessonHtml(value) : value
  ]);

  const set = mapped
    .map(([key]) => `\`${key}\` = ?`)
    .join(', ');

  await query(
    `UPDATE lessons
     SET ${set}
     WHERE lesson_id = ?`,
    [...mapped.map(([, value]) => value), lessonId]
  );

  return getLesson(ownerInfo.lesson_id, user);
}

async function deleteLesson(lessonId, user) {
  const lesson = await assertLessonAccess(lessonId, user);

  const [enrolled] = await query(
    'SELECT COUNT(*) AS total FROM enrollments WHERE course_id = ?',
    [lesson.course_id]
  );

  if (Number(enrolled.total) > 0) {
    throw new HttpError(
      409,
      'A lesson cannot be deleted after learners have enrolled in its course. Unpublish it instead.'
    );
  }

  await query(
    'DELETE FROM lessons WHERE lesson_id = ?',
    [lessonId]
  );

  return { deleted: true };
}

// ======================================================
// LESSON MATERIALS AND CODE EXAMPLES
// ======================================================

async function manageLessonChild(
  kind,
  lessonId,
  input,
  user,
  childId = null
) {
  await assertLessonAccess(lessonId, user);

  const config = {
    material: {
      table: 'lesson_materials',
      id: 'material_id',
      columns: [
        'title',
        'material_type',
        'file_url',
        'mime_type',
        'file_size_bytes',
        'position'
      ],
      responseColumns: [
        'material_id',
        'lesson_id',
        'title',
        'material_type',
        'file_url',
        'mime_type',
        'file_size_bytes',
        'position',
        'created_at'
      ],
      required: ['title', 'file_url'],
      insert: [
        'lesson_id',
        'title',
        'material_type',
        'file_url',
        'cloudinary_public_id',
        'cloudinary_resource_type',
        'cloudinary_delivery_type',
        'mime_type',
        'file_size_bytes',
        'position'
      ],
      defaults: [null, 'file', null, null, null, null, null, null, 1]
    },

    example: {
      table: 'lesson_code_examples',
      id: 'example_id',
      columns: [
        'title',
        'description',
        'html_code',
        'css_code',
        'js_code',
        'is_runnable',
        'position'
      ],
      responseColumns: [
        'example_id',
        'lesson_id',
        'title',
        'description',
        'html_code',
        'css_code',
        'js_code',
        'is_runnable',
        'position',
        'created_at',
        'updated_at'
      ],
      required: ['title'],
      insert: [
        'lesson_id',
        'title',
        'description',
        'html_code',
        'css_code',
        'js_code',
        'is_runnable',
        'position'
      ],
      defaults: [null, null, null, null, null, 1, 1]
    }
  }[kind];

  if (!config) {
    throw new HttpError(400, 'Unsupported lesson resource.');
  }

  const responseColumns = config.responseColumns.join(', ');

  if (childId) {
    const resource = await query(
      `SELECT ${config.id}
       FROM ${config.table}
       WHERE ${config.id} = ?
         AND lesson_id = ?
       LIMIT 1`,
      [childId, lessonId]
    );

    if (!resource.length) {
      throw new HttpError(404, 'Resource not found.');
    }

    if (!input) {
      await query(
        `DELETE FROM ${config.table}
         WHERE ${config.id} = ?
           AND lesson_id = ?`,
        [childId, lessonId]
      );

      return { deleted: true };
    }

    const entries = Object.entries(input).filter(([key]) =>
      config.columns.includes(key)
    );

    if (!entries.length) {
      throw new HttpError(400, 'No resource fields supplied.');
    }

    const set = entries
      .map(([key]) => `\`${key}\` = ?`)
      .join(', ');

    await query(
      `UPDATE ${config.table}
       SET ${set}
       WHERE ${config.id} = ?
         AND lesson_id = ?`,
      [...entries.map(([, value]) => value), childId, lessonId]
    );

    return (
      await query(
        `SELECT ${responseColumns}
         FROM ${config.table}
         WHERE ${config.id} = ?
           AND lesson_id = ?
         LIMIT 1`,
        [childId, lessonId]
      )
    )[0];
  }

  for (const key of config.required) {
    if (
      !input ||
      input[key] === undefined ||
      input[key] === null ||
      input[key] === ''
    ) {
      throw new HttpError(422, `${key} is required.`);
    }
  }

  const values = [
    lessonId,
    ...config.insert.slice(1).map((key, index) =>
      input[key] === undefined ? config.defaults[index] : input[key]
    )
  ];

  const placeholders = config.insert.map(() => '?').join(', ');

  const result = await query(
    `INSERT INTO ${config.table}
      (${config.insert.join(', ')})
     VALUES (${placeholders})`,
    values
  );

  return (
    await query(
      `SELECT ${responseColumns}
       FROM ${config.table}
       WHERE ${config.id} = ?
       LIMIT 1`,
      [result.insertId]
    )
  )[0];
}

// ======================================================
// CATALOG SEARCH
// ======================================================

async function searchCatalog(term, filters = {}) {
  const q = String(term || '').trim();

  if (q.length < 2) {
    throw new HttpError(
      422,
      'Search term must contain at least two characters.'
    );
  }

  const { limit } = pagination(filters);
  const like = `%${q}%`;

  const [courses, lessons, exercises] = await Promise.all([
    query(
      `SELECT
          c.course_id AS id,
          c.title,
          c.slug,
          c.short_description AS description,
          'course' AS result_type
       FROM courses c
       WHERE c.status = 'published'
         AND c.deleted_at IS NULL
         AND (
           c.title LIKE ?
           OR c.short_description LIKE ?
         )
       ORDER BY c.title
       LIMIT ?`,
      [like, like, limit]
    ),

    query(
      `SELECT
          l.lesson_id AS id,
          l.title,
          l.position,
          m.course_id,
          c.title AS course_title,
          'lesson' AS result_type
       FROM lessons l
       JOIN modules m ON m.module_id = l.module_id
       JOIN courses c ON c.course_id = m.course_id
       WHERE l.status = 'published'
         AND m.status = 'published'
         AND c.status = 'published'
         AND c.deleted_at IS NULL
         AND l.title LIKE ?
       ORDER BY l.title
       LIMIT ?`,
      [like, limit]
    ),

    query(
      `SELECT
          x.exercise_id AS id,
          x.title,
          x.instructions AS description,
          l.lesson_id,
          'exercise' AS result_type
       FROM exercises x
       JOIN lessons l ON l.lesson_id = x.lesson_id
       JOIN modules m ON m.module_id = l.module_id
       JOIN courses c ON c.course_id = m.course_id
       WHERE x.status = 'published'
         AND l.status = 'published'
         AND m.status = 'published'
         AND c.status = 'published'
         AND c.deleted_at IS NULL
         AND x.title LIKE ?
       ORDER BY x.title
       LIMIT ?`,
      [like, limit]
    )
  ]);

  return {
    courses,
    lessons,
    exercises
  };
}

module.exports = {
  searchCatalog,
  assertVerifiedActiveInstructor,
  assertCourseAccess,
  assertLessonAccess,

  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,

  listCourses,
  getCourse,
  createCourse,
  updateCourse,
  publishCourse,
  archiveCourse,

  listModules,
  createModule,
  updateModule,
  deleteModule,

  listLessons,
  getLesson,
  createLesson,
  updateLesson,
  deleteLesson,

  manageLessonChild
};