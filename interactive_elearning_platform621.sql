-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Dec 16, 2026 at 01:46 PM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `interactive_elearning_platform`
--

-- --------------------------------------------------------

--
-- Table structure for table `ai_conversations`
--

CREATE TABLE `ai_conversations` (
  `conversation_id` bigint(20) UNSIGNED NOT NULL,
  `user_id` bigint(20) UNSIGNED NOT NULL,
  `title` varchar(160) NOT NULL DEFAULT 'New Chat',
  `mode` varchar(32) NOT NULL DEFAULT 'platform',
  `course_id` bigint(20) UNSIGNED DEFAULT NULL,
  `lesson_id` bigint(20) UNSIGNED DEFAULT NULL,
  `exercise_id` bigint(20) UNSIGNED DEFAULT NULL,
  `is_pinned` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `ai_conversations`
--

INSERT INTO `ai_conversations` (`conversation_id`, `user_id`, `title`, `mode`, `course_id`, `lesson_id`, `exercise_id`, `is_pinned`, `created_at`, `updated_at`) VALUES
(1, 15, 'hi', 'platform', NULL, NULL, NULL, 0, '2026-12-14 12:44:30', '2026-12-14 12:45:29'),
(2, 15, 'selem new', 'platform', NULL, NULL, NULL, 0, '2026-12-14 13:18:56', '2026-12-14 13:18:56'),
(3, 15, 'Hi??/', 'platform', NULL, NULL, NULL, 0, '2026-12-14 19:47:40', '2026-12-14 19:48:14'),
(4, 15, 'hi', 'platform', NULL, NULL, NULL, 0, '2026-12-15 21:52:08', '2026-12-15 21:52:43'),
(5, 15, 'mindin new yagatemegn chigir?', 'playground', NULL, NULL, NULL, 0, '2026-12-16 09:47:35', '2026-12-16 09:47:35'),
(6, 28, 'edulearn minmin coursoch yisetalu mulu nigereign?', 'platform', NULL, NULL, NULL, 0, '2026-12-16 11:27:11', '2026-12-16 11:28:01');

-- --------------------------------------------------------

--
-- Table structure for table `ai_messages`
--

CREATE TABLE `ai_messages` (
  `message_id` bigint(20) UNSIGNED NOT NULL,
  `conversation_id` bigint(20) UNSIGNED NOT NULL,
  `role` enum('user','assistant') NOT NULL,
  `content` mediumtext NOT NULL,
  `model` varchar(100) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `ai_messages`
--

INSERT INTO `ai_messages` (`message_id`, `conversation_id`, `role`, `content`, `model`, `created_at`) VALUES
(1, 1, 'user', 'hi', NULL, '2026-12-14 12:44:31'),
(2, 1, 'assistant', 'Hello! Welcome to EduLearn. I am your EduLearn Learning Guide, ready to help you with your programming journey, computer science questions, or finding the right course. \n\nHow can I help you today? Would you like to explore our live courses, get help with coding, or learn how our platform works?', 'gemini-3.5-flash-lite', '2026-12-14 12:44:31'),
(3, 1, 'user', 'can you speak me in Amahric', NULL, '2026-12-14 12:44:51'),
(4, 1, 'assistant', 'እแน่นอน! በአማርኛ ማውራት እንችላለን። \n\nእንዴት ልረዳዎ እችላለሁ? \n* ስለ ኮርሶቻችን ማወቅ ይፈልጋሉ?\n* ወይስ ስለ ፕሮግራሚንግ (Programming) ጥያቄ አለዎት?\n\nየ EduLearn መማሪያ መድረክን ለመጠቀም የሚፈልጉትን መረጃ ሁሉ በአማርኛ ማስረዳት እችላለሁ!', 'gemini-3.5-flash-lite', '2026-12-14 12:44:51'),
(5, 1, 'user', 'sele mitsetu course mawek efeligalew', NULL, '2026-12-14 12:45:29'),
(6, 1, 'assistant', 'በEduLearn መድረክ ላይ ልንሰጧቸው የምንችላቸው ወቅታዊ ኮርሶች እነዚህ ናቸው፡\n\n* **HTML, CSS and Responsive Web Design** (ጀማሪ - Beginner)\n* **Maths** (መካከለኛ - Intermediate)\n* **Java** (መካከለኛ - Intermediate)\n* **physics** (መካከለኛ - Business plan)\n* **PHP** (ከፍተኛ - Advanced, Business plan)\n\n**ስለ ኮርሶቻችን ማወቅ የሚገቡዎት ዋና ዋና ነጥቦች፦**\n* **ክፍያ የሌለው ምዝገባ (Free Enrollment):** በየትኛውም ክፍት ኮርስ በነፃ መመዝገብ ይችላሉ።\n* **የኮድ መለማመጃ (Code Sandbox):** HTML, CSS እና JavaScript በቀጥታ ከድረ-ገጹ ላይ እየጻፉ ለመለማመድ ያስችላል።\n* **ፈተናዎች እና ሰርተፍኬት (Quizzes & Certificates):** ትምህርቱን ሲጨርሱ ፈተናዎችን በመውሰድ ማረጋገጫ (QR ኮድ ያለው PDF Certificate) ማግኘት ይችላሉ።\n\nከእነዚህ ውስጥ መማር የሚፈልጉት የትኛውን ኮርስ ነው? እንድንጀምር ይምረጡ!', 'gemini-3.5-flash-lite', '2026-12-14 12:45:29'),
(7, 2, 'user', 'selem new', NULL, '2026-12-14 13:18:56'),
(8, 2, 'assistant', 'ሰላም! እንዴት ነህ/ቺ? እኔ የ EduLearn AI Tutor ነኝ። \n\nስለ ፕሮግራሚንግ፣ ዌብ ዴቨሎፕመንት፣ ኮምፒዩተር ሳይንስ ወይም ስለ EduLearn ትምህርቶችና አገልግሎቶች ማወቅ የሚፈልጉት ነገር አለ? በምን ልረዳዎ/ሽ እንችላለን?', 'gemini-3.5-flash-lite', '2026-12-14 13:18:56'),
(11, 3, 'user', 'Hi??/', NULL, '2026-12-14 19:47:46'),
(12, 3, 'assistant', 'Hello! Welcome to EduLearn AI Tutor. \n\nI\'m here to help you with your programming questions, guide you through our courses, or explain how to use the EduLearn platform. \n\nHow can I help you today?', 'gemini-3.5-flash-lite', '2026-12-14 19:47:47'),
(13, 3, 'user', 'what is programming language?', NULL, '2026-12-14 19:48:14'),
(14, 3, 'assistant', 'A **programming language** is a formal language comprising a set of instructions that produce various kinds of output. It is used to write software, communicate with computers, and tell them what tasks to perform. \n\nHere are the key things to know:\n\n* **Human to Machine Translation:** Computers only understand binary code (1s and 0s). Programming languages allow humans to write code using readable English-like words, which is then translated into machine code by a **compiler** or **interpreter**.\n* **Different Levels:** \n  * **High-Level Languages** (like Python, Java, and PHP) are closer to human language and easier to learn.\n  * **Low-Level Languages** (like Assembly) are closer to machine code and harder for humans, but very fast for computers.\n* **Common Uses:** Web development (HTML/CSS, JavaScript, PHP), mobile apps, data science, game development, and systems programming (Java, C++).\n\n### Want to learn more on EduLearn?\nIf you\'re interested in starting your coding journey, check out some of our available courses in the catalog:\n* **HTML, CSS and Responsive Web Design** (Beginner) – Great for starting with web development!\n* **Java** (Intermediate) \n* **PHP** (Advanced)\n\nLet me know if you want to dive deeper into any of these concepts or explore our platform!', 'gemini-3.5-flash-lite', '2026-12-14 19:48:14'),
(15, 4, 'user', 'hi', NULL, '2026-12-15 21:52:08'),
(16, 4, 'assistant', 'Hi there! Welcome to EduLearn. I\'m your AI tutor and learning guide. \n\nHow can I help you today? Whether you have questions about our programming courses, need help with your code, or want to know more about EduLearn\'s features, just let me know!', 'gemini-3.5-flash-lite', '2026-12-15 21:52:08'),
(17, 4, 'user', 'selemisetutu course nigerign be Amahric', NULL, '2026-12-15 21:52:43'),
(18, 4, 'assistant', 'ሰላም!እንኳን ወደ EduLearn በደህና መጡ። \n\nበአሁኑ ጊዜ በ **Amharic (አማርኛ)** የተዘጋጁ ኮርሶች በካታሎጋችን ውስጥ የሉም። ነገር ግን በፕላትፎርማችን ላይ የሚገኙትን እና በግልፅ ቋንቋ የተዘጋጁትን የሚከተሉትን ኮርሶች ማግኘት ይችላሉ፡\n\n### 📚 የሚገኙ ኮርሶች (Published Courses)\n- **HTML, CSS and Responsive Web Design** (Beginner) - የድረ-ገጽ (Web) ዲዛይን ለመማር።\n- **Java** (Intermediate) - የፕሮግራሚንግ ቋንቋ።\n- **PHP** (Advanced) - ለድር ልማት (Web Development)።\n- **physics** (Intermediate) - ስለ ምድር እና እንቅስቃሴ (Earth and motion)።\n- **Maths** (Intermediate) - የሂሳብ ትምህርት።\n\n### 🛠️ የ EduLearn አገልግሎቶች\n- **ነፃ ምዝገባ እና ትምህርት** (Free Course Enrollment)\n- **የኮድ ማሰልጠኛ ቦታ** (Built-in Code Sandbox & Playground)\n- **ተግባራዊ መልመጃዎች እና ፈተናዎች** (Coding Exercises & Quizzes)\n- **የማጠናቀቂያ ሰርተፍኬት** (Verifiable Completion Certificates)\n\nበኮርሶቹ ዙሪያ ወይም በኮዲንግ ጥያቄዎች ላይ እርዳታ ከፈለጉ ለመጠየቅ አያመንቱ!', 'gemini-3.5-flash-lite', '2026-12-15 21:52:43'),
(19, 5, 'user', 'mindin new yagatemegn chigir?', NULL, '2026-12-16 09:47:35'),
(20, 5, 'assistant', 'Selam! JavaScript ኮድህ ላይ ትንሽ የፊደል ስህተት (Typo) አለ። \n\n### 🔍 ችግሩ (The Issue)\nበ JavaScript ኮድህ **መስመር 7** ላይ `const` ማለት ስትፈልግ በስህተት **`consut`** ተብሎ ተጽፏል።\n\n### 🛠️ መፍትሄ (The Fix)\n`consut` የሚለውን ወደ **`const`** አስተካክለው። የተስተካከለው የ JavaScript ኮድ ይህን ይመስላል፦\n\n```js\nconst learners = [\n  { name: \'Sara\', score: 92 },\n  { name: \'Dawit\', score: 85 },\n  { name: \'Hana\', score: 989 },\n];\n\nconst average = learners.reduce((sum, l) => sum + l.score, 0) / learners.length;\n\nconsole.log(\'Learners:\', learners);\nconsole.log(\'Average score:\', average.toFixed(1));\n\ndocument.getElementById(\'output\').textContent =\n  \'Computed average for \' + learners.length + \' learners: \' + average.toFixed(1);\n```\n\nይህን ካስተካከልን በኋላ ኮድህ በትክክል ይሰራል! ተጨማሪ ጥያቄ ካለህ ጠይቀኝ። መልካም ትምህርት በ EduLearn!', 'gemini-3.5-flash-lite', '2026-12-16 09:47:35'),
(21, 6, 'user', 'edulearn minmin coursoch yisetalu mulu nigereign?', NULL, '2026-12-16 11:27:11'),
(22, 6, 'assistant', 'እንኳን ወደ EduLearn በደህና መጡ! \n\nበ EduLearn መድረክ ላይ የሚሰጡትን ኮርሶች እና አገልግሎቶች ሙሉ መረጃ ከዚህ በታች ተመልከት፦\n\n### 📚 የሚገኙ ኮርሶች (Course Catalog)\nበአሁኑ ሰዓት በ EduLearn ውስጥ 5 የታተሙ ኮርሶች ይገኛሉ፦\n\n1. **HTML, CSS and Responsive Web Design**\n   - **ደረጃ (Level):** ጀማሪ (beginner)\n   - **መደብ (Category):** ያልተመደበ (Uncategorized)\n   - **መግለጫ:** የድረ-ገጽ አወቃቀርን (HTML)፣ የዲዛይን ስራዎችን (CSS) እና ለተለያዩ ስክሪኖች የሚመጥን (Responsive) አሰራር የሚያስተምር ለጀማሪዎች ተስማሚ ኮርስ።\n\n2. **Java**\n   - **ደረጃ (Level):** መካከለኛ (intermediate)\n   - **መደብ (Category):** ያልተመደበ (Uncategorized)\n   - **መግለጫ:** ጃቫ እጅግ ፈጣን ከሆኑ የፕሮግራሚንግ ቋንቋዎች አንዱ ሲሆን፣ በኮምፓይለር (Compiler) እና በኢንተርፕሪተር (Interpreter) የሚሰራ ቋንቋ ነው።\n\n3. **PHP**\n   - **ደረጃ (Level):** የላቀ (advanced)\n   - **መደብ (Category):** Business plan\n\n4. **Maths**\n   - **ደረጃ (Level):** መካከለኛ (intermediate)\n   - **መደብ (Category):** ያልተመደበ (Uncategorized)\n   - **መግለጫ:** ስለ \'x\' እና መሰል የሂሳብ ፅንሰ-ሀሳቦች ዝርዝር ማብራሪያ የሚሰጥ ኮርስ።\n\n5. **physics**\n   - **ደረጃ (Level):** መካከለኛ (intermediate)\n   - **መደብ (Category):** Business plan\n   - **መግለጫ:** ስለ ምድር እና እንቅስቃሴ (earth and motion) የሚያወራ ኮርስ።\n\n---\n\n### 🗂️ የምድብ ዓይነቶች (Active Categories)\n- **Business plan:** ለንግድ እና ሥራ ፈጣሪዎች (entrepreneurs) የሚሆኑ 2 ኮርሶችን የያዘ ምድብ (ለምሳሌ፦ PHP እና Physics)።\n\n---\n\n### 🚀 የ EduLearn ዋና ዋና አገልግሎቶች\n- **ነፃ ምዝገባ (Free Enrollment):** ኮርሶችን በነፃ ማሰስ እና መመዝገብ (ከመመዝገብዎ በፊት ነፃ የቅድመ-እይታ ትምህርቶችን ማየት ይችላሉ)።\n- **የኮድ ማጫወቻ (Code Playground):** HTML፣ CSS እና JavaScript በቀጥታ በብራውዘርዎ ውስጥ እየጻፉ ውጤቱን ማየት የሚችሉበት ደህንነቱ የተጠበቀ ቦታ።\n- **ተግባራዊ ልምምዶች እና ፈተናዎች:** እውቀትዎን የሚፈትኑ ጥያቄዎች እና የኮዲንግ ስራዎች።\n- **የማጠናቀቂያ ሰርተፍኬት (Verifiable Certificates):** ኮርሱን ሲያጠናቅቁ እና ፈተናዎችን ሲያልፉ ማውረድ የሚችሉት እና በ QR ኮድ መረጋገጥ የሚችል የሰርተፍኬት ባለቤት መሆን።\n\nስለ አንድ የተወሰነ ኮርስ ተጨማሪ ማብራሪያ ከፈለጉ ወይም የፕሮግራሚንግ ጥያቄ ካለዎት መጠየቅ ይችላሉ!', 'gemini-3.5-flash-lite', '2026-12-16 11:27:11'),
(23, 6, 'user', 'afshn zigema yemelata lij', NULL, '2026-12-16 11:28:01'),
(24, 6, 'assistant', 'መማርን አስደሳች እና ውጤታማ ለማድረግ ሁልጊዜ እዚህ አለሁ! \n\nእባክዎ ማንኛውም **ፕሮግራሚንግ፣ ዌብ ዴቨሎፕመንት፣ ኮምፒዩተር ሳይንስ** ጥያቄ ካለዎት ወይም ስለ EduLearn ኮርሶች ማወቅ ከፈለጉ በግልጽ ይጠይቁኝ፤ በደስታ እረዳዎታለሁ። \n\nዛሬ ምን እንማር?', 'gemini-3.5-flash-lite', '2026-12-16 11:28:01');

-- --------------------------------------------------------

--
-- Table structure for table `ai_usage_logs`
--

CREATE TABLE `ai_usage_logs` (
  `usage_id` bigint(20) UNSIGNED NOT NULL,
  `user_id` bigint(20) UNSIGNED NOT NULL,
  `mode` varchar(32) NOT NULL,
  `course_id` bigint(20) UNSIGNED DEFAULT NULL,
  `lesson_id` bigint(20) UNSIGNED DEFAULT NULL,
  `exercise_id` bigint(20) UNSIGNED DEFAULT NULL,
  `model` varchar(100) NOT NULL,
  `prompt_chars` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `response_chars` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `ai_usage_logs`
--

INSERT INTO `ai_usage_logs` (`usage_id`, `user_id`, `mode`, `course_id`, `lesson_id`, `exercise_id`, `model`, `prompt_chars`, `response_chars`, `created_at`) VALUES
(1, 15, 'platform', NULL, NULL, NULL, 'gemini-3.5-flash-lite', 2, 682, '2026-12-14 10:40:32'),
(2, 15, 'platform', NULL, NULL, NULL, 'gemini-3.5-flash-lite', 19, 1176, '2026-12-14 10:41:47'),
(3, 15, 'platform', NULL, NULL, NULL, 'gemini-3.5-flash-lite', 19, 1329, '2026-12-14 10:42:14'),
(4, 15, 'platform', NULL, NULL, NULL, 'gemini-3.5-flash-lite', 2, 495, '2026-12-14 10:53:28'),
(5, 15, 'platform', NULL, NULL, NULL, 'gemini-3.5-flash-lite', 2, 495, '2026-12-14 10:53:49'),
(6, 15, 'platform', NULL, NULL, NULL, 'gemini-3.5-flash-lite', 5, 382, '2026-12-14 10:53:59'),
(7, 15, 'platform', NULL, NULL, NULL, 'gemini-3.5-flash-lite', 2, 295, '2026-12-14 12:44:31'),
(8, 15, 'platform', NULL, NULL, NULL, 'gemini-3.5-flash-lite', 27, 174, '2026-12-14 12:44:51'),
(9, 15, 'platform', NULL, NULL, NULL, 'gemini-3.5-flash-lite', 36, 628, '2026-12-14 12:45:29'),
(10, 15, 'platform', NULL, NULL, NULL, 'gemini-3.5-flash-lite', 9, 150, '2026-12-14 13:18:56'),
(11, 15, 'platform', NULL, NULL, NULL, 'gemini-3.5-flash-lite', 5, 196, '2026-12-14 19:47:40'),
(12, 15, 'platform', NULL, NULL, NULL, 'gemini-3.5-flash-lite', 5, 196, '2026-12-14 19:47:47'),
(13, 15, 'platform', NULL, NULL, NULL, 'gemini-3.5-flash-lite', 29, 1286, '2026-12-14 19:48:15'),
(14, 15, 'platform', NULL, NULL, NULL, 'gemini-3.5-flash-lite', 2, 246, '2026-12-15 21:52:08'),
(15, 15, 'platform', NULL, NULL, NULL, 'gemini-3.5-flash-lite', 39, 777, '2026-12-15 21:52:43'),
(16, 15, 'playground', NULL, NULL, NULL, 'gemini-3.5-flash-lite', 29, 755, '2026-12-16 09:47:35'),
(17, 28, 'platform', NULL, NULL, NULL, 'gemini-3.5-flash-lite', 49, 1699, '2026-12-16 11:27:11'),
(18, 28, 'platform', NULL, NULL, NULL, 'gemini-3.5-flash-lite', 25, 167, '2026-12-16 11:28:01');

-- --------------------------------------------------------

--
-- Table structure for table `audit_logs`
--

CREATE TABLE `audit_logs` (
  `log_id` bigint(20) UNSIGNED NOT NULL,
  `actor_user_id` bigint(20) UNSIGNED DEFAULT NULL,
  `action` varchar(100) NOT NULL,
  `entity_type` varchar(60) NOT NULL,
  `entity_id` bigint(20) UNSIGNED DEFAULT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `metadata` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`metadata`)),
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `audit_logs`
--

INSERT INTO `audit_logs` (`log_id`, `actor_user_id`, `action`, `entity_type`, `entity_id`, `ip_address`, `metadata`, `created_at`) VALUES
(1, 6, 'user.role.update', 'user', 2, '::1', '{\"role_key\":\"instructor\"}', '2026-12-02 07:56:34'),
(2, 6, 'user.role.update', 'user', 2, '::1', '{\"role_key\":\"instructor\"}', '2026-12-02 07:57:37'),
(3, 6, 'user.status.update', 'user', 2, '::1', '{\"status\":\"active\"}', '2026-12-02 08:00:02'),
(4, 7, 'course.create', 'course', 1, '::1', NULL, '2026-12-02 08:14:37'),
(5, 7, 'course.update', 'course', 1, '::1', NULL, '2026-12-02 08:21:24'),
(6, 7, 'course.publish', 'course', 1, '::1', '{\"status\":\"published\"}', '2026-12-02 08:23:57'),
(7, 7, 'course.archive', 'course', 1, '::1', NULL, '2026-12-02 08:25:35'),
(8, 7, 'course.update', 'course', 1, '::1', NULL, '2026-12-03 11:14:26'),
(9, 16, 'course.create', 'course', 2, '::1', NULL, '2026-12-11 07:42:38'),
(10, 16, 'course.update', 'course', 2, '::1', NULL, '2026-12-11 07:42:44'),
(11, 16, 'course.publish', 'course', 2, '::1', '{\"status\":\"published\"}', '2026-12-11 07:42:45'),
(12, 17, 'user.status.update', 'user', 18, '::1', '{\"previous_status\":\"active\",\"status\":\"suspended\"}', '2026-12-11 08:00:35'),
(13, 17, 'user.role.update', 'user', 18, '::1', '{\"previous_role_id\":1,\"role_key\":\"instructor\"}', '2026-12-11 08:01:35'),
(14, 17, 'user.role.update', 'user', 15, '::1', '{\"previous_role_id\":1,\"role_key\":\"instructor\"}', '2026-12-11 08:02:03'),
(15, 17, 'user.role.update', 'user', 15, '::1', '{\"previous_role_id\":2,\"role_key\":\"student\"}', '2026-12-11 08:21:26'),
(16, 17, 'user.role.update', 'user', 18, '::1', '{\"previous_role_id\":2,\"role_key\":\"student\"}', '2026-12-12 06:01:27'),
(17, 17, 'user.role.update', 'user', 18, '::1', '{\"previous_role_id\":1,\"role_key\":\"instructor\"}', '2026-12-12 06:02:13'),
(18, 17, 'category.create', 'category', 1, NULL, NULL, '2026-12-12 06:14:11'),
(19, 17, 'category.update', 'category', 1, NULL, NULL, '2026-12-12 06:14:34'),
(20, 17, 'category.update', 'category', 1, NULL, NULL, '2026-12-12 06:14:37'),
(21, 17, 'category.update', 'category', 1, NULL, NULL, '2026-12-12 06:15:35'),
(22, 17, 'category.update', 'category', 1, NULL, NULL, '2026-12-12 06:15:44'),
(23, 17, 'course.create', 'course', 3, '::1', NULL, '2026-12-12 06:17:55'),
(24, 17, 'course.publish', 'course', 3, '::1', '{\"status\":\"published\"}', '2026-12-12 06:17:55'),
(25, 17, 'course.create', 'course', 4, '::1', NULL, '2026-12-12 06:49:24'),
(26, 17, 'course.update', 'course', 4, '::1', NULL, '2026-12-12 06:49:28'),
(27, 17, 'course.publish', 'course', 4, '::1', '{\"status\":\"published\"}', '2026-12-12 06:49:28'),
(28, 17, 'course.create', 'course', 5, '::1', NULL, '2026-12-12 17:07:07'),
(29, 17, 'course.update', 'course', 5, '::1', NULL, '2026-12-12 17:07:11'),
(30, 17, 'course.publish', 'course', 5, '::1', '{\"status\":\"published\"}', '2026-12-12 17:07:11'),
(31, 17, 'course.update', 'course', 5, '::1', NULL, '2026-12-12 17:08:08'),
(32, 17, 'course.update', 'course', 5, '::1', NULL, '2026-12-12 17:08:23'),
(33, 17, 'course.update', 'course', 3, '::1', NULL, '2026-12-12 17:08:36'),
(34, 17, 'course.update', 'course', 1, '::1', NULL, '2026-12-12 17:10:40'),
(35, 17, 'category.create', 'category', 2, NULL, NULL, '2026-12-16 11:31:20'),
(36, 17, 'category.create', 'category', 3, NULL, NULL, '2026-12-16 11:32:02'),
(37, 17, 'category.create', 'category', 4, NULL, NULL, '2026-12-16 11:32:30'),
(38, 17, 'course.create', 'course', 6, '::1', NULL, '2026-12-16 11:34:40'),
(39, 17, 'course.publish', 'course', 6, '::1', '{\"status\":\"published\"}', '2026-12-16 11:34:40'),
(40, 17, 'course.update', 'course', 6, '::1', NULL, '2026-12-16 11:54:24');

-- --------------------------------------------------------

--
-- Table structure for table `categories`
--

CREATE TABLE `categories` (
  `category_id` int(10) UNSIGNED NOT NULL,
  `parent_category_id` int(10) UNSIGNED DEFAULT NULL,
  `name` varchar(120) NOT NULL,
  `slug` varchar(140) NOT NULL,
  `description` varchar(500) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `categories`
--

INSERT INTO `categories` (`category_id`, `parent_category_id`, `name`, `slug`, `description`, `is_active`, `created_at`, `updated_at`) VALUES
(1, NULL, 'Business  plan', 'business-plan', 'this talk about for business and enterprianers', 1, '2026-12-12 06:14:11', '2026-12-12 06:15:44'),
(2, NULL, 'Backend Engineering', 'backend-engineering', 'Design secure REST APIs, authentication systems, and server-side applications with Node.js and Express.', 1, '2026-12-16 11:31:20', '2026-12-16 11:31:20'),
(3, NULL, 'UI & CSS Architecture', 'ui-css-architecture', 'Craft accessible layouts, design systems, and responsive user interfaces with modern CSS and Tailwind.', 1, '2026-12-16 11:32:02', '2026-12-16 11:32:02'),
(4, NULL, 'Software Tools & Git', 'software-tools-git', 'Collaborate cleanly using Git workflows, version control, debugging tools, and deployment pipelines.', 1, '2026-12-16 11:32:30', '2026-12-16 11:32:30');

-- --------------------------------------------------------

--
-- Table structure for table `certificates`
--

CREATE TABLE `certificates` (
  `certificate_id` bigint(20) UNSIGNED NOT NULL,
  `enrollment_id` bigint(20) UNSIGNED NOT NULL,
  `student_id` bigint(20) UNSIGNED NOT NULL,
  `course_id` bigint(20) UNSIGNED NOT NULL,
  `verification_code` varchar(64) NOT NULL,
  `file_url` varchar(500) DEFAULT NULL,
  `cloudinary_public_id` varchar(500) DEFAULT NULL,
  `cloudinary_resource_type` enum('image','raw','video') DEFAULT NULL,
  `cloudinary_delivery_type` enum('upload','private','authenticated') DEFAULT NULL,
  `issued_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `revoked_at` timestamp NULL DEFAULT NULL,
  `revoked_reason` varchar(500) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `certificates`
--

INSERT INTO `certificates` (`certificate_id`, `enrollment_id`, `student_id`, `course_id`, `verification_code`, `file_url`, `cloudinary_public_id`, `cloudinary_resource_type`, `cloudinary_delivery_type`, `issued_at`, `revoked_at`, `revoked_reason`) VALUES
(1, 1, 10, 1, '2728c17623ef6a6886a4a4129bd6b9d8715506dc822ca707', 'https://res.cloudinary.com/p7gmqfec/raw/authenticated/s--DP2Qgjq5--/v1796301361/edulearn/certificates/bm1so1sqbosqy8xkybv7', 'edulearn/certificates/bm1so1sqbosqy8xkybv7', 'raw', 'authenticated', '2026-12-02 12:33:44', NULL, NULL),
(2, 2, 15, 1, 'd914968d1c7f5259662090a7c634737ec6f4064146ebfa27', NULL, NULL, NULL, NULL, '2026-12-11 07:06:01', NULL, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `content_reports`
--

CREATE TABLE `content_reports` (
  `report_id` bigint(20) UNSIGNED NOT NULL,
  `reporter_id` bigint(20) UNSIGNED DEFAULT NULL,
  `target_type` enum('course','lesson','review','user','other') NOT NULL,
  `target_id` bigint(20) UNSIGNED NOT NULL,
  `reason` varchar(200) NOT NULL,
  `details` text DEFAULT NULL,
  `status` enum('open','under_review','resolved','dismissed') NOT NULL DEFAULT 'open',
  `resolved_by` bigint(20) UNSIGNED DEFAULT NULL,
  `resolution_notes` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `resolved_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `courses`
--

CREATE TABLE `courses` (
  `course_id` bigint(20) UNSIGNED NOT NULL,
  `instructor_id` bigint(20) UNSIGNED NOT NULL,
  `category_id` int(10) UNSIGNED DEFAULT NULL,
  `title` varchar(200) NOT NULL,
  `slug` varchar(220) NOT NULL,
  `short_description` varchar(500) DEFAULT NULL,
  `description` mediumtext DEFAULT NULL,
  `level` enum('beginner','intermediate','advanced') NOT NULL DEFAULT 'beginner',
  `language_code` varchar(10) NOT NULL DEFAULT 'en',
  `thumbnail_url` varchar(500) DEFAULT NULL,
  `estimated_duration_minutes` int(10) UNSIGNED DEFAULT NULL,
  `status` enum('draft','pending_review','published','archived') NOT NULL DEFAULT 'draft',
  `published_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `deleted_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `courses`
--

INSERT INTO `courses` (`course_id`, `instructor_id`, `category_id`, `title`, `slug`, `short_description`, `description`, `level`, `language_code`, `thumbnail_url`, `estimated_duration_minutes`, `status`, `published_at`, `created_at`, `updated_at`, `deleted_at`) VALUES
(1, 7, NULL, 'HTML, CSS and Responsive Web Design', 'html-css-fundamentals', 'Updated course description.', 'A beginner-friendly course covering HTML structure, CSS styling and responsive design.', 'beginner', 'en', 'https://res.cloudinary.com/p7gmqfec/image/upload/v1797095441/edulearn/course-thumbnails/kuvchzhb8dlightyvq1q.jpg', 300, 'published', '2026-12-02 05:23:57', '2026-12-02 08:14:37', '2026-12-12 17:10:40', NULL),
(2, 16, NULL, 'Java', 'java', 'This course have work on real life problem most have work for APP', 'java is fastest programming language in programming language ..\njava is compile in both method compiler and interprater.', 'intermediate', 'en', 'https://res.cloudinary.com/p7gmqfec/image/upload/v1796974964/edulearn/course-thumbnails/obzahqlqjcn10wzbjehj.webp', 80, 'published', '2026-12-11 04:42:45', '2026-12-11 07:42:38', '2026-12-11 07:42:45', NULL),
(3, 16, 1, 'PHP', 'php', 'students learn about for business and many', NULL, 'advanced', 'en', 'https://res.cloudinary.com/p7gmqfec/image/upload/v1797095316/edulearn/course-thumbnails/qp2h88dvzyjb5rqqs3r3.jpg', NULL, 'published', '2026-12-12 03:17:55', '2026-12-12 06:17:55', '2026-12-12 17:08:36', NULL),
(4, 2, NULL, 'Maths', 'maths', 'this course talk about calculation algebira and function and etc', 'detail explanation of this course are mor talk about x?', 'intermediate', 'en', 'https://res.cloudinary.com/p7gmqfec/image/upload/v1797058169/edulearn/course-thumbnails/jsz7uu2jh5bgbcwxhwih.jpg', 90, 'published', '2026-12-12 03:49:28', '2026-12-12 06:49:24', '2026-12-12 06:49:28', NULL),
(5, 7, 1, 'physics', 'physics', 'this talk about for earth and motion', 'this talk about for earth and motion', 'intermediate', 'en', 'https://res.cloudinary.com/p7gmqfec/image/upload/v1797095304/edulearn/course-thumbnails/znxjth08uqb2bkhynaga.jpg', 120, 'published', '2026-12-12 14:07:11', '2026-12-12 17:07:07', '2026-12-12 17:08:23', NULL),
(6, 7, 3, 'Modern JavaScript & Interactive DOM', 'modern-javascript-interactive-dom', 'Master core JavaScript syntax, DOM manipulation, events, and asynchronous APIs by building real interactive browser components.', 'This hands-on course takes you from JavaScript fundamentals to building responsive, interactive web applications. You will write and run code directly in the browser, understand how the Document Object Model works, handle user events cleanly, and fetch live data from REST APIs.', 'beginner', 'en', 'https://res.cloudinary.com/p7gmqfec/image/upload/v1797422063/edulearn/course-thumbnails/lgidg4ai3stgivzekrgl.jpg', 230, 'published', '2026-12-16 08:34:40', '2026-12-16 11:34:40', '2026-12-16 11:54:24', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `course_objectives`
--

CREATE TABLE `course_objectives` (
  `objective_id` bigint(20) UNSIGNED NOT NULL,
  `course_id` bigint(20) UNSIGNED NOT NULL,
  `objective_text` varchar(500) NOT NULL,
  `position` int(10) UNSIGNED NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `course_objectives`
--

INSERT INTO `course_objectives` (`objective_id`, `course_id`, `objective_text`, `position`, `created_at`) VALUES
(1, 1, 'Understand HTML structure', 1, '2026-12-02 08:14:37'),
(2, 1, 'Create web pages', 2, '2026-12-02 08:14:37'),
(3, 1, 'Style web pages using CSS', 3, '2026-12-02 08:14:37'),
(4, 1, 'Build responsive layouts', 4, '2026-12-02 08:14:37'),
(5, 2, 'Build real-world coding projects from scratch', 1, '2026-12-11 07:42:38'),
(6, 2, 'Master core syntax, best practices, and debugging', 2, '2026-12-11 07:42:38'),
(7, 2, 'What is java ?', 3, '2026-12-11 07:42:38'),
(8, 2, 'how to work java', 4, '2026-12-11 07:42:38');

-- --------------------------------------------------------

--
-- Table structure for table `course_reviews`
--

CREATE TABLE `course_reviews` (
  `review_id` bigint(20) UNSIGNED NOT NULL,
  `course_id` bigint(20) UNSIGNED NOT NULL,
  `student_id` bigint(20) UNSIGNED NOT NULL,
  `enrollment_id` bigint(20) UNSIGNED NOT NULL,
  `rating` tinyint(3) UNSIGNED NOT NULL,
  `title` varchar(200) DEFAULT NULL,
  `comment` text DEFAULT NULL,
  `status` enum('visible','hidden','removed') NOT NULL DEFAULT 'visible',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `email_verification_tokens`
--

CREATE TABLE `email_verification_tokens` (
  `verification_id` bigint(20) UNSIGNED NOT NULL,
  `user_id` bigint(20) UNSIGNED NOT NULL,
  `token_hash` char(64) NOT NULL COMMENT 'SHA-256 hex of the verification token',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `expires_at` datetime NOT NULL,
  `used_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `email_verification_tokens`
--

INSERT INTO `email_verification_tokens` (`verification_id`, `user_id`, `token_hash`, `created_at`, `expires_at`, `used_at`) VALUES
(1, 1, '06f8b76cd4d696e115324b0cdc0aeb4d84a1698de212e215ffc97c64d60dae36', '2026-12-01 22:57:55', '2026-12-02 22:57:55', NULL),
(2, 2, 'be43a45a86eff8d2fa0036c0f0863b0231f263aa427a22f16614e4ba2bae32b3', '2026-12-01 22:58:15', '2026-12-02 22:58:15', NULL),
(3, 3, '7b8238522c339f5fb56def922ad22050f6abce0b09871a33ef490c3ad4d60710', '2026-12-01 22:58:53', '2026-12-02 22:58:53', NULL),
(4, 4, '6778d6d5c78c08694394a4ae7aa7867a3a1ace12eb78830d90e77141e853886a', '2026-12-01 22:59:08', '2026-12-02 22:59:08', NULL),
(5, 5, 'e551ba11bb8ef6759807c65c43699afe9ad66b26f61c45bd11b9e9649c1d952d', '2026-12-01 23:00:01', '2026-12-02 23:00:01', '2026-12-01 20:00:09'),
(6, 6, '5f49089e2e2f87dce2678b76993c3ea165225db671a98ff906b19791f13cf43b', '2026-12-02 07:15:03', '2026-12-03 07:15:03', '2026-12-02 04:19:17'),
(7, 7, 'a69ca49df752e493d957ac6a78b16d1a3c8a072f041935f679e580101f52ed0c', '2026-12-02 08:06:36', '2026-12-03 08:06:36', NULL),
(8, 9, '1ed2af41e263318e9f1e9e7cb2df41b8bbe1413143b750a79dd40e7e79b28bda', '2026-12-02 08:42:40', '2026-12-03 08:42:40', '2026-12-02 05:43:21'),
(9, 10, '035674ae0f5b7cd314669b6a0894beb95039c5da1e404103ea627b573a1163e1', '2026-12-02 11:10:43', '2026-12-03 11:10:43', '2026-12-02 08:11:28'),
(10, 11, '5adf18158628569df94bb6a564f2dd687c4e02587ae98a5391eeb2219ef70ad1', '2026-12-02 23:58:31', '2026-12-03 23:58:31', '2026-12-02 20:59:28'),
(11, 14, '73fdb6f9a696ba0adcd9e30b6b0d87ac52584505e3d84ba539f1f7bb3f9d7c29', '2026-12-06 18:37:19', '2026-12-07 18:37:19', NULL),
(15, 22, 'c8476e0a173d25809a60f1e6f8c8f1273e636f23b8ecefcf726a0df3588a4fd6', '2026-12-15 21:31:16', '2026-12-16 21:31:16', '2026-12-15 18:31:21'),
(16, 24, '7768b06009c68865667bc47fbd0801c75f713a948b8934f3aa03af44a519dc1f', '2026-12-15 22:27:40', '2026-12-16 22:27:40', NULL),
(24, 28, 'c8424dc207918e3e402da385208e3a13fb1359f83e0b3c194c4d106b86d12ee7', '2026-12-16 10:46:40', '2026-12-17 10:46:40', '2026-12-16 07:47:18');

-- --------------------------------------------------------

--
-- Table structure for table `enrollments`
--

CREATE TABLE `enrollments` (
  `enrollment_id` bigint(20) UNSIGNED NOT NULL,
  `course_id` bigint(20) UNSIGNED NOT NULL,
  `student_id` bigint(20) UNSIGNED NOT NULL,
  `status` enum('active','completed','dropped','suspended') NOT NULL DEFAULT 'active',
  `progress_percent` decimal(5,2) NOT NULL DEFAULT 0.00,
  `last_lesson_id` bigint(20) UNSIGNED DEFAULT NULL COMMENT 'For the Continue Learning shortcut',
  `last_accessed_at` timestamp NULL DEFAULT NULL,
  `enrolled_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `completed_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `enrollments`
--

INSERT INTO `enrollments` (`enrollment_id`, `course_id`, `student_id`, `status`, `progress_percent`, `last_lesson_id`, `last_accessed_at`, `enrolled_at`, `completed_at`, `updated_at`) VALUES
(1, 1, 10, 'completed', 100.00, 1, '2026-12-02 08:41:50', '2026-12-02 11:22:41', '2026-12-02 08:41:50', '2026-12-02 11:41:50'),
(2, 1, 15, 'completed', 100.00, 1, '2026-12-11 03:52:43', '2026-12-11 06:49:57', '2026-12-11 03:52:43', '2026-12-11 06:52:43'),
(3, 4, 15, 'active', 0.00, NULL, NULL, '2026-12-12 07:01:19', NULL, '2026-12-12 07:01:19'),
(4, 5, 15, 'active', 0.00, NULL, NULL, '2026-12-12 23:46:14', NULL, '2026-12-12 23:46:14'),
(5, 1, 28, 'active', 0.00, NULL, NULL, '2026-12-16 11:20:09', NULL, '2026-12-16 11:20:09');

-- --------------------------------------------------------

--
-- Table structure for table `exercises`
--

CREATE TABLE `exercises` (
  `exercise_id` bigint(20) UNSIGNED NOT NULL,
  `lesson_id` bigint(20) UNSIGNED NOT NULL,
  `title` varchar(200) NOT NULL,
  `instructions` mediumtext NOT NULL,
  `starter_html` mediumtext DEFAULT NULL,
  `starter_css` mediumtext DEFAULT NULL,
  `starter_js` mediumtext DEFAULT NULL,
  `max_score` decimal(6,2) NOT NULL DEFAULT 100.00,
  `passing_score` decimal(6,2) NOT NULL DEFAULT 60.00,
  `max_attempts` smallint(5) UNSIGNED DEFAULT NULL COMMENT 'NULL = unlimited',
  `position` int(10) UNSIGNED NOT NULL DEFAULT 1,
  `status` enum('draft','published') NOT NULL DEFAULT 'draft',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `exercises`
--

INSERT INTO `exercises` (`exercise_id`, `lesson_id`, `title`, `instructions`, `starter_html`, `starter_css`, `starter_js`, `max_score`, `passing_score`, `max_attempts`, `position`, `status`, `created_at`, `updated_at`) VALUES
(1, 1, 'Create Your First HTML Heading', 'Create an HTML heading that displays Hello World.', '<h1></h1>', NULL, NULL, 100.00, 60.00, 3, 1, 'published', '2026-12-02 11:48:15', '2026-12-02 11:52:08'),
(2, 12, 'java', 'what is java?', NULL, NULL, NULL, 100.00, 60.00, NULL, 1, 'draft', '2026-12-12 06:20:53', '2026-12-12 06:20:53'),
(3, 14, 'maths', 'console.log(2+5);', '', '', '', 100.00, 60.00, NULL, 1, 'published', '2026-12-12 07:03:38', '2026-12-12 07:45:50'),
(4, 19, 'Calculate Average Score', 'Write a function named calculateAverage(scores) that takes an array of numbers and returns the arithmetic mean rounded to one decimal place. If the array is empty, return 0', NULL, NULL, NULL, 100.00, 70.00, NULL, 1, 'draft', '2026-12-16 11:46:29', '2026-12-16 11:46:29');

-- --------------------------------------------------------

--
-- Table structure for table `exercise_submissions`
--

CREATE TABLE `exercise_submissions` (
  `submission_id` bigint(20) UNSIGNED NOT NULL,
  `exercise_id` bigint(20) UNSIGNED NOT NULL,
  `student_id` bigint(20) UNSIGNED NOT NULL,
  `enrollment_id` bigint(20) UNSIGNED NOT NULL,
  `attempt_number` int(10) UNSIGNED NOT NULL DEFAULT 1,
  `html_code` mediumtext DEFAULT NULL,
  `css_code` mediumtext DEFAULT NULL,
  `js_code` mediumtext DEFAULT NULL,
  `status` enum('submitted','evaluating','passed','failed','error') NOT NULL DEFAULT 'submitted',
  `score` decimal(6,2) DEFAULT NULL,
  `max_score` decimal(6,2) DEFAULT NULL,
  `feedback` text DEFAULT NULL,
  `submitted_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `evaluated_at` timestamp NULL DEFAULT NULL,
  `claimed_at` timestamp NULL DEFAULT NULL,
  `claim_token` char(64) DEFAULT NULL,
  `evaluation_attempts` smallint(5) UNSIGNED NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `exercise_test_cases`
--

CREATE TABLE `exercise_test_cases` (
  `test_case_id` bigint(20) UNSIGNED NOT NULL,
  `exercise_id` bigint(20) UNSIGNED NOT NULL,
  `name` varchar(200) NOT NULL,
  `test_type` enum('dom','css','js_output','custom') NOT NULL DEFAULT 'dom',
  `test_definition` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`test_definition`)),
  `expected_result` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`expected_result`)),
  `points` decimal(6,2) NOT NULL DEFAULT 1.00,
  `is_hidden` tinyint(1) NOT NULL DEFAULT 0,
  `position` int(10) UNSIGNED NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `exercise_test_cases`
--

INSERT INTO `exercise_test_cases` (`test_case_id`, `exercise_id`, `name`, `test_type`, `test_definition`, `expected_result`, `points`, `is_hidden`, `position`, `created_at`) VALUES
(1, 1, 'Heading should exist', 'dom', '{\"selector\":\"h1\"}', '{\"exists\":true}', 100.00, 0, 1, '2026-12-02 11:50:14'),
(2, 3, 'heading', 'js_output', '{\"expression\":\"h1\"}', '\"hello javascript\"', 10.00, 1, 1, '2026-12-12 07:45:34');

-- --------------------------------------------------------

--
-- Table structure for table `lessons`
--

CREATE TABLE `lessons` (
  `lesson_id` bigint(20) UNSIGNED NOT NULL,
  `module_id` bigint(20) UNSIGNED NOT NULL,
  `title` varchar(200) NOT NULL,
  `content_type` enum('text','video','interactive') NOT NULL DEFAULT 'text',
  `content_html` mediumtext DEFAULT NULL COMMENT 'Sanitize before rendering',
  `video_url` varchar(500) DEFAULT NULL,
  `estimated_minutes` smallint(5) UNSIGNED DEFAULT NULL,
  `position` int(10) UNSIGNED NOT NULL DEFAULT 1,
  `is_preview` tinyint(1) NOT NULL DEFAULT 0,
  `status` enum('draft','published') NOT NULL DEFAULT 'draft',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `lessons`
--

INSERT INTO `lessons` (`lesson_id`, `module_id`, `title`, `content_type`, `content_html`, `video_url`, `estimated_minutes`, `position`, `is_preview`, `status`, `created_at`, `updated_at`) VALUES
(1, 1, 'Introduction to HTML Elements', 'text', '<h1>HTML Elements</h1><p>HTML defines the structure of a webpage.</p>', NULL, 20, 1, 1, 'published', '2026-12-02 08:33:27', '2026-12-02 11:39:55'),
(2, 2, 'Welcome & Course Roadmap', 'text', NULL, NULL, NULL, 1, 1, 'published', '2026-12-11 07:42:44', '2026-12-11 07:42:44'),
(3, 2, 'Setting Up Your Workspace', 'text', NULL, NULL, NULL, 2, 0, 'published', '2026-12-11 07:42:44', '2026-12-11 07:42:44'),
(4, 2, 'overflow for all settings', 'text', NULL, NULL, NULL, 3, 0, 'published', '2026-12-11 07:42:44', '2026-12-11 07:42:44'),
(5, 3, 'intialization function', 'text', NULL, NULL, NULL, 1, 0, 'published', '2026-12-11 07:42:44', '2026-12-11 07:42:44'),
(6, 3, 'declarazation function', 'text', NULL, NULL, NULL, 2, 0, 'published', '2026-12-11 07:42:45', '2026-12-11 07:42:45'),
(7, 3, 'body function', 'text', NULL, NULL, NULL, 3, 0, 'published', '2026-12-11 07:42:45', '2026-12-11 07:42:45'),
(8, 4, 'declarization array', 'text', NULL, NULL, NULL, 1, 0, 'published', '2026-12-11 07:42:45', '2026-12-11 07:42:45'),
(9, 4, 'intializ array', 'text', NULL, NULL, NULL, 2, 0, 'published', '2026-12-11 07:42:45', '2026-12-11 07:42:45'),
(10, 4, 'assign array', 'text', NULL, NULL, NULL, 3, 0, 'published', '2026-12-11 07:42:45', '2026-12-11 07:42:45'),
(11, 5, 'Introduction & Setup', 'text', NULL, NULL, 15, 1, 1, 'published', '2026-12-12 06:17:55', '2026-12-12 06:17:55'),
(12, 5, 'lesson 1', 'text', NULL, NULL, 15, 2, 0, 'published', '2026-12-12 06:19:58', '2026-12-12 06:19:58'),
(13, 6, 'lesson 2', 'text', NULL, NULL, 15, 1, 0, 'published', '2026-12-12 06:20:12', '2026-12-12 06:20:12'),
(14, 7, 'Introduction & Setup', 'text', '<p>Welcome to <strong>Maths</strong>!</p>', NULL, 15, 1, 1, 'published', '2026-12-12 06:49:28', '2026-12-12 06:49:28'),
(15, 8, 'Introduction & Setup', 'text', '<p>Welcome to <strong>physics</strong>.</p>', NULL, 15, 1, 1, 'published', '2026-12-12 17:07:11', '2026-12-12 17:07:11'),
(16, 9, 'HTML / Text', 'text', '<h2>Understanding DOM Manipulation</h2>\n<p>The Document Object Model (DOM) represents your HTML page as a tree of JavaScript objects. Using built-in browser methods, you can read content, update text, toggle styles, and react to user actions without reloading the page.</p>\n\n<h3>Key Methods You Will Use</h3>\n<ul>\n  <li><strong>document.querySelector()</strong> — Selects the first element matching a CSS selector.</li>\n  <li><strong>element.textContent</strong> — Safely reads or updates text inside an element.</li>\n  <li><strong>element.addEventListener()</strong> — Runs a callback function when a user clicks, types, or submits a form.</li>\n</ul>\n\n<h3>Best Practice</h3>\n<p>Always prefer <code>textContent</code> over <code>innerHTML</code> when displaying user-provided text to prevent cross-site scripting (XSS) issues.</p>', NULL, 15, 1, 1, 'published', '2026-12-16 11:34:40', '2026-12-16 11:43:20'),
(17, 10, ': Variables, Data Types & Operators', 'text', NULL, NULL, 15, 1, 1, 'published', '2026-12-16 11:37:11', '2026-12-16 11:37:11'),
(18, 10, 'Control Flow & Loops', 'text', NULL, NULL, 15, 2, 1, 'published', '2026-12-16 11:37:34', '2026-12-16 11:37:34'),
(19, 10, 'Functions & Scope', 'text', NULL, NULL, 15, 3, 0, 'published', '2026-12-16 11:37:49', '2026-12-16 11:37:49'),
(20, 11, 'Selecting & Modifying Elements', 'text', NULL, NULL, 15, 1, 0, 'published', '2026-12-16 11:38:43', '2026-12-16 11:38:43'),
(21, 11, 'Event Listeners & User Input', 'text', NULL, NULL, 15, 2, 0, 'published', '2026-12-16 11:38:51', '2026-12-16 11:38:51'),
(22, 11, 'Building an Interactive Task List', 'text', NULL, NULL, 15, 3, 0, 'published', '2026-12-16 11:38:57', '2026-12-16 11:38:57'),
(23, 12, 'Promises & Async/Await', 'text', NULL, NULL, 15, 1, 0, 'published', '2026-12-16 11:39:37', '2026-12-16 11:39:37'),
(24, 12, 'Fetching Data with the Fetch API', 'text', NULL, NULL, 15, 2, 0, 'published', '2026-12-16 11:39:46', '2026-12-16 11:39:46'),
(25, 12, 'Handling Loading & Error States', 'text', NULL, NULL, 15, 3, 0, 'published', '2026-12-16 11:39:52', '2026-12-16 11:39:52');

-- --------------------------------------------------------

--
-- Table structure for table `lesson_code_examples`
--

CREATE TABLE `lesson_code_examples` (
  `example_id` bigint(20) UNSIGNED NOT NULL,
  `lesson_id` bigint(20) UNSIGNED NOT NULL,
  `title` varchar(200) NOT NULL,
  `description` varchar(1000) DEFAULT NULL,
  `html_code` mediumtext DEFAULT NULL,
  `css_code` mediumtext DEFAULT NULL,
  `js_code` mediumtext DEFAULT NULL,
  `is_runnable` tinyint(1) NOT NULL DEFAULT 1 COMMENT 'Show a Try it Yourself editor',
  `position` int(10) UNSIGNED NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `lesson_code_examples`
--

INSERT INTO `lesson_code_examples` (`example_id`, `lesson_id`, `title`, `description`, `html_code`, `css_code`, `js_code`, `is_runnable`, `position`, `created_at`, `updated_at`) VALUES
(1, 1, 'Basic HTML Page', 'A simple HTML document.', '<h1>Hello World</h1>', 'h1 { color: blue; }', 'console.log(\'Hello World\');', 1, 1, '2026-12-02 08:37:50', '2026-12-02 08:37:50'),
(2, 1, 'Basic HTML Page', 'A simple HTML document.', '<h1>Hello World</h1>', 'h1 { color: blue; }', 'console.log(\'Hello World\');', 1, 1, '2026-12-02 10:43:10', '2026-12-02 10:43:10'),
(3, 16, 'Live Interactive Counter Component', NULL, '<div class=\"card\">\n  <h3>Session Counter</h3>\n  <p id=\"count\">0</p>\n  <div class=\"actions\">\n    <button id=\"decBtn\">-1</button>\n    <button id=\"incBtn\">+1</button>\n  </div>\n</div>', '.card {\n  font-family: system-ui, sans-serif;\n  max-width: 240px;\n  padding: 20px;\n  border: 1px solid #e2e8f0;\n  border-radius: 12px;\n  text-align: center;\n}\n#count {\n  font-size: 36px;\n  font-weight: 700;\n  color: #2563eb;\n  margin: 12px 0;\n}\n.actions { display: flex; gap: 8px; justify-content: center; }\nbutton {\n  padding: 8px 18px;\n  border-radius: 8px;\n  border: 1px solid #cbd5e1;\n  background: #0f172a;\n  color: #fff;\n  cursor: pointer;\n}', 'let count = 0;\nconst display = document.getElementById(\'count\');\n\ndocument.getElementById(\'incBtn\').addEventListener(\'click\', () => {\n  count += 1;\n  display.textContent = count;\n  console.log(\'Count increased to:\', count);\n});\n\ndocument.getElementById(\'decBtn\').addEventListener(\'click\', () => {\n  count = Math.max(0, count - 1);\n  display.textContent = count;\n  console.log(\'Count decreased to:\', count);\n});', 1, 1, '2026-12-16 11:44:48', '2026-12-16 11:44:48');

-- --------------------------------------------------------

--
-- Table structure for table `lesson_materials`
--

CREATE TABLE `lesson_materials` (
  `material_id` bigint(20) UNSIGNED NOT NULL,
  `lesson_id` bigint(20) UNSIGNED NOT NULL,
  `title` varchar(200) NOT NULL,
  `material_type` enum('file','link','image','video','document') NOT NULL DEFAULT 'file',
  `file_url` varchar(500) NOT NULL,
  `cloudinary_public_id` varchar(500) DEFAULT NULL,
  `cloudinary_resource_type` enum('image','raw','video') DEFAULT NULL,
  `cloudinary_delivery_type` enum('upload','private','authenticated') DEFAULT NULL,
  `mime_type` varchar(120) DEFAULT NULL,
  `file_size_bytes` bigint(20) UNSIGNED DEFAULT NULL,
  `position` int(10) UNSIGNED NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `lesson_materials`
--

INSERT INTO `lesson_materials` (`material_id`, `lesson_id`, `title`, `material_type`, `file_url`, `cloudinary_public_id`, `cloudinary_resource_type`, `cloudinary_delivery_type`, `mime_type`, `file_size_bytes`, `position`, `created_at`) VALUES
(1, 1, 'HTML Learning Guide', 'document', 'https://example.com/html-guide.pdf', NULL, NULL, NULL, 'application/pdf', 250000, 1, '2026-12-02 08:36:41'),
(2, 1, 'HTML Learning Guide', 'document', 'https://res.cloudinary.com/p7gmqfec/raw/authenticated/s--dcha3sRD--/v1796294496/edulearn/lesson-materials/otejkjpcfaf0p4wnlkiy', 'edulearn/lesson-materials/otejkjpcfaf0p4wnlkiy', 'raw', 'authenticated', 'application/pdf', 2380420, 1, '2026-12-03 10:41:36'),
(3, 1, 'King of oceans pdf', 'document', 'https://res.cloudinary.com/p7gmqfec/raw/authenticated/s--8Gg-LbKP--/v1796295127/edulearn/lesson-materials/ficch0nwhidnjtcdpxep', 'edulearn/lesson-materials/ficch0nwhidnjtcdpxep', 'raw', 'authenticated', 'application/pdf', 860968, 2, '2026-12-03 10:52:07'),
(4, 1, 'security test pdf', 'document', 'https://res.cloudinary.com/p7gmqfec/raw/authenticated/s--_jI5WZh1--/v1796298936/edulearn/lesson-materials/makn0tl4ozrmzejpqdkh', 'edulearn/lesson-materials/makn0tl4ozrmzejpqdkh', 'raw', 'authenticated', 'application/pdf', 165763, 2, '2026-12-03 11:55:36');

-- --------------------------------------------------------

--
-- Table structure for table `lesson_progress`
--

CREATE TABLE `lesson_progress` (
  `enrollment_id` bigint(20) UNSIGNED NOT NULL,
  `lesson_id` bigint(20) UNSIGNED NOT NULL,
  `status` enum('not_started','in_progress','completed') NOT NULL DEFAULT 'not_started',
  `last_accessed_at` timestamp NULL DEFAULT NULL,
  `completed_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `lesson_progress`
--

INSERT INTO `lesson_progress` (`enrollment_id`, `lesson_id`, `status`, `last_accessed_at`, `completed_at`) VALUES
(1, 1, 'completed', '2026-12-02 08:41:50', '2026-12-02 08:41:50'),
(2, 1, 'completed', '2026-12-11 03:52:43', '2026-12-11 03:52:43');

-- --------------------------------------------------------

--
-- Table structure for table `modules`
--

CREATE TABLE `modules` (
  `module_id` bigint(20) UNSIGNED NOT NULL,
  `course_id` bigint(20) UNSIGNED NOT NULL,
  `title` varchar(200) NOT NULL,
  `description` varchar(1000) DEFAULT NULL,
  `position` int(10) UNSIGNED NOT NULL DEFAULT 1,
  `status` enum('draft','published') NOT NULL DEFAULT 'draft',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `modules`
--

INSERT INTO `modules` (`module_id`, `course_id`, `title`, `description`, `position`, `status`, `created_at`, `updated_at`) VALUES
(1, 1, 'HTML Fundamentals - Updated', 'Introduction to HTML fundamentals.', 1, 'published', '2026-12-02 08:27:07', '2026-12-02 11:39:45'),
(2, 2, 'Module 1: Introduction & Setup', NULL, 1, 'published', '2026-12-11 07:42:44', '2026-12-11 07:42:44'),
(3, 2, 'module 1: what is function', NULL, 2, 'published', '2026-12-11 07:42:44', '2026-12-11 07:42:44'),
(4, 2, 'module 2: Array', NULL, 3, 'published', '2026-12-11 07:42:45', '2026-12-11 07:42:45'),
(5, 3, '1. Getting Started', NULL, 1, 'published', '2026-12-12 06:17:55', '2026-12-12 06:17:55'),
(6, 3, 'module 1', NULL, 2, 'published', '2026-12-12 06:19:53', '2026-12-12 06:19:53'),
(7, 4, '1. Getting Started', NULL, 1, 'published', '2026-12-12 06:49:28', '2026-12-12 06:49:28'),
(8, 5, '1. Getting Started', NULL, 1, 'published', '2026-12-12 17:07:11', '2026-12-12 17:07:11'),
(9, 6, '1. Getting Started', NULL, 1, 'published', '2026-12-16 11:34:40', '2026-12-16 11:34:40'),
(10, 6, '1. JavaScript Foundations', NULL, 2, 'published', '2026-12-16 11:36:35', '2026-12-16 11:36:35'),
(11, 6, 'Working with the DOM', NULL, 3, 'published', '2026-12-16 11:38:05', '2026-12-16 11:38:05'),
(12, 6, 'Asynchronous JavaScript & APIs', NULL, 4, 'published', '2026-12-16 11:39:14', '2026-12-16 11:39:14');

-- --------------------------------------------------------

--
-- Table structure for table `password_reset_tokens`
--

CREATE TABLE `password_reset_tokens` (
  `reset_id` bigint(20) UNSIGNED NOT NULL,
  `user_id` bigint(20) UNSIGNED NOT NULL,
  `token_hash` char(64) NOT NULL COMMENT 'SHA-256 hex of the reset token',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `expires_at` datetime NOT NULL,
  `used_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `password_reset_tokens`
--

INSERT INTO `password_reset_tokens` (`reset_id`, `user_id`, `token_hash`, `created_at`, `expires_at`, `used_at`) VALUES
(1, 6, '1d25e508045a1754f9a68c2565731b852fd8e3ee1d529b19af07fa94f81e3219', '2026-12-02 07:30:17', '2026-12-02 08:00:17', '2026-12-02 04:32:42'),
(2, 6, 'd3dd50955577ebaae30c1d7011e78c4ea7d36927b237e7fdf5d3c1bf58bad81e', '2026-12-02 07:42:50', '2026-12-02 08:12:50', '2026-12-02 04:43:30'),
(3, 6, 'da051223b783df090f1e08e8a15cada5faadba975937e4782c198c216ca3fb8c', '2026-12-02 07:48:08', '2026-12-02 08:18:08', '2026-12-02 04:54:54'),
(4, 6, '603874749f31c8b49642f14de2027421d609d05cd51a4a691357ce55a994812a', '2026-12-02 07:54:54', '2026-12-02 08:24:54', '2026-12-02 04:55:25'),
(5, 6, '4ff2d90ff7aef59c6ec676e0377a873f87174337baf1c91d079059aa335e8022', '2026-12-02 10:57:05', '2026-12-02 11:27:05', '2026-12-02 07:57:48'),
(6, 11, 'bd44e0b72360a151b78b5f1cdd59cec7311cab1f7fdef7427850d07d64777611', '2026-12-03 00:00:38', '2026-12-03 00:30:38', '2026-12-03 09:28:15'),
(7, 11, 'dcc62b5be29fc06aba1b923d0d5b293aa4bfb8044180e4176503d9ad754ec62a', '2026-12-03 12:28:15', '2026-12-03 12:58:15', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `permissions`
--

CREATE TABLE `permissions` (
  `permission_id` smallint(5) UNSIGNED NOT NULL,
  `permission_key` varchar(100) NOT NULL,
  `permission_name` varchar(120) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `permissions`
--

INSERT INTO `permissions` (`permission_id`, `permission_key`, `permission_name`, `description`, `created_at`) VALUES
(1, 'profile.read.own', 'Read own profile', 'View the authenticated user profile.', '2026-12-01 22:37:29'),
(2, 'profile.update.own', 'Update own profile', 'Update the authenticated user profile.', '2026-12-01 22:37:29'),
(3, 'course.read.published', 'Read published courses', 'Browse published courses.', '2026-12-01 22:37:29'),
(4, 'course.enroll', 'Enroll in courses', 'Enroll in an available course.', '2026-12-01 22:37:29'),
(5, 'lesson.study.enrolled', 'Study enrolled lessons', 'Access lessons for enrolled courses.', '2026-12-01 22:37:29'),
(6, 'exercise.submit.own', 'Submit own exercises', 'Submit code for assigned exercises.', '2026-12-01 22:37:29'),
(7, 'quiz.attempt.own', 'Attempt assigned quizzes', 'Start and submit quiz attempts.', '2026-12-01 22:37:29'),
(8, 'certificate.read.own', 'Read own certificates', 'View and download own certificates.', '2026-12-01 22:37:29'),
(9, 'review.create.own', 'Create course review', 'Create a review for an eligible course.', '2026-12-01 22:37:29'),
(10, 'course.create', 'Create courses', 'Create courses as an instructor.', '2026-12-01 22:37:29'),
(11, 'course.manage.own', 'Manage own courses', 'Manage courses owned by the instructor.', '2026-12-01 22:37:29'),
(12, 'learning_content.manage.own', 'Manage own learning content', 'Manage modules, lessons, materials, exercises, and quizzes for own courses.', '2026-12-01 22:37:29'),
(13, 'assessment.manage.own', 'Manage own assessments', 'Manage exercises, test cases, quizzes, and questions for own courses.', '2026-12-01 22:37:29'),
(14, 'users.manage', 'Manage users', 'Manage platform user accounts.', '2026-12-01 22:37:29'),
(15, 'roles.manage', 'Manage roles and permissions', 'Manage role and permission assignments.', '2026-12-01 22:37:29'),
(16, 'courses.manage.all', 'Manage all courses', 'Manage all platform courses.', '2026-12-01 22:37:29'),
(17, 'categories.manage', 'Manage categories', 'Manage course categories.', '2026-12-01 22:37:29'),
(18, 'platform_settings.manage', 'Manage platform settings', 'Manage platform configuration.', '2026-12-01 22:37:29'),
(19, 'reports.manage', 'Manage content reports', 'Review and resolve content reports.', '2026-12-01 22:37:29'),
(20, 'statistics.read.all', 'Read platform statistics', 'View administrator platform statistics.', '2026-12-01 22:37:29');

-- --------------------------------------------------------

--
-- Table structure for table `platform_settings`
--

CREATE TABLE `platform_settings` (
  `setting_key` varchar(100) NOT NULL,
  `setting_value` text DEFAULT NULL,
  `value_type` enum('string','integer','boolean','json') NOT NULL DEFAULT 'string',
  `description` varchar(255) DEFAULT NULL,
  `updated_by` bigint(20) UNSIGNED DEFAULT NULL,
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `platform_settings`
--

INSERT INTO `platform_settings` (`setting_key`, `setting_value`, `value_type`, `description`, `updated_by`, `updated_at`) VALUES
('ai.tutor_enabled', 'true', 'boolean', 'Enable or disable the in-app AI Coding Tutor for authenticated users.', NULL, '2026-12-13 00:36:52'),
('certificate.min_course_progress_percent', '100', 'integer', 'Minimum progress required for a certificate.', NULL, '2026-12-01 22:37:35'),
('course.require_review_before_publish', 'false', 'boolean', 'Require administrator approval before publishing.', NULL, '2026-12-01 22:37:35'),
('platform.name', 'Interactive E-Learning Platform', 'string', 'Public platform name.', NULL, '2026-12-01 22:37:35'),
('registration.enabled', 'true', 'boolean', 'Allow new account registration.', NULL, '2026-12-01 22:37:35'),
('registration.require_email_verification', 'true', 'boolean', 'Require email verification before activation.', NULL, '2026-12-01 22:37:35'),
('session.lifetime_minutes', '120', 'integer', 'Session lifetime in minutes.', NULL, '2026-12-01 22:37:35');

-- --------------------------------------------------------

--
-- Table structure for table `quizzes`
--

CREATE TABLE `quizzes` (
  `quiz_id` bigint(20) UNSIGNED NOT NULL,
  `course_id` bigint(20) UNSIGNED NOT NULL,
  `lesson_id` bigint(20) UNSIGNED DEFAULT NULL,
  `title` varchar(200) NOT NULL,
  `description` varchar(1000) DEFAULT NULL,
  `is_final_assessment` tinyint(1) NOT NULL DEFAULT 0,
  `time_limit_minutes` smallint(5) UNSIGNED DEFAULT NULL,
  `passing_percentage` decimal(5,2) NOT NULL DEFAULT 60.00,
  `max_attempts` smallint(5) UNSIGNED DEFAULT NULL COMMENT 'NULL = unlimited',
  `shuffle_questions` tinyint(1) NOT NULL DEFAULT 0,
  `status` enum('draft','published','archived') NOT NULL DEFAULT 'draft',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `quizzes`
--

INSERT INTO `quizzes` (`quiz_id`, `course_id`, `lesson_id`, `title`, `description`, `is_final_assessment`, `time_limit_minutes`, `passing_percentage`, `max_attempts`, `shuffle_questions`, `status`, `created_at`, `updated_at`) VALUES
(1, 1, 1, 'HTML Fundamentals Quiz', 'Test your HTML knowledge.', 0, 20, 60.00, 3, 0, 'published', '2026-12-02 12:10:28', '2026-12-02 12:13:20'),
(3, 4, NULL, 'finding variable x', NULL, 1, 20, 70.00, NULL, 0, 'published', '2026-12-12 06:54:54', '2026-12-12 06:58:43'),
(4, 6, NULL, 'JavaScript & DOM Final Assessment', NULL, 1, 20, 70.00, NULL, 0, 'draft', '2026-12-16 11:47:18', '2026-12-16 11:47:18');

-- --------------------------------------------------------

--
-- Table structure for table `quiz_answer_selected_options`
--

CREATE TABLE `quiz_answer_selected_options` (
  `answer_id` bigint(20) UNSIGNED NOT NULL,
  `option_id` bigint(20) UNSIGNED NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `quiz_answer_selected_options`
--

INSERT INTO `quiz_answer_selected_options` (`answer_id`, `option_id`) VALUES
(1, 1),
(2, 1),
(3, 5),
(4, 10),
(5, 6),
(6, 12),
(7, 1),
(8, 1);

-- --------------------------------------------------------

--
-- Table structure for table `quiz_attempts`
--

CREATE TABLE `quiz_attempts` (
  `attempt_id` bigint(20) UNSIGNED NOT NULL,
  `quiz_id` bigint(20) UNSIGNED NOT NULL,
  `student_id` bigint(20) UNSIGNED NOT NULL,
  `enrollment_id` bigint(20) UNSIGNED NOT NULL,
  `attempt_number` int(10) UNSIGNED NOT NULL DEFAULT 1,
  `status` enum('in_progress','submitted','graded','expired') NOT NULL DEFAULT 'in_progress',
  `started_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `submitted_at` timestamp NULL DEFAULT NULL,
  `score` decimal(7,2) DEFAULT NULL,
  `max_score` decimal(7,2) DEFAULT NULL,
  `percentage` decimal(5,2) DEFAULT NULL,
  `passed` tinyint(1) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `quiz_attempts`
--

INSERT INTO `quiz_attempts` (`attempt_id`, `quiz_id`, `student_id`, `enrollment_id`, `attempt_number`, `status`, `started_at`, `submitted_at`, `score`, `max_score`, `percentage`, `passed`) VALUES
(1, 1, 10, 1, 1, 'graded', '2026-12-02 12:16:44', '2026-12-02 09:22:46', 10.00, 10.00, 100.00, 1),
(2, 1, 15, 2, 1, 'graded', '2026-12-12 18:41:12', '2026-12-12 15:41:21', 10.00, 10.00, 100.00, 1),
(3, 3, 15, 3, 1, 'graded', '2026-12-14 05:58:13', '2026-12-14 02:58:26', 0.00, 6.00, 0.00, 0),
(4, 3, 15, 3, 2, 'graded', '2026-12-14 05:58:34', '2026-12-14 02:58:47', 0.00, 6.00, 0.00, 0),
(5, 1, 28, 5, 1, 'graded', '2026-12-16 11:20:59', '2026-12-16 08:21:14', 10.00, 10.00, 100.00, 1),
(6, 1, 28, 5, 2, 'graded', '2026-12-16 11:21:24', '2026-12-16 08:21:31', 10.00, 10.00, 100.00, 1);

-- --------------------------------------------------------

--
-- Table structure for table `quiz_attempt_answers`
--

CREATE TABLE `quiz_attempt_answers` (
  `answer_id` bigint(20) UNSIGNED NOT NULL,
  `attempt_id` bigint(20) UNSIGNED NOT NULL,
  `question_id` bigint(20) UNSIGNED NOT NULL,
  `answer_text` text DEFAULT NULL COMMENT 'For short_answer questions',
  `is_correct` tinyint(1) DEFAULT NULL,
  `points_awarded` decimal(6,2) NOT NULL DEFAULT 0.00,
  `answered_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `quiz_attempt_answers`
--

INSERT INTO `quiz_attempt_answers` (`answer_id`, `attempt_id`, `question_id`, `answer_text`, `is_correct`, `points_awarded`, `answered_at`) VALUES
(1, 1, 1, NULL, 1, 10.00, '2026-12-02 12:22:46'),
(2, 2, 1, NULL, 1, 10.00, '2026-12-12 18:41:21'),
(3, 3, 2, NULL, 0, 0.00, '2026-12-14 05:58:25'),
(4, 3, 3, NULL, 0, 0.00, '2026-12-14 05:58:25'),
(5, 4, 2, NULL, 0, 0.00, '2026-12-14 05:58:47'),
(6, 4, 3, NULL, 0, 0.00, '2026-12-14 05:58:47'),
(7, 5, 1, NULL, 1, 10.00, '2026-12-16 11:21:14'),
(8, 6, 1, NULL, 1, 10.00, '2026-12-16 11:21:31');

-- --------------------------------------------------------

--
-- Table structure for table `quiz_options`
--

CREATE TABLE `quiz_options` (
  `option_id` bigint(20) UNSIGNED NOT NULL,
  `question_id` bigint(20) UNSIGNED NOT NULL,
  `option_text` varchar(1000) NOT NULL,
  `is_correct` tinyint(1) NOT NULL DEFAULT 0,
  `position` int(10) UNSIGNED NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `quiz_options`
--

INSERT INTO `quiz_options` (`option_id`, `question_id`, `option_text`, `is_correct`, `position`) VALUES
(1, 1, 'HyperText Markup Language', 1, 1),
(2, 1, 'HighText Machine Language', 0, 2),
(3, 1, 'Hyper Transfer Markup Language', 0, 3),
(4, 1, 'Home Tool Markup Language', 0, 4),
(5, 2, '1', 0, 1),
(6, 2, '4', 0, 2),
(7, 2, '2', 1, 3),
(8, 2, '3', 0, 4),
(9, 3, '-2', 1, 1),
(10, 3, '2', 0, 2),
(11, 3, '0', 0, 3),
(12, 3, '4', 0, 4),
(13, 4, 'document.getElementsByTag()', 1, 1),
(14, 4, 'document.findAll()', 0, 2),
(15, 4, 'window.selectElement()', 0, 3),
(16, 4, 'document.querySelector()', 0, 4),
(17, 5, 'define', 1, 1),
(18, 5, 'let', 0, 2),
(19, 5, 'const', 0, 3),
(20, 5, 'var', 0, 4),
(21, 6, 'True', 1, 1),
(22, 6, 'False', 0, 2);

-- --------------------------------------------------------

--
-- Table structure for table `quiz_questions`
--

CREATE TABLE `quiz_questions` (
  `question_id` bigint(20) UNSIGNED NOT NULL,
  `quiz_id` bigint(20) UNSIGNED NOT NULL,
  `question_text` text NOT NULL,
  `question_type` enum('single_choice','multiple_choice','true_false','short_answer') NOT NULL DEFAULT 'single_choice',
  `points` decimal(6,2) NOT NULL DEFAULT 1.00,
  `explanation` text DEFAULT NULL,
  `position` int(10) UNSIGNED NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `quiz_questions`
--

INSERT INTO `quiz_questions` (`question_id`, `quiz_id`, `question_text`, `question_type`, `points`, `explanation`, `position`, `created_at`) VALUES
(1, 1, 'What does HTML stand for?', 'single_choice', 10.00, 'HTML stands for HyperText Markup Language.', 1, '2026-12-02 12:11:47'),
(2, 3, '2x-4=0', 'multiple_choice', 5.00, 'solution: 2x-4=0   means 2x=4   ansewr are x=2', 1, '2026-12-12 06:56:44'),
(3, 3, 'what is the values of x?\n\n2x-8=4', 'single_choice', 1.00, NULL, 1, '2026-12-12 06:58:51'),
(4, 4, 'Which method selects the first HTML element that matches a given CSS selector?', 'single_choice', 1.00, NULL, 1, '2026-12-16 11:49:16'),
(5, 4, 'Which keywords declare block-scoped variables in modern JavaScript?', 'single_choice', 1.00, NULL, 1, '2026-12-16 11:50:12'),
(6, 4, 'Using textContent instead of innerHTML helps prevent accidental HTML injection when rendering user input.', 'true_false', 1.00, NULL, 1, '2026-12-16 11:50:39');

-- --------------------------------------------------------

--
-- Table structure for table `roles`
--

CREATE TABLE `roles` (
  `role_id` smallint(5) UNSIGNED NOT NULL,
  `role_key` varchar(30) NOT NULL,
  `role_name` varchar(80) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `roles`
--

INSERT INTO `roles` (`role_id`, `role_key`, `role_name`, `description`, `created_at`) VALUES
(1, 'student', 'Student', 'Enrolls in courses, studies lessons, practices, and completes assessments.', '2026-12-01 22:37:29'),
(2, 'instructor', 'Instructor', 'Creates and manages courses, learning content, exercises, and quizzes.', '2026-12-01 22:37:29'),
(3, 'administrator', 'Administrator', 'Manages users, roles, courses, categories, settings, and platform activity.', '2026-12-01 22:37:29');

-- --------------------------------------------------------

--
-- Table structure for table `role_permissions`
--

CREATE TABLE `role_permissions` (
  `role_id` smallint(5) UNSIGNED NOT NULL,
  `permission_id` smallint(5) UNSIGNED NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `role_permissions`
--

INSERT INTO `role_permissions` (`role_id`, `permission_id`, `created_at`) VALUES
(1, 1, '2026-12-01 22:37:29'),
(1, 2, '2026-12-01 22:37:29'),
(1, 3, '2026-12-01 22:37:29'),
(1, 4, '2026-12-01 22:37:29'),
(1, 5, '2026-12-01 22:37:29'),
(1, 6, '2026-12-01 22:37:29'),
(1, 7, '2026-12-01 22:37:29'),
(1, 8, '2026-12-01 22:37:29'),
(1, 9, '2026-12-01 22:37:29'),
(2, 1, '2026-12-01 22:37:29'),
(2, 2, '2026-12-01 22:37:29'),
(2, 3, '2026-12-01 22:37:29'),
(2, 10, '2026-12-01 22:37:29'),
(2, 11, '2026-12-01 22:37:29'),
(2, 12, '2026-12-01 22:37:29'),
(2, 13, '2026-12-01 22:37:29'),
(3, 1, '2026-12-01 22:37:29'),
(3, 2, '2026-12-01 22:37:29'),
(3, 3, '2026-12-01 22:37:29'),
(3, 4, '2026-12-01 22:37:29'),
(3, 5, '2026-12-01 22:37:29'),
(3, 6, '2026-12-01 22:37:29'),
(3, 7, '2026-12-01 22:37:29'),
(3, 8, '2026-12-01 22:37:29'),
(3, 9, '2026-12-01 22:37:29'),
(3, 10, '2026-12-01 22:37:29'),
(3, 11, '2026-12-01 22:37:29'),
(3, 12, '2026-12-01 22:37:29'),
(3, 13, '2026-12-01 22:37:29'),
(3, 14, '2026-12-01 22:37:29'),
(3, 15, '2026-12-01 22:37:29'),
(3, 16, '2026-12-01 22:37:29'),
(3, 17, '2026-12-01 22:37:29'),
(3, 18, '2026-12-01 22:37:29'),
(3, 19, '2026-12-01 22:37:29'),
(3, 20, '2026-12-01 22:37:29');

-- --------------------------------------------------------

--
-- Table structure for table `submission_test_results`
--

CREATE TABLE `submission_test_results` (
  `result_id` bigint(20) UNSIGNED NOT NULL,
  `submission_id` bigint(20) UNSIGNED NOT NULL,
  `test_case_id` bigint(20) UNSIGNED NOT NULL,
  `passed` tinyint(1) NOT NULL DEFAULT 0,
  `points_awarded` decimal(6,2) NOT NULL DEFAULT 0.00,
  `actual_output` text DEFAULT NULL,
  `feedback` varchar(1000) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `user_id` bigint(20) UNSIGNED NOT NULL,
  `role_id` smallint(5) UNSIGNED NOT NULL,
  `email` varchar(255) NOT NULL,
  `google_id` varchar(191) DEFAULT NULL,
  `password_hash` varchar(255) NOT NULL,
  `first_name` varchar(100) NOT NULL,
  `last_name` varchar(100) NOT NULL,
  `display_name` varchar(150) DEFAULT NULL,
  `avatar_url` varchar(500) DEFAULT NULL,
  `avatar_cloudinary_public_id` varchar(255) DEFAULT NULL,
  `avatar_cloudinary_resource_type` varchar(20) DEFAULT NULL,
  `avatar_cloudinary_delivery_type` varchar(20) DEFAULT NULL,
  `bio` text DEFAULT NULL,
  `status` enum('pending','active','suspended','deactivated') NOT NULL DEFAULT 'pending',
  `email_verified_at` timestamp NULL DEFAULT NULL,
  `last_login_at` timestamp NULL DEFAULT NULL,
  `failed_login_attempts` smallint(5) UNSIGNED NOT NULL DEFAULT 0,
  `locked_until` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `deleted_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`user_id`, `role_id`, `email`, `google_id`, `password_hash`, `first_name`, `last_name`, `display_name`, `avatar_url`, `avatar_cloudinary_public_id`, `avatar_cloudinary_resource_type`, `avatar_cloudinary_delivery_type`, `bio`, `status`, `email_verified_at`, `last_login_at`, `failed_login_attempts`, `locked_until`, `created_at`, `updated_at`, `deleted_at`) VALUES
(1, 1, 'smoke1796165874@example.com', NULL, '$2b$12$NtARVhKaFKdyAEqjP3JtYeXVujn2Mr7nHo4VRBWyZ885xSWfH0f/O', 'Smoke', 'Tester', 'Smoke Tester', NULL, NULL, NULL, NULL, NULL, 'pending', NULL, NULL, 0, NULL, '2026-12-01 22:57:55', '2026-12-01 22:57:55', NULL),
(2, 2, 'smoke1796165895@example.com', NULL, '$2b$12$i3a88c0kAEak1aFnAJaQ2uSShDtZ49RfxhWeSHsp4t5vPLbm8vkRe', 'Smoke', 'Tester', 'Smoke Tester', NULL, NULL, NULL, NULL, NULL, 'active', NULL, NULL, 0, NULL, '2026-12-01 22:58:15', '2026-12-02 08:00:02', NULL),
(3, 1, 'smoke2@example.com', NULL, '$2b$12$jPNlY9IlKh48mABUQRHoMeYadrzc8oSumprowW5WQHsBxRFfA9rVq', 'Smoke', 'Tester', NULL, NULL, NULL, NULL, NULL, NULL, 'pending', NULL, NULL, 0, NULL, '2026-12-01 22:58:53', '2026-12-01 22:58:53', NULL),
(4, 1, 'smoke1796165948153@example.com', NULL, '$2b$12$TMaHhQdu9RvZGB4d1zET4.ooix0/Du4cJG6X.3mr7ZbiDh1wFTWR2', 'Smoke', 'Tester', NULL, NULL, NULL, NULL, NULL, NULL, 'pending', NULL, NULL, 0, NULL, '2026-12-01 22:59:08', '2026-12-01 22:59:08', NULL),
(5, 1, 'smoke1796166001@example.com', NULL, '$2b$12$cVExjf8SJ/HL59FnoWT1S.EZeDn1h58ww7ZYC90/LSBhgMRtzjwiu', 'Smoke', 'Tester', NULL, NULL, NULL, NULL, NULL, NULL, 'active', '2026-12-01 20:00:09', '2026-12-01 20:00:10', 0, NULL, '2026-12-01 23:00:01', '2026-12-01 23:00:10', NULL),
(6, 3, 'student@example.com', NULL, '$2b$12$VsdyLBMYU56u41dRIFzmEu4yM./2Av5hRoELC9PNKfcONnSnhQDwW', 'Abebe', 'Kebede', 'Abebe K', NULL, NULL, NULL, NULL, 'I am learning web development.', 'active', '2026-12-02 04:19:17', '2026-12-02 04:55:52', 0, NULL, '2026-12-02 07:15:02', '2026-12-02 10:57:48', NULL),
(7, 2, 'instructor2@example.com', NULL, '$2b$12$rNp2Yghs6JtDo1iO9UPQfOLS5H5.dGsKFy3E34gHq.2rJ1DkMCJk2', 'Abebe', 'Kebede', 'Abebe Instructor', 'https://res.cloudinary.com/p7gmqfec/image/upload/v1796298780/edulearn/avatars/ylu3cab0cjglqmvp4mrv.png', NULL, NULL, NULL, NULL, 'active', NULL, '2026-12-03 09:28:15', 0, NULL, '2026-12-02 08:06:36', '2026-12-03 12:28:15', NULL),
(9, 1, 'fikadustud@example.com', NULL, '$2b$12$IGiokrTWw9Y9n26cj/ISWu4IeXCQOPFvusZT8yUvN4e6zuqwFAPO.', 'Fikadu', 'Fikir', 'Fike F', NULL, NULL, NULL, NULL, NULL, 'active', '2026-12-02 05:43:21', '2026-12-03 09:46:44', 0, NULL, '2026-12-02 08:42:40', '2026-12-03 12:46:44', NULL),
(10, 1, 'sisaystud3@example.com', NULL, '$2b$12$It1WQ51/lBFMJa1X3a.tKebnk.slc8wkvbO/HuTkx7DICxEZMtm7C', 'Sisay', 'Fikir', 'Sis F', NULL, NULL, NULL, NULL, NULL, 'active', '2026-12-02 08:11:28', '2026-12-03 09:49:25', 0, NULL, '2026-12-02 11:10:43', '2026-12-03 12:49:25', NULL),
(11, 1, 'teststudent@example.com', NULL, '$2b$12$3EHQ8A8/RK64bUyWsIYQ5e5/g19en.2cw8HdBfipjXERI.PcVumc6', 'Test', 'Student', NULL, NULL, NULL, NULL, NULL, NULL, 'active', '2026-12-02 20:59:28', NULL, 0, NULL, '2026-12-02 23:58:31', '2026-12-02 23:59:28', NULL),
(14, 1, 'testystudent@example.com', NULL, '$2b$12$3ZOxAXijY7yndcIMxxz8Je874p6DkF80FZZS1RGkuQs25OCaczng6', 'Tyest', 'Sytudent', NULL, NULL, NULL, NULL, NULL, NULL, 'pending', NULL, NULL, 0, NULL, '2026-12-06 18:37:19', '2026-12-06 18:37:19', NULL),
(15, 1, 'student@edulearn.com', NULL, '$2b$12$q7xtdR92qQjVJ0lCyfPK8efO43jBFCgm63QMH8VmPtmdKtyj7RTX.', 'Fikadu', 'Student', 'Fikadu Student', 'https://res.cloudinary.com/p7gmqfec/image/upload/v1796967927/edulearn/avatars/amvvkm1lls6xde2r5kzk.jpg', 'edulearn/avatars/amvvkm1lls6xde2r5kzk', 'image', 'upload', 'i am student', 'active', '2026-12-10 08:54:42', '2026-12-16 06:50:59', 0, NULL, '2026-12-10 11:54:42', '2026-12-16 09:50:59', NULL),
(16, 2, 'instructor@edulearn.com', NULL, '$2b$12$AVjRO0fWoQ9Dt90DYpeBu.8eLmskCkIr2404nMNRs/DiU0ezJ56sG', 'Selam', 'Instructor', 'Selam Instructor', 'https://res.cloudinary.com/p7gmqfec/image/upload/v1797052755/edulearn/avatars/zci9wjtyusib6gwah6sb.jpg', 'edulearn/avatars/zci9wjtyusib6gwah6sb', 'image', 'upload', 'Senior software instructor teaching HTML, CSS, JavaScript, React, and MySQL.', 'active', '2026-12-10 08:54:42', '2026-12-16 05:30:53', 0, NULL, '2026-12-10 11:54:42', '2026-12-16 08:30:53', NULL),
(17, 3, 'admin@edulearn.com', NULL, '$2b$12$AVjRO0fWoQ9Dt90DYpeBu.8eLmskCkIr2404nMNRs/DiU0ezJ56sG', 'Admin', 'User', 'Admin User', NULL, 'edulearn/avatars/iujygpowws4bcrtx9gwe', 'image', 'upload', 'EduLearn platform administrator.', 'active', '2026-12-10 08:54:42', '2026-12-16 09:32:32', 0, NULL, '2026-12-10 11:54:42', '2026-12-16 12:32:32', NULL),
(22, 1, 'isew216@gmail.com', NULL, '$2b$12$cREc4/DUYfbmFP2LvXTM4eiSmYkRpbipToztceWH7CjtnQD.Fbkma', 'besifat', 'besfat', 'besifat besfat', NULL, NULL, NULL, NULL, NULL, 'active', '2026-12-15 18:31:21', NULL, 0, NULL, '2026-12-15 21:31:16', '2026-12-15 21:31:21', NULL),
(24, 1, 'abene16@gmail.com', NULL, '$2b$12$.bMnD2jmxnVvt88Yj8zxZucYZWPSbjWb3U/StfCjqZ2.or2HDjs9S', 'Abeje', 'Zemene', 'Abeje Zemene', NULL, NULL, NULL, NULL, NULL, 'pending', NULL, NULL, 0, NULL, '2026-12-15 22:27:40', '2026-12-15 22:27:40', NULL),
(28, 1, 'abejezemene16@gmail.com', NULL, '$2b$12$Ip1kogc/pUfW0679TX5BzelUQSyqdlkc9/XyBsymrQXHoTF284Yh6', 'Abeje', 'Zemene', 'Abeje Zemene', NULL, 'edulearn/avatars/si4xngoj3g2escwa1set', 'image', 'upload', NULL, 'active', '2026-12-16 07:47:18', '2026-12-16 07:46:40', 0, NULL, '2026-12-16 10:46:40', '2026-12-16 11:23:12', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `user_sessions`
--

CREATE TABLE `user_sessions` (
  `session_id` bigint(20) UNSIGNED NOT NULL,
  `user_id` bigint(20) UNSIGNED NOT NULL,
  `token_hash` char(64) NOT NULL COMMENT 'SHA-256 hex of the session token',
  `ip_address` varchar(45) DEFAULT NULL,
  `user_agent` varchar(500) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `expires_at` datetime NOT NULL,
  `revoked_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `user_sessions`
--

INSERT INTO `user_sessions` (`session_id`, `user_id`, `token_hash`, `ip_address`, `user_agent`, `created_at`, `expires_at`, `revoked_at`) VALUES
(1, 5, '446e756fab547fb199f6f73026812a4e0b0ac4c847b4b503e3903ec505322dc2', '::1', 'curl/8.21.0', '2026-12-01 23:00:10', '2026-12-02 01:00:10', '2026-12-01 20:04:00'),
(2, 6, '80ba33c0f80c4fe8fcda3b27a969234c78bd5120c313ec4995c38cd42ffb4470', '::1', 'PostmanRuntime/2.11.2', '2026-12-02 07:21:24', '2026-12-02 09:21:24', '2026-12-02 04:28:19'),
(3, 6, 'ed33d43842d5e62733463849836a713c474c9812577b9e8993a85a95e2a8d821', '::1', 'PostmanRuntime/2.11.2', '2026-12-02 07:55:52', '2026-12-02 09:55:52', '2026-12-02 07:57:48'),
(4, 7, 'ff9aee72f9adb3b2d65216dbd71958720bde35daacd42865452d745309184b2c', '::1', 'PostmanRuntime/2.11.2', '2026-12-02 08:09:41', '2026-12-02 10:09:41', NULL),
(5, 9, 'c2dbd1fefdbae9ca18d60845c7b3d8ddad792e2623cc16ca0568aea7b69a4784', '::1', 'PostmanRuntime/2.11.2', '2026-12-02 08:44:08', '2026-12-02 10:44:08', NULL),
(6, 7, '0261b2ab2d0aa7e546d8be46a3c93eab988dd0e2d66aea6daf5c09e69ec0e8e4', '::1', 'PostmanRuntime/2.11.2', '2026-12-02 10:42:47', '2026-12-02 12:42:47', NULL),
(7, 9, 'a0c08bee7a9b14be869e89398e7a040c8175d4e6842213bf3cbbfb8f9df713fd', '::1', 'PostmanRuntime/2.11.2', '2026-12-02 10:44:35', '2026-12-02 12:44:35', NULL),
(8, 7, '197819ed7d7c04b5558f8ab28356069bb97308b1b79000a019382959d224b105', '::1', 'PostmanRuntime/2.11.2', '2026-12-02 10:56:35', '2026-12-02 12:56:35', NULL),
(9, 7, 'f640523af4f65d0bc854a82bfb1ddb14347e2d9d8b72c472ceddf26579db65fa', '::1', 'PostmanRuntime/2.11.2', '2026-12-02 11:00:23', '2026-12-02 13:00:23', NULL),
(10, 7, '9b505cba1d6ce9a8578bcf080d2363e0ac94d4507dd1b1ec4239c53c9698f534', '::1', 'PostmanRuntime/2.11.2', '2026-12-02 11:04:53', '2026-12-02 13:04:53', NULL),
(11, 10, '8225a147fce0da6a73f49253174559af17aa49e5b3ac3fb8c791d6c739f41f52', '::1', 'PostmanRuntime/2.11.2', '2026-12-02 11:13:05', '2026-12-02 13:13:05', NULL),
(12, 10, '080a9378393ccbdffef44462d03bc76f0b8c484d72145c2ed5725295813158fc', '::1', 'PostmanRuntime/2.11.2', '2026-12-02 11:13:07', '2026-12-02 13:13:07', NULL),
(13, 7, '900390db2f6fd4a11dd578ade44e02bad702cffd5a85332fc00f07edb5c2b323', '::1', 'PostmanRuntime/2.11.2', '2026-12-02 11:46:44', '2026-12-02 13:46:44', NULL),
(14, 10, '5c587c2177818498a5e78b30ce6cf5bcceadcd56ed782eba29435f321acfd8a0', '::1', 'PostmanRuntime/2.11.2', '2026-12-02 11:55:42', '2026-12-02 13:55:42', NULL),
(15, 7, '148b072b31da90ab0cd45c94984f0049610b5f3e9dcfc8efa5f4898ea8dc04e4', '::1', 'PostmanRuntime/2.11.2', '2026-12-02 12:10:06', '2026-12-02 14:10:06', NULL),
(16, 10, '9674db4b09cd753d53bc95879d0be09f51d51644411fa054fa87119397fd2c56', '::1', 'PostmanRuntime/2.11.2', '2026-12-02 12:15:12', '2026-12-02 14:15:12', NULL),
(17, 10, '2e2e1194ce3883973c697bf9665d17068c8f5edbeeebfa488f91f2513e5cd2c5', '::1', 'PostmanRuntime/2.11.2', '2026-12-02 12:25:53', '2026-12-02 14:25:53', NULL),
(18, 7, '19e8289393daff3e31a1bd7b3194d946b7ca5abaaca6da8a45982b39fdc1a178', '::1', 'PostmanRuntime/2.11.2', '2026-12-02 12:29:35', '2026-12-02 14:29:35', NULL),
(19, 10, '24841eeea6e82abeff62eac693090667bcf9e37415d84311fedf848747f528cf', '::1', 'PostmanRuntime/2.11.2', '2026-12-02 12:31:07', '2026-12-02 14:31:07', NULL),
(20, 7, 'ec1544a1714e4e3a0031b4ca3e3fa1a177cb7ea2f9ccbe642c92986ad6e5167e', '::1', 'PostmanRuntime/2.11.2', '2026-12-02 12:36:50', '2026-12-02 14:36:50', NULL),
(21, 7, '25b1f8476aaf68b71bd6cb6143a653f6bde4eacc7eeeafa7ff012af6e640a028', '::1', 'PostmanRuntime/2.11.2', '2026-12-02 12:36:54', '2026-12-02 14:36:54', NULL),
(22, 10, '7d76963c77022fdbdce254270f478b3e13e6952844d71db2963c503dc177dde2', '::1', 'PostmanRuntime/2.11.2', '2026-12-02 22:43:58', '2026-12-03 00:43:58', NULL),
(23, 7, '0e6b41cf39e8dc5ee95c0f1535d8244702c6896acf8b3e3054af3646935f0101', '::1', 'PostmanRuntime/2.18.0', '2026-12-03 10:36:00', '2026-12-03 12:36:00', NULL),
(24, 7, '7e83d6836d301b3d189a7f6078c35d3ac68ca06b91387b92e4c5d3225041eb04', '::1', 'PostmanRuntime/2.18.0', '2026-12-03 11:00:13', '2026-12-03 13:00:13', NULL),
(25, 7, '94b5195bba21eecf25c5a8f8b76c8bc5d76e77b3bb3b69fb6186d8775fb18285', '::1', 'PostmanRuntime/2.18.0', '2026-12-03 11:13:28', '2026-12-03 13:13:28', NULL),
(26, 7, 'b02c822a9a3d7bf34d965d2cf8728dfd69bb33dfd82035697778df68f801206e', '::1', 'PostmanRuntime/2.18.0', '2026-12-03 11:34:46', '2026-12-03 13:34:46', NULL),
(27, 7, '42c5f1923b1754c5b11f6dc4274967230a3f4fdc04075c7877e7acc0edce5933', '::1', 'PostmanRuntime/2.18.0', '2026-12-03 12:01:23', '2026-12-03 14:01:23', NULL),
(28, 10, '1131003c5badf09f6f32b6c0a1b0d2eb55c0f47d82f1fae1f724ab49cd92017c', '::1', 'PostmanRuntime/2.18.0', '2026-12-03 12:23:38', '2026-12-03 14:23:38', NULL),
(29, 7, '66792868a3575b92e7f3a6f6ab6a83ca37e4b3b4a42edd54980ce7aaeaf7a9e2', '::1', 'PostmanRuntime/7.57.0', '2026-12-03 12:28:15', '2026-12-03 14:28:15', NULL),
(30, 9, '4d729103344751c72d935db99beb9211afcc04ccacf18558440b2811eab759ca', '::1', 'PostmanRuntime/2.18.0', '2026-12-03 12:46:44', '2026-12-03 14:46:44', NULL),
(31, 10, 'c13530c3b5f8b42814ebcb8148082a3e5a7b4bc88a1957ad241929a933e70cdc', '::1', 'PostmanRuntime/2.18.0', '2026-12-03 12:49:25', '2026-12-03 14:49:25', NULL),
(32, 15, '1a6e3f4773f8a30416be54fd151edad59362275df41ced33561c94cfa70abb12', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-10 11:57:11', '2026-12-10 13:57:11', '2026-12-10 08:57:57'),
(33, 16, '1fcb74b9d11d04750bd6dcb7b061c76c02ac2312049b45896fc18cb89e2a97f6', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-10 11:58:17', '2026-12-10 13:58:17', '2026-12-10 08:58:34'),
(34, 16, '5c1ce231038110404372480f4aac2a28c959b24f1df5293a797371688eaa261d', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-10 11:59:43', '2026-12-10 13:59:43', '2026-12-10 08:59:50'),
(35, 17, '99faf2c96f7096b09057b6b5b5332fb49fc14e329b7ceb2158029104213d6372', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-10 12:00:28', '2026-12-10 14:00:28', '2026-12-10 09:15:43'),
(36, 16, 'df71bd7026ab646df02c3c1322f7a83cf426a34436319d5372ae58c275af8cec', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-10 12:39:32', '2026-12-10 14:39:32', NULL),
(37, 15, '8018745bad28e6dc272de11ef3eee0b0b75b4eb403039a7969c0712e394272b7', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-11 05:16:52', '2026-12-11 07:16:52', '2026-12-11 05:02:03'),
(38, 15, 'd6c65b807a0d5977ce6fc24e0d6b76cadaf2ecc0bb09bc3d7aeeadb2e5fbe699', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-11 06:25:10', '2026-12-11 08:25:10', '2026-12-11 05:02:03'),
(39, 15, '0171e7f8ddd03a9bf3588066aa5ee9d5009d217a085ae809b799bbba2467a41c', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-11 06:37:40', '2026-12-11 08:37:40', '2026-12-11 05:02:03'),
(40, 15, 'ab59a28796384723c5531ab667a09ac1d85a71ce47885e1966049dc5bb6bd11a', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-11 06:39:33', '2026-12-11 08:39:33', '2026-12-11 05:02:03'),
(41, 15, '81777b7fe31a0879a2bd06a0a3a7a027e2634800bb3caf65603dfbb2c977a9c8', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-11 06:53:25', '2026-12-11 08:53:25', '2026-12-11 05:02:03'),
(42, 15, 'd65aaaab77aa9a27eccccd8b0662980e7a38a2f65890b3b9a888c960827cfcf3', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-11 07:02:04', '2026-12-11 09:02:04', '2026-12-11 05:02:03'),
(43, 15, '86f74ece98661f8a9a9c145dbaed32e7f5694bf83b897dccebd25d2bd239761d', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-11 07:18:04', '2026-12-11 09:18:04', '2026-12-11 05:02:03'),
(44, 16, '9a5d94a092eb13054fb397bab4848227c1d1f3cb2c99297f9c86e98ae159974e', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-11 07:31:44', '2026-12-11 09:31:44', NULL),
(45, 15, '470a7c3723437efda797db477b02c7c4492f63eb63a02975b5ecc71d55a09472', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-11 07:44:29', '2026-12-11 09:44:29', '2026-12-11 05:02:03'),
(46, 17, '4d5ca7e5689f79cef80fc361859188d6949b87b5a1edeeba1e0e55527fa1f38d', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-11 07:58:35', '2026-12-11 09:58:35', NULL),
(47, 15, '9487156fb9ad9032b71f5ed9e93e04dfa7eb31b019a417262994688b265b151a', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-11 08:20:35', '2026-12-11 10:20:35', '2026-12-11 05:21:25'),
(48, 17, 'c65755e33bdedf7a374a67a416292696660d00e81501056da7ad6f2f67187630', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-11 08:21:12', '2026-12-11 10:21:12', NULL),
(49, 15, '7e51a975eff08d84ad8d90d6fe1c49b2108e8f480cebad7eb561d82b046a15ca', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-11 08:22:18', '2026-12-11 10:22:18', NULL),
(50, 17, '3483661b62da05762bb9504e16f22485b381ecd0fa218d7c7e52cf9540e00729', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-11 08:35:23', '2026-12-11 10:35:23', NULL),
(51, 16, '8b2f602c34e48c12c2b92353833a3b0f53de358864eab87ae19382f7b92a45d2', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-11 08:37:31', '2026-12-11 10:37:31', NULL),
(52, 15, '04b3a7a13238d06b41af3897de6b634137d6ee619d7ea7128e0266bf6bc14405', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-11 08:39:04', '2026-12-11 10:39:04', '2026-12-11 06:08:07'),
(53, 17, '95d866ae6c1e200133f731707c66a03d0bd414af7778a6a165c1f6b341f74fd1', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-11 09:09:25', '2026-12-11 11:09:25', NULL),
(54, 15, '3d9f1760c56ddcbd8d1f53f045fe38417cea8f09f527bd2922fb2a65ed3536be', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-12 05:14:49', '2026-12-12 07:14:49', NULL),
(55, 16, '1e648db81091a09d0870e230c49f38e9fcaf4a8ff238d39886d3077a993c5d79', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-12 05:16:49', '2026-12-12 07:16:49', NULL),
(56, 17, '7fdf319a88dfcf69346d740a4191f2c774655ebcb5e53279f04ff35f1d776a08', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-12 05:50:00', '2026-12-12 07:50:00', NULL),
(57, 15, '5240c2864cc91d7c09d21be6feb397d1df2206b1f046d9b9bc2d4eccd5f54a73', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-12 07:00:52', '2026-12-12 09:00:52', NULL),
(58, 17, '1942f2c2ddcb3fbf2c0755d0a9bc33e5ea0ababa0c993bb8dd4a941ad3f478bb', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-12 07:02:46', '2026-12-12 09:02:46', NULL),
(59, 17, 'b0886faa4b3e8b840877c86e47d7483622e2e3ad980392bab01002f36c0df23f', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-12 07:04:57', '2026-12-12 09:04:57', NULL),
(60, 17, 'f326c34d42aa31da23287dd3205dafbb5f81e110b116c81ff7e235d237d8378b', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-12 11:12:02', '2026-12-12 13:12:02', NULL),
(61, 17, 'e1d036c7827e7ed2aabc8e8c90f39dafa12b6882f159361deb6e3fda02273e13', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-12 16:03:49', '2026-12-12 18:03:49', NULL),
(62, 17, '80f4578dbf4be6df4e50c21c37126e7772bd53427ff1bc539b2f524370177631', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-12 17:03:34', '2026-12-12 19:03:34', '2026-12-12 14:45:05'),
(63, 15, 'cd6138d874b6a064608ba5875933f9ceb04dbf2e6e986cf0b06706ecefec8175', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-12 17:45:55', '2026-12-12 19:45:55', NULL),
(64, 15, '14bbaaf3ec67dbbc9567dd1d7df3ec768fb42a875b4b006779395fca562cb0a7', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-12 23:45:19', '2026-12-13 01:45:19', '2026-12-12 22:01:20'),
(65, 15, '970d2f05574d862bc858fe46ac955d34626e5808be6adbfb25430ab02dcc9c91', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-13 01:22:19', '2026-12-13 03:22:19', '2026-12-12 22:23:38'),
(66, 17, '992df497c95a8f03baf939857080fba4223b0bfb8cfe21688af613cb4281bcf8', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-13 01:24:38', '2026-12-13 03:24:38', NULL),
(67, 15, 'c111d394791c1c361e15ae2afaa37789e95835867036e0d8551c9a13cb5ab33d', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-13 23:41:13', '2026-12-14 01:41:12', NULL),
(68, 15, '44f2dcff368c3a94ff5fb177dc25da4874e7c1bb5432fc488f2d45a0d96fbf51', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-14 05:40:14', '2026-12-14 07:40:14', '2026-12-14 03:06:21'),
(69, 17, '5e4e148a8878c89140bc1cd627bfb875bb3ea6c1568b151d34e3d1ebcffa71dc', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-14 06:06:47', '2026-12-14 08:06:47', '2026-12-14 03:17:57'),
(70, 17, '489a05a83d433a669dca108539f6d3993dfea057d9432a3d86322caf24742c26', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-14 06:20:07', '2026-12-14 08:20:07', '2026-12-14 03:23:09'),
(71, 16, 'dc8654bce0c4c6179d97089928ba9698e8b9f36b79bfa14ab3d4548a7a6a0468', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-14 06:23:47', '2026-12-14 08:23:47', NULL),
(74, 15, '30c9fd0e58b0869163bff7bd3a43ea19cecc9df8c3600e85b3d6d04722b2de51', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-14 10:16:46', '2026-12-14 12:16:45', '2026-12-14 07:19:10'),
(75, 17, '7b4a328e99e2a49fdbe903d62246655d88d15fc179f5d94c2798dd6e216a0f18', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-14 10:20:23', '2026-12-14 12:20:23', '2026-12-14 07:22:56'),
(76, 15, 'b0e8c0da65212746d318dd5dee7e911366aaf02a9f5c6d8c9464463f40ae4080', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-14 10:24:12', '2026-12-14 12:24:12', NULL),
(77, 15, 'afc756684006eae2f1db9909221759ab4dc7c58bc66a8377574624f767be49e2', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-14 12:44:10', '2026-12-14 14:44:10', '2026-12-14 10:37:54'),
(78, 15, '4f96186ef52ea4a9812f4ec58c78cf9d988d68d2d3d5446e33d170cfa6a1b889', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-14 19:47:23', '2026-12-14 21:47:22', '2026-12-14 17:02:03'),
(79, 17, '432ccca8a67f83d93ed81abe369cc4a65f0fd5d3447cce86b2c3f488b66dd116', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-14 20:02:20', '2026-12-14 22:02:20', '2026-12-14 17:06:33'),
(80, 16, '87ad73768491c8700f4ef40f0796d3cfa3c25bc82e31bbd290adf94046670c82', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-14 20:07:18', '2026-12-14 22:07:18', '2026-12-14 17:09:41'),
(81, 15, '9ef0d3d1214bab273dd099af2a8cf34cdb1e5369dd5ab859bc08cb594a288089', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-14 20:09:58', '2026-12-14 22:09:58', NULL),
(82, 15, 'cd46883b3deb6460ea4ec8c729a3ce7762dd98a8b39aff651b402e2340205fb5', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36', '2026-12-15 21:49:17', '2026-12-15 23:49:17', '2026-12-15 18:53:05'),
(91, 17, '14f07de04a5b7406b625f70064dd95184992a85604359236053bd6fb247797cf', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36', '2026-12-16 08:05:58', '2026-12-16 10:05:58', '2026-12-16 05:30:30'),
(92, 16, 'a2b2660d5ba2b8b57319cca0aee1a5ff064d662c77636ecf3ee5c4994b308ff0', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36', '2026-12-16 08:30:53', '2026-12-16 10:30:53', '2026-12-16 06:16:02'),
(93, 17, '3fc201227eaa7a66c697be85c533284c38ea3a89c15085a9152b9c2ad85fd938', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36', '2026-12-16 09:16:25', '2026-12-16 11:16:25', '2026-12-16 06:32:40'),
(94, 15, 'f0819f57c8b93db0d5cfe8f6be880a4d7bf7a22ed10cc32b1ca6d5455e77015c', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36', '2026-12-16 09:32:58', '2026-12-16 11:32:58', '2026-12-16 06:50:22'),
(95, 15, '9f06da568da507be15c671be885db4f2f4fff8d9622d372f1ba2d5d8c02e6e6f', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36', '2026-12-16 09:50:59', '2026-12-16 11:50:59', '2026-12-16 06:51:18'),
(97, 28, '3e3a6ea9bcaeacd55f7de9ff4c73069a74d7a5ed42b47bb156ae78758277ba7d', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36', '2026-12-16 10:46:40', '2026-12-16 12:46:40', '2026-12-16 08:29:59'),
(98, 17, 'ab27903c185c6081f2521205d4e76bd65ea582d34a7bff60682bc57c8917a502', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36', '2026-12-16 11:30:35', '2026-12-16 13:30:35', '2026-12-16 09:18:01'),
(99, 17, 'a1c9ac0cab5149494cad4fe22254bd263b897a335215271e3ef29225bec90a77', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36', '2026-12-16 12:32:32', '2026-12-16 14:32:32', NULL);

--
-- Indexes for dumped tables
--

--
-- Indexes for table `ai_conversations`
--
ALTER TABLE `ai_conversations`
  ADD PRIMARY KEY (`conversation_id`),
  ADD KEY `idx_ai_conv_user_updated` (`user_id`,`is_pinned`,`updated_at`),
  ADD KEY `idx_ai_conv_context` (`user_id`,`mode`,`lesson_id`,`exercise_id`);

--
-- Indexes for table `ai_messages`
--
ALTER TABLE `ai_messages`
  ADD PRIMARY KEY (`message_id`),
  ADD KEY `idx_ai_msg_conv_id` (`conversation_id`,`message_id`);

--
-- Indexes for table `ai_usage_logs`
--
ALTER TABLE `ai_usage_logs`
  ADD PRIMARY KEY (`usage_id`),
  ADD KEY `idx_ai_usage_user_date` (`user_id`,`created_at`),
  ADD KEY `idx_ai_usage_mode` (`mode`);

--
-- Indexes for table `audit_logs`
--
ALTER TABLE `audit_logs`
  ADD PRIMARY KEY (`log_id`),
  ADD KEY `idx_audit_logs_actor` (`actor_user_id`),
  ADD KEY `idx_audit_logs_entity` (`entity_type`,`entity_id`),
  ADD KEY `idx_audit_logs_created` (`created_at`);

--
-- Indexes for table `categories`
--
ALTER TABLE `categories`
  ADD PRIMARY KEY (`category_id`),
  ADD UNIQUE KEY `uq_categories_slug` (`slug`),
  ADD UNIQUE KEY `uq_categories_parent_name` (`parent_category_id`,`name`);

--
-- Indexes for table `certificates`
--
ALTER TABLE `certificates`
  ADD PRIMARY KEY (`certificate_id`),
  ADD UNIQUE KEY `uq_certificates_enrollment` (`enrollment_id`),
  ADD UNIQUE KEY `uq_certificates_code` (`verification_code`),
  ADD KEY `idx_certificates_student` (`student_id`),
  ADD KEY `idx_certificates_course` (`course_id`);

--
-- Indexes for table `content_reports`
--
ALTER TABLE `content_reports`
  ADD PRIMARY KEY (`report_id`),
  ADD KEY `idx_content_reports_status` (`status`),
  ADD KEY `idx_content_reports_target` (`target_type`,`target_id`),
  ADD KEY `idx_content_reports_reporter` (`reporter_id`),
  ADD KEY `idx_content_reports_resolver` (`resolved_by`);

--
-- Indexes for table `courses`
--
ALTER TABLE `courses`
  ADD PRIMARY KEY (`course_id`),
  ADD UNIQUE KEY `uq_courses_slug` (`slug`),
  ADD KEY `idx_courses_instructor` (`instructor_id`),
  ADD KEY `idx_courses_category` (`category_id`),
  ADD KEY `idx_courses_status` (`status`);
ALTER TABLE `courses` ADD FULLTEXT KEY `ft_courses_search` (`title`,`short_description`);

--
-- Indexes for table `course_objectives`
--
ALTER TABLE `course_objectives`
  ADD PRIMARY KEY (`objective_id`),
  ADD KEY `idx_course_objectives_course` (`course_id`,`position`);

--
-- Indexes for table `course_reviews`
--
ALTER TABLE `course_reviews`
  ADD PRIMARY KEY (`review_id`),
  ADD UNIQUE KEY `uq_course_reviews_course_student` (`course_id`,`student_id`),
  ADD KEY `idx_course_reviews_student` (`student_id`),
  ADD KEY `idx_course_reviews_enrollment` (`enrollment_id`);

--
-- Indexes for table `email_verification_tokens`
--
ALTER TABLE `email_verification_tokens`
  ADD PRIMARY KEY (`verification_id`),
  ADD UNIQUE KEY `uq_email_verification_token` (`token_hash`),
  ADD KEY `idx_email_verification_user` (`user_id`);

--
-- Indexes for table `enrollments`
--
ALTER TABLE `enrollments`
  ADD PRIMARY KEY (`enrollment_id`),
  ADD UNIQUE KEY `uq_enrollments_course_student` (`course_id`,`student_id`),
  ADD KEY `idx_enrollments_student` (`student_id`),
  ADD KEY `idx_enrollments_last_lesson` (`last_lesson_id`);

--
-- Indexes for table `exercises`
--
ALTER TABLE `exercises`
  ADD PRIMARY KEY (`exercise_id`),
  ADD KEY `idx_exercises_lesson` (`lesson_id`,`position`);
ALTER TABLE `exercises` ADD FULLTEXT KEY `ft_exercises_search` (`title`);

--
-- Indexes for table `exercise_submissions`
--
ALTER TABLE `exercise_submissions`
  ADD PRIMARY KEY (`submission_id`),
  ADD UNIQUE KEY `uq_exercise_submission_attempt` (`exercise_id`,`student_id`,`attempt_number`),
  ADD KEY `idx_exercise_submissions_student` (`student_id`),
  ADD KEY `idx_exercise_submissions_enrollment` (`enrollment_id`),
  ADD KEY `idx_exercise_submissions_queue` (`status`,`claimed_at`,`submitted_at`);

--
-- Indexes for table `exercise_test_cases`
--
ALTER TABLE `exercise_test_cases`
  ADD PRIMARY KEY (`test_case_id`),
  ADD KEY `idx_exercise_test_cases_exercise` (`exercise_id`,`position`);

--
-- Indexes for table `lessons`
--
ALTER TABLE `lessons`
  ADD PRIMARY KEY (`lesson_id`),
  ADD KEY `idx_lessons_module_position` (`module_id`,`position`);
ALTER TABLE `lessons` ADD FULLTEXT KEY `ft_lessons_search` (`title`);

--
-- Indexes for table `lesson_code_examples`
--
ALTER TABLE `lesson_code_examples`
  ADD PRIMARY KEY (`example_id`),
  ADD KEY `idx_lesson_code_examples_lesson` (`lesson_id`,`position`);

--
-- Indexes for table `lesson_materials`
--
ALTER TABLE `lesson_materials`
  ADD PRIMARY KEY (`material_id`),
  ADD KEY `idx_lesson_materials_lesson` (`lesson_id`,`position`);

--
-- Indexes for table `lesson_progress`
--
ALTER TABLE `lesson_progress`
  ADD PRIMARY KEY (`enrollment_id`,`lesson_id`),
  ADD KEY `idx_lesson_progress_lesson` (`lesson_id`);

--
-- Indexes for table `modules`
--
ALTER TABLE `modules`
  ADD PRIMARY KEY (`module_id`),
  ADD KEY `idx_modules_course_position` (`course_id`,`position`);

--
-- Indexes for table `password_reset_tokens`
--
ALTER TABLE `password_reset_tokens`
  ADD PRIMARY KEY (`reset_id`),
  ADD UNIQUE KEY `uq_password_reset_token` (`token_hash`),
  ADD KEY `idx_password_reset_user` (`user_id`);

--
-- Indexes for table `permissions`
--
ALTER TABLE `permissions`
  ADD PRIMARY KEY (`permission_id`),
  ADD UNIQUE KEY `uq_permissions_key` (`permission_key`);

--
-- Indexes for table `platform_settings`
--
ALTER TABLE `platform_settings`
  ADD PRIMARY KEY (`setting_key`),
  ADD KEY `idx_platform_settings_updated_by` (`updated_by`);

--
-- Indexes for table `quizzes`
--
ALTER TABLE `quizzes`
  ADD PRIMARY KEY (`quiz_id`),
  ADD KEY `idx_quizzes_course` (`course_id`),
  ADD KEY `idx_quizzes_lesson` (`lesson_id`);

--
-- Indexes for table `quiz_answer_selected_options`
--
ALTER TABLE `quiz_answer_selected_options`
  ADD PRIMARY KEY (`answer_id`,`option_id`),
  ADD KEY `idx_quiz_selected_option` (`option_id`);

--
-- Indexes for table `quiz_attempts`
--
ALTER TABLE `quiz_attempts`
  ADD PRIMARY KEY (`attempt_id`),
  ADD UNIQUE KEY `uq_quiz_attempt_number` (`quiz_id`,`student_id`,`attempt_number`),
  ADD KEY `idx_quiz_attempts_student` (`student_id`),
  ADD KEY `idx_quiz_attempts_enrollment` (`enrollment_id`);

--
-- Indexes for table `quiz_attempt_answers`
--
ALTER TABLE `quiz_attempt_answers`
  ADD PRIMARY KEY (`answer_id`),
  ADD UNIQUE KEY `uq_attempt_question` (`attempt_id`,`question_id`),
  ADD KEY `idx_quiz_attempt_answers_question` (`question_id`);

--
-- Indexes for table `quiz_options`
--
ALTER TABLE `quiz_options`
  ADD PRIMARY KEY (`option_id`),
  ADD KEY `idx_quiz_options_question` (`question_id`,`position`);

--
-- Indexes for table `quiz_questions`
--
ALTER TABLE `quiz_questions`
  ADD PRIMARY KEY (`question_id`),
  ADD KEY `idx_quiz_questions_quiz` (`quiz_id`,`position`);

--
-- Indexes for table `roles`
--
ALTER TABLE `roles`
  ADD PRIMARY KEY (`role_id`),
  ADD UNIQUE KEY `uq_roles_role_key` (`role_key`),
  ADD UNIQUE KEY `uq_roles_role_name` (`role_name`);

--
-- Indexes for table `role_permissions`
--
ALTER TABLE `role_permissions`
  ADD PRIMARY KEY (`role_id`,`permission_id`),
  ADD KEY `idx_role_permissions_permission` (`permission_id`);

--
-- Indexes for table `submission_test_results`
--
ALTER TABLE `submission_test_results`
  ADD PRIMARY KEY (`result_id`),
  ADD UNIQUE KEY `uq_submission_test` (`submission_id`,`test_case_id`),
  ADD KEY `idx_submission_test_results_case` (`test_case_id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`user_id`),
  ADD UNIQUE KEY `uq_users_email` (`email`),
  ADD UNIQUE KEY `uq_users_google_id` (`google_id`),
  ADD KEY `idx_users_role` (`role_id`),
  ADD KEY `idx_users_status` (`status`);

--
-- Indexes for table `user_sessions`
--
ALTER TABLE `user_sessions`
  ADD PRIMARY KEY (`session_id`),
  ADD UNIQUE KEY `uq_user_sessions_token` (`token_hash`),
  ADD KEY `idx_user_sessions_user` (`user_id`),
  ADD KEY `idx_user_sessions_expires` (`expires_at`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `ai_conversations`
--
ALTER TABLE `ai_conversations`
  MODIFY `conversation_id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `ai_messages`
--
ALTER TABLE `ai_messages`
  MODIFY `message_id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=25;

--
-- AUTO_INCREMENT for table `ai_usage_logs`
--
ALTER TABLE `ai_usage_logs`
  MODIFY `usage_id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=19;

--
-- AUTO_INCREMENT for table `audit_logs`
--
ALTER TABLE `audit_logs`
  MODIFY `log_id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=41;

--
-- AUTO_INCREMENT for table `categories`
--
ALTER TABLE `categories`
  MODIFY `category_id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `certificates`
--
ALTER TABLE `certificates`
  MODIFY `certificate_id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `content_reports`
--
ALTER TABLE `content_reports`
  MODIFY `report_id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `courses`
--
ALTER TABLE `courses`
  MODIFY `course_id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `course_objectives`
--
ALTER TABLE `course_objectives`
  MODIFY `objective_id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=9;

--
-- AUTO_INCREMENT for table `course_reviews`
--
ALTER TABLE `course_reviews`
  MODIFY `review_id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `email_verification_tokens`
--
ALTER TABLE `email_verification_tokens`
  MODIFY `verification_id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=25;

--
-- AUTO_INCREMENT for table `enrollments`
--
ALTER TABLE `enrollments`
  MODIFY `enrollment_id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `exercises`
--
ALTER TABLE `exercises`
  MODIFY `exercise_id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `exercise_submissions`
--
ALTER TABLE `exercise_submissions`
  MODIFY `submission_id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `exercise_test_cases`
--
ALTER TABLE `exercise_test_cases`
  MODIFY `test_case_id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `lessons`
--
ALTER TABLE `lessons`
  MODIFY `lesson_id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=26;

--
-- AUTO_INCREMENT for table `lesson_code_examples`
--
ALTER TABLE `lesson_code_examples`
  MODIFY `example_id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `lesson_materials`
--
ALTER TABLE `lesson_materials`
  MODIFY `material_id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `modules`
--
ALTER TABLE `modules`
  MODIFY `module_id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=13;

--
-- AUTO_INCREMENT for table `password_reset_tokens`
--
ALTER TABLE `password_reset_tokens`
  MODIFY `reset_id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT for table `permissions`
--
ALTER TABLE `permissions`
  MODIFY `permission_id` smallint(5) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=22;

--
-- AUTO_INCREMENT for table `quizzes`
--
ALTER TABLE `quizzes`
  MODIFY `quiz_id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `quiz_attempts`
--
ALTER TABLE `quiz_attempts`
  MODIFY `attempt_id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `quiz_attempt_answers`
--
ALTER TABLE `quiz_attempt_answers`
  MODIFY `answer_id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=9;

--
-- AUTO_INCREMENT for table `quiz_options`
--
ALTER TABLE `quiz_options`
  MODIFY `option_id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=23;

--
-- AUTO_INCREMENT for table `quiz_questions`
--
ALTER TABLE `quiz_questions`
  MODIFY `question_id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `roles`
--
ALTER TABLE `roles`
  MODIFY `role_id` smallint(5) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `submission_test_results`
--
ALTER TABLE `submission_test_results`
  MODIFY `result_id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `user_id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=29;

--
-- AUTO_INCREMENT for table `user_sessions`
--
ALTER TABLE `user_sessions`
  MODIFY `session_id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=100;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `ai_conversations`
--
ALTER TABLE `ai_conversations`
  ADD CONSTRAINT `fk_ai_conv_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE;

--
-- Constraints for table `ai_messages`
--
ALTER TABLE `ai_messages`
  ADD CONSTRAINT `fk_ai_msg_conv` FOREIGN KEY (`conversation_id`) REFERENCES `ai_conversations` (`conversation_id`) ON DELETE CASCADE;

--
-- Constraints for table `ai_usage_logs`
--
ALTER TABLE `ai_usage_logs`
  ADD CONSTRAINT `fk_ai_usage_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE;

--
-- Constraints for table `audit_logs`
--
ALTER TABLE `audit_logs`
  ADD CONSTRAINT `fk_audit_logs_actor` FOREIGN KEY (`actor_user_id`) REFERENCES `users` (`user_id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Constraints for table `categories`
--
ALTER TABLE `categories`
  ADD CONSTRAINT `fk_categories_parent` FOREIGN KEY (`parent_category_id`) REFERENCES `categories` (`category_id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Constraints for table `certificates`
--
ALTER TABLE `certificates`
  ADD CONSTRAINT `fk_certificates_course` FOREIGN KEY (`course_id`) REFERENCES `courses` (`course_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_certificates_enrollment` FOREIGN KEY (`enrollment_id`) REFERENCES `enrollments` (`enrollment_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_certificates_student` FOREIGN KEY (`student_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `content_reports`
--
ALTER TABLE `content_reports`
  ADD CONSTRAINT `fk_content_reports_reporter` FOREIGN KEY (`reporter_id`) REFERENCES `users` (`user_id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_content_reports_resolver` FOREIGN KEY (`resolved_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Constraints for table `courses`
--
ALTER TABLE `courses`
  ADD CONSTRAINT `fk_courses_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`category_id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_courses_instructor` FOREIGN KEY (`instructor_id`) REFERENCES `users` (`user_id`) ON UPDATE CASCADE;

--
-- Constraints for table `course_objectives`
--
ALTER TABLE `course_objectives`
  ADD CONSTRAINT `fk_course_objectives_course` FOREIGN KEY (`course_id`) REFERENCES `courses` (`course_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `course_reviews`
--
ALTER TABLE `course_reviews`
  ADD CONSTRAINT `fk_course_reviews_course` FOREIGN KEY (`course_id`) REFERENCES `courses` (`course_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_course_reviews_enrollment` FOREIGN KEY (`enrollment_id`) REFERENCES `enrollments` (`enrollment_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_course_reviews_student` FOREIGN KEY (`student_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `email_verification_tokens`
--
ALTER TABLE `email_verification_tokens`
  ADD CONSTRAINT `fk_email_verification_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `enrollments`
--
ALTER TABLE `enrollments`
  ADD CONSTRAINT `fk_enrollments_course` FOREIGN KEY (`course_id`) REFERENCES `courses` (`course_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_enrollments_last_lesson` FOREIGN KEY (`last_lesson_id`) REFERENCES `lessons` (`lesson_id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_enrollments_student` FOREIGN KEY (`student_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `exercises`
--
ALTER TABLE `exercises`
  ADD CONSTRAINT `fk_exercises_lesson` FOREIGN KEY (`lesson_id`) REFERENCES `lessons` (`lesson_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `exercise_submissions`
--
ALTER TABLE `exercise_submissions`
  ADD CONSTRAINT `fk_exercise_submissions_enrollment` FOREIGN KEY (`enrollment_id`) REFERENCES `enrollments` (`enrollment_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_exercise_submissions_exercise` FOREIGN KEY (`exercise_id`) REFERENCES `exercises` (`exercise_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_exercise_submissions_student` FOREIGN KEY (`student_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `exercise_test_cases`
--
ALTER TABLE `exercise_test_cases`
  ADD CONSTRAINT `fk_exercise_test_cases_exercise` FOREIGN KEY (`exercise_id`) REFERENCES `exercises` (`exercise_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `lessons`
--
ALTER TABLE `lessons`
  ADD CONSTRAINT `fk_lessons_module` FOREIGN KEY (`module_id`) REFERENCES `modules` (`module_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `lesson_code_examples`
--
ALTER TABLE `lesson_code_examples`
  ADD CONSTRAINT `fk_lesson_code_examples_lesson` FOREIGN KEY (`lesson_id`) REFERENCES `lessons` (`lesson_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `lesson_materials`
--
ALTER TABLE `lesson_materials`
  ADD CONSTRAINT `fk_lesson_materials_lesson` FOREIGN KEY (`lesson_id`) REFERENCES `lessons` (`lesson_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `lesson_progress`
--
ALTER TABLE `lesson_progress`
  ADD CONSTRAINT `fk_lesson_progress_enrollment` FOREIGN KEY (`enrollment_id`) REFERENCES `enrollments` (`enrollment_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_lesson_progress_lesson` FOREIGN KEY (`lesson_id`) REFERENCES `lessons` (`lesson_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `modules`
--
ALTER TABLE `modules`
  ADD CONSTRAINT `fk_modules_course` FOREIGN KEY (`course_id`) REFERENCES `courses` (`course_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `password_reset_tokens`
--
ALTER TABLE `password_reset_tokens`
  ADD CONSTRAINT `fk_password_reset_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `platform_settings`
--
ALTER TABLE `platform_settings`
  ADD CONSTRAINT `fk_platform_settings_user` FOREIGN KEY (`updated_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Constraints for table `quizzes`
--
ALTER TABLE `quizzes`
  ADD CONSTRAINT `fk_quizzes_course` FOREIGN KEY (`course_id`) REFERENCES `courses` (`course_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_quizzes_lesson` FOREIGN KEY (`lesson_id`) REFERENCES `lessons` (`lesson_id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Constraints for table `quiz_answer_selected_options`
--
ALTER TABLE `quiz_answer_selected_options`
  ADD CONSTRAINT `fk_quiz_selected_answer` FOREIGN KEY (`answer_id`) REFERENCES `quiz_attempt_answers` (`answer_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_quiz_selected_option` FOREIGN KEY (`option_id`) REFERENCES `quiz_options` (`option_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `quiz_attempts`
--
ALTER TABLE `quiz_attempts`
  ADD CONSTRAINT `fk_quiz_attempts_enrollment` FOREIGN KEY (`enrollment_id`) REFERENCES `enrollments` (`enrollment_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_quiz_attempts_quiz` FOREIGN KEY (`quiz_id`) REFERENCES `quizzes` (`quiz_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_quiz_attempts_student` FOREIGN KEY (`student_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `quiz_attempt_answers`
--
ALTER TABLE `quiz_attempt_answers`
  ADD CONSTRAINT `fk_quiz_answers_attempt` FOREIGN KEY (`attempt_id`) REFERENCES `quiz_attempts` (`attempt_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_quiz_answers_question` FOREIGN KEY (`question_id`) REFERENCES `quiz_questions` (`question_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `quiz_options`
--
ALTER TABLE `quiz_options`
  ADD CONSTRAINT `fk_quiz_options_question` FOREIGN KEY (`question_id`) REFERENCES `quiz_questions` (`question_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `quiz_questions`
--
ALTER TABLE `quiz_questions`
  ADD CONSTRAINT `fk_quiz_questions_quiz` FOREIGN KEY (`quiz_id`) REFERENCES `quizzes` (`quiz_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `role_permissions`
--
ALTER TABLE `role_permissions`
  ADD CONSTRAINT `fk_role_permissions_permission` FOREIGN KEY (`permission_id`) REFERENCES `permissions` (`permission_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_role_permissions_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`role_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `submission_test_results`
--
ALTER TABLE `submission_test_results`
  ADD CONSTRAINT `fk_submission_results_submission` FOREIGN KEY (`submission_id`) REFERENCES `exercise_submissions` (`submission_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_submission_results_test_case` FOREIGN KEY (`test_case_id`) REFERENCES `exercise_test_cases` (`test_case_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `users`
--
ALTER TABLE `users`
  ADD CONSTRAINT `fk_users_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`role_id`) ON UPDATE CASCADE;

--
-- Constraints for table `user_sessions`
--
ALTER TABLE `user_sessions`
  ADD CONSTRAINT `fk_user_sessions_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE ON UPDATE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
