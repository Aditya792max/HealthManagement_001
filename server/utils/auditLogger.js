const AuditLog = require('../models/AuditLog');

const writeAuditLog = async ({ actorId, action, entity, entityId, metadata = {} }) => {
  try {
    await AuditLog.create({
      actorId,
      action,
      entity,
      entityId,
      metadata,
    });
  } catch (error) {
    console.error(`Audit logging failed: ${error.message}`);
  }
};

module.exports = writeAuditLog;
