'use strict';

const logger = require('./logger');

async function recordAudit({
  db = null,
  req = null,
  actorId = null,
  actorRole = null,
  action,
  entityType,
  entityId = null,
  before = null,
  after = null
}) {
  const entry = {
    actorId: actorId || (req && req.user ? req.user.id : null),
    actorRole: actorRole || (req && req.user ? req.user.role : null),
    action,
    entityType,
    entityId: entityId !== null && entityId !== undefined ? String(entityId) : null,
    before,
    after,
    ip: req ? req.ip : null,
    userAgent: req && req.headers ? req.headers['user-agent'] : null,
    createdAt: new Date().toISOString()
  };

  logger.info('audit_event', entry);

  if (db && typeof db.query === 'function') {
    await db.query(
      `INSERT INTO audit_logs (actor_id, actor_role, action, entity_type, entity_id, before_json, after_json, ip_address)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        entry.actorId,
        entry.actorRole,
        entry.action,
        entry.entityType,
        entry.entityId,
        before ? JSON.stringify(before) : null,
        after ? JSON.stringify(after) : null,
        entry.ip
      ]
    ).catch(() => {});
  }

  return entry;
}

module.exports = { recordAudit };
