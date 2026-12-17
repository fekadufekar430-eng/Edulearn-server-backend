# EduLearn — Interactive E-Learning Platform Backend

ይህ repository ለEduLearn Interactive E-Learning Platform የNode.js + Express REST API ነው። የመጀመሪያ መስፈርቱ የተሰጠው 6-page Final Project Specification PDF ነው። Database schema በ`db.sql` ውስጥ ተዘጋጅቷል።

> **Security boundary:** Express API የተማሪን HTML/CSS/JavaScript አያስኬድም። Browser preview በfrontend sandboxed iframe ውስጥ ይሠራል። Authoritative automatic grading ደግሞ በተለየ isolated evaluator worker መካሄድ አለበት። ይህ repository የworker API queue እና callback contract ያካትታል፤ የworker runtime እና የእሱ sandbox deployment አያካትትም።

## 1. ቴክኖሎጂዎች

- Node.js 20+
- Express 5 REST API
- MySQL 8.0.16+ ወይም MariaDB 10.11+
- MySQL2 connection pool
- bcrypt password hashing
- Opaque database-backed Bearer sessions; token hashes use SHA-256
- express-validator input validation
- Helmet, CORS allow-list, rate limiting
- Cloudinary private/authenticated file uploads
- Resend email delivery
- PDFKit + QRCode certificate generation

## 2. የProject መዋቅር

```text
interactive-elearning-backend/
├── db.sql
├── .env.example
├── README.md
├── package.json
├── package-lock.json
├── server.js
├── scripts/
│   └── check.js
├── docs/
│   ├── API_ENDPOINTS.md
│   ├── EXERCISE_EVALUATOR_CONTRACT.md
│   ├── FRONTEND_INTEGRATION.md
│   └── REQUIREMENT_TRACEABILITY.md
├── postman/
│   └── interactive-elearning.postman_collection.json
├── src/
│   ├── app.js
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── services/
│   └── utils/
└── tests/
```

## 3. የሚያስፈልጉ ነገሮች

1. Node.js 20 ወይም ከዚያ በላይ።
2. MySQL 8.0.16+ ወይም MariaDB 10.11+።
3. phpMyAdmin ወይም MySQL/MariaDB command-line client።
4. Cloudinary account ለimage/PDF uploads።
5. Resend account/API key ለproduction email delivery።

## 4. Database ማዘጋጀት

### አማራጭ A — phpMyAdmin

1. phpMyAdmin ክፈት።
2. `New` በመጫን `interactive_elearning_platform` የሚባል database ፍጠር።
3. Collation `utf8mb4_unicode_ci` ምረጥ።
4. የተፈጠረውን database ምረጥ።
5. `Import` ክፈት።
6. ይህን repository ውስጥ ያለውን `db.sql` ምረጥና Import አድርግ።

### አማራጭ B — Terminal

```bash
mysql -u root -p
```

```sql
CREATE DATABASE interactive_elearning_platform
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
EXIT;
```

ከዚያ፦

```bash
mysql -u root -p interactive_elearning_platform < db.sql
```

`db.sql` schema-only file ነው፤ የቀድሞ dump ውስጥ የነበሩ test users፣ session token hashes እና sample records አልተካተቱም። የሚፈጥራቸው 31 tables እና 47 foreign keys ናቸው። በተጨማሪ `exercise_submissions` ላይ evaluator queue የሚፈልጋቸው `claimed_at`፣ `claim_token` እና `evaluation_attempts` columns ተካትተዋል።

## 5. Backend መጫን

Project folder ውስጥ፦

```bash
npm install
```

`.env.example` ን copy አድርገህ `.env` ብለህ ሰይም። Windows PowerShell፦

```powershell
Copy-Item .env.example .env
```

macOS/Linux፦

```bash
cp .env.example .env
```

`.env` ውስጥ የDatabase credentials አስገባ፦

```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=interactive_elearning_platform
DB_USER=root
DB_PASSWORD=your_database_password
```

Cloudinary እና Resend በራሳቸው credentials ይሞላሉ። በproduction ውስጥ Cloudinary, Resend እና `EVALUATOR_SHARED_SECRET` ያስፈልጋሉ። የእውነተኛ `.env` file ወደ Git ወይም frontend ፕሮጀክት አታስገባ።

## 6. Server ማስነሳት

Development:

```bash
npm run dev
```

Normal start:

```bash
npm start
```

Default API address:

```text
http://localhost:5000/api
```

Health checks:

- `GET http://localhost:5000/api/health`
- `GET http://localhost:5000/api/health/database`

## 7. የAuthentication አጠቃቀም

### Register

`POST /api/auth/register`

```json
{
  "email": "student@example.com",
  "password": "Use-A-Long-Unique-Password-123",
  "first_name": "Demo",
  "last_name": "Student",
  "display_name": "Demo Student"
}
```

Development ላይ `.env` ውስጥ `DEV_RETURN_ONE_TIME_TOKENS=true` ከሆነ verification token በresponse ሊመለስ ይችላል። ይህን በproduction ፈጽሞ `true` አታድርግ። Production ላይ Resend email መድረስ አለበት።

### Verify email

`POST /api/auth/verify-email`

```json
{ "token": "<one-time-verification-token>" }
```

### Login

`POST /api/auth/login`

```json
{
  "email": "student@example.com",
  "password": "Use-A-Long-Unique-Password-123"
}
```

Login ከተሳካ `data.token` ይመለሳል። Protected API requests ላይ header አድርገህ ላክ፦

```http
Authorization: Bearer <token>
```

Token የopaque random session token ነው፤ JWT አይደለም። Database ውስጥ SHA-256 hash ብቻ ይቀመጣል። Logout `POST /api/auth/logout` ነው።

## 8. የAPI ክፍሎች

| Module | Base path | ዋና ተግባር |
|---|---|---|
| Authentication | `/api/auth` | Register, login, verify email, password reset, logout |
| Profile | `/api/profile` | Profile read/update |
| Catalog | `/api` | Categories, courses, modules, lessons, materials, code examples, search |
| Learning | `/api/learning` | Enrollment, lesson progress, student dashboard |
| Exercises | `/api/exercises` | Exercise management, test cases, submissions, evaluator queue/callback |
| Quizzes | `/api/quizzes` | Quiz management, questions, attempts, grading, history |
| Certificates | `/api/certificates` | Issue, list, public verification, revoke, authenticated PDF download |
| Community | `/api/community` | Reviews and content reports |
| Uploads | `/api/uploads` | Avatar, course thumbnail, lesson material uploads |
| Admin | `/api/admin` | Dashboard, user/course/report/review/settings/audit management |

ሙሉ endpoint list በ`docs/API_ENDPOINTS.md` ውስጥ አለ።

## 9. Uploads እና Cloudinary

Upload endpoints:

- `POST /api/uploads/avatar` — form-data field: `file`
- `POST /api/uploads/courses/:courseId/thumbnail` — form-data field: `file`
- `POST /api/uploads/lessons/:lessonId/materials` — form-data field: `file`

Upload middleware MIME header ብቻ አይመንም፤ file signature ይፈትሻል። ከፍተኛ file size 10 MB ነው። የImage uploads JPG/PNG/WEBP ናቸው፤ raw document upload PDF ነው። Private/authenticated files በpublic URL አይታዩም።

## 10. Exercise submission እና automatic grading

Student ኮድ ወደ `POST /api/exercises/:exerciseId/submissions` ይልካል። Backend ኮዱን በDatabase ያስቀምጣል እና `submitted` status ይመድባል።

Evaluator worker በተለየ isolated environment መሥራት አለበት፦

1. `GET /api/exercises/internal/submissions/next` በ`X-Evaluator-Secret` header ይጠራል።
2. Backend አንድ submission በtransaction/row lock ይclaim ያደርጋል።
3. Worker test cases በsandbox ውስጥ ያስኬዳል።
4. Worker ውጤቶቹን `POST /api/exercises/internal/submissions/:submissionId/evaluation` ይመልሳል።
5. Backend test case IDs እና result types ይፈትሻል፤ score በserver ይቆጠራል።

**አስፈላጊ:** ይህ ZIP የevaluator API contract እና database queue support ይዟል፤ isolated evaluator worker executable አያካትትም። ስለዚህ worker ሳይጫን/ሳይሠራ automatic grading በproduction ላይ አይጠናቀቅም። ተማሪ ኮድን በExpress process ውስጥ `eval`፣ `Function` ወይም `vm` በመጠቀም አታስኬድ። የዝርዝር contract በ`docs/EXERCISE_EVALUATOR_CONTRACT.md` ውስጥ አለ።

Frontend live preview በsandboxed iframe ውስጥ ይሠራ፤ `allow-same-origin` አትጨምር። ምሳሌ በ`docs/FRONTEND_INTEGRATION.md` ውስጥ አለ።

## 11. Certificate generation and verification

- Certificate ለተሟላ enrollment እና configured final assessment መስፈርቶች ሲሟሉ ይፈጠራል።
- PDFKit የcertificate PDF ይፈጥራል።
- QR code ወደ public verification endpoint ይመራል።
- PDF Cloudinary `raw/authenticated` ሆኖ ይቀመጣል።
- Student የራሱን certificate ብቻ በauthenticated endpoint ማውረድ ይችላል።
- Verification endpoint የcertificate status ያረጋግጣል።

## 12. Admin account provisioning

Public registration በራሱ administrator ወይም instructor role አይሰጥም። የመጀመሪያ administrator በdatabase owner ብቻ በተጠበቀ SQL session ይመደባል፦

```sql
UPDATE users
SET role_id = (
      SELECT role_id FROM roles WHERE role_key = 'administrator'
    ),
    status = 'active',
    email_verified_at = COALESCE(email_verified_at, UTC_TIMESTAMP())
WHERE email = 'your-admin-email@example.com'
  AND deleted_at IS NULL;
```

Email-ን በእውነተኛ admin account email ቀይር። ይህን በpublic API አታድርግ።

## 13. Testing and quality checks

Syntax, relative imports, route/controller exports, schema table count እና evaluator schema fields ለመፈተሽ፦

```bash
npm run check
```

Unit tests፦

```bash
npm test
```

Postman collection:

```text
postman/interactive-elearning.postman_collection.json
```

Postman collection አስገባ፤ base URL `http://localhost:5000/api` አድርግ። ከዚያ `docs/API_ENDPOINTS.md` እና collection ውስጥ ያለውን request order ተከተል።

**Test status:** በዚህ package ውስጥ የተገኙት 3 utility unit tests እና static project checks በdevelopment environment ላይ ይሠራሉ። ይህ ማለት እያንዳንዱ endpoint በእውነተኛ database/Cloudinary/Resend/evaluator worker ላይ ተፈትሿል ማለት አይደለም። እነዚህ integrations በተያያዙ አካባቢዎች የPostman end-to-end test ይፈልጋሉ።

## 14. Frontend connection

Frontend ላይ `.env` ፍጠር፦

```env
VITE_API_URL=http://localhost:5000/api
```

React/Vite ምሳሌ API client እና auth flow በ`docs/FRONTEND_INTEGRATION.md` ውስጥ አለ።

## 15. Production checklist

- `NODE_ENV=production` አድርግ።
- HTTPS ተጠቀም።
- `DEV_RETURN_ONE_TIME_TOKENS=false` አድርግ።
- Strong database password እና 48-byte random evaluator secret ተጠቀም።
- Resend እና Cloudinary credentials አስገባ።
- `FRONTEND_ORIGINS` ውስጥ ትክክለኛ production frontend origin ብቻ አስገባ።
- `.env` ወደ Git አታስገባ።
- Evaluator worker ከExpress API በተለየ restricted runtime አስኬድ፤ CPU, memory, time, filesystem እና network restrictions አድርግ።
- Database backups እና logs retention አዘጋጅ።
- ሁሉንም role/ownership/negative test cases በPostman አረጋግጥ።

## 16. Specification traceability

PDF requirement-to-backend mapping በ`docs/REQUIREMENT_TRACEABILITY.md` ውስጥ ተዘጋጅቷል። አንዳንድ PDF መስፈርቶች Frontend ወይም የተለየ evaluator deployment ይፈልጋሉ፤ Backend repository ብቻ እነዚያን ሙሉ በሙሉ አያጠናቅቅም።
