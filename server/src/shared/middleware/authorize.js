"use strict";

const requireTenantContext = require("../../middlewares/requireTenantContext");
const {
  canInOrg,
  canInPersonalSpace,
  isKnownPermission,
} = require("../../features/organizations/policies/permissions");
const { ForbiddenError, TokenInvalidError } = require("../errors/auth.error");
const { authenticate } = require("./authenticate");

const orgContext = requireTenantContext;

const authorize = (permission) => {
  if (!isKnownPermission(permission)) {
    throw new Error(`Permission inconnue : ${permission}`);
  }

  return (req, _res, next) => {
    if (!req.auth) {
      return next(new TokenInvalidError("Authentification requise."));
    }
    if (req.org === undefined) {
      return next(new Error("authorize() doit être précédé de orgContext()"));
    }

    if (req.org) {
      if (!canInOrg(req.org.role, permission)) {
        return next(
          new ForbiddenError(
            `Votre rôle (${req.org.role}) ne permet pas cette action.`,
          ),
        );
      }
    } else if (!canInPersonalSpace(permission)) {
      return next(
        new ForbiddenError(
          "Cette action nécessite de travailler dans une organisation.",
        ),
      );
    }
    return next();
  };
};

const requirePermission = (permission) => [
  authenticate,
  orgContext,
  authorize(permission),
];

module.exports = { orgContext, authorize, requirePermission };
