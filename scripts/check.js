
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

// Define the project root directory.
const root = path.join(__dirname, '..');

// Directories that should not be included in the checks.
const ignored = new Set([
  'node_modules',
  'storage',
  'scripts',
  '.git'
]);

const javascriptFiles = [];
let failed = false;

// Record a validation failure and display its message.
function fail(message) {
  failed = true;
  process.stderr.write(`CHECK FAILED: ${message}\n`);
}

// Recursively discover JavaScript files in the project.
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ignored.has(entry.name)) continue;

    const target = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      walk(target);
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      javascriptFiles.push(target);
    }
  }
}

// Collect all JavaScript files before running validation.
walk(root);

// Check JavaScript syntax and relative imports in every discovered file.
for (const file of javascriptFiles) {
  // Use Node.js syntax checking without executing the file.
  const syntax = spawnSync(process.execPath, ['--check', file], {
    encoding: 'utf8'
  });

  if (syntax.status !== 0) {
    fail(
      `${path.relative(root, file)}\n${syntax.stderr || syntax.stdout}`
    );
  }

  // Read the source code to inspect its relative require() statements.
  const source = fs.readFileSync(file, 'utf8');

  for (const match of source.matchAll(
    /require\(['"](\.{1,2}\/[^'"]+)['"]\)/g
  )) {
    const target = path.resolve(path.dirname(file), match[1]);

    // Check common CommonJS module resolution paths.
    const resolved = [
      target,
      `${target}.js`,
      `${target}.json`,
      path.join(target, 'index.js')
    ].some(fs.existsSync);

    if (!resolved) {
      fail(
        `Missing relative import in ${path.relative(root, file)}: ${match[1]}`
      );
    }
  }
}

// Ensure every controller method referenced by a route is exported.
const routesDir = path.join(root, 'src', 'routes');

for (const routeName of fs.readdirSync(routesDir).filter((name) =>
  name.endsWith('.routes.js')
)) {
  const routePath = path.join(routesDir, routeName);
  const routeSource = fs.readFileSync(routePath, 'utf8');

  // Find the controller imported by this route file.
  const controllerMatch = routeSource.match(
    /require\(['"]\.\.\/controllers\/([^'"]+)['"]\)/
  );

  if (!controllerMatch) continue;

  const controllerPath = path.join(
    root,
    'src',
    'controllers',
    `${controllerMatch[1]}.js`
  );

  if (!fs.existsSync(controllerPath)) {
    fail(`${routeName} references a missing controller file.`);
    continue;
  }

  const controllerSource = fs.readFileSync(controllerPath, 'utf8');

  // Collect controller methods assigned through exports.methodName.
  const exports = new Set(
    [...controllerSource.matchAll(
      /exports\.([A-Za-z_$][\w$]*)\s*=/g
    )].map((match) => match[1])
  );

  // Check that every asyncHandler controller reference exists.
  for (const match of routeSource.matchAll(
    /asyncHandler\(c\.([A-Za-z_$][\w$]*)\)/g
  )) {
    if (!exports.has(match[1])) {
      fail(
        `${routeName} references missing controller export: ${match[1]}`
      );
    }
  }
}

// Validate the supplied SQL schema.
const schemaPath = path.join(root, 'db.sql');

if (!fs.existsSync(schemaPath)) {
  fail('db.sql is missing from the project root.');
} else {
  const schema = fs.readFileSync(schemaPath, 'utf8');

  // Extract table names from CREATE TABLE statements.
  const tables = new Set(
    [...schema.matchAll(
      /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?`?([a-zA-Z_][\w]*)`?/gi
    )].map((match) => match[1].toLowerCase())
  );

  // List the tables required by the EduLearn database design.
  const requiredTables = [
    'roles', 'permissions', 'role_permissions', 'users', 'user_sessions',
    'password_reset_tokens', 'email_verification_tokens', 'categories', 'courses',
    'course_objectives', 'modules', 'lessons', 'lesson_materials', 'lesson_code_examples',
    'enrollments', 'lesson_progress', 'exercises', 'exercise_test_cases',
    'exercise_submissions', 'submission_test_results', 'quizzes', 'quiz_questions',
    'quiz_options', 'quiz_attempts', 'quiz_attempt_answers', 'quiz_answer_selected_options',
    'certificates', 'course_reviews', 'content_reports', 'platform_settings', 'audit_logs'
  ];

  // Verify that all required tables exist.
  for (const table of requiredTables) {
    if (!tables.has(table)) {
      fail(`db.sql is missing required table: ${table}`);
    }
  }

  // Prevent destructive database operations in the supplied schema.
  if (/\b(DROP\s+(DATABASE|TABLE)|TRUNCATE\s+TABLE)\b/i.test(schema)) {
    fail('db.sql contains a destructive DROP/TRUNCATE statement.');
  }

  // Find the exercise_submissions table definition.
  const submissionTable = schema.match(
    /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?`?exercise_submissions`?\s*\(([\s\S]*?)\)\s*ENGINE=/i
  );

  if (!submissionTable) {
    fail('db.sql is missing the exercise_submissions table definition.');
  } else {
    // Verify the columns required by the isolated evaluator.
    for (const column of [
      'claimed_at',
      'claim_token',
      'evaluation_attempts'
    ]) {
      if (!new RegExp('`' + column + '`', 'i').test(submissionTable[1])) {
        fail(`exercise_submissions is missing evaluator column: ${column}`);
      }
    }
  }

  // Count foreign key constraints in the schema.
  const foreignKeyCount = [...schema.matchAll(/FOREIGN\s+KEY\s*\(/gi)].length;

  if (foreignKeyCount < 40) {
    fail(
      `db.sql has an unexpectedly low number of foreign keys: ${foreignKeyCount}`
    );
  }

  // Compare the discovered table count with the expected table count.
  if (tables.size !== requiredTables.length) {
    fail(
      `Expected ${requiredTables.length} schema tables, found ${tables.size}.`
    );
  }

  console.log(
    `Schema check passed for ${tables.size} tables and ${foreignKeyCount} foreign keys.`
  );
}

// Return a failure exit code if any validation check failed.
if (failed) process.exit(1);

// Display the final validation result.
console.log(
  `Syntax, relative-import, and route/controller checks passed for ${javascriptFiles.length} JavaScript files.`
);
