"use strict";

const { runInTransaction } = require("../../../shared/infra/prisma");
const audit = require("../../../shared/audit/audit.service");
const {
  AuthChallengeInvalidError,
  PasskeyInvalidError,
  TokenInvalidError,
} = require("../../../shared/errors/auth.error");
const { NotFoundError } = require("../../../shared/errors/http.errors");
const userRepository = require("../repositories/user.repository");
const challengeRepository = require("../repositories/authChallenge.repository");
const passkeyRepository = require("../repositories/passkey.repository");
const authService = require("./auth.service");
const accountService = require("./account.service");
const authMailer = require("./authMailer.service");
const webauthn = require("../providers/webauthn.provider");
const { generateOpaqueToken } = require("../providers/hash.provider");

const PURPOSE = Object.freeze({
  REGISTRATION: "PASSKEY_REGISTRATION",
  AUTHENTICATION: "PASSKEY_AUTHENTICATION",
});
const CHALLENGE_TTL_MS = 5 * 60 * 1000;

const storeChallenge = async (
  { purpose, userId, sessionId, challenge },
  now,
) => {
  const challengeId = generateOpaqueToken(32);
  await challengeRepository.deleteExpired(now);
  await challengeRepository.create({
    token: challengeId,
    purpose,
    userId,
    sessionId,
    challenge,
    expiresAt: new Date(now.getTime() + CHALLENGE_TTL_MS),
  });
  return challengeId;
};

const registrationOptions = async (
  { userId, sessionId, currentPassword },
  { ipAddress, now = new Date() } = {},
) => {
  const user = await userRepository.findAuthById(userId);
  if (!user || user.status !== "ACTIVE") throw new TokenInvalidError();
  await accountService.assertCurrentPassword(user, currentPassword, {
    ipAddress,
    now,
  });
  const existingCredentials = await passkeyRepository.listByUser(userId);
  const options = await webauthn.createRegistrationOptions({
    user,
    existingCredentials,
  });
  const challengeId = await storeChallenge(
    {
      purpose: PURPOSE.REGISTRATION,
      userId,
      sessionId,
      challenge: options.challenge,
    },
    now,
  );
  return { challengeId, options };
};

const list = async (userId) => {
  const credentials = await passkeyRepository.listByUser(userId);
  return credentials.map(({ id, deviceName, createdAt, lastUsedAt }) => ({
    id,
    deviceName,
    createdAt,
    lastUsedAt,
  }));
};

const remove = async (
  { userId, passkeyId },
  { ipAddress, now = new Date() } = {},
) => {
  const user = await userRepository.findAuthById(userId);
  if (!user || user.status !== "ACTIVE") throw new TokenInvalidError();
  const credential = await passkeyRepository.findByIdForUser(
    passkeyId,
    userId,
  );
  if (!credential) throw new NotFoundError("Clé d'accès introuvable.");

  await runInTransaction(async (tx) => {
    const deleted = await passkeyRepository.deleteForUser(
      passkeyId,
      userId,
      tx,
    );
    if (!deleted) throw new NotFoundError("Clé d'accès introuvable.");
    await audit.record(
      {
        action: "PASSKEY_REMOVED",
        userId,
        ipAddress,
        details: { passkeyId },
      },
      tx,
    );
  });
  authMailer.sendPasskeyRemoved(user, {
    deviceName: credential.deviceName,
  });
  return { removed: true };
};

const verifyRegistration = async (
  { userId, sessionId, challengeId, response, deviceName },
  { now = new Date() } = {},
) => {
  const challenge = await challengeRepository.findActive(
    challengeId,
    PURPOSE.REGISTRATION,
    now,
  );
  if (
    !challenge ||
    challenge.userId !== userId ||
    challenge.sessionId !== sessionId ||
    !challenge.challenge
  ) {
    throw new AuthChallengeInvalidError();
  }

  await runInTransaction(async (tx) => {
    const consumed = await challengeRepository.consume(
      challenge.id,
      PURPOSE.REGISTRATION,
      now,
      tx,
    );
    if (!consumed) throw new AuthChallengeInvalidError();
  });

  const result = await webauthn.verifyRegistration(
    response,
    challenge.challenge,
  );
  if (!result.verified) throw new PasskeyInvalidError();

  try {
    await passkeyRepository.create({
      userId,
      credentialId: result.registrationInfo.credential.id,
      publicKey: result.registrationInfo.credential.publicKey,
      counter: result.registrationInfo.credential.counter,
      transports: result.registrationInfo.credential.transports || [],
      deviceName,
    });
  } catch (error) {
    if (error.code === "P2002") throw new PasskeyInvalidError();
    throw error;
  }

  await audit.record({
    action: "PASSKEY_REGISTERED",
    userId,
    details: { credentialId: result.registrationInfo.credential.id },
  });
  return { status: "PASSKEY_REGISTERED" };
};

const authenticationOptions = async ({ now = new Date() } = {}) => {
  const options = await webauthn.createAuthenticationOptions();
  const challengeId = await storeChallenge(
    {
      purpose: PURPOSE.AUTHENTICATION,
      challenge: options.challenge,
    },
    now,
  );
  return { challengeId, options };
};

const verifyAuthentication = async (
  { challengeId, response },
  { ipAddress, userAgent, now = new Date() } = {},
) => {
  const challenge = await challengeRepository.findActive(
    challengeId,
    PURPOSE.AUTHENTICATION,
    now,
  );
  if (!challenge?.challenge) throw new AuthChallengeInvalidError();

  await runInTransaction(async (tx) => {
    const consumed = await challengeRepository.consume(
      challenge.id,
      PURPOSE.AUTHENTICATION,
      now,
      tx,
    );
    if (!consumed) throw new AuthChallengeInvalidError();
  });

  const credential = await passkeyRepository.findByCredentialId(response.id);
  if (!credential) throw new PasskeyInvalidError();

  const result = await webauthn.verifyAuthentication(
    response,
    challenge.challenge,
    {
      id: credential.credentialId,
      publicKey: new Uint8Array(credential.publicKey),
      counter: Number(credential.counter),
      transports: credential.transports,
    },
  );
  if (!result.verified) throw new PasskeyInvalidError();

  const user = await userRepository.findAuthById(credential.userId);
  if (!user || user.status !== "ACTIVE") throw new TokenInvalidError();

  await runInTransaction(async (tx) => {
    const updated = await passkeyRepository.updateCounter(
      credential.id,
      credential.counter,
      result.authenticationInfo.newCounter,
      now,
      tx,
    );
    if (!updated) throw new PasskeyInvalidError();
  });

  return authService.completeAuthenticatedLogin(user, {
    ipAddress,
    userAgent,
    now,
  });
};

module.exports = {
  registrationOptions,
  list,
  remove,
  verifyRegistration,
  authenticationOptions,
  verifyAuthentication,
};
