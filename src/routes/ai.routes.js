const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const { body, param, query } = require('express-validator');

const env = require('../config/environment');
const authenticate = require('../middleware/authenticate');
const validate = require('../middleware/validate');
const asyncHandler = require('../utils/async-handler');
const c = require('../controllers/ai.controller');

router.use(authenticate);

// Per-user hourly rate limit to protect free-tier AI quota
const aiChatLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: env.ai.rateLimitPerHour,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => `ai-user:${req.user.user_id}`,
  message: {
    success: false,
    message: 'You reached your hourly AI Tutor question limit. Please try again later.',
  },
});

router.get('/status', asyncHandler(c.status));

// Persistent Conversation Memory Endpoints
router.get(
  '/conversations',
  [
    query('q').optional().isString().trim().isLength({ max: 120 }),
    query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
    validate,
  ],
  asyncHandler(c.listConversations)
);

router.get(
  '/conversations/:conversationId',
  [param('conversationId').isInt({ min: 1 }).toInt(), validate],
  asyncHandler(c.getConversation)
);

router.patch(
  '/conversations/:conversationId',
  [
    param('conversationId').isInt({ min: 1 }).toInt(),
    body('title')
      .optional()
      .isString()
      .trim()
      .isLength({ min: 1, max: 160 })
      .withMessage('Title must be between 1 and 160 characters.'),
    body('is_pinned')
      .optional()
      .isBoolean()
      .withMessage('is_pinned must be a boolean.'),
    validate,
  ],
  asyncHandler(c.updateConversation)
);

router.delete(
  '/conversations/:conversationId',
  [param('conversationId').isInt({ min: 1 }).toInt(), validate],
  asyncHandler(c.deleteConversation)
);

// Chat endpoint (auto-creates or appends to MySQL conversation)
router.post(
  '/chat',
  aiChatLimiter,
  [
    body('message')
      .isString()
      .trim()
      .isLength({ min: 1, max: 2000 })
      .withMessage('Message must be between 1 and 2000 characters.'),
    body('mode')
      .optional()
      .isIn(['lesson', 'playground', 'exercise', 'platform'])
      .withMessage('Invalid AI Tutor mode.'),
    body('conversationId')
      .optional({ values: 'null' })
      .isInt({ min: 1 })
      .withMessage('Invalid conversationId.'),
    body('truncateFromMessageId')
      .optional({ values: 'null' })
      .isInt({ min: 1 })
      .withMessage('Invalid truncateFromMessageId.'),
    body('history')
      .optional()
      .isArray({ max: 12 })
      .withMessage('History must be an array of at most 12 messages.'),
    body('context').optional().isObject(),
    validate,
  ],
  asyncHandler(c.chat)
);

module.exports = router;