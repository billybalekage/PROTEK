"use strict";

const { verifyAccessToken } = require("../features/auth/providers/jwt.provider");
const tokenBlacklist = require("../features/auth/providers/tokenBlacklist");
const sessionRepo = require("../features/auth/repositories/session.repository");
const { TokenInvalidError } = require("../shared/errors/auth.error");

/**
 * Vérifie : signature/iss/aud/exp, jeton non révoqué (jti), session toujours active.
 * Alimente req.user pour les routes protégées.
 */
async function authenticate(req, res, next) {
  try {
    const match = (req.get("authorization") || "").match(/^Bearer\s+(\S+)$/i);
    if (!match) throw new TokenInvalidError("Authentification requise.");

    const claims = verifyAccessToken(match[1]);

    if (await tokenBlacklist.isRevoked(claims.jti)) throw new TokenInvalidError();

    const session = await sessionRepo.findActiveById(claims.sessionId);
    if (!session || session.userId !== claims.userId) throw new TokenInvalidError();

    req.user = {
      id: claims.userId,
      email: claims.email,
      sessionId: claims.sessionId,
      orgId: claims.orgId,
      jti: claims.jti,
      tokenExpiresAt: claims.expiresAt,
    };
    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = authenticate;
