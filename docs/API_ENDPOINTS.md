# API Endpoint Reference

Base URL: `http://localhost:5000/api`

Protected routes use `Authorization: Bearer <session-token>`. IDs are numeric database IDs unless stated otherwise.

## Health

| Method | Path | Access |
|---|---|---|
| GET | `/health` | Public process health |
| GET | `/health/database` | Public DB ping; returns active database name |

## Authentication and profile

| Method | Path | Access |
|---|---|---|
| POST | `/auth/register` | Public; creates a student only |
| POST | `/auth/verify-email` | Public one-time verification token |
| POST | `/auth/login` | Public, rate-limited |
| POST | `/auth/logout` | Authenticated |
| POST | `/auth/password/forgot` | Public, rate-limited |
| POST | `/auth/password/reset` | Public one-time reset token |
| GET | `/profile/me` | Authenticated |
| PATCH | `/profile/me` | Authenticated; own profile fields only |

## Courses and learning content

| Method | Path | Access |
|---|---|---|
| GET | `/search?q=...` | Public course search |
| GET | `/categories` | Public active categories |
| POST | `/categories` | Administrator |
| PATCH / DELETE | `/categories/:categoryId` | Administrator |
| GET | `/courses` | Public published courses; supports category, level, q, pagination |
| GET | `/courses/:courseId` | Public published course; instructor/admin can see own/draft course |
| GET | `/courses/mine` | Instructor/admin |
| POST | `/courses` | Instructor/admin; new course starts as draft |
| PATCH | `/courses/:courseId` | Course owner/admin |
| POST | `/courses/:courseId/publish` | Course owner/admin; may queue for review based on setting |
| POST | `/courses/:courseId/archive` | Course owner/admin |
| GET | `/courses/:courseId/modules` | Public published modules; owner/admin can see drafts |
| POST | `/modules` | Course owner/admin |
| PATCH / DELETE | `/modules/:moduleId` | Course owner/admin |
| GET | `/modules/:moduleId/lessons` | Public lesson outline for published module; owner/admin can see drafts |
| GET | `/lessons/:lessonId` | Preview lesson public; full lesson requires enrollment; owner/admin can manage |
| POST | `/lessons` | Course owner/admin |
| PATCH / DELETE | `/lessons/:lessonId` | Course owner/admin |
| POST / PATCH / DELETE | `/lessons/:lessonId/materials/:materialId` | Course owner/admin; create uses collection path `/lessons/:lessonId/materials` |
| POST / PATCH / DELETE | `/lessons/:lessonId/examples/:exampleId` | Course owner/admin; create uses collection path `/lessons/:lessonId/examples` |

## Enrollment and progress

| Method | Path | Access |
|---|---|---|
| POST | `/learning/courses/:courseId/enroll` | Student |
| GET | `/learning/enrollments/me` | Student |
| GET | `/learning/courses/:courseId/enrollments` | Course-owning instructor or administrator; paginated learner list |
| GET | `/learning/enrollments/:enrollmentId` | Enrolled student, owning instructor, or administrator |
| PUT | `/learning/enrollments/:enrollmentId/lessons/:lessonId/progress` | Student who owns the enrollment |
| GET | `/learning/dashboard` | Student |

Progress percentages are calculated from published lessons in published modules. Completion is not accepted for a lesson in a different course or a draft module.

## Exercises and submissions

| Method | Path | Access |
|---|---|---|
| POST | `/exercises` | Course owner/admin; new exercise starts as draft |
| GET | `/exercises/lessons/:lessonId` | Enrolled student or course owner/admin |
| GET | `/exercises/:exerciseId` | Enrolled student or course owner/admin |
| PATCH / DELETE | `/exercises/:exerciseId` | Course owner/admin |
| POST | `/exercises/:exerciseId/test-cases` | Course owner/admin; create test case while exercise is draft |
| PATCH / DELETE | `/exercises/:exerciseId/test-cases/:testCaseId` | Course owner/admin; test-case mutations are locked after the first submission |
| POST | `/exercises/:exerciseId/submissions` | Enrolled student |
| GET | `/exercises/:exerciseId/submissions/me` | Student's own history |
| GET | `/exercises/internal/submissions/next` | Separate evaluator service using `X-Evaluator-Secret`; atomically claims one pending submission |
| POST | `/exercises/internal/submissions/:submissionId/evaluation` | Separate evaluator service using `X-Evaluator-Secret` |

An exercise must have at least one test case before it can be published. Test cases cannot be changed after the first submission. The API never evaluates learner code in the Express process.

## Quizzes and assessment

| Method | Path | Access |
|---|---|---|
| POST | `/quizzes` | Course owner/admin; new quiz starts as draft |
| PATCH / DELETE | `/quizzes/:quizId` | Course owner/admin; quizzes with attempts can only be archived |
| GET | `/quizzes/:quizId/manage` | Course owner/admin; includes correct-answer metadata |
| POST | `/quizzes/:quizId/questions` | Course owner/admin |
| PATCH / DELETE | `/quizzes/questions/:questionId` | Course owner/admin; question and option mutations are only allowed before attempts exist |
| GET | `/quizzes/:quizId` | Enrolled student; correct answers are excluded |
| POST | `/quizzes/:quizId/attempts` | Enrolled student |
| POST | `/quizzes/attempts/:attemptId/submit` | Student who owns the attempt |
| GET | `/quizzes/:quizId/attempts/me` | Student's own attempts |
| POST | `/quizzes/attempts/:attemptId/grade` | Owning instructor/admin; short-answer responses |

Objective question types (`single_choice`, `multiple_choice`, `true_false`) are auto-graded. The provided SQL schema has no short-answer answer-key field, so short-answer answers are manually graded by the instructor.

## Certificates, reviews, and moderation

| Method | Path | Access |
|---|---|---|
| POST | `/certificates/enrollments/:enrollmentId/issue` | Student who owns completed enrollment and satisfies final quiz requirements |
| GET | `/certificates/me` | Student |
| GET | `/certificates/verify/:code` | Public verification endpoint |
| POST | `/certificates/:certificateId/revoke` | Administrator |
| GET | `/community/courses/:courseId/reviews` | Public visible reviews |
| POST | `/community/courses/:courseId/reviews` | Student with completed enrollment |
| PATCH | `/community/reviews/:reviewId` | Review owner |
| POST | `/community/reports` | Optional authenticated reporter or anonymous |

## Administration

All `/admin` routes require an administrator session.

- `GET /admin/dashboard`
- `GET /admin/courses/pending-review`, `PATCH /admin/courses/:courseId/review` (approve or reject pending-review courses)
- `GET /admin/users`
- `PATCH /admin/users/:userId/role`
- `PATCH /admin/users/:userId/status`
- `GET /admin/reports`, `PATCH /admin/reports/:reportId`
- `GET /admin/reviews`, `PATCH /admin/reviews/:reviewId`
- `GET /admin/settings`, `PATCH /admin/settings/:key`
- `GET /admin/audit-logs`
