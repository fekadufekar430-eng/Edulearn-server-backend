const { query } = require('../config/database');
const HttpError = require('../utils/http-error');
const pagination = require('../utils/pagination');
const { recordAudit } = require('../utils/audit');

// Allowed values used to validate administrative operations.
const USER_ROLES = ['student', 'instructor', 'administrator'];
const USER_STATUSES = ['active', 'suspended', 'deactivated'];
const REPORT_STATUSES = ['open', 'under_review', 'resolved', 'dismissed'];
const REVIEW_STATUSES = ['visible', 'hidden', 'removed'];
const SETTING_TYPES = ['string', 'integer', 'boolean', 'json'];

// ======================================================
// 1. REUSABLE VALIDATION HELPERS
// ======================================================

function isPositiveSafeInteger(value) {
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0;
}

function requirePositiveId(value, label = 'ID') {
  if (!isPositiveSafeInteger(value)) {
    throw new HttpError(422, `Invalid ${label}.`);
  }
}

function requireObject(value, message = 'A valid request body is required.') {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new HttpError(422, message);
  }
}

function validateOptionalEnum(value, allowed, label) {
  if (
    value !== undefined &&
    value !== null &&
    value !== '' &&
    !allowed.includes(value)
  ) {
    throw new HttpError(422, `Invalid ${label}.`);
  }
}

// ======================================================
// 2. ADMIN DASHBOARD
// ======================================================

async function dashboard() {
  const [users] = await query(`
    SELECT
      COUNT(*) AS total_users,
      COALESCE(SUM(r.role_key = 'student'), 0) AS students,
      COALESCE(SUM(r.role_key = 'instructor'), 0) AS instructors,
      COALESCE(SUM(r.role_key = 'administrator'), 0) AS admins
    FROM users u
    JOIN roles r ON r.role_id = u.role_id
    WHERE u.deleted_at IS NULL
  `);

  const [courses] = await query(`
    SELECT
      COUNT(*) AS total_courses,
      COALESCE(SUM(status = 'published'), 0) AS published_courses,
      COALESCE(SUM(status = 'pending_review'), 0) AS pending_courses,
      COALESCE(SUM(status = 'draft'), 0) AS draft_courses
    FROM courses
    WHERE deleted_at IS NULL
  `);

  const [lessons] = await query(
    'SELECT COUNT(*) AS total_lessons FROM lessons'
  );

  const [enrollments] = await query(`
    SELECT
      COUNT(*) AS total_enrollments,
      COALESCE(SUM(status = 'completed'), 0) AS completed_enrollments
    FROM enrollments
  `);

  const [certificates] = await query(
    'SELECT COUNT(*) AS certificates_issued FROM certificates'
  );

  const [reports] = await query(`
    SELECT COUNT(*) AS open_reports
    FROM content_reports
    WHERE status IN ('open', 'under_review')
  `);

  return {
    users,
    courses,
    lessons,
    enrollments,
    certificates,
    reports
  };
}

// ======================================================
// 3. PENDING COURSE MANAGEMENT
// ======================================================

async function pendingCourses(filters = {}) {
  const { limit, offset } = pagination(filters);

  const rows = await query(
    `SELECT
       c.course_id,
       c.title,
       c.slug,
       c.short_description,
       c.level,
       c.thumbnail_url,
       c.estimated_duration_minutes,
       c.status,
       c.created_at,
       c.updated_at,
       u.user_id AS instructor_id,
       u.email AS instructor_email,
       COALESCE(
         NULLIF(TRIM(u.display_name), ''),
         CONCAT(u.first_name, ' ', u.last_name)
       ) AS instructor_name,
       cat.name AS category_name
     FROM courses c
     JOIN users u ON u.user_id = c.instructor_id
     LEFT JOIN categories cat ON cat.category_id = c.category_id
     WHERE c.status = 'pending_review'
       AND c.deleted_at IS NULL
     ORDER BY c.created_at ASC
     LIMIT ? OFFSET ?`,
    [limit, offset]
  );

  const [count] = await query(`
    SELECT COUNT(*) AS total
    FROM courses
    WHERE status = 'pending_review'
      AND deleted_at IS NULL
  `);

  return {
    items: rows,
    pagination: {
      limit,
      offset,
      total: count.total
    }
  };
}

async function reviewCourse(courseId, decision, actor, req) {
  requirePositiveId(courseId, 'course ID');

  if (!['approve', 'reject'].includes(decision)) {
    throw new HttpError(422, 'decision must be approve or reject.');
  }

  // Approve -> published to public catalog; Reject -> returned to draft for instructor revision.
  const status = decision === 'approve' ? 'published' : 'draft';

  const result = await query(
    `UPDATE courses
     SET status = ?,
         published_at = IF(
           ? = 'published',
           COALESCE(published_at, UTC_TIMESTAMP()),
           published_at
         )
     WHERE course_id = ?
       AND status = 'pending_review'
       AND deleted_at IS NULL`,
    [status, status, courseId]
  );

  if (!result.affectedRows) {
    throw new HttpError(
      404,
      'Pending course not found or already reviewed.'
    );
  }

  await recordAudit({
    actorUserId: actor.user_id,
    action: `course.review.${decision}`,
    entityType: 'course',
    entityId: courseId,
    req,
    metadata: {
      previous_status: 'pending_review',
      status
    }
  });

  return {
    course_id: Number(courseId),
    status
  };
}

// ======================================================
// 4. USER MANAGEMENT
// ======================================================

async function listUsers(filters = {}) {
  const { limit, offset } = pagination(filters);

  validateOptionalEnum(filters.role, USER_ROLES, 'user role');
  validateOptionalEnum(filters.status, USER_STATUSES, 'user status');

  if (
    filters.q !== undefined &&
    (typeof filters.q !== 'string' || filters.q.length > 100)
  ) {
    throw new HttpError(422, 'Search query must be a string of at most 100 characters.');
  }

  const where = ['u.deleted_at IS NULL'];
  const params = [];

  if (filters.role) {
    where.push('r.role_key = ?');
    params.push(filters.role);
  }

  if (filters.status) {
    where.push('u.status = ?');
    params.push(filters.status);
  }

  if (filters.q && filters.q.trim()) {
    const search = `%${filters.q.trim()}%`;

    where.push(
      '(u.email LIKE ? OR u.first_name LIKE ? OR u.last_name LIKE ?)'
    );

    params.push(search, search, search);
  }

  const clause = where.join(' AND ');

  const users = await query(
    `SELECT
       u.user_id,
       u.email,
       u.first_name,
       u.last_name,
       u.display_name,
       u.status,
       u.created_at,
       r.role_key
     FROM users u
     JOIN roles r ON r.role_id = u.role_id
     WHERE ${clause}
     ORDER BY u.created_at DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  const total = await query(
    `SELECT COUNT(*) AS total
     FROM users u
     JOIN roles r ON r.role_id = u.role_id
     WHERE ${clause}`,
    params
  );

  return {
    items: users,
    pagination: {
      limit,
      offset,
      total: total[0].total
    }
  };
}

async function changeUserStatus(userId, status, actor, req) {
  requirePositiveId(userId, 'user ID');

  if (!USER_STATUSES.includes(status)) {
    throw new HttpError(422, 'Invalid user status.');
  }

  const users = await query(
    `SELECT user_id, status
     FROM users
     WHERE user_id = ?
       AND deleted_at IS NULL
     LIMIT 1`,
    [userId]
  );

  if (!users.length) {
    throw new HttpError(404, 'User not found.');
  }

  await query(
    `UPDATE users
     SET status = ?
     WHERE user_id = ?
       AND deleted_at IS NULL`,
    [status, userId]
  );

  if (status !== 'active') {
    await query(
      `UPDATE user_sessions
       SET revoked_at = UTC_TIMESTAMP()
       WHERE user_id = ?
         AND revoked_at IS NULL`,
      [userId]
    );
  }

  await recordAudit({
    actorUserId: actor.user_id,
    action: 'user.status.update',
    entityType: 'user',
    entityId: userId,
    req,
    metadata: {
      previous_status: users[0].status,
      status
    }
  });

  return {
    user_id: Number(userId),
    status
  };
}

async function changeUserRole(userId, roleKey, actor, req) {
  requirePositiveId(userId, 'user ID');

  if (!USER_ROLES.includes(roleKey)) {
    throw new HttpError(422, 'Invalid role key.');
  }

  if (Number(userId) === Number(actor.user_id)) {
    throw new HttpError(
      409,
      'Administrators cannot change their own role through this endpoint.'
    );
  }

  const roles = await query(
    'SELECT role_id FROM roles WHERE role_key = ? LIMIT 1',
    [roleKey]
  );

  if (!roles.length) {
    throw new HttpError(
      422,
      'The requested role is not seeded in the database.'
    );
  }

  const users = await query(
    `SELECT user_id, role_id
     FROM users
     WHERE user_id = ?
       AND deleted_at IS NULL
     LIMIT 1`,
    [userId]
  );

  if (!users.length) {
    throw new HttpError(404, 'User not found.');
  }

  await query(
    `UPDATE users
     SET role_id = ?
     WHERE user_id = ?
       AND deleted_at IS NULL`,
    [roles[0].role_id, userId]
  );

  await query(
    `UPDATE user_sessions
     SET revoked_at = UTC_TIMESTAMP()
     WHERE user_id = ?
       AND revoked_at IS NULL`,
    [userId]
  );

  await recordAudit({
    actorUserId: actor.user_id,
    action: 'user.role.update',
    entityType: 'user',
    entityId: userId,
    req,
    metadata: {
      previous_role_id: users[0].role_id,
      role_key: roleKey
    }
  });

  return {
    user_id: Number(userId),
    role: roleKey,
    sessions_revoked: true
  };
}

// ======================================================
// 5. CONTENT REPORT MANAGEMENT
// ======================================================

async function listReports(filters = {}) {
  const { limit, offset } = pagination(filters);

  validateOptionalEnum(filters.status, REPORT_STATUSES, 'report status');

  const params = [];
  let clause = '';

  if (filters.status) {
    clause = 'WHERE r.status = ?';
    params.push(filters.status);
  }

  return query(
    `SELECT
       r.*,
       u.email AS reporter_email
     FROM content_reports r
     LEFT JOIN users u ON u.user_id = r.reporter_id
     ${clause}
     ORDER BY r.created_at DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
}

async function updateReport(reportId, input, actor, req) {
  requirePositiveId(reportId, 'report ID');
  requireObject(input);

  const allowed = ['under_review', 'resolved', 'dismissed'];

  if (!allowed.includes(input.status)) {
    throw new HttpError(
      422,
      'Report status must be under_review, resolved, or dismissed.'
    );
  }

  if (
    Object.prototype.hasOwnProperty.call(input, 'resolution_notes') &&
    (
      typeof input.resolution_notes !== 'string' ||
      input.resolution_notes.length > 10000
    )
  ) {
    throw new HttpError(
      422,
      'resolution_notes must be a string of at most 10000 characters.'
    );
  }

  const reports = await query(
    `SELECT report_id, status, resolution_notes
     FROM content_reports
     WHERE report_id = ?
     LIMIT 1`,
    [reportId]
  );

  if (!reports.length) {
    throw new HttpError(404, 'Report not found.');
  }

  const previous = reports[0];

  const resolutionNotes =
    Object.prototype.hasOwnProperty.call(input, 'resolution_notes')
      ? input.resolution_notes
      : previous.resolution_notes;

  const isResolved = ['resolved', 'dismissed'].includes(input.status);

  await query(
    `UPDATE content_reports
     SET status = ?,
         resolved_by = ?,
         resolution_notes = ?,
         resolved_at = IF(
           ? = 1,
           COALESCE(resolved_at, UTC_TIMESTAMP()),
           NULL
         )
     WHERE report_id = ?`,
    [
      input.status,
      isResolved ? actor.user_id : null,
      resolutionNotes,
      isResolved ? 1 : 0,
      reportId
    ]
  );

  await recordAudit({
    actorUserId: actor.user_id,
    action: 'content_report.update',
    entityType: 'content_report',
    entityId: reportId,
    req,
    metadata: {
      previous_status: previous.status,
      status: input.status
    }
  });

  return (
    await query(
      'SELECT * FROM content_reports WHERE report_id = ?',
      [reportId]
    )
  )[0];
}

// ======================================================
// 6. PLATFORM SETTINGS
// ======================================================

async function ensureDefaultCourseReviewSetting() {
  try {
    await query(
      `INSERT IGNORE INTO platform_settings
         (setting_key, setting_value, value_type, description)
       VALUES (?, ?, ?, ?)`,
      [
        'course.require_review_before_publish',
        'true',
        'boolean',
        'Require administrator approval before instructor-created courses appear in the public catalog.'
      ]
    );
  } catch {
    // Ignore if setting already exists or table has a custom constraint.
  }
}

async function listSettings() {
  await ensureDefaultCourseReviewSetting();

  return query(
    `SELECT
       setting_key,
       setting_value,
       value_type,
       description,
       updated_at
     FROM platform_settings
     ORDER BY setting_key`
  );
}

async function updateSetting(key, input, actor, req) {
  requireObject(input);

  if (typeof key !== 'string' || key.length < 1 || key.length > 100) {
    throw new HttpError(422, 'Invalid setting key.');
  }

  if (!Object.prototype.hasOwnProperty.call(input, 'setting_value')) {
    throw new HttpError(422, 'setting_value is required.');
  }

  if (!SETTING_TYPES.includes(input.value_type)) {
    throw new HttpError(422, 'Invalid setting value_type.');
  }

  let storedValue;

  switch (input.value_type) {
    case 'string': {
      if (typeof input.setting_value !== 'string') {
        throw new HttpError(422, 'String setting_value must be a string.');
      }
      storedValue = input.setting_value;
      break;
    }

    case 'integer': {
      const value = input.setting_value;
      const validInteger =
        (typeof value === 'number' && Number.isSafeInteger(value)) ||
        (typeof value === 'string' &&
          /^-?(0|[1-9]\d*)$/.test(value) &&
          Number.isSafeInteger(Number(value)));

      if (!validInteger) {
        throw new HttpError(422, 'Integer setting_value must be a safe integer.');
      }
      storedValue = String(value);
      break;
    }

    case 'boolean': {
      const value = input.setting_value;
      if (value !== true && value !== false && value !== 'true' && value !== 'false') {
        throw new HttpError(422, 'Boolean setting_value must be true or false.');
      }
      storedValue = String(value);
      break;
    }

    case 'json': {
      if (typeof input.setting_value === 'string') {
        try {
          JSON.parse(input.setting_value);
        } catch (_) {
          throw new HttpError(422, 'setting_value must contain valid JSON.');
        }
        storedValue = input.setting_value;
      } else {
        try {
          storedValue = JSON.stringify(input.setting_value);
        } catch (_) {
          throw new HttpError(422, 'setting_value must be a valid JSON value.');
        }
        if (storedValue === undefined) {
          throw new HttpError(422, 'setting_value must be a valid JSON value.');
        }
      }
      break;
    }

    default:
      throw new HttpError(422, 'Invalid setting value_type.');
  }

  const settings = await query(
    `SELECT setting_key
     FROM platform_settings
     WHERE setting_key = ?
     LIMIT 1`,
    [key]
  );

  if (!settings.length) {
    throw new HttpError(404, 'Platform setting not found.');
  }

  await query(
    `UPDATE platform_settings
     SET setting_value = ?,
         value_type = ?,
         updated_by = ?
     WHERE setting_key = ?`,
    [storedValue, input.value_type, actor.user_id, key]
  );

  await recordAudit({
    actorUserId: actor.user_id,
    action: 'platform_setting.update',
    entityType: 'platform_setting',
    entityId: null,
    req,
    metadata: {
      setting_key: key,
      value_type: input.value_type,
      setting_value: storedValue
    }
  });

  return (
    await query(
      `SELECT
         setting_key,
         setting_value,
         value_type,
         description,
         updated_at
       FROM platform_settings
       WHERE setting_key = ?`,
      [key]
    )
  )[0];
}

// ======================================================
// 7. REVIEW MODERATION
// ======================================================

async function moderateReview(reviewId, status, actor, req) {
  requirePositiveId(reviewId, 'review ID');

  if (!REVIEW_STATUSES.includes(status)) {
    throw new HttpError(422, 'Review status must be visible, hidden, or removed.');
  }

  const reviews = await query(
    `SELECT review_id
     FROM course_reviews
     WHERE review_id = ?
     LIMIT 1`,
    [reviewId]
  );

  if (!reviews.length) {
    throw new HttpError(404, 'Review not found.');
  }

  await query(
    'UPDATE course_reviews SET status = ? WHERE review_id = ?',
    [status, reviewId]
  );

  await recordAudit({
    actorUserId: actor.user_id,
    action: 'course_review.moderate',
    entityType: 'course_review',
    entityId: reviewId,
    req,
    metadata: { status }
  });

  return (
    await query(
      `SELECT
         review_id,
         course_id,
         student_id,
         rating,
         title,
         status,
         updated_at
       FROM course_reviews
       WHERE review_id = ?`,
      [reviewId]
    )
  )[0];
}

async function reviewQueue(filters = {}) {
  const { limit, offset } = pagination(filters);

  validateOptionalEnum(filters.status, REVIEW_STATUSES, 'review status');

  const where = filters.status ? 'WHERE r.status = ?' : '';
  const params = filters.status ? [filters.status, limit, offset] : [limit, offset];

  return query(
    `SELECT
       r.review_id,
       r.course_id,
       r.student_id,
       r.rating,
       r.title,
       r.comment,
       r.status,
       r.created_at,
       c.title AS course_title
     FROM course_reviews r
     JOIN courses c ON c.course_id = r.course_id
     ${where}
     ORDER BY r.created_at DESC
     LIMIT ? OFFSET ?`,
    params
  );
}

// ======================================================
// 8. AUDIT LOGS (Enriched with Actor & Target Names)
// ======================================================

async function auditLogs(filters = {}) {
  const { limit, offset } = pagination(filters);

  const params = [];
  const where = [];

  if (
    filters.actor_user_id !== undefined &&
    filters.actor_user_id !== ''
  ) {
    if (!isPositiveSafeInteger(filters.actor_user_id)) {
      throw new HttpError(422, 'Invalid actor_user_id filter.');
    }

    where.push('al.actor_user_id = ?');
    params.push(Number(filters.actor_user_id));
  }

  if (filters.action) {
    if (typeof filters.action !== 'string' || filters.action.length > 100) {
      throw new HttpError(422, 'Invalid action filter.');
    }

    where.push('al.action = ?');
    params.push(filters.action);
  }

  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';

  return query(
    `SELECT
       al.log_id,
       al.actor_user_id,
       COALESCE(
         NULLIF(TRIM(u.display_name), ''),
         NULLIF(TRIM(CONCAT(COALESCE(u.first_name, ''), ' ', COALESCE(u.last_name, ''))), ''),
         u.email
       ) AS actor_name,
       u.email AS actor_email,
       r.role_key AS actor_role,
       al.action,
       al.entity_type,
       al.entity_id,
       CASE
         WHEN al.entity_type = 'course' THEN c.title
         WHEN al.entity_type = 'user' THEN COALESCE(
           NULLIF(TRIM(tu.display_name), ''),
           NULLIF(TRIM(CONCAT(COALESCE(tu.first_name, ''), ' ', COALESCE(tu.last_name, ''))), ''),
           tu.email
         )
         ELSE NULL
       END AS entity_title,
       al.ip_address,
       al.metadata,
       al.created_at
     FROM audit_logs al
     LEFT JOIN users u ON u.user_id = al.actor_user_id
     LEFT JOIN roles r ON r.role_id = u.role_id
     LEFT JOIN courses c ON al.entity_type = 'course' AND c.course_id = al.entity_id
     LEFT JOIN users tu ON al.entity_type = 'user' AND tu.user_id = al.entity_id
     ${clause}
     ORDER BY al.created_at DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
}

// ======================================================
// 9. EXPORT SERVICE FUNCTIONS
// ======================================================

module.exports = {
  dashboard,
  pendingCourses,
  reviewCourse,
  listUsers,
  changeUserStatus,
  changeUserRole,
  listReports,
  updateReport,
  listSettings,
  updateSetting,
  reviewQueue,
  moderateReview,
  auditLogs
};