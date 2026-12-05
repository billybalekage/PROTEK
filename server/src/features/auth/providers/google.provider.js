"use strict";

const { OAuth2Client } = require("google-auth-library");
const { google } = require("../../../config/auth.config");
const {
  GoogleAuthUnavailableError,
  TokenInvalidError,
} = require("../../../shared/errors/auth.error");
const client = google.clientId ? new OAuth2Client(google.clientId) : null;

const verifyIdToken = async (idToken) => {
  if (!client) throw new GoogleAuthUnavailableError();

  let ticket;
  try {
    ticket = await client.verifyIdToken({
      idToken,
      audience: google.clientId,
    });
  } catch {
    throw new TokenInvalidError("Jeton Google invalide ou expiré.");
  }

  const payload = ticket.getPayload();
  if (
    !payload ||
    typeof payload.sub !== "string" ||
    typeof payload.email !== "string" ||
    payload.email_verified !== true
  ) {
    throw new TokenInvalidError("Identité Google non vérifiée.");
  }

  return {
    googleId: payload.sub,
    email: payload.email,
    fullName: payload.name || payload.email.split("@")[0],
  };
};

module.exports = { verifyIdToken };
