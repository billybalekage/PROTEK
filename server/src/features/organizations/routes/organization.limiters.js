"use strict";

const {
  createLimiter,
  keyByIpAndEmail,
  keyByIp,
  keyByUser,
} = require("../../../shared/middleware/rateLimiter");

module.exports = {
  invitation: createLimiter({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    keyGenerator: keyByUser,
  }),
  invitationAccept: createLimiter({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    keyGenerator: keyByIpAndEmail,
  }),
  billing: createLimiter({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    keyGenerator: keyByUser,
  }),
  organizationWrite: createLimiter({
    windowMs: 15 * 60 * 1000,
    limit: 60,
    keyGenerator: keyByIp,
  }),
};
