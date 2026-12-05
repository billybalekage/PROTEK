"use strict";

const {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} = require("@simplewebauthn/server");
const { webauthn } = require("../../../config/auth.config");
const {
  PasskeyInvalidError,
  WebAuthnUnavailableError,
} = require("../../../shared/errors/auth.error");

const assertConfiguration = () => {
  if (
    process.env.NODE_ENV === "production" &&
    (!process.env.WEBAUTHN_RP_ID || !process.env.WEBAUTHN_ORIGINS)
  ) {
    throw new WebAuthnUnavailableError();
  }

  const validRpId = (() => {
    try {
      const parsed = new globalThis.URL(`https://${webauthn.rpID}`);
      return parsed.hostname === webauthn.rpID && !parsed.port;
    } catch {
      return false;
    }
  })();
  const hasInvalidOrigin = webauthn.origins.some((origin) => {
    try {
      const parsed = new globalThis.URL(origin);
      const isLocalHttp =
        process.env.NODE_ENV !== "production" &&
        parsed.protocol === "http:" &&
        parsed.hostname === "localhost";
      return parsed.origin !== origin || (parsed.protocol !== "https:" && !isLocalHttp);
    } catch {
      return true;
    }
  });

  if (
    !webauthn.rpName ||
    !validRpId ||
    webauthn.origins.length === 0 ||
    hasInvalidOrigin
  ) {
    throw new WebAuthnUnavailableError();
  }
};

const createRegistrationOptions = async ({
  user,
  existingCredentials,
}) => {
  assertConfiguration();
  return generateRegistrationOptions({
    rpName: webauthn.rpName,
    rpID: webauthn.rpID,
    userName: user.email,
    userID: Buffer.from(user.id),
    userDisplayName: user.fullName,
    attestationType: "none",
    excludeCredentials: existingCredentials.map((credential) => ({
      id: credential.credentialId,
      transports: credential.transports,
    })),
    authenticatorSelection: {
      residentKey: "required",
      userVerification: "required",
    },
  });
};

const createAuthenticationOptions = async () => {
  assertConfiguration();
  return generateAuthenticationOptions({
    rpID: webauthn.rpID,
    userVerification: "required",
  });
};

const verifyRegistration = async (response, expectedChallenge) => {
  assertConfiguration();
  try {
    return await verifyRegistrationResponse({
      response,
      expectedChallenge,
      expectedOrigin: webauthn.origins,
      expectedRPID: webauthn.rpID,
    });
  } catch {
    throw new PasskeyInvalidError();
  }
};

const verifyAuthentication = async (
  response,
  expectedChallenge,
  credential,
) => {
  assertConfiguration();
  try {
    return await verifyAuthenticationResponse({
      response,
      expectedChallenge,
      expectedOrigin: webauthn.origins,
      expectedRPID: webauthn.rpID,
      credential,
      requireUserVerification: true,
    });
  } catch {
    throw new PasskeyInvalidError();
  }
};

module.exports = {
  createRegistrationOptions,
  createAuthenticationOptions,
  verifyRegistration,
  verifyAuthentication,
};
