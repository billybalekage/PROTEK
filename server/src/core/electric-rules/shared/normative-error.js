"use strict";

const { ERROR_CODES } = require("../../../shared/errors/errors");

const NORMATIVE_ERROR_CODES = Object.freeze(
  Object.fromEntries(
    Object.entries(ERROR_CODES)
      .filter(([, definition]) => definition.category === "normative")
      .map(([code]) => [code, code]),
  ),
);

class NormativeError extends Error {
  constructor(code, message, context = {}) {
    if (!NORMATIVE_ERROR_CODES[code]) {
      throw new TypeError(`Code d’erreur normative inconnu : ${code}`);
    }

    super(message);
    this.name = "NormativeError";
    this.code = code;
    this.details = context.details ?? null;
    this.reference = context.reference ?? null;
  }
}

module.exports = { NormativeError, NORMATIVE_ERROR_CODES };
