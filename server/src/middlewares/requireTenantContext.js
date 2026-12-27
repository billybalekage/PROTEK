"use strict";

const { TokenInvalidError } = require("../shared/errors/auth.error");

/**
 * Contexte d'isolation des données : compte personnel (orgId null) ou organisation.
 * Les repositories métiers filtrent TOUJOURS sur req.tenant.
 */
function requireTenantContext(req, res, next) {
  const auth = req.auth || req.user;
  if (!auth) return next(new TokenInvalidError("Authentification requise."));
  req.tenant = {
    userId: auth.userId || auth.id,
    orgId: auth.organizationId || auth.orgId || null,
  };
  return next();
}

module.exports = requireTenantContext;
