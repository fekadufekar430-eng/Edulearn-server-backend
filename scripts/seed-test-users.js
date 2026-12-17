const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const bcrypt = require('bcrypt');
const env = require('../src/config/environment');
const { pool, query } = require('../src/config/database');

const TEST_PASSWORD = 'Password123!';

const TEST_USERS = [
  {
    roleKey: 'student',
    email: 'student@edulearn.com',
    firstName: 'Fikadu',
    lastName: 'Student',
    displayName: 'Fikadu Student',
    bio: 'Computer science student practicing full-stack development on EduLearn.'
  },
  {
    roleKey: 'instructor',
    email: 'instructor@edulearn.com',
    firstName: 'Selam',
    lastName: 'Instructor',
    displayName: 'Selam Instructor',
    bio: 'Senior software instructor teaching HTML, CSS, JavaScript, React, and MySQL.'
  },
  {
    roleKey: 'administrator',
    email: 'admin@edulearn.com',
    firstName: 'Admin',
    lastName: 'User',
    displayName: 'Admin User',
    bio: 'EduLearn platform administrator.'
  }
];

async function seedTestUsers() {
  try {
    const roles = await query('SELECT role_id, role_key FROM roles');
    const roleMap = Object.fromEntries(roles.map((r) => [r.role_key, r.role_id]));
    const passwordHash = await bcrypt.hash(TEST_PASSWORD, env.bcryptRounds);

    for (const u of TEST_USERS) {
      const roleId = roleMap[u.roleKey];
      if (!roleId) throw new Error(`Role "${u.roleKey}" not found in roles table.`);

      await query(
        `INSERT INTO users
           (role_id, email, password_hash, first_name, last_name, display_name, bio, status, email_verified_at)
         VALUES (?, LOWER(?), ?, ?, ?, ?, ?, 'active', UTC_TIMESTAMP())
         ON DUPLICATE KEY UPDATE
           role_id = VALUES(role_id),
           password_hash = VALUES(password_hash),
           first_name = VALUES(first_name),
           last_name = VALUES(last_name),
           display_name = VALUES(display_name),
           bio = VALUES(bio),
           status = 'active',
           email_verified_at = UTC_TIMESTAMP(),
           failed_login_attempts = 0,
           locked_until = NULL,
           deleted_at = NULL`,
        [roleId, u.email, passwordHash, u.firstName, u.lastName, u.displayName, u.bio]
      );
    }

    console.log('✅ 3 test users created/updated!');
    console.log(`🔑 Password for all: ${TEST_PASSWORD}`);
  } catch (error) {
    console.error('❌ Seed error:', error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

seedTestUsers();