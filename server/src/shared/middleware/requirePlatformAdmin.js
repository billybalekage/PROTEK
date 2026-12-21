"use strict";

const crypto = require("crypto");
const { env } = require("../../config/env");
const { ForbiddenError } = require("../errors/auth.error");
function requirePlatformAdmin(req, _res, next) {
  const supplied = req.get("x-protek-admin-key");
  if (
    !env.protekAdminKey ||
    typeof supplied !== "string" ||
    supplied.length !== env.protekAdminKey.length ||
    !crypto.timingSafeEqual(
      Buffer.from(supplied),
      Buffer.from(env.protekAdminKey),
    )
  ) {
    return next(new ForbiddenError("Accès administrateur PROTEK requis."));
  }
  req.auth = { userId: "PROTEK_ADMIN" };
  return next();
};

module.exports = requirePlatformAdmin;
