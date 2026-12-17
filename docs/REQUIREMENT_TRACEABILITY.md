# PDF Requirement Traceability — EduLearn Backend

Source: `Interactive E-Learning Platform — Final Project Specification` (6 pages).

This table separates backend responsibilities from frontend/deployment responsibilities. A route or service being present is not the same as an end-to-end feature being verified; see the status column.

| PDF requirement | Backend implementation area | Status / boundary |
|---|---|---|
| Three roles: Student, Instructor, Administrator (p. 2) | `roles`, `permissions`, `role_permissions`, auth and authorization middleware | Backend role and permission checks are implemented. |
| Registration/login, password hashing, reset, profile (p. 2) | `auth.service.js`, `email.service.js`, `profile.service.js` | Backend flows are implemented; email provider credentials and delivery must be configured and tested. |
| Student learning dashboard and continue learning (p. 2) | `learning.service.js` dashboard/enrollment/progress queries | Backend data endpoints are implemented; dashboard presentation and resume navigation belong to frontend. |
| Course and category management (p. 2–3) | `catalog.service.js`, `admin.service.js` | Backend CRUD and role/ownership checks are implemented. |
| Modules, lessons, lesson content, materials, code examples (p. 2–3) | Catalog service/controllers/routes and Cloudinary upload service | Backend APIs and upload integration are implemented; actual Cloudinary upload requires credentials. |
| Previous/Next lesson navigation (p. 2) | Catalog/learning lesson ordering and progress data | API data supports navigation; UI controls are frontend work. |
| Online HTML/CSS/JavaScript editor, Run, preview, reset (p. 2) | Submission storage API plus frontend integration guide | Editor UI, Run/Reset controls, and live preview are frontend work. Preview must use a restricted sandboxed iframe. |
| Sandboxed browser execution; no untrusted code on API server (p. 2) | API deliberately stores submitted code but does not execute it | Security boundary is implemented/documented. Browser iframe must be implemented by frontend. |
| Exercises, submissions, automatic checks, feedback (p. 3, 6) | Exercise CRUD, test-case schema, submission queue and evaluation callback | Backend queue/callback and score calculation are implemented. A separately deployed isolated evaluator worker is still required for automatic execution. |
| Multiple-choice, true/false, short-answer quizzes and grading (p. 3) | `quiz.service.js`, quiz routes/controllers | Backend quiz and grading workflows are implemented; live API tests remain. |
| Lesson completion, exercise and quiz history, course progress (p. 3) | `learning.service.js`, `exercise.service.js`, `quiz.service.js` | Backend tracking APIs are implemented; dashboard visualization is frontend work. |
| Certificate with learner, course, date, unique ID and QR verification (p. 3) | `certificate.service.js`, PDFKit, QRCode, Cloudinary private upload | Backend generation/verification/download flows are implemented; production URL and Cloudinary configuration are required. |
| Course/topic/tutorial/lesson/exercise search and filters (p. 3) | Catalog search and course/category listing endpoints | Backend search/list endpoints are implemented; frontend search UI is separate. |
| Admin/instructor/student dashboards and role-specific tools (p. 3) | Admin, catalog, learning, quiz and certificate APIs | Backend data/actions are implemented; dashboard screens are frontend work. |
| Normalized relational schema, PK/FK/indexes (p. 4) | `db.sql` | 31 tables and 47 foreign-key constraints are included. Import into the target MySQL/MariaDB instance and verify there. |
| Responsive, accessible, original UI (p. 4) | Not a backend responsibility | Must be implemented and verified in the frontend. |
| Testing, security review, deployment, documentation (p. 5) | `npm run check`, `npm test`, Postman collection and docs | Static checks and included unit tests pass in this workspace. Full DB/API/provider/evaluator end-to-end testing and deployment remain environment-specific. |

## Completion conditions

The backend code and schema should be considered ready for integration only after:

1. `db.sql` imports successfully into the target database.
2. `.env` is configured with the target database, Cloudinary, Resend and evaluator secrets.
3. The API starts and `GET /api/health/database` succeeds.
4. The Postman collection passes with real Student, Instructor and Administrator test accounts.
5. The isolated evaluator worker is deployed and completes an exercise submission end-to-end.
6. The frontend implements the editor/preview, responsive lesson experience, dashboards and certificate verification page.
