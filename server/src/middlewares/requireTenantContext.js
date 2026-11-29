"use strict";

const { TokenInvalidError } = require("../shared/errors/auth.error");

/**
 * Contexte d'isolation des données : compte personnel (orgId null) ou organisation.
 * Les repositories métiers filtrent TOUJOURS sur req.tenant.
 */
function requireTenantContext(req, res, next) {
  if (!req.user) return next(new TokenInvalidError("Authentification requise."));
  req.tenant = { userId: req.user.id, orgId: req.user.orgId || null };
  return next();
}

module.exports = requireTenantContext;
