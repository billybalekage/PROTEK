"use strict";

const router = require("express").Router();
const validate = require("../../../shared/middleware/validate");
const {
  authenticate,
  optionalAuthenticate,
} = require("../../../shared/middleware/authenticate");
const validators = require("../validators/auth.validators");
const limiters = require("./auth.limiters");
const auth = require("../controllers/auth.controller");
const account = require("../controllers/account.controller");
const sessions = require("../controllers/session.controller");
const twoFactor = require("../controllers/twoFactor.controller");
const passkeys = require("../controllers/passkey.controller");

router.use((_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

router.post(
  "/signup",
  limiters.signup,
  validate(validators.signup),
  auth.signup,
);
router.post(
  "/verify-email",
  limiters.otpAttempt,
  validate(validators.verifyEmail),
  auth.verifyEmail,
);
router.post(
  "/resend-code",
  limiters.otpSend,
  validate(validators.resendOtp),
  auth.resendCode,
);
router.post(
  "/login",
  limiters.loginPerIp,
  limiters.loginPerAccount,
  validate(validators.login),
  auth.login,
);
router.post(
  "/google",
  limiters.loginPerIp,
  validate(validators.googleLogin),
  auth.loginWithGoogle,
);
router.post(
  "/2fa/verify",
  limiters.otpAttempt,
  validate(validators.verifyTwoFactor),
  auth.verifyTwoFactor,
);
router.post(
  "/2fa/resend",
  limiters.otpSend,
  validate(validators.resendTwoFactor),
  auth.resendTwoFactor,
);
router.post(
  "/passkeys/authentication/options",
  limiters.loginPerIp,
  passkeys.authenticationOptions,
);
router.post(
  "/passkeys/authentication/verify",
  limiters.loginPerIp,
  validate(validators.verifyPasskeyAuthentication),
  passkeys.verifyAuthentication,
);
router.post(
  "/refresh",
  limiters.refresh,
  validate(validators.refresh),
  auth.refresh,
);
router.post(
  "/logout",
  limiters.refresh,
  optionalAuthenticate,
  validate(validators.logout),
  auth.logout,
);
router.post(
  "/forgot-password",
  limiters.otpSend,
  validate(validators.forgotPassword),
  auth.forgotPassword,
);
router.post(
  "/reset-password",
  limiters.otpAttempt,
  validate(validators.resetPassword),
  auth.resetPassword,
);

router.get("/me", authenticate, limiters.authed, account.me);
router.post(
  "/2fa/enable",
  authenticate,
  limiters.authed,
  validate(validators.enableTwoFactor),
  twoFactor.enable,
);
router.post(
  "/2fa/enable/verify",
  authenticate,
  limiters.authed,
  validate(validators.verifyTwoFactorEnrollment),
  twoFactor.verifyEnrollment,
);
router.post(
  "/2fa/disable/request",
  authenticate,
  limiters.authed,
  validate(validators.requestDisableTwoFactor),
  twoFactor.requestDisable,
);
router.post(
  "/2fa/disable",
  authenticate,
  limiters.authed,
  validate(validators.disableTwoFactor),
  twoFactor.disable,
);
router.post(
  "/passkeys/registration/options",
  authenticate,
  limiters.authed,
  validate(validators.passkeyRegistrationOptions),
  passkeys.registrationOptions,
);
router.get("/passkeys", authenticate, limiters.authed, passkeys.list);
router.delete(
  "/passkeys/:id",
  authenticate,
  limiters.authed,
  validate(validators.passkeyIdParam),
  passkeys.remove,
);
router.post(
  "/passkeys/registration/verify",
  authenticate,
  limiters.authed,
  validate(validators.verifyPasskeyRegistration),
  passkeys.verifyRegistration,
);
router.post(
  "/change-password",
  authenticate,
  limiters.authed,
  validate(validators.changePassword),
  account.changePassword,
);
router.post(
  "/email-change",
  authenticate,
  limiters.authed,
  validate(validators.requestEmailChange),
  account.requestEmailChange,
);
router.post(
  "/email-change/confirm",
  authenticate,
  limiters.authed,
  validate(validators.confirmEmailChange),
  account.confirmEmailChange,
);
router.get("/sessions", authenticate, limiters.authed, sessions.list);
router.post(
  "/sessions/revoke-others",
  authenticate,
  limiters.authed,
  sessions.revokeOthers,
);
router.delete(
  "/sessions/:sessionId",
  authenticate,
  limiters.authed,
  validate(validators.sessionIdParam),
  sessions.revoke,
);

module.exports = router;