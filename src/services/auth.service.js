const axios = require('axios');
const bcrypt = require('bcrypt');
const { query, withTransaction } = require('../config/database');
const env = require('../config/environment');
const HttpError = require('../utils/http-error');
const emailService = require('./email.service');
const { createOpaqueToken, hashToken } = require('../utils/security');

// Used to perform a password comparison even when the email does not exist.
const DUMMY_PASSWORD_HASH = bcrypt.hashSync(
  'not-a-real-account-password',
  env.bcryptRounds
);

const VALID_GOOGLE_ISSUERS = new Set([
  'accounts.google.com',
  'https://accounts.google.com'
]);

// Reads a platform setting and returns a fallback value when it is not configured.
async function setting(key, fallback = null) {
  const rows = await query(
    'SELECT setting_value FROM platform_settings WHERE setting_key = ? LIMIT 1',
    [key]
  );

  return rows[0]?.setting_value ?? fallback;
}

// Shared helper to issue a database-backed session token for an authenticated user.
async function createUserSession(user, req) {
  const token = createOpaqueToken(env.authTokenBytes);
  const lifetime = Math.max(
    15,
    Number(await setting('session.lifetime_minutes', String(env.sessionLifetimeMinutes)))
  );

  const expiresAt = new Date(Date.now() + lifetime * 60 * 1000);
  const ipAddress = req?.ip || null;
  const userAgent =
    typeof req?.get === 'function'
      ? String(req.get('user-agent') || '').slice(0, 500) || null
      : null;

  await withTransaction(async (connection) => {
    await connection.execute(
      'UPDATE users SET failed_login_attempts = 0, locked_until = NULL, last_login_at = UTC_TIMESTAMP() WHERE user_id = ?',
      [user.user_id]
    );

    await connection.execute(
      'INSERT INTO user_sessions (user_id, token_hash, ip_address, user_agent, expires_at) VALUES (?, ?, ?, ?, ?)',
      [
        user.user_id,
        hashToken(token),
        ipAddress,
        userAgent,
        expiresAt
      ]
    );
  });

  return {
    token,
    token_type: 'Bearer',
    expires_at: expiresAt.toISOString(),
    user: {
      user_id: user.user_id,
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      display_name: user.display_name,
      avatar_url: user.avatar_url || null,
      email_verified_at: user.email_verified_at || null,
      email_verified: Boolean(user.email_verified_at),
      role: user.role_key
    }
  };
}

// Verifies a Google ID token directly with Google and checks audience, issuer, expiry, and verified email.
async function verifyGoogleIdToken(credential) {
  if (!env.google.clientId) {
    throw new HttpError(
      503,
      'Google Sign-In is not configured on the server yet. Add GOOGLE_CLIENT_ID to Server/.env.'
    );
  }

  let data;
  try {
    const response = await axios.get('https://oauth2.googleapis.com/tokeninfo', {
      params: { id_token: credential },
      timeout: 10000
    });
    data = response.data;
  } catch (err) {
    const status = err.response?.status;
    if (status === 400 || status === 401) {
      throw new HttpError(401, 'Invalid or expired Google credential. Please try again.');
    }
    console.error('Google token verification error:', err.response?.data || err.message);
    throw new HttpError(502, 'Could not verify Google account right now. Please try again.');
  }

  if (!data || data.aud !== env.google.clientId) {
    throw new HttpError(401, 'Google credential audience does not match this application.');
  }

  if (!VALID_GOOGLE_ISSUERS.has(data.iss)) {
    throw new HttpError(401, 'Google credential issuer is not trusted.');
  }

  const expSeconds = Number(data.exp);
  if (!Number.isFinite(expSeconds) || expSeconds * 1000 <= Date.now()) {
    throw new HttpError(401, 'Google credential has expired. Please try again.');
  }

  if (String(data.email_verified) !== 'true') {
    throw new HttpError(403, 'Your Google email address must be verified to sign in.');
  }

  const googleId = String(data.sub || '').trim();
  const email = String(data.email || '').trim().toLowerCase();

  if (!googleId || !email) {
    throw new HttpError(401, 'Google account did not return a valid identity.');
  }

  const emailLocal = email.split('@')[0] || 'User';
  const rawName = String(data.name || '').trim();
  const nameParts = rawName ? rawName.split(/\s+/) : [];

  const firstName = String(data.given_name || nameParts[0] || emailLocal)
    .trim()
    .slice(0, 100);
  const lastName = String(
    data.family_name || (nameParts.length > 1 ? nameParts.slice(1).join(' ') : 'User')
  )
    .trim()
    .slice(0, 100);
  const displayName = (rawName || `${firstName} ${lastName}`).trim().slice(0, 150);
  const avatarUrl =
    typeof data.picture === 'string' && /^https:\/\//i.test(data.picture)
      ? data.picture.slice(0, 500)
      : null;

  return {
    googleId,
    email,
    firstName,
    lastName,
    displayName,
    avatarUrl
  };
}

// Returns public Google Sign-In configuration for the frontend button.
function getGoogleConfig() {
  return {
    enabled: Boolean(env.google.clientId),
    client_id: env.google.clientId || null
  };
}

// Creates a new student account only (Rule A: instructor/admin roles are strictly admin-assigned).
async function register(input, req) {
  if ((await setting('registration.enabled', 'true')) !== 'true') {
    throw new HttpError(403, 'New registrations are currently disabled.');
  }

  // Block any attempt to self-register as instructor or administrator.
  if (input.role && String(input.role).trim().toLowerCase() !== 'student') {
    throw new HttpError(
      403,
      'Instructor accounts can only be assigned by an administrator.'
    );
  }

  const requestedRole = 'student';

  const roleRows = await query(
    'SELECT role_id, role_key FROM roles WHERE role_key = ? LIMIT 1',
    [requestedRole]
  );

  if (!roleRows.length) {
    throw new Error(`The ${requestedRole} role is missing from db.sql seed data.`);
  }

  const requireVerification =
    (await setting('registration.require_email_verification', 'true')) === 'true';

  const normalizedEmail = String(input.email || '').trim().toLowerCase();

  const duplicateRows = await query(
    'SELECT user_id FROM users WHERE email = ? AND deleted_at IS NULL LIMIT 1',
    [normalizedEmail]
  );
  if (duplicateRows.length) {
    throw new HttpError(409, 'An account with this email already exists. Please sign in.');
  }

  const passwordHash = await bcrypt.hash(input.password, env.bcryptRounds);

  const oneTimeToken = requireVerification
    ? createOpaqueToken(env.authTokenBytes)
    : null;

  const verifiedAt = requireVerification ? null : new Date().toISOString();

  const created = await withTransaction(async (connection) => {
    const [insert] = await connection.execute(
      `INSERT INTO users
       (role_id, email, password_hash, first_name, last_name,
        display_name, status, email_verified_at)
       VALUES (?, ?, ?, ?, ?, ?, 'active',
       ${requireVerification ? 'NULL' : 'UTC_TIMESTAMP()'})`,
      [
        roleRows[0].role_id,
        normalizedEmail,
        passwordHash,
        input.first_name,
        input.last_name,
        input.display_name || null
      ]
    );

    if (oneTimeToken) {
      await connection.execute(
        `INSERT INTO email_verification_tokens
         (user_id, token_hash, expires_at)
         VALUES (?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 24 HOUR))`,
        [insert.insertId, hashToken(oneTimeToken)]
      );
    }

    return { userId: Number(insert.insertId) };
  });

  const session = await createUserSession(
    {
      user_id: created.userId,
      email: normalizedEmail,
      first_name: input.first_name,
      last_name: input.last_name,
      display_name: input.display_name || null,
      avatar_url: null,
      email_verified_at: verifiedAt,
      role_key: roleRows[0].role_key
    },
    req
  );

  let emailSent = false;
  if (oneTimeToken) {
    const delivery = await emailService.sendVerificationEmail({
      email: normalizedEmail,
      firstName: input.first_name,
      token: oneTimeToken,
      req
    });
    emailSent = delivery.sent;
  }

  return {
    ...session,
    user_id: created.userId,
    role: requestedRole,
    status: 'active',
    email_verified: !requireVerification,
    email_sent: requireVerification ? emailSent : undefined,
    message: requireVerification
      ? emailSent
        ? 'Account created! We sent a verification link to your email.'
        : 'Account created! Verify your email from the banner above.'
      : 'Account created successfully.'
  };
}

// Signs in an existing account (any role) or registers a new student account via verified Google ID token.
async function googleAuth(input, req) {
  const profile = await verifyGoogleIdToken(input.credential);

  let existingRows = [];
  let hasGoogleIdColumn = true;

  try {
    existingRows = await query(
      `SELECT u.user_id, u.email, u.google_id, u.first_name, u.last_name, u.display_name,
              u.avatar_url, u.status, u.email_verified_at, u.locked_until, r.role_key
       FROM users u
       JOIN roles r ON r.role_id = u.role_id
       WHERE (u.google_id = ? OR u.email = LOWER(?))
         AND u.deleted_at IS NULL
       LIMIT 1`,
      [profile.googleId, profile.email]
    );
  } catch (err) {
    if (err?.code === 'ER_BAD_FIELD_ERROR') {
      hasGoogleIdColumn = false;
      existingRows = await query(
        `SELECT u.user_id, u.email, u.first_name, u.last_name, u.display_name,
                u.avatar_url, u.status, u.email_verified_at, u.locked_until, r.role_key
         FROM users u
         JOIN roles r ON r.role_id = u.role_id
         WHERE u.email = LOWER(?)
           AND u.deleted_at IS NULL
         LIMIT 1`,
        [profile.email]
      );
    } else {
      throw err;
    }
  }

  // Case 1: Existing account -> Sign In (preserves existing role: student, instructor, or administrator)
  if (existingRows.length) {
    const user = existingRows[0];

    if (user.locked_until && new Date(user.locked_until).getTime() > Date.now()) {
      throw new HttpError(423, 'Account temporarily locked. Try again later.');
    }

    if (user.status !== 'active' && user.status !== 'pending') {
      throw new HttpError(
        403,
        'Account is not active. Contact an administrator.'
      );
    }

    const updates = [];
    const params = [];

    if (user.status === 'pending') {
      updates.push("status = 'active'");
    }

    if (!user.email_verified_at) {
      updates.push('email_verified_at = UTC_TIMESTAMP()');
      user.email_verified_at = new Date().toISOString();
    }

    if (hasGoogleIdColumn && !user.google_id) {
      updates.push('google_id = ?');
      params.push(profile.googleId);
    }

    if (!user.avatar_url && profile.avatarUrl) {
      updates.push('avatar_url = ?');
      params.push(profile.avatarUrl);
      user.avatar_url = profile.avatarUrl;
    }

    if (updates.length) {
      params.push(user.user_id);
      await query(
        `UPDATE users SET ${updates.join(', ')} WHERE user_id = ? AND deleted_at IS NULL`,
        params
      );
    }

    const session = await createUserSession(user, req);
    return {
      ...session,
      is_new_user: false
    };
  }

  // Case 2: New account -> Student only (Rule A: instructor/admin roles cannot be self-assigned)
  if ((await setting('registration.enabled', 'true')) !== 'true') {
    throw new HttpError(403, 'New registrations are currently disabled.');
  }

  if (input.role && String(input.role).trim().toLowerCase() !== 'student') {
    throw new HttpError(
      403,
      'Instructor accounts can only be assigned by an administrator.'
    );
  }

  const requestedRole = 'student';

  const roleRows = await query(
    'SELECT role_id, role_key FROM roles WHERE role_key = ? LIMIT 1',
    [requestedRole]
  );

  if (!roleRows.length) {
    throw new Error(`The ${requestedRole} role is missing from db.sql seed data.`);
  }

  const randomPasswordHash = await bcrypt.hash(
    createOpaqueToken(32),
    env.bcryptRounds
  );

  const insertResult = hasGoogleIdColumn
    ? await query(
        `INSERT INTO users
         (role_id, email, google_id, password_hash, first_name, last_name,
          display_name, avatar_url, status, email_verified_at)
         VALUES (?, LOWER(?), ?, ?, ?, ?, ?, ?, 'active', UTC_TIMESTAMP())`,
        [
          roleRows[0].role_id,
          profile.email,
          profile.googleId,
          randomPasswordHash,
          profile.firstName,
          profile.lastName,
          profile.displayName,
          profile.avatarUrl
        ]
      )
    : await query(
        `INSERT INTO users
         (role_id, email, password_hash, first_name, last_name,
          display_name, avatar_url, status, email_verified_at)
         VALUES (?, LOWER(?), ?, ?, ?, ?, ?, 'active', UTC_TIMESTAMP())`,
        [
          roleRows[0].role_id,
          profile.email,
          randomPasswordHash,
          profile.firstName,
          profile.lastName,
          profile.displayName,
          profile.avatarUrl
        ]
      );

  const newUser = {
    user_id: Number(insertResult.insertId),
    email: profile.email,
    first_name: profile.firstName,
    last_name: profile.lastName,
    display_name: profile.displayName,
    avatar_url: profile.avatarUrl,
    email_verified_at: new Date().toISOString(),
    role_key: roleRows[0].role_key
  };

  const session = await createUserSession(newUser, req);
  return {
    ...session,
    is_new_user: true
  };
}

// Verifies a user's email address (idempotent if already verified).
async function verifyEmail(token) {
  if (!token || !/^[a-f0-9]{64,}$/i.test(token)) {
    throw new HttpError(400, 'Verification link is invalid.');
  }

  const tokenHash = hashToken(token);

  return withTransaction(async (connection) => {
    const [rows] = await connection.execute(
      `SELECT evt.verification_id, evt.user_id, evt.used_at,
              u.email_verified_at,
              (evt.expires_at > UTC_TIMESTAMP()) AS is_unexpired
       FROM email_verification_tokens evt
       JOIN users u ON u.user_id = evt.user_id
       WHERE evt.token_hash = ?
         AND u.deleted_at IS NULL
       LIMIT 1
       FOR UPDATE`,
      [tokenHash]
    );

    if (!rows.length) {
      throw new HttpError(400, 'Verification link is invalid.');
    }

    const record = rows[0];

    if (record.email_verified_at) {
      if (!record.used_at) {
        await connection.execute(
          'UPDATE email_verification_tokens SET used_at = UTC_TIMESTAMP() WHERE verification_id = ?',
          [record.verification_id]
        );
      }
      return { verified: true, already_verified: true };
    }

    if (record.used_at) {
      throw new HttpError(
        400,
        'This verification link has been replaced by a newer one. Please open the latest email or request a new link.'
      );
    }

    if (!Number(record.is_unexpired)) {
      throw new HttpError(
        400,
        'This verification link has expired. Request a new verification email below.'
      );
    }

    await connection.execute(
      'UPDATE email_verification_tokens SET used_at = UTC_TIMESTAMP() WHERE verification_id = ?',
      [record.verification_id]
    );

    await connection.execute(
      `UPDATE users
       SET status = IF(status = 'pending', 'active', status),
           email_verified_at = COALESCE(email_verified_at, UTC_TIMESTAMP())
       WHERE user_id = ?
         AND deleted_at IS NULL`,
      [record.user_id]
    );

    return { verified: true, already_verified: false };
  });
}

// Authenticates a user and creates a new login session.
async function login(input, req) {
  const rows = await query(
    `SELECT u.user_id, u.email, u.password_hash, u.first_name, u.last_name, u.display_name,
            u.avatar_url, u.status, u.email_verified_at, u.locked_until, r.role_key
     FROM users u JOIN roles r ON r.role_id = u.role_id
     WHERE u.email = LOWER(?) AND u.deleted_at IS NULL LIMIT 1`,
    [input.email]
  );

  const user = rows[0];

  const passwordOkay = await bcrypt.compare(
    input.password,
    user && user.password_hash ? user.password_hash : DUMMY_PASSWORD_HASH
  );

  if (!user || !passwordOkay) {
    if (user) {
      await query(
        'UPDATE users SET failed_login_attempts = LEAST(failed_login_attempts + 1, 65535), locked_until = IF(failed_login_attempts >= 7, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 15 MINUTE), locked_until) WHERE user_id = ?',
        [user.user_id]
      );
    }

    throw new HttpError(401, 'Email or password is incorrect.');
  }

  if (user.locked_until && new Date(user.locked_until).getTime() > Date.now()) {
    throw new HttpError(423, 'Account temporarily locked. Try again later.');
  }

  if (user.status !== 'active') {
    throw new HttpError(
      403,
      'Account is not active. Complete email verification or contact an administrator.'
    );
  }

  return createUserSession(user, req);
}

// Revokes the current session using the hash of its bearer token.
async function logout(token) {
  if (!token) {
    return { logged_out: true };
  }

  await query(
    'UPDATE user_sessions SET revoked_at = UTC_TIMESTAMP() WHERE token_hash = ? AND revoked_at IS NULL',
    [hashToken(token)]
  );

  return { logged_out: true };
}

// Sends a password-reset link to an active account when it exists.
async function requestPasswordReset(email, req = null) {
  const rows = await query(
    `SELECT user_id, email, first_name
     FROM users
     WHERE email = LOWER(?)
       AND status = 'active'
       AND deleted_at IS NULL
     LIMIT 1`,
    [email]
  );

  const genericMessage =
    'If the account exists, reset instructions will be sent.';

  if (!rows.length) {
    return { message: genericMessage };
  }

  const user = rows[0];
  const token = createOpaqueToken(env.authTokenBytes);

  await withTransaction(async (connection) => {
    await connection.execute(
      `UPDATE password_reset_tokens
       SET used_at = UTC_TIMESTAMP()
       WHERE user_id = ? AND used_at IS NULL`,
      [user.user_id]
    );

    await connection.execute(
      `INSERT INTO password_reset_tokens
       (user_id, token_hash, expires_at)
       VALUES (?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 30 MINUTE))`,
      [user.user_id, hashToken(token)]
    );
  });

  const delivery = await emailService.sendPasswordResetEmail({
    email: user.email,
    firstName: user.first_name,
    token,
    req
  });

  return {
    message: genericMessage,
    email_sent: delivery.sent,
    reset_token: env.devReturnTokens ? token : undefined
  };
}

// Changes the password after validating a reset token.
async function resetPassword(token, newPassword) {
  if (!token || !/^[a-f0-9]{64,}$/i.test(token)) {
    throw new HttpError(400, 'Reset token is invalid.');
  }

  const passwordHash = await bcrypt.hash(newPassword, env.bcryptRounds);

  return withTransaction(async (connection) => {
    const [rows] = await connection.execute(
      `SELECT reset_id, user_id FROM password_reset_tokens
       WHERE token_hash = ? AND used_at IS NULL AND expires_at > UTC_TIMESTAMP() FOR UPDATE`,
      [hashToken(token)]
    );

    if (!rows.length) {
      throw new HttpError(400, 'Reset token is invalid or expired.');
    }

    await connection.execute(
      'UPDATE password_reset_tokens SET used_at = UTC_TIMESTAMP() WHERE reset_id = ?',
      [rows[0].reset_id]
    );

    await connection.execute(
      'UPDATE users SET password_hash = ?, failed_login_attempts = 0, locked_until = NULL WHERE user_id = ?',
      [passwordHash, rows[0].user_id]
    );

    await connection.execute(
      'UPDATE user_sessions SET revoked_at = UTC_TIMESTAMP() WHERE user_id = ? AND revoked_at IS NULL',
      [rows[0].user_id]
    );

    return { password_reset: true };
  });
}

// Retrieves the profile of a user who has not been soft-deleted.
async function getProfile(userId) {
  const rows = await query(
    `SELECT u.user_id, u.email, u.first_name, u.last_name, u.display_name, u.avatar_url,
            u.bio, u.status, u.email_verified_at, u.created_at, r.role_key AS role
     FROM users u JOIN roles r ON r.role_id = u.role_id WHERE u.user_id = ? AND u.deleted_at IS NULL`,
    [userId]
  );

  if (!rows.length) {
    throw new HttpError(404, 'User not found.');
  }

  return {
    ...rows[0],
    email_verified: Boolean(rows[0].email_verified_at)
  };
}

// Updates only the profile fields explicitly allowed by the application.
async function updateProfile(userId, input) {
  const allowed = [
    'first_name',
    'last_name',
    'display_name',
    'avatar_url',
    'bio'
  ];

  const entries = Object.entries(input).filter(([key]) =>
    allowed.includes(key)
  );

  if (!entries.length) {
    throw new HttpError(400, 'No editable profile fields were supplied.');
  }

  const setSql = entries.map(([key]) => `\`${key}\` = ?`).join(', ');

  await query(
    `UPDATE users SET ${setSql} WHERE user_id = ? AND deleted_at IS NULL`,
    [...entries.map(([, value]) => value), userId]
  );

  return getProfile(userId);
}

// Updates the password for an already authenticated user after verifying the current password.
async function changePassword(userId, currentPassword, newPassword, currentSessionId = null) {
  const rows = await query(
    `SELECT user_id, password_hash
     FROM users
     WHERE user_id = ? AND deleted_at IS NULL
     LIMIT 1`,
    [userId]
  );

  if (!rows.length) {
    throw new HttpError(404, 'User not found.');
  }

  const matchesCurrent = await bcrypt.compare(
    currentPassword,
    rows[0].password_hash || DUMMY_PASSWORD_HASH
  );
  if (!matchesCurrent) {
    throw new HttpError(400, 'Current password is incorrect.');
  }

  if (currentPassword === newPassword) {
    throw new HttpError(400, 'New password must be different from your current password.');
  }

  const passwordHash = await bcrypt.hash(newPassword, env.bcryptRounds);

  await withTransaction(async (connection) => {
    await connection.execute(
      `UPDATE users
       SET password_hash = ?, failed_login_attempts = 0, locked_until = NULL
       WHERE user_id = ? AND deleted_at IS NULL`,
      [passwordHash, userId]
    );

    if (currentSessionId) {
      await connection.execute(
        `UPDATE user_sessions
         SET revoked_at = UTC_TIMESTAMP()
         WHERE user_id = ? AND session_id <> ? AND revoked_at IS NULL`,
        [userId, currentSessionId]
      );
    }
  });

  return { password_updated: true };
}

// Resends an email verification link to any unverified account.
async function resendVerificationEmail(email, req = null) {
  const genericMessage =
    'If the account needs verification, a new verification link has been sent to your email.';

  const rows = await query(
    `SELECT user_id, email, first_name
     FROM users
     WHERE email = LOWER(?)
       AND (status = 'pending' OR (status = 'active' AND email_verified_at IS NULL))
       AND deleted_at IS NULL
     LIMIT 1`,
    [email]
  );

  if (!rows.length) {
    return { message: genericMessage };
  }

  const user = rows[0];
  const token = createOpaqueToken(env.authTokenBytes);

  await withTransaction(async (connection) => {
    await connection.execute(
      `UPDATE email_verification_tokens
       SET used_at = UTC_TIMESTAMP()
       WHERE user_id = ? AND used_at IS NULL`,
      [user.user_id]
    );

    await connection.execute(
      `INSERT INTO email_verification_tokens
       (user_id, token_hash, expires_at)
       VALUES (?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 24 HOUR))`,
      [user.user_id, hashToken(token)]
    );
  });

  const delivery = await emailService.sendVerificationEmail({
    email: user.email,
    firstName: user.first_name,
    token,
    req
  });

  return {
    message: genericMessage,
    email_sent: delivery.sent,
    verification_token: env.devReturnTokens ? token : undefined
  };
}

module.exports = {
  getGoogleConfig,
  googleAuth,
  register,
  verifyEmail,
  resendVerificationEmail,
  login,
  logout,
  requestPasswordReset,
  resetPassword,
  getProfile,
  updateProfile,
  changePassword
};