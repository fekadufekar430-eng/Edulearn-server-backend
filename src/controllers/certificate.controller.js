const service = require('../services/certificate.service');

/**
 * List all certificates across the platform.
 *
 * @route GET /api/certificates
 * @access Administrator
 */
exports.listAll = async (req, res) => {
  const result = await service.listAll(req.query, req.user);

  return res.json({
    success: true,
    data: result
  });
};

/**
 * Issue a certificate to a learner who has completed the required course.
 *
 * @route POST /api/certificates/enrollments/:enrollmentId/issue
 * @access Authenticated user
 */
exports.issue = async (req, res) => {
  const result = await service.issue(
    req.params.enrollmentId,
    req.user
  );

  return res.status(201).json({
    success: true,
    data: result
  });
};

/**
 * Retrieve all certificates belonging to the authenticated user.
 *
 * @route GET /api/certificates/me
 * @access Authenticated student / administrator
 */
exports.mine = async (req, res) => {
  const result = await service.mine(req.user);

  return res.json({
    success: true,
    data: result
  });
};

/**
 * Verify a certificate using its unique verification code.
 *
 * @route GET /api/certificates/verify/:code
 * @access Public
 */
exports.verify = async (req, res) => {
  const result = await service.verify(req.params.code);

  return res.json({
    success: true,
    data: result
  });
};

/**
 * Revoke a previously issued certificate.
 *
 * @route POST /api/certificates/:certificateId/revoke
 * @access Administrator
 */
exports.revoke = async (req, res) => {
  const result = await service.revoke(
    req.params.certificateId,
    req.body.reason,
    req.user
  );

  return res.json({
    success: true,
    data: result
  });
};

/**
 * Generate a secure, temporary URL for downloading a certificate PDF.
 *
 * @route GET /api/certificates/:certificateId/download
 * @access Authenticated user
 */
exports.download = async (req, res) => {
  const result = await service.download(
    req.params.certificateId,
    req.user
  );

  return res.json({
    success: true,
    data: result
  });
};