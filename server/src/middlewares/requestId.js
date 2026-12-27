"use strict";

const crypto = require("crypto");

/** Attache un identifiant unique à chaque requête (traçabilité / audit log). */
module.exports = function requestId(req, res, next) {
  const incoming = req.get("x-request-id");
  const valid =
    typeof incoming === "string" &&
    /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(incoming);
  req.id = valid ? incoming : crypto.randomUUID();
  res.setHeader("X-Request-Id", req.id);
  next();
};
