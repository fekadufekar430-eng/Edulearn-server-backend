const router = require('express').Router();

// Authentication
router.use('/auth', require('./auth.routes'));

// User profile
router.use('/profile', require('./profile.routes'));

// Course catalog and content
router.use('/', require('./catalog.routes'));

// Learning and enrollment
router.use('/learning', require('./learning.routes'));

// Exercises
router.use('/exercises', require('./exercise.routes'));

// Quizzes
router.use('/quizzes', require('./quiz.routes'));

// Certificates
router.use('/certificates', require('./certificate.routes'));

// Community
router.use('/community', require('./community.routes'));

// File uploads
router.use('/uploads', require('./upload.routes'));

// Administration
router.use('/admin', require('./admin.routes'));

// AI Coding Tutor
router.use('/ai', require('./ai.routes'));

module.exports = router;