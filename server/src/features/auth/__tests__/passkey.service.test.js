"use strict";

jest.mock("../../../shared/infra/prisma", () => ({
  prisma: {},
  runInTransaction: jest.fn((callback) => callback({})),
}));
jest.mock("../../../shared/audit/audit.service");
jest.mock("../repositories/user.repository");
jest.mock("../repositories/authChallenge.repository");
jest.mock("../repositories/passkey.repository");
jest.mock("../services/auth.service", () => ({
  completeAuthenticatedLogin: jest.fn(),
}));
jest.mock("../services/account.service", () => ({
  assertCurrentPassword: jest.fn(),
}));
jest.mock("../providers/webauthn.provider");
jest.mock("../providers/hash.provider", () => ({
  generateOpaqueToken: jest.fn(),
}));

const userRepository = require("../repositories/user.repository");
const challengeRepository = require("../repositories/authChallenge.repository");
const passkeyRepository = require("../repositories/passkey.repository");
const authService = require("../services/auth.service");
const webauthn = require("../providers/webauthn.provider");
const { generateOpaqueToken } = require("../providers/hash.provider");
const service = require("../services/passkey.service");

const NOW = new Date("2026-10-26T10:00:00Z");
const user = {
  id: "user-1",
  email: "jean@example.cd",
  fullName: "Jean Kabila",
  status: "ACTIVE",
};

beforeEach(() => {
  jest.clearAllMocks();
  generateOpaqueToken.mockReturnValue("opaque-challenge-token");
  challengeRepository.deleteExpired.mockResolvedValue({});
});

describe("passkey enrollment", () => {
  test("stores a session-bound registration challenge", async () => {
    userRepository.findAuthById.mockResolvedValue(user);
    passkeyRepository.listByUser.mockResolvedValue([]);
    webauthn.createRegistrationOptions.mockResolvedValue({
      challenge: "webauthn-challenge",
      rp: { id: "localhost", name: "PROTEK" },
    });

    await expect(
      service.registrationOptions(
        {
          userId: user.id,
          sessionId: "session-1",
          currentPassword: "CurrentPassword1",
        },
        { now: NOW },
      ),
    ).resolves.toEqual({
      challengeId: "opaque-challenge-token",
      options: {
        challenge: "webauthn-challenge",
        rp: { id: "localhost", name: "PROTEK" },
      },
    });
    expect(challengeRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        token: "opaque-challenge-token",
        purpose: "PASSKEY_REGISTRATION",
        userId: user.id,
        sessionId: "session-1",
        challenge: "webauthn-challenge",
      }),
    );
  });

  test("rejects a registration challenge belonging to another session", async () => {
    challengeRepository.findActive.mockResolvedValue({
      id: "challenge-hash",
      userId: user.id,
      sessionId: "another-session",
      challenge: "webauthn-challenge",
    });

    await expect(
      service.verifyRegistration({
        userId: user.id,
        sessionId: "session-1",
        challengeId: "opaque-challenge-token",
        response: {},
      }),
    ).rejects.toMatchObject({ code: "AUTH_CHALLENGE_INVALID" });
    expect(webauthn.verifyRegistration).not.toHaveBeenCalled();
  });

  test("consumes a valid challenge and stores the verified credential", async () => {
    challengeRepository.findActive.mockResolvedValue({
      id: "challenge-hash",
      userId: user.id,
      sessionId: "session-1",
      challenge: "webauthn-challenge",
    });
    challengeRepository.consume.mockResolvedValue(true);
    webauthn.verifyRegistration.mockResolvedValue({
      verified: true,
      registrationInfo: {
        credential: {
          id: "credential-id",
          publicKey: new Uint8Array([1, 2, 3]),
          counter: 0,
          transports: ["internal"],
        },
      },
    });

    await expect(
      service.verifyRegistration({
        userId: user.id,
        sessionId: "session-1",
        challengeId: "opaque-challenge-token",
        response: { id: "credential-id" },
        deviceName: "Laptop",
      }),
    ).resolves.toEqual({ status: "PASSKEY_REGISTERED" });
    expect(passkeyRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: user.id,
        credentialId: "credential-id",
        deviceName: "Laptop",
      }),
    );
  });
});

describe("passkey login", () => {
  test("updates the authenticator counter and delegates to normal login policy", async () => {
    const credential = {
      id: "credential-row",
      userId: user.id,
      credentialId: "credential-id",
      publicKey: Buffer.from([1, 2, 3]),
      counter: 4n,
      transports: ["internal"],
    };
    const loginResult = { status: "MFA_REQUIRED", mfaToken: "mfa-token" };
    challengeRepository.findActive.mockResolvedValue({
      id: "challenge-hash",
      challenge: "webauthn-challenge",
    });
    passkeyRepository.findByCredentialId.mockResolvedValue(credential);
    challengeRepository.consume.mockResolvedValue(true);
    webauthn.verifyAuthentication.mockResolvedValue({
      verified: true,
      authenticationInfo: { newCounter: 5 },
    });
    userRepository.findAuthById.mockResolvedValue(user);
    passkeyRepository.updateCounter.mockResolvedValue(true);
    authService.completeAuthenticatedLogin.mockResolvedValue(loginResult);

    await expect(
      service.verifyAuthentication(
        {
          challengeId: "opaque-challenge-token",
          response: { id: "credential-id" },
        },
        { now: NOW, ipAddress: "127.0.0.1" },
      ),
    ).resolves.toBe(loginResult);
    expect(passkeyRepository.updateCounter).toHaveBeenCalledWith(
      "credential-row",
      4n,
      5,
      NOW,
      expect.anything(),
    );
    expect(authService.completeAuthenticatedLogin).toHaveBeenCalledWith(
      user,
      { ipAddress: "127.0.0.1", userAgent: undefined, now: NOW },
    );
  });

  test("consumes the challenge when the credential is unrecognized", async () => {
    challengeRepository.findActive.mockResolvedValue({
      id: "challenge-hash",
      challenge: "webauthn-challenge",
    });
    passkeyRepository.findByCredentialId.mockResolvedValue(null);

    await expect(
      service.verifyAuthentication({
        challengeId: "opaque-challenge-token",
        response: { id: "unknown-credential" },
      }),
    ).rejects.toMatchObject({ code: "PASSKEY_INVALID" });
    expect(challengeRepository.consume).toHaveBeenCalled();
  });
});
