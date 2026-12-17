
const { query } = require('../config/database');

/**
 * Records an audit log entry for tracking important system activities.
 *
 * @param {Object} options - Audit log information.
 * @param {number|null} options.actorUserId - ID of the user performing the action.
 * @param {string} options.action - Action performed by the user.
 * @param {string} options.entityType - Type of entity affected.
 * @param {number|null} options.entityId - ID of the affected entity.
 * @param {Object|null} options.req - Express request object.
 * @param {Object|null} options.metadata - Additional audit information.
 */
async function recordAudit({
  actorUserId = null,
  action,
  entityType,
  entityId = null,
  req = null,
  metadata = null
}) {
  // Insert the audit information into the database.
  await query(
    `INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, ip_address, metadata)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      actorUserId,
      action,
      entityType,
      entityId,
      req?.ip || null,
      metadata ? JSON.stringify(metadata) : null
    ]
  );
}

module.exports = { recordAudit };
