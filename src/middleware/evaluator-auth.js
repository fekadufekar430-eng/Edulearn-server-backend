
const env = require('../config/environment');
const { safeEqual } = require('../utils/security');

module.exports = function evaluatorAuth(req, res, next) {
  if (
    !env.evaluatorSharedSecret ||
    env.evaluatorSharedSecret.length < 32
  ) {
    return res.status(503).json({
      success: false,
      message: 'Exercise evaluator integration is not configured.'
    });
  }

  const providedSecret = req.get('x-evaluator-secret');

  if (!safeEqual(providedSecret, env.evaluatorSharedSecret)) {
    return res.status(401).json({
      success: false,
      message: 'Evaluator authentication failed.'
    });
  }

  return next();
};
