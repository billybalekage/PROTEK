"use strict";

const express = require("express");
const request = require("supertest");

const mockHandler = (statusCode, data) => (_req, res) =>
  res.status(statusCode).json({ data });
const mockPassthrough = (_req, _res, next) => next();

jest.mock("../../../shared/middleware/authenticate", () => ({
  authenticate: mockPassthrough,
  optionalAuthenticate: mockPassthrough,
}));
jest.mock("../../../shared/middleware/validate", () => () => mockPassthrough);
jest.mock("../routes/auth.limiters", () => ({
  signup: mockPassthrough,
  loginPerAccount: mockPassthrough,
  loginPerIp: mockPassthrough,
  otpAttempt: mockPassthrough,
  otpSend: mockPassthrough,
  refresh: mockPassthrough,
  authed: mockPassthrough,
}));
jest.mock("../controllers/auth.controller", () => ({
  signup: mockHandler(202, { status: "VERIFICATION_PENDING" }),
  verifyEmail: mockHandler(200, { status: "VERIFIED" }),
  resendCode: mockHandler(200, {}),
  login: mockHandler(200, {}),
  loginWithGoogle: mockHandler(202, { status: "MFA_REQUIRED" }),
  verifyTwoFactor: mockHandler(200, { accessToken: "access" }),
  resendTwoFactor: mockHandler(200, {}),
  refresh: mockHandler(200, {}),
  logout: mockHandler(204, {}),
  forgotPassword: mockHandler(200, {}),
  resetPassword: mockHandler(200, {}),
}));
jest.mock("../controllers/account.controller", () => ({
  me: mockHandler(200, {}),
  changePassword: mockHandler(200, {}),
  requestEmailChange: mockHandler(200, {}),
  confirmEmailChange: mockHandler(200, {}),
}));
jest.mock("../controllers/session.controller", () => ({
  list: mockHandler(200, {}),
  revoke: mockHandler(204, {}),
  revokeOthers: mockHandler(200, {}),
}));
jest.mock("../controllers/twoFactor.controller", () => ({
  enable: mockHandler(200, {}),
  verifyEnrollment: mockHandler(200, {}),
  requestDisable: mockHandler(200, {}),
  disable: mockHandler(200, {}),
}));
jest.mock("../controllers/passkey.controller", () => ({
  registrationOptions: mockHandler(200, { challengeId: "challenge", options: {} }),
  list: mockHandler(200, {}),
  remove: mockHandler(200, {}),
  verifyRegistration: mockHandler(201, {}),
  authenticationOptions: mockHandler(200, { challengeId: "challenge", options: {} }),
  verifyAuthentication: mockHandler(200, { accessToken: "access" }),
}));

const router = require("../routes/auth.routes");

const app = express();
app.use(express.json());
app.use("/auth", router);

test("mounts the Google ID-token login endpoint", async () => {
  await request(app)
    .post("/auth/google")
    .send({ idToken: "google-id-token" })
    .expect(202, { data: { status: "MFA_REQUIRED" } });
});

test("mounts passkey discovery and the two-factor verification endpoints", async () => {
  await request(app)
    .post("/auth/passkeys/authentication/options")
    .expect(200, { data: { challengeId: "challenge", options: {} } });

  await request(app)
    .post("/auth/2fa/verify")
    .send({ mfaToken: "mfa-token-at-least-twenty", code: "123456" })
    .expect(200, { data: { accessToken: "access" } });
});
