"use strict";

const crypto = require("crypto");
const { env } = require("../../config/env");
const { ForbiddenError } = require("../errors/auth.error");
function requirePlatformAdmin(req, _res, next) {
  const supplied = req.get("x-protek-admin-key");
  const suppliedId = req.get("x-protek-admin-id");
  const suppliedMfa = req.get("x-protek-admin-mfa");
  const compare = (left, right) => {
    if (typeof left !== "string" || typeof right !== "string") return false;
    const leftBytes = Buffer.from(left);
    const rightBytes = Buffer.from(right);
    return (
      leftBytes.length === rightBytes.length &&
      crypto.timingSafeEqual(leftBytes, rightBytes)
    );
  };
  if (
    !env.protekAdminKey ||
    !compare(supplied, env.protekAdminKey)
  ) {
    return next(new ForbiddenError("Accès administrateur PROTEK requis."));
  }
  if (
    !env.protekAdminId ||
    !compare(suppliedId, env.protekAdminId) ||
    !env.protekAdminMfaSecret ||
    !compare(suppliedMfa, env.protekAdminMfaSecret)
  ) {
    return next(new ForbiddenError("Compte administrateur MFA requis."));
  }
  req.auth = { userId: "PROTEK_ADMIN" };
  return next();
};

module.exports = requirePlatformAdmin;
