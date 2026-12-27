"use strict";

const auditRepository = require("./audit.repository");
const logger = require("../../config/logger");

const record = async (entry, tx) => {
  try {
    await auditRepository.record(entry, tx);
  } catch (err) {
    logger.error(
      {
        action: entry.action,
        organizationId: entry.organizationId,
        err: { name: err.name, code: err.code },
      },
      "Échec d'écriture du journal d'audit",
    );
    throw err;
  }
};

module.exports = { record };
