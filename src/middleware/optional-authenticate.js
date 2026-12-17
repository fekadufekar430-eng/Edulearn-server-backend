
const authenticate = require('./authenticate');
module.exports = function optionalAuthenticate(req, res, next) {
  if (!req.get('authorization')) {
    return next();
  }

  return authenticate(req, res, next);
};
